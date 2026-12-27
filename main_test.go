//go:build !menubar

package main

import (
	"bufio"
	"encoding/json"
	"html"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

const addr = "127.0.0.1:8714"
const localhost = "localhost:8714"

func TestViewerNotices(t *testing.T) {
	page := string(viewerHTML())
	for _, name := range []string{"LICENSE", "web/LICENSE-mesh.txt", "web/MIKO_ASSET_TERMS.md"} {
		notice, err := os.ReadFile(name)
		if err != nil {
			t.Fatal(err)
		}
		if len(notice) == 0 || !strings.Contains(page, html.EscapeString(string(notice))) {
			t.Errorf("exported HTML does not include %s", name)
		}
	}
}

func TestLocalAccess(t *testing.T) {
	h := newFleet().ui(":8714")
	for _, tc := range []struct {
		host    string
		origins []string
		want    int
	}{
		{addr, nil, 200},
		{localhost, nil, 200},
		{addr, []string{"http://" + addr}, 200},
		{localhost, []string{"http://" + localhost}, 200},
		{"localhost:8715", nil, 403},
		{"localhost.example:8714", nil, 403},
		{"192.168.1.1:8714", nil, 403},
		{addr, []string{"http://" + localhost}, 403},
		{localhost, []string{"http://" + addr}, 403},
		{localhost, []string{"https://" + localhost}, 403},
		{addr, []string{"http://example.org"}, 403},
		{addr, []string{"null"}, 403},
		{addr, []string{"http://" + addr, "http://example.org"}, 403},
	} {
		r := httptest.NewRequest(http.MethodGet, "/", nil)
		r.Host = tc.host
		for _, origin := range tc.origins {
			r.Header.Add("Origin", origin)
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != tc.want {
			t.Errorf("Host %q Origin %q: got %d, want %d", tc.host, tc.origins, w.Code, tc.want)
		}
	}
}

func TestDemoStream(t *testing.T) {
	s := httptest.NewServer(newFleet().ui(":8714"))
	defer s.Close()
	client := s.Client()
	client.Timeout = 5 * time.Second
	for _, host := range []string{addr, localhost} {
		t.Run(host, func(t *testing.T) {
			r, err := http.NewRequest(http.MethodGet, s.URL+"/events?demo=1", nil)
			if err != nil {
				t.Fatal(err)
			}
			r.Host = host
			r.Header.Set("Origin", "http://"+host)
			resp, err := client.Do(r)
			if err != nil {
				t.Fatal(err)
			}
			defer resp.Body.Close()
			if resp.StatusCode != http.StatusOK || resp.Header.Get("Content-Type") != "text/event-stream" {
				t.Fatalf("unexpected SSE response: %s %v", resp.Status, resp.Header)
			}
			reader := bufio.NewReader(resp.Body)
			line, err := reader.ReadString('\n')
			var f Frame
			data, ok := strings.CutPrefix(line, "data: ")
			if err != nil || !ok || json.Unmarshal([]byte(data), &f) != nil || f.Version != 1 || f.Source != "demo" {
				t.Fatalf("invalid demo frame: %q (%v)", line, err)
			}
			if line, err = reader.ReadString('\n'); err != nil || line != "\n" {
				t.Fatalf("missing SSE separator: %q (%v)", line, err)
			}
		})
	}
}

func TestCycle(t *testing.T) {
	var b Brain
	rush, relief := 0, 0
	for i := 0; i < 100; i++ {
		s := Frame{}
		if i < 50 {
			s.CPU = 1
			s.Memory = .9
			s.Bytes = 1e8
		}
		f := b.step(s, .5)
		if f.Event == "rush" {
			rush++
		}
		if f.Event == "relief" {
			relief++
		}
		if f.Version != 1 || f.Traffic > 1 || f.Busy > 1 || f.Fatigue > 1 {
			t.Fatal(f)
		}
		if i == 49 && f.Fatigue < .5 {
			t.Fatal(f)
		}
	}
	if rush != 1 || relief != 1 || b.fatigue > .25 {
		t.Fatal(rush, relief, b)
	}
}

func TestMeshOnly(t *testing.T) {
	for _, path := range []string{"/", "/avatar.js", "/mesh-adapter.js", "/miko.mavatar", "/vts.js", "/adapters.js"} {
		r := httptest.NewRequest("GET", path, nil)
		r.Host = localhost
		w := httptest.NewRecorder()
		newFleet().ui(":8714").ServeHTTP(w, r)
		want := 200
		if path == "/vts.js" || path == "/adapters.js" {
			want = 404
		}
		if w.Code != want || strings.Contains(w.Header().Get("Content-Security-Policy"), "ws:") {
			t.Fatal(path, w.Code)
		}
	}
}
