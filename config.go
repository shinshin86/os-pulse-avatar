package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

type deviceConfig struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Key  string `json:"key"`
}
type destination struct {
	Hub string `json:"hub"`
	Key string `json:"key"`
}
type config struct {
	Name        string         `json:"name,omitempty"`
	ReceivePort int            `json:"receivePort,omitempty"`
	Devices     []deviceConfig `json:"devices,omitempty"`
	Send        *destination   `json:"send,omitempty"`
}

func randomID(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}

var deviceID = regexp.MustCompile("^[a-zA-Z0-9_-]{1,48}$")

func validName(s string) bool {
	return strings.TrimSpace(s) != "" && utf8.RuneCountInString(s) <= 40 && strings.IndexFunc(s, unicode.IsControl) < 0
}
func validHex(s string, n int) bool {
	if len(s) != n {
		return false
	}
	_, err := hex.DecodeString(s)
	return err == nil
}
func (c config) validate() error {
	if c.Name != "" && !validName(c.Name) {
		return errors.New("invalid display name")
	}
	if len(c.Devices) > 0 {
		if c.ReceivePort < 1 || c.ReceivePort > 65535 || len(c.Devices) > 32 {
			return errors.New("invalid receivePort or too many devices")
		}
	} else if c.ReceivePort != 0 {
		return errors.New("receivePort requires devices")
	}
	ids, keys := map[string]bool{"local": true}, map[string]bool{}
	for _, d := range c.Devices {
		if !deviceID.MatchString(d.ID) || !validName(d.Name) || !validHex(d.Key, 64) || ids[d.ID] || keys[d.Key] {
			return errors.New("invalid or duplicate device ID, name or key")
		}
		ids[d.ID], keys[d.Key] = true, true
	}
	if s := c.Send; s != nil {
		if !validHex(s.Key, 64) || keys[s.Key] {
			return errors.New("invalid sender key")
		}
		u, err := url.Parse(s.Hub)
		if err != nil || strings.Contains(s.Hub, "#") || strings.HasSuffix(u.Host, ":") || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.ForceQuery || u.Fragment != "" || (u.Path != "" && u.Path != "/") || u.RawPath != "" ||
			(u.Scheme != "https" && !(u.Scheme == "http" && u.Hostname() == "127.0.0.1" && u.Port() != "")) {
			return errors.New("hub must be an HTTPS origin (or http://127.0.0.1:port for local testing)")
		}
		if u.Port() != "" {
			if n, err := strconv.ParseUint(u.Port(), 10, 16); err != nil || n == 0 {
				return errors.New("invalid hub port")
			}
		}
	}
	return nil
}
func readConfig(path string) (config, error) {
	if path == "" {
		return config{}, nil
	}
	f, err := os.Open(path)
	if err != nil {
		return config{}, err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil || !info.Mode().IsRegular() || info.Size() > 65536 {
		return config{}, errors.New("expected a small configuration file")
	}
	return decodeConfig(f)
}

func decodeConfig(f io.Reader) (config, error) {
	var c config
	dec := json.NewDecoder(io.LimitReader(f, 65537))
	dec.DisallowUnknownFields()
	if dec.Decode(&c) != nil || dec.Decode(new(any)) != io.EOF {
		return config{}, errors.New("invalid configuration JSON")
	}
	return c, c.validate()
}

// Each sender gets only its own credential. Never overwrite an existing setup.
func setup(dir, hub, names string, port int) error {
	cfg := config{ReceivePort: port}
	files := map[string]config{}
	for i, name := range strings.Split(names, ",") {
		d := deviceConfig{ID: randomID(12), Name: strings.TrimSpace(name), Key: randomID(32)}
		cfg.Devices = append(cfg.Devices, d)
		files[fmt.Sprintf("sender-%02d.local", i+1)] = config{Name: d.Name, Send: &destination{Hub: hub, Key: d.Key}}
	}
	files["hub.local"] = cfg
	for _, c := range files {
		if err := c.validate(); err != nil {
			return err
		}
	}
	if err := os.Mkdir(dir, 0700); err != nil {
		return err
	}
	for name, c := range files {
		b, err := json.MarshalIndent(c, "", "  ")
		if err != nil {
			return err
		}
		if err = os.WriteFile(filepath.Join(dir, name), append(b, '\n'), 0600); err != nil {
			return err
		}
	}
	return nil
}
