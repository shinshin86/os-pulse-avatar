package main

import (
	"fmt"
	"math"
	"runtime"
	"time"

	"github.com/shirou/gopsutil/v4/cpu"
	"github.com/shirou/gopsutil/v4/mem"
)

type Frame struct {
	activity
	Scope              string  `json:"scope,omitempty"`
	Writing            float64 `json:"writing,omitempty"`
	Receiving          float64 `json:"receiving,omitempty"`
	Low                bool    `json:"lowBattery,omitempty"`
	Hot                bool    `json:"hot,omitempty"`
	Sleepy             bool    `json:"sleepy,omitempty"`
	Version            int     `json:"version"`
	Time               int64   `json:"timeMs"`
	Source             string  `json:"source"`
	CPU                float64 `json:"cpu"`
	Memory             float64 `json:"memory"`
	NetworkUnavailable bool    `json:"networkUnavailable,omitempty"`
	Bytes              float64 `json:"bytesPerSec"`
	Busy               float64 `json:"busy"`
	Fatigue            float64 `json:"fatigue"`
	Traffic            float64 `json:"traffic"`
	Event              string  `json:"event,omitempty"`
}
type Brain struct {
	busy, fatigue           float64
	working, low, onBattery bool
	cooldown, writing       float64
}

func clamp(x float64) float64 { return math.Max(0, math.Min(x, 1)) }
func (b *Brain) step(f Frame, dt float64) Frame {
	f.Version = 1
	f.Traffic = clamp(math.Log1p(f.Bytes/10000) / 7)
	target := clamp(1.45*f.CPU + .28*f.Traffic + .22*b.writing)
	tau := .48
	if target < b.busy {
		tau = 1.6
	}
	b.busy += (target - b.busy) * (1 - math.Exp(-dt/tau))
	b.fatigue += (clamp((b.busy-.35)*1.4+.35*clamp((f.Memory-.8)*5)) - b.fatigue) * (1 - math.Exp(-dt/15))
	if !b.working && b.busy > .62 {
		b.working = true
		f.Event = "rush"
	} else if b.working && b.busy < .3 {
		b.working = false
		f.Event = "relief"
	}
	f.Busy = b.busy
	f.Fatigue = b.fatigue
	b.activity(&f, dt)
	return f
}

type cpuTimes struct{ total, idle float64 }

func sample(old *cpuTimes) (Frame, error) {
	// macOS can return the same host-wide snapshot on consecutive ticks.
	cores, e := cpu.Times(runtime.GOOS == "darwin")
	if e != nil {
		return Frame{}, fmt.Errorf("CPU: %w", e)
	}
	if len(cores) == 0 {
		return Frame{}, fmt.Errorf("CPU: no counters available")
	}
	var now cpuTimes
	for _, c := range cores {
		now.total += c.Total()
		now.idle += c.Idle
	}
	delta := now.total - old.total
	idle := now.idle - old.idle
	*old = now
	if delta <= 0 {
		return Frame{}, fmt.Errorf("CPU clock not ready")
	}
	m, e := mem.VirtualMemory()
	if e != nil {
		return Frame{}, e
	}
	return Frame{Source: "host", CPU: clamp(1 - idle/delta), Memory: clamp(m.UsedPercent / 100)}, nil
}

// Real measurement history belongs to the process. Demo streams have their own clocks.
type sampler struct {
	demo        bool
	brain       Brain
	start, last time.Time
	old         cpuTimes
	prev        counters
	disk        *uint64
	group       *groupReader
	networkOK   bool
}

func newSampler(demo bool, now time.Time) *sampler {
	return startSampler(demo, now, nil)
}

func startSampler(demo bool, now time.Time, group *groupReader) *sampler {
	s := &sampler{group: group, demo: demo, start: now, last: now}
	if !demo {
		var err error
		s.prev, err = bytesTotal()
		s.networkOK = err == nil
		if group != nil {
			_, s.disk, _ = group.read(0)
		} else {
			sample(&s.old)
		}
	}
	return s
}

func (s *sampler) next(now time.Time) (Frame, error) {
	return s.measure(now, activity{}, nil)
}

func (s *sampler) measure(now time.Time, extra activity, writes *uint64) (Frame, error) {
	dt := now.Sub(s.last).Seconds()
	if dt <= 0 {
		return Frame{}, fmt.Errorf("non-positive sample interval")
	}
	if !s.demo && dt > 5 {
		*s = *startSampler(false, now, s.group)
		return Frame{}, fmt.Errorf("resuming measurement")
	}
	s.last = now
	f := Frame{Source: "demo", CPU: .025, Memory: .39}
	if s.demo {
		t := math.Mod(now.Sub(s.start).Seconds(), 16)
		if t >= 3 && t < 11 {
			f.CPU = .88
			f.Memory = .89
			if t < 7 {
				f.Bytes = 5e6
			}
		}
	} else {
		var err error
		if s.group != nil {
			f, writes, err = s.group.read(dt)
		} else {
			f, err = sample(&s.old)
			f.Scope = "os"
		}
		f.activity = extra
		f.Written = rate(s.disk, writes, dt)
		s.disk = writes
		if err != nil {
			s.networkOK = false
			s.disk = nil
			return Frame{}, err
		}
		n, e := bytesTotal()
		f.network(s.prev, n, s.networkOK && e == nil, dt)
		s.prev, s.networkOK = n, e == nil
	}
	f.Time = now.UnixMilli()
	return s.brain.step(f, dt), nil
}
