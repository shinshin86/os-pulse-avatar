package main

import (
	"encoding/binary"
	"testing"

	"golang.org/x/sys/unix"
)

func TestInterfaceBytes(t *testing.T) {
	message := func(flags uint32, rx, tx uint64) []byte {
		buf := make([]byte, unix.SizeofIfMsghdr2)
		binary.NativeEndian.PutUint16(buf, uint16(len(buf)))
		buf[3] = unix.RTM_IFINFO2
		binary.NativeEndian.PutUint32(buf[8:], flags)
		_, err := binary.Encode(buf[len(buf)-unix.SizeofIfData64:], binary.NativeEndian, unix.IfData64{Ibytes: rx, Obytes: tx})
		if err != nil {
			t.Fatal(err)
		}
		return buf
	}
	buf := message(unix.IFF_LOOPBACK, 100, 200)
	buf = append(buf, 4, 0, 0, unix.RTM_NEWADDR)
	buf = append(buf, message(unix.IFF_UP, 1<<33, 2)...)
	buf = append(buf, message(unix.IFF_UP, 3, 4)...)
	if n, err := interfaceBytes(buf); err != nil || n.rx != (1<<33)+3 || n.tx != 6 {
		t.Fatalf("got %+v bytes, err %v", n, err)
	}
	for _, bad := range [][]byte{nil, {1}, {0, 0, 0, 0}, {4, 0, 0, unix.RTM_IFINFO2}, buf[:len(buf)-1]} {
		if _, err := interfaceBytes(bad); err == nil {
			t.Errorf("accepted invalid interface data (%d bytes)", len(bad))
		}
	}
}
