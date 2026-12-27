package main

import (
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestRates(t *testing.T) {
	var f Frame
	f.network(counters{3, 7}, counters{5, 17}, true, .5)
	if f.NetworkUnavailable || f.Bytes != 24 || *f.Received != 4 || *f.Sent != 20 {
		t.Fatal(f)
	}
	for _, valid := range []bool{true, false} {
		f = Frame{}
		f.network(counters{9, 7}, counters{5, 17}, valid, .5)
		if !f.NetworkUnavailable || f.Bytes != 0 {
			t.Fatal(f)
		}
	}
}

func TestReactions(t *testing.T) {
	var b Brain
	yes, no := true, false
	battery, idle := .14, 100.
	heat := 2
	a := activity{External: &no, Launch: &yes, Battery: &battery, Idle: &idle, Thermal: &heat}
	step := func() Frame { return b.step(Frame{activity: a}, .5) }
	f := step()
	if f.Event != "launch" || !f.Low || !f.Hot || !f.Sleepy {
		t.Fatal(f)
	}
	battery = .21
	if f = step(); f.Event != "" || !f.Low {
		t.Fatal(f)
	}
	for i := 0; i < 4; i++ {
		step()
	}
	a.External = &yes
	if f = step(); f.Event != "power" || f.Low {
		t.Fatal(f)
	}
	a.Wake = &yes
	if f = step(); f.Event != "wake" {
		t.Fatal(f)
	}
	a = activity{}
	if f = step(); f.Event != "" || f.Hot || f.Sleepy || f.Low {
		t.Fatal(f)
	}
	a = activity{External: &yes}
	if f = step(); f.Event != "" {
		t.Fatal(f)
	}
	a = activity{Idle: &idle, Launch: &yes}
	f = b.step(Frame{CPU: 1, activity: a}, 1)
	if f.Event != "rush" || f.Sleepy {
		t.Fatal(f)
	}
}

func TestCgroupSampling(t *testing.T) {
	dir := t.TempDir()
	write := func(name, data string) {
		t.Helper()
		if err := os.WriteFile(filepath.Join(dir, name), []byte(data), 0600); err != nil {
			t.Fatal(err)
		}
	}
	write("cpu.max", "200000 100000")
	write("cpu.stat", "usage_usec 1000000\nuser_usec 123")
	write("memory.max", "1000")
	write("memory.current", "250")
	write("io.stat", "8:0 wbytes=4\n8:1 wbytes=6")
	start := time.Now()
	s := startSampler(false, start, &groupReader{dir: dir})
	write("cpu.stat", "usage_usec 1500000")
	write("io.stat", "8:0 wbytes=4000010")
	f, err := s.next(start.Add(time.Second / 2))
	if err != nil || f.Scope != "cgroup" || f.CPU != .5 || f.Memory != .25 || f.Written == nil || *f.Written != 8e6 || f.Writing <= 0 || f.Writing >= 1 {
		t.Fatal(f, err)
	}
	write("io.stat", "8:0 wbytes=0")
	if f, err = s.next(start.Add(time.Second)); err != nil || f.Written != nil || f.Writing != 0 {
		t.Fatal(f, err)
	}
	write("cpu.stat", "usage_usec 1")
	if _, err = s.next(start.Add(2 * time.Second)); err == nil {
		t.Error("expected reset")
	}
	write("cpu.max", "max 100000")
	if _, err = s.next(start.Add(3 * time.Second)); err == nil {
		t.Error("unlimited quota")
	}
	write("cpu.max", "100000 100000")
	write("memory.max", "max")
	if _, err = s.next(start.Add(4 * time.Second)); err == nil {
		t.Error("unlimited memory")
	}
	if _, err = s.next(start.Add(15 * time.Second)); err == nil {
		t.Error("missing warm-up")
	}
}
