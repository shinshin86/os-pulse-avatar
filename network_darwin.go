package main

import (
	"encoding/binary"
	"errors"
	"io"
	"unsafe"

	"golang.org/x/sys/unix"
)

func bytesTotal() (counters, error) {
	// Read interface counters directly. Restricted netstat output can panic
	// the Darwin parser in the bundled gopsutil version.
	buf, err := unix.SysctlRaw("net", unix.AF_ROUTE, 0, 0, unix.NET_RT_IFLIST2, 0)
	if err != nil {
		return counters{}, err
	}
	return interfaceBytes(buf)
}

func interfaceBytes(buf []byte) (counters, error) {
	// Use the native offsets, including the padding before ifm_snd_len.
	const flags = unsafe.Offsetof(unix.IfMsghdr2{}.Flags)
	const data = unsafe.Offsetof(unix.IfMsghdr2{}.Data)
	const rx = data + unsafe.Offsetof(unix.IfData64{}.Ibytes)
	const tx = data + unsafe.Offsetof(unix.IfData64{}.Obytes)
	var total counters
	var found bool
	for len(buf) > 0 {
		if len(buf) < 4 {
			return counters{}, io.ErrUnexpectedEOF
		}
		size := int(binary.NativeEndian.Uint16(buf))
		if size < 4 || size > len(buf) {
			return counters{}, errors.New("invalid routing message length")
		}
		msg := buf[:size]
		buf = buf[size:]
		if msg[3] != unix.RTM_IFINFO2 {
			continue
		}
		if len(msg) < unix.SizeofIfMsghdr2 {
			return counters{}, io.ErrUnexpectedEOF
		}
		if binary.NativeEndian.Uint32(msg[flags:])&unix.IFF_LOOPBACK == 0 {
			found = true
			total.rx += binary.NativeEndian.Uint64(msg[rx:])
			total.tx += binary.NativeEndian.Uint64(msg[tx:])
		}
	}
	if !found {
		return counters{}, errors.New("missing interface counters")
	}
	return total, nil
}
