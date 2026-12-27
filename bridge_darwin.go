//go:build menubar && cgo

package main

import "C"
import (
	"encoding/json"
	"fmt"
	"net"
	"strings"
	"time"
)

// Called serially by the menu bar timer. The caller frees each returned string.
var session *sampler
var resumed bool

//export PulseNext
func PulseNext(battery C.double, power, thermal C.int, idle C.double, written C.ulonglong, diskOK, launch, wake C.int) *C.char {
	now := time.Now()
	var disk *uint64
	if diskOK != 0 {
		n := uint64(written)
		disk = &n
	}
	if session == nil || wake != 0 || now.Sub(session.last) > 5*time.Second {
		resumed = wake != 0
		session = newSampler(false, now)
		session.disk = disk
		native.publish(nil, now)
		return nil
	}
	started, heat := launch != 0, int(thermal)
	a := activity{Launch: &started, Wake: &resumed, Thermal: &heat}
	if battery >= 0 {
		v := float64(battery)
		a.Battery = &v
	}
	if power >= 0 {
		v := power != 0
		a.External = &v
	}
	if idle >= 0 {
		v := float64(idle)
		a.Idle = &v
	}
	f, err := session.measure(now, a, disk)
	if err != nil {
		native.publish(nil, now)
		return C.CString("null")
	}
	visible := shared(f)
	native.publish(&visible, now)
	data, err := json.Marshal(f)
	resumed = false
	if err != nil {
		native.publish(nil, now)
		return C.CString("null")
	}
	return C.CString(string(data))
}

func main() {}

// Called on the same main thread as PulseNext. No listener until requested.
var native = newFleet()
var uiPort C.int
var stopSharing func()

//export PulseDashboard
func PulseDashboard() C.int {
	if uiPort == 0 {
		l, err := net.Listen("tcp4", "127.0.0.1:8715")
		if err != nil {
			l, err = net.Listen("tcp4", "127.0.0.1:0")
			if err != nil {
				return 0
			}
		}
		uiPort = C.int(l.Addr().(*net.TCPAddr).Port)
		go native.runUI(l)
	}
	return uiPort
}

// Preview the destination from the exact bytes that will be applied.
// Passing nil stops sharing. The caller frees any returned message.
//
//export PulseShare
func PulseShare(data *C.char, apply C.int) *C.char {
	if data == nil {
		if stopSharing != nil {
			stopSharing()
			stopSharing = nil
		}
		return nil
	}
	c, err := decodeConfig(strings.NewReader(C.GoString(data)))
	if err != nil || (c.Send == nil && c.ReceivePort == 0) || stopSharing != nil {
		if apply == 0 {
			return nil
		}
		return C.CString("設定を適用できませんでした。")
	}
	if apply == 0 {
		var lines []string
		if c.Send != nil {
			lines = append(lines, "送信先  "+c.Send.Hub)
		}
		if c.ReceivePort != 0 {
			lines = append(lines, fmt.Sprintf("受信  127.0.0.1:%d（%d台）", c.ReceivePort, len(c.Devices)))
		}
		return C.CString(strings.Join(lines, "\n"))
	}
	stopSharing, err = native.configure(c)
	if err != nil {
		return C.CString("受信ポートを開けませんでした。ほかのアプリの設定を確認してください。")
	}
	return nil
}
