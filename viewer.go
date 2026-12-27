package main

import (
	_ "embed"
	"encoding/base64"
	"html"
	"os"
	"strings"
)

//go:embed LICENSE
var projectLicense string

// Export from the same embedded modules as the web UI. No build-time JS tools
// or network access are needed to use the single HTML file.
func viewerHTML() []byte {
	asset := func(file string) string {
		data, err := web.ReadFile("web/" + file)
		if err != nil {
			panic(err)
		}
		return string(data)
	}
	encode := func(s string) string { return base64.StdEncoding.EncodeToString([]byte(s)) }
	module := func(s string) string { return "data:text/javascript;base64," + encode(s) }
	adapter := strings.ReplaceAll(asset("mesh-adapter.js"), "./mesh.js", module(asset("mesh.js")))
	js := strings.NewReplacer("./mesh-adapter.js", module(adapter), "./motion.js", module(asset("motion.js")), "__MODEL__", encode(asset("miko.mavatar"))).Replace(asset("viewer.js"))
	terms := html.EscapeString(projectLicense + "\n" + asset("LICENSE-mesh.txt") + "\n" + asset("MIKO_ASSET_TERMS.md"))
	return []byte(strings.NewReplacer("/* APP */", js, "<!-- TERMS -->", "<pre hidden>"+terms+"</pre>").Replace(asset("viewer.html")))
}
func writeViewer(path string) error {
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0644)
	if err != nil {
		return err
	}
	_, err = f.Write(viewerHTML())
	closeErr := f.Close()
	if err != nil {
		return err
	}
	return closeErr
}
