package main

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
	"time"
)

func TestSharingSetup(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "settings")
	const hub = "https://hub.example"
	if err := setup(dir, hub, "mini, VM", 8716); err != nil {
		t.Fatal(err)
	}
	if setup(dir, hub, "second", 8716) == nil {
		t.Fatal("overwrote existing settings")
	}
	read := func(file string) config {
		path := filepath.Join(dir, file)
		c, err := readConfig(path)
		if err != nil {
			t.Fatal(err)
		}
		fi, err := os.Stat(path)
		if err != nil || (runtime.GOOS != "windows" && fi.Mode().Perm()&0077 != 0) {
			t.Fatal("expected private file")
		}
		return c
	}
	h, a, b := read("hub.local"), read("sender-01.local"), read("sender-02.local")
	if h.Send != nil || h.ReceivePort != 8716 || len(h.Devices) != 2 || len(a.Devices) != 0 || a.Send.Hub != hub || a.Send.Key != h.Devices[0].Key || b.Send.Key != h.Devices[1].Key || a.Send.Key == b.Send.Key {
		t.Fatal("wrong device credentials")
	}
	h.Devices[1].ID = h.Devices[0].ID
	if h.validate() == nil {
		t.Fatal("duplicate id")
	}
	for _, url := range []string{"http://hub.example", "http://127.0.0.1:0", "https://hub.example:65536", "https://hub.example/path", "https://a@hub.example", "https://hub.example?key=test", "https://hub.example#test"} {
		a.Send.Hub = url
		if a.validate() == nil {
			t.Error(url)
		}
	}
	if _, err := decodeConfig(strings.NewReader(`{"sendTo":"unexpected"}`)); err == nil {
		t.Fatal("unknown key")
	}
}

func pulseSample() Frame {
	return Frame{Version: 1, Time: 1234, CPU: .4, Memory: .7, Busy: .8, Bytes: 500, Source: "host", Scope: "os"}
}
func TestFleetEventsAndPrivacy(t *testing.T) {
	s := newFleet()
	now := time.Now()
	if v := s.snapshot(now); v.Sending != "" || v.Receiving || len(v.Devices) != 1 || v.Devices[0].Status != "waiting" {
		t.Fatal("sharing on by default")
	}
	f := pulseSample()
	idle := 123.0
	f.Idle = &idle
	f.Event = "launch"
	_, changed := s.current()
	s.publish(&f, now)
	select {
	case <-changed:
	default:
		t.Fatal("no update")
	}
	r := s.outbound(now)
	if r.EventSeq != 1 || r.Frame.Event != "launch" || r.Frame.Idle != nil || f.Idle == nil {
		t.Fatal("unexpected shared event")
	}
	g := pulseSample()
	s.publish(&g, now.Add(time.Second))
	if later := s.outbound(now.Add(time.Second)); later.EventSeq != 1 || later.Seq != 2 || later.Frame.Event != "launch" || g.Event != "" {
		t.Fatal("event id lost or input mutated")
	}
	if s.outbound(now.Add(3*time.Second)).EventSeq != 0 || s.outbound(now.Add(6*time.Second)).Frame != nil {
		t.Fatal("expired event or stale reading")
	}
	s.publish(nil, now)
	if s.snapshot(now).Devices[0].Status != "fault" || s.outbound(now).Frame != nil {
		t.Fatal("measurement fault")
	}
	g.Source = "demo"
	s.publish(&g, now)
	if s.outbound(now).Frame != nil {
		t.Fatal("demo shared")
	}
}

func TestIngestIdentityAndFreshness(t *testing.T) {
	s := newFleet()
	key := randomID(32)
	peer := &reading{}
	s.config.Devices = []deviceConfig{{"a", "verified", key}, {"b", "other", randomID(32)}}
	s.peers = map[string]*reading{"a": peer, "b": {}}
	f := pulseSample()
	msg := report{Session: randomID(16), Seq: 1, Frame: &f}
	encode := func() string {
		b, err := json.Marshal(msg)
		if err != nil {
			t.Fatal(err)
		}
		return string(b)
	}
	post := func(body, token, origin string, want int) {
		t.Helper()
		r := httptest.NewRequest("POST", ingestPath, strings.NewReader(body))
		r.Header.Set("Authorization", "Bearer "+token)
		r.Header.Set("Content-Type", "application/json")
		if origin != "" {
			r.Header.Set("Origin", origin)
		}
		w := httptest.NewRecorder()
		s.ingest(w, r)
		if w.Code != want {
			t.Errorf("received %d, expected %d", w.Code, want)
		}
	}
	good := encode()
	post(good, randomID(32), "", 401)
	post(good, key, "https://other.example", 403)
	for _, bad := range []string{
		good + "{}", strings.Repeat(" ", 4096) + good,
		strings.Replace(good, "host", "demo", 1),
		strings.Replace(good, `"cpu":0.4`, `"cpu":1.2`, 1),
		strings.Replace(good, `"cpu":0.4`, `"cpu":null`, 1),
		strings.Replace(good, `"cpu":0.4,`, "", 1),
		strings.Replace(good, `"cpu"`, `"idleSeconds":17,"cpu"`, 1),
		`{"id":"b",` + good[1:],
	} {
		post(bad, key, "", 400)
	}
	w := httptest.NewRecorder()
	s.ingest(w, httptest.NewRequest("GET", "/devices", nil))
	if w.Code != 403 {
		t.Fatal("receiver exposed UI")
	}
	post(good, key, "", 204)
	post(good, key, "", 409)
	now := peer.received
	v := s.snapshot(now)
	data, _ := json.Marshal(v)
	if v.Devices[1].Status != "live" || v.Devices[1].Name != "verified" || v.Devices[2].Frame != nil || bytes.Contains(data, []byte(key)) {
		t.Fatal("identity or credential leak")
	}
	if d := s.snapshot(now.Add(expiry)).Devices[1]; d.Status != "stale" || d.Frame != nil || d.Last != now.UnixMilli() {
		t.Fatal("stale values still displayed")
	}
	msg.Seq++
	post(encode(), key, "", 429)
	peer.received = now.Add(-time.Second)
	msg.Session = randomID(16)
	msg.Seq = 1
	post(encode(), key, "", 204)
	post(good, key, "", 409)
}

func TestSenderAndUI(t *testing.T) {
	s := newFleet()
	key := randomID(32)
	s.config.Devices = []deviceConfig{{"a", "A", key}}
	s.peers = map[string]*reading{"a": {}}
	ts := httptest.NewServer(http.HandlerFunc(s.ingest))
	defer ts.Close()
	f := pulseSample()
	s.publish(&f, time.Now())
	r := s.outbound(time.Now())
	if push(context.Background(), ts.Client(), destination{ts.URL, key}, r) != "sent" || push(context.Background(), ts.Client(), destination{ts.URL, randomID(32)}, r) != "denied" {
		t.Fatal("wrong push result")
	}
	ui := s.ui(":8920")
	for _, path := range []string{"/state", "/dashboard.html", "/dashboard.js", "/dashboard.css"} {
		req := httptest.NewRequest("GET", path, nil)
		req.Host = "localhost:8920"
		w := httptest.NewRecorder()
		ui.ServeHTTP(w, req)
		if w.Code != 200 || strings.Contains(w.Body.String(), key) {
			t.Fatal(path, w.Code)
		}
	}
}

func TestViewer(t *testing.T) {
	path := filepath.Join(t.TempDir(), "viewer.html")
	if err := writeViewer(path); err != nil {
		t.Fatal(err)
	}
	if writeViewer(path) == nil {
		t.Fatal("overwrote file")
	}
	b, err := os.ReadFile(path)
	if err != nil || bytes.Contains(b, []byte("__MODEL__")) || !bytes.Contains(b, []byte("data:text/javascript;base64,")) || !bytes.Contains(b, []byte("Miko Asset Terms")) {
		t.Fatal("incomplete export")
	}
}
