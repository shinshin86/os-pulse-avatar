package main

import (
	"bytes"
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"io"
	"log"
	"mime"
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

const expiry = 5 * time.Second
const ingestPath = "/v1/pulse"

// The authenticated credential determines identity. A report never supplies a device name or ID.
type report struct {
	Session  string `json:"session"`
	Seq      uint64 `json:"seq"`
	EventSeq uint64 `json:"eventSeq,omitempty"`
	Frame    *Frame `json:"frame"`
}

type reading struct {
	report
	received time.Time
	retired  []string
}
type deviceView struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Last   int64  `json:"last"`
	Status string `json:"status"`
	report
}
type overview struct {
	Devices   []deviceView `json:"devices"`
	Sending   string       `json:"sending,omitempty"`
	Receiving bool         `json:"receiving"`
}

type fleet struct {
	mu      sync.Mutex
	local   reading
	config  config
	peers   map[string]*reading
	sending string
	event   string
	eventAt time.Time
	changed chan struct{}
}

func newFleet() *fleet {
	return &fleet{local: reading{report: report{Session: randomID(16)}}, changed: make(chan struct{})}
}

// Publish one real sample for all consumers, even when no browser is open.
func (s *fleet) publish(f *Frame, now time.Time) {
	s.mu.Lock()
	defer s.mu.Unlock()
	l := &s.local
	l.Seq++
	l.received = now
	l.Frame = f
	if f == nil {
		s.event = ""
		l.EventSeq = 0
	} else if f.Event != "" {
		s.event = f.Event
		l.EventSeq = l.Seq
		s.eventAt = now
	}
	close(s.changed)
	s.changed = make(chan struct{})
}

func (s *fleet) current() (report, <-chan struct{}) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.local.report, s.changed
}

// Keep raw power, application, idle and thermal readings local. Share derived
// behavior and aggregate counters only, with no file or network identifiers.
func shared(f Frame) Frame {
	f.activity = activity{Received: f.Received, Sent: f.Sent, Written: f.Written}
	return f
}
func (s *fleet) outbound(now time.Time) report {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.latest(now)
}

// Caller holds mu. Carry short events across sampling and delivery intervals.
func (s *fleet) latest(now time.Time) report {
	r := s.local.report
	if r.Frame == nil || r.Frame.Source != "host" || now.Sub(s.local.received) >= expiry {
		return report{}
	}
	f := shared(*r.Frame)
	if s.event != "" && now.Sub(s.eventAt) < 2*time.Second {
		f.Event = s.event
	} else {
		f.Event = ""
		r.EventSeq = 0
	}
	r.Frame = &f
	return r
}

func (s *fleet) snapshot(now time.Time) overview {
	s.mu.Lock()
	defer s.mu.Unlock()
	v := overview{Sending: s.sending, Receiving: len(s.peers) > 0}
	add := func(id, name string, r *reading) {
		d := deviceView{ID: id, Name: name, Status: "waiting", report: r.report}
		if !r.received.IsZero() {
			d.Last = r.received.UnixMilli()
			switch {
			case now.Sub(r.received) >= expiry:
				d.Status = "stale"
				d.Frame = nil
			case r.Frame == nil:
				d.Status = "fault"
			default:
				d.Status = "live"
			}
		}
		v.Devices = append(v.Devices, d)
	}
	name := s.config.Name
	if name == "" {
		name = "この端末"
	}
	local := s.local
	if recent := s.latest(now); recent.Frame != nil {
		local.report = recent
	}
	add("local", name, &local)
	for _, d := range s.config.Devices {
		add(d.ID, d.Name, s.peers[d.ID])
	}
	return v
}

func validReport(r report) bool {
	const maxSafe = 1<<53 - 1
	f := r.Frame
	if f == nil || !validHex(r.Session, 32) || r.Seq == 0 || r.Seq > maxSafe || r.EventSeq > r.Seq ||
		f.Version != 1 || f.Source != "host" || (f.Scope != "os" && f.Scope != "cgroup") || f.Time <= 0 || f.Time > 8640000000000000 {
		return false
	}
	for _, v := range []float64{f.CPU, f.Memory, f.Busy, f.Fatigue, f.Traffic, f.Receiving, f.Writing} {
		if !(v >= 0 && v <= 1) {
			return false
		}
	}
	for _, v := range []*float64{&f.Bytes, f.Received, f.Sent, f.Written} {
		if v != nil && !(*v >= 0 && *v <= 1e15) {
			return false
		}
	}
	switch f.Event {
	case "":
		return r.EventSeq == 0
	case "rush", "relief", "power", "wake", "launch":
		return r.EventSeq != 0
	}
	return false
}

func (s *fleet) ingest(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" || r.URL.Path != ingestPath || r.URL.RawQuery != "" || len(r.Header.Values("Origin")) > 0 {
		w.WriteHeader(http.StatusForbidden)
		return
	}
	s.mu.Lock()
	var peer *reading
	for _, d := range s.config.Devices {
		if subtle.ConstantTimeCompare([]byte(r.Header.Get("Authorization")), []byte("Bearer "+d.Key)) == 1 {
			peer = s.peers[d.ID]
		}
	}
	s.mu.Unlock()
	if peer == nil || len(r.Header.Values("Authorization")) != 1 {
		w.WriteHeader(http.StatusUnauthorized)
		return
	}
	if mt, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type")); mt != "application/json" {
		w.WriteHeader(415)
		return
	}
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096))
	dec.DisallowUnknownFields()
	// Absent or null required counters must not look like genuine zero readings.
	msg := report{Frame: &Frame{CPU: -1, Memory: -1, Bytes: -1, Busy: -1, Fatigue: -1, Traffic: -1}}
	if dec.Decode(&msg) != nil || dec.Decode(new(any)) != io.EOF || !validReport(msg) {
		w.WriteHeader(400)
		return
	}
	f := msg.Frame
	if f.Idle != nil || f.External != nil || f.Battery != nil || f.Thermal != nil || f.Launch != nil || f.Wake != nil {
		w.WriteHeader(400)
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	now := time.Now()
	if peer.Session == msg.Session && peer.Seq >= msg.Seq {
		w.WriteHeader(409)
		return
	}
	for _, id := range peer.retired {
		if id == msg.Session {
			w.WriteHeader(409)
			return
		}
	}
	if now.Sub(peer.received) < 250*time.Millisecond {
		w.WriteHeader(429)
		return
	}
	if peer.Session != "" && peer.Session != msg.Session {
		peer.retired = append(peer.retired, peer.Session)
		if len(peer.retired) > 8 {
			peer.retired = peer.retired[1:]
		}
	}
	peer.report = msg
	peer.received = now
	w.WriteHeader(http.StatusNoContent)
}

func push(ctx context.Context, client *http.Client, d destination, r report) string {
	data, err := json.Marshal(r)
	if err != nil {
		return "error"
	}
	req, err := http.NewRequestWithContext(ctx, "POST", strings.TrimSuffix(d.Hub, "/")+ingestPath, bytes.NewReader(data))
	if err != nil {
		return "error"
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+d.Key)
	resp, err := client.Do(req)
	if err != nil {
		return "error"
	}
	defer resp.Body.Close()
	if resp.StatusCode == 204 {
		return "sent"
	}
	if resp.StatusCode == 401 || resp.StatusCode == 403 {
		return "denied"
	}
	return "error"
}

func (s *fleet) send(ctx context.Context, d destination) {
	client := &http.Client{Timeout: 3 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	tick := time.NewTicker(time.Second)
	defer tick.Stop()
	var previous uint64
	for {
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
			r := s.outbound(time.Now())
			status := "waiting"
			if r.Frame != nil {
				if previous == r.Seq {
					continue
				}
				previous = r.Seq
				status = push(ctx, client, d, r)
			}
			s.mu.Lock()
			if ctx.Err() == nil && s.sending != status {
				s.sending = status
				log.Print("sharing: ", status)
			}
			s.mu.Unlock()
		}
	}
}

// Only the write-only endpoint can be placed behind a private HTTPS proxy.
// The GUI remains on a separate loopback listener.
func (s *fleet) configure(c config) (func(), error) {
	if err := c.validate(); err != nil {
		return nil, err
	}
	var server *http.Server
	var listener net.Listener
	if c.ReceivePort != 0 {
		var err error
		listener, err = net.Listen("tcp4", "127.0.0.1:"+strconv.Itoa(c.ReceivePort))
		if err != nil {
			return nil, err
		}
		server = &http.Server{Handler: http.HandlerFunc(s.ingest), ReadTimeout: 4 * time.Second, WriteTimeout: 4 * time.Second, IdleTimeout: 15 * time.Second, MaxHeaderBytes: 8192}
	}
	ctx, cancel := context.WithCancel(context.Background())
	s.mu.Lock()
	s.config = c
	s.peers = make(map[string]*reading)
	for _, d := range c.Devices {
		s.peers[d.ID] = &reading{}
	}
	if c.Send != nil {
		s.sending = "waiting"
	}
	s.mu.Unlock()
	if server != nil {
		go func() {
			if err := server.Serve(listener); err != nil && !errors.Is(err, http.ErrServerClosed) {
				log.Print("receiver stopped: ", err)
			}
		}()
	}
	if c.Send != nil {
		go s.send(ctx, *c.Send)
	}
	return func() {
		cancel()
		if server != nil {
			server.Close()
		}
		s.mu.Lock()
		s.config = config{}
		s.peers = nil
		s.sending = ""
		s.mu.Unlock()
	}, nil
}
