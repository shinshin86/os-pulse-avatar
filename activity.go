package main

import "math"

// Absent readings are unknown. Input events carry no identifiers.
type activity struct {
	Received *float64 `json:"receivedPerSec,omitempty"`
	Sent     *float64 `json:"sentPerSec,omitempty"`
	Written  *float64 `json:"writtenPerSec,omitempty"`
	Battery  *float64 `json:"battery,omitempty"`
	External *bool    `json:"externalPower,omitempty"`
	Thermal  *int     `json:"thermal,omitempty"`
	Idle     *float64 `json:"idleSeconds,omitempty"`
	Launch   *bool    `json:"launch,omitempty"`
	Wake     *bool    `json:"wake,omitempty"`
}

type counters struct{ rx, tx uint64 }

func rate(before, now *uint64, dt float64) *float64 {
	if now == nil || before == nil || *now < *before || dt <= 0 {
		return nil
	}
	v := float64(*now-*before) / dt
	return &v
}

func (f *Frame) network(before, now counters, valid bool, dt float64) {
	if valid {
		f.Received = rate(&before.rx, &now.rx, dt)
		f.Sent = rate(&before.tx, &now.tx, dt)
	}
	f.NetworkUnavailable = f.Received == nil || f.Sent == nil
	if !f.NetworkUnavailable {
		f.Bytes = *f.Received + *f.Sent
	}
}

// Continuous signals and momentary reactions are independent of avatar format.
func (b *Brain) activity(f *Frame, dt float64) {
	b.cooldown = math.Max(0, b.cooldown-dt)
	plugged := f.External != nil && *f.External && b.onBattery
	b.onBattery = f.External != nil && !*f.External
	if f.Written != nil {
		b.writing += (clamp(*f.Written/8e6) - b.writing) * (1 - math.Exp(-dt/1.5))
	} else {
		b.writing = 0
	}
	f.Writing = b.writing
	if f.Received != nil {
		f.Receiving = clamp(*f.Received / 4e6)
	}
	if f.Thermal != nil && *f.Thermal >= 2 {
		f.Hot = true
	}
	if b.low {
		b.low = f.Battery != nil && *f.Battery < .24
	} else {
		b.low = f.Battery != nil && *f.Battery < .18
	}
	f.Low = b.low && b.onBattery
	f.Sleepy = f.Idle != nil && *f.Idle >= 60 && f.Busy < .16 && !b.working && f.Writing < .12
	switch {
	case f.Wake != nil && *f.Wake:
		f.Event = "wake"
	case f.Event != "", b.cooldown > 0:
		return
	case plugged:
		f.Event = "power"
	case f.Launch != nil && *f.Launch:
		f.Event = "launch"
	default:
		return
	}
	b.cooldown = 3
}
