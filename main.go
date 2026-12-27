//go:build !menubar

package main

import (
	"encoding/json"
	"flag"
	"log"
	"net"
	"os"
	"runtime"
	"strconv"
	"time"
)

func sessionFor(demo bool, groupDir string) *sampler {
	if !demo && groupDir != "" {
		return startSampler(false, time.Now(), &groupReader{dir: groupDir})
	}
	return newSampler(demo, time.Now())
}

func main() {
	check := flag.Bool("check", false, "print two real samples as JSON and exit")
	stream := flag.Bool("stream", false, "print continuous real samples as JSON Lines without opening the GUI port")
	scope := flag.String("scope", "os", "CPU and memory scope: os or cgroup (Linux v2 with finite limits)")
	webPort := flag.Int("port", 8714, "local web UI port")
	headless := flag.Bool("headless", false, "disable the web UI listener")
	path := flag.String("config", "", "trusted .local JSON file for optional sharing")
	create := flag.String("setup", "", "create a new directory with hub and per-device configuration files, then exit")
	hub := flag.String("hub", "", "HTTPS origin of the receiver for -setup")
	devices := flag.String("devices", "", "comma-separated display names for -setup")
	receivePort := flag.Int("receive-port", 8716, "loopback receiver port for -setup")
	export := flag.String("export-html", "", "write a self-contained offline viewer to a new file and exit")
	flag.Parse()
	if flag.NArg() != 0 {
		flag.Usage()
		os.Exit(2)
	}
	if *create != "" {
		if err := setup(*create, *hub, *devices, *receivePort); err != nil {
			log.Fatal(err)
		}
		log.Print("Created hub.local and sender files. Keep these files private.")
		return
	}
	if *hub != "" || *devices != "" {
		log.Fatal("-hub and -devices require -setup")
	}
	if *export != "" {
		if err := writeViewer(*export); err != nil {
			log.Fatal(err)
		}
		return
	}
	dir := ""
	switch *scope {
	case "os":
	case "cgroup":
		g, err := currentGroup()
		if err != nil {
			log.Fatal(err)
		}
		if _, _, err = g.read(0); err != nil {
			log.Fatal(err)
		}
		dir = g.dir
	default:
		log.Fatal("expected -scope os or -scope cgroup")
	}
	c, err := readConfig(*path)
	if err != nil {
		log.Fatal(err)
	}
	state := newFleet()
	if !*check {
		if *headless && !*stream && c.Send == nil {
			log.Fatal("-headless requires a sender configuration or -stream")
		}
		stop, err := state.configure(c)
		if err != nil {
			log.Fatal(err)
		}
		defer stop()
		if !*headless && !*stream {
			if *webPort < 1 || *webPort > 65535 {
				log.Fatal("invalid -port")
			}
			l, err := net.Listen("tcp4", "127.0.0.1:"+strconv.Itoa(*webPort))
			if err != nil {
				log.Fatal(err)
			}
			log.Printf("OS Pulse Avatar   http://%s/   http://localhost:%d/   Ctrl+C to stop", l.Addr(), *webPort)
			go func() { log.Fatal(state.runUI(l)) }()
		}
	}
	s := sessionFor(false, dir)
	tick := time.NewTicker(500 * time.Millisecond)
	defer tick.Stop()
	enc := json.NewEncoder(os.Stdout)
	for n := 1; ; n++ {
		<-tick.C
		now := time.Now()
		f, err := s.next(now)
		if err != nil {
			if *check {
				log.Fatal(err)
			}
			state.publish(nil, now)
			log.Print("metrics: ", err)
			continue
		}
		state.publish(&f, now)
		if *stream || *check {
			if err := enc.Encode(struct {
				OS   string `json:"os"`
				Arch string `json:"arch"`
				Frame
			}{runtime.GOOS, runtime.GOARCH, f}); err != nil {
				log.Fatal(err)
			}
		}
		if *check && n == 2 {
			return
		}
	}
}
