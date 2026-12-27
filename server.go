package main

import (
	"embed"
	"encoding/json"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"strings"
	"time"
)

//go:embed web/index.html web/panel.css web/stage.svg web/app.js web/avatar.js web/mesh-adapter.js web/motion.js web/mesh.js web/miko.mavatar web/LICENSE-mesh.txt web/MIKO_ASSET_TERMS.md web/dashboard.* web/viewer.*
var web embed.FS

func (s *fleet) runUI(l net.Listener) error {
	_, port, _ := net.SplitHostPort(l.Addr().String())
	srv := http.Server{Handler: s.ui(":" + port), ReadHeaderTimeout: 5 * time.Second}
	return srv.Serve(l)
}

func (s *fleet) ui(port string) http.Handler {
	sub, _ := fs.Sub(web, "web")
	mux := http.NewServeMux()
	mux.HandleFunc("/events", s.events)
	mux.HandleFunc("/devices", s.events)
	mux.HandleFunc("/state", func(w http.ResponseWriter, r *http.Request) {
		local := s.snapshot(time.Now()).Devices[0]
		if local.Status != "live" {
			http.Error(w, "metrics unavailable", 503)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(local.Frame)
	})
	mux.HandleFunc("/offline", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Content-Disposition", `attachment; filename="os-pulse-avatar.html"`)
		w.Write(viewerHTML())
	})
	mux.HandleFunc("/viewer.html", http.NotFound)
	mux.HandleFunc("/viewer.js", http.NotFound)
	mux.Handle("/", http.FileServer(http.FS(sub)))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origins := r.Header.Values("Origin")
		if (r.Host != "127.0.0.1"+port && r.Host != "localhost"+port) || len(origins) > 1 ||
			(len(origins) == 1 && origins[0] != "http://"+r.Host) {
			http.Error(w, "local only", 403)
			return
		}
		if r.Method != "GET" {
			w.WriteHeader(405)
			return
		}
		w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob:; frame-ancestors 'none'")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if strings.HasSuffix(r.URL.Path, ".js") {
			w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		}
		if strings.HasSuffix(r.URL.Path, ".css") {
			w.Header().Set("Content-Type", "text/css; charset=utf-8")
		}
		mux.ServeHTTP(w, r)
	})
}

func (s *fleet) events(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/event-stream")
	flusher := w.(http.Flusher)
	flusher.Flush()
	var demo *sampler
	list := r.URL.Path == "/devices"
	if !list && r.URL.Query().Get("demo") == "1" {
		demo = newSampler(true, time.Now())
	}
	tick := time.NewTicker(500 * time.Millisecond)
	defer tick.Stop()
	var last uint64
	for {
		var payload any
		if demo == nil && !list {
			sample, next := s.current()
			if sample.Seq == last {
				select {
				case <-r.Context().Done():
					return
				case <-next:
					continue
				}
			}
			last = sample.Seq
			if sample.Frame != nil {
				payload = sample.Frame
			}
		} else {
			select {
			case <-r.Context().Done():
				return
			case now := <-tick.C:
				if list {
					payload = s.snapshot(time.Now())
				} else if f, err := demo.next(now); err == nil {
					payload = f
				}
			}
		}
		var err error
		if payload == nil {
			_, err = fmt.Fprint(w, "event: fault\ndata: {}\n\n")
		} else {
			b, e := json.Marshal(payload)
			if e != nil {
				return
			}
			_, err = fmt.Fprintf(w, "data: %s\n\n", b)
		}
		if err != nil {
			return
		}
		flusher.Flush()
	}
}
