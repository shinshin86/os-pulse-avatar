package main

import (
	"errors"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
)

// Only use explicit cgroup v2 limits. Never silently substitute host totals.
type groupReader struct {
	dir      string
	previous *uint64
}

func currentGroup() (*groupReader, error) {
	if runtime.GOOS != "linux" {
		return nil, errors.New("cgroup requires Linux")
	}
	data, err := os.ReadFile("/proc/self/cgroup")
	if err != nil {
		return nil, err
	}
	for _, line := range strings.Split(string(data), "\n") {
		if suffix, ok := strings.CutPrefix(line, "0::/"); ok && (suffix == "" || filepath.IsLocal(suffix)) {
			return &groupReader{dir: filepath.Join("/sys/fs/cgroup", suffix)}, nil
		}
	}
	return nil, errors.New("no standard cgroup v2 path")
}

func (g *groupReader) fields(name string) []string {
	b, err := os.ReadFile(filepath.Join(g.dir, name))
	if err != nil {
		return nil
	}
	return strings.Fields(string(b))
}

func number(fields []string, index int) *uint64 {
	if index >= len(fields) {
		return nil
	}
	n, err := strconv.ParseUint(fields[index], 10, 64)
	if err != nil {
		return nil
	}
	return &n
}

func (g *groupReader) read(dt float64) (Frame, *uint64, error) {
	cpu := g.fields("cpu.max")
	quota, period := number(cpu, 0), number(cpu, 1)
	memory, limit := number(g.fields("memory.current"), 0), number(g.fields("memory.max"), 0)
	stat := g.fields("cpu.stat")
	var used *uint64
	for i := 0; i < len(stat); i += 2 {
		if stat[i] == "usage_usec" {
			used = number(stat, i+1)
			break
		}
	}
	previous := g.previous
	g.previous = used
	if quota == nil || *quota == 0 || period == nil || *period == 0 || limit == nil || *limit == 0 || memory == nil || used == nil {
		return Frame{}, nil, errors.New("cgroup requires readable cpu.stat, memory.current and finite cpu.max and memory.max")
	}
	f := Frame{Source: "host", Scope: "cgroup", Memory: clamp(float64(*memory) / float64(*limit))}
	if dt > 0 {
		r := rate(previous, used, dt)
		if r == nil {
			return Frame{}, nil, errors.New("cgroup counter reset")
		}
		f.CPU = clamp(*r / 1e6 * float64(*period) / float64(*quota))
	}
	var writes *uint64
	for _, field := range g.fields("io.stat") {
		if s, ok := strings.CutPrefix(field, "wbytes="); ok {
			n, err := strconv.ParseUint(s, 10, 64)
			if err != nil {
				return f, nil, nil
			}
			if writes == nil {
				writes = new(uint64)
			}
			*writes += n
		}
	}
	return f, writes, nil
}
