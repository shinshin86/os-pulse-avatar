//go:build !darwin

package main

import (
	"errors"
	network "github.com/shirou/gopsutil/v4/net"
	"net"
)

func bytesTotal() (counters, error) {
	interfaces, err := net.Interfaces()
	if err != nil {
		return counters{}, err
	}
	rows, err := network.IOCounters(true)
	if err != nil {
		return counters{}, err
	}
	var result counters
	found := false
	for _, iface := range interfaces {
		if iface.Flags&net.FlagLoopback != 0 {
			continue
		}
		for _, row := range rows {
			if row.Name == iface.Name {
				result.rx += row.BytesRecv
				result.tx += row.BytesSent
				found = true
				break
			}
		}
	}
	if !found {
		return counters{}, errors.New("no network counters")
	}
	return result, nil
}
