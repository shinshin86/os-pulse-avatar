package main

import (
	"testing"
	"time"
)

func TestDemoSampler(t *testing.T) {
	start := time.Unix(123, 0)
	s := newSampler(true, start)
	rush, relief := 0, 0
	for tick := 1; tick <= 32; tick++ {
		now := start.Add(time.Duration(tick) * 500 * time.Millisecond)
		f, err := s.next(now)
		if err != nil || f.Time != now.UnixMilli() || f.Source != "demo" || f.Version != 1 {
			t.Fatalf("tick %d: %+v, %v", tick, f, err)
		}
		if (f.CPU > .8) != (tick >= 6 && tick < 22) || (f.Bytes > 0) != (tick >= 6 && tick < 14) {
			t.Fatalf("unexpected demo values at tick %d: %+v", tick, f)
		}
		switch f.Event {
		case "rush":
			rush++
		case "relief":
			relief++
		}
	}
	if rush != 1 || relief != 1 {
		t.Fatalf("rush %d, relief %d", rush, relief)
	}
}
