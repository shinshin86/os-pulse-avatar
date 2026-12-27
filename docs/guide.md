# Use and extend OS Pulse Avatar

[README](../README.md) · [日本語](guide.ja.md)

**You can watch system activity as it happens, save a reading to review on another machine, or feed live measurements into your own app.** To start the browser UI for the first time, follow the [quick start](../README.md#quick-start).

| Goal | Instructions |
| --- | --- |
| Monitor a Mac without keeping a window open | [Mac menu bar app](#mac-menu-bar-app) |
| Check the numbers without starting a server | [Command-line measurements](#command-line-measurements) |
| See another machine's readings | [Open a snapshot](#offline-viewer) or [share live readings](sharing.md) |
| Diagnose a missing avatar or stalled readings | [Troubleshooting](#troubleshooting) |
| Use the data in another app or add an avatar format | [Local API](#local-api) and [development](#development) |

## Mac menu bar app

Miko's icon changes expression with the load even when the panel is closed. Click it to see the avatar, CPU and memory usage, and network traffic. See the [build requirements and launch commands](../README.md#mac-menu-bar).

| Control | Result |
| --- | --- |
| 設定 (settings) | Adjust movement, event reactions and icon animation. |
| Open a `.mavatar` in settings | Choose a model up to 64 MiB. If loading fails, the previous model remains visible. The selection lasts until the app quits. |
| 一覧 (dashboard) | Open the [multi-device dashboard](sharing.md) in its own window. Closing it with ⌘W leaves monitoring active. |
| Power button | Quit the app and stop monitoring and sharing. You can also quit from the icon's right-click menu. |

Depending on which signals are available, Miko reacts to app launches, wake events, disk writes, incoming traffic, heat, low battery and power changes. A minute of low activity without input can make her sleepy.

The panel alone needs no HTTP server. Opening the dashboard starts a local UI server on `127.0.0.1:8715` or a free port if 8715 is busy. It runs until the app quits.

## Command-line measurements

Run either command from the folder containing the executable. On Windows, replace `./os-pulse-avatar` with `.\os-pulse-avatar.exe`. To build your own binary, see [Development](#development).

| Command | Output |
| --- | --- |
| `./os-pulse-avatar -check` | Two JSON lines, then the program exits. An increasing `timeMs` confirms a fresh sample. |
| `./os-pulse-avatar -stream` | A JSON line about every half second until you press Ctrl+C. |

Neither command opens the UI port. Read `cpu` and `memory` as fractions. For example, `0.65` means 65%. In Linux containers, [choose the measurement scope](muse.md#measure-usage-against-container-limits) that matches the resources you want to monitor.

## Offline viewer

**To review a reading on another computer, take both the HTML viewer and a recorded sample.** The HTML includes Miko and the renderer. On its own it plays a demo.

Choose unused filenames on the machine you want to measure. On macOS and Linux, run the following commands. You can also get the HTML by choosing **単体表示用のHTMLを保存** below the dashboard.

```sh
./os-pulse-avatar -export-html os-pulse-avatar.html
./os-pulse-avatar -check > sample.jsonl
```

In Windows PowerShell, save the sample as UTF-8.

```powershell
.\os-pulse-avatar.exe -export-html os-pulse-avatar.html
.\os-pulse-avatar.exe -check | Set-Content -Encoding utf8 sample.jsonl
```

Transfer both files privately and open the HTML in a WebGL 2 browser. Select **計測ファイルを開く** and choose `sample.jsonl`. The viewer accepts UTF-8 JSON Lines files up to 64 KiB.

| Mode | What the numbers mean |
| --- | --- |
| デモ (demo) | Simulated activity on a 16-second loop. |
| 記録 (recording) | The last reading and timestamp in the file. The numbers stay fixed while Miko moves. |
| 実測 (live) | A [host application supplies the data](muse.md#live-data). The HTML cannot sample the OS on its own. |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `missing LC_UUID load command` on macOS | Update Go to the latest stable release and rebuild the executable. |
| `local only` | On the machine running the server, reopen the URL printed at startup. Use the same host and port for the page and all requests. Avoid mixing `localhost` and `127.0.0.1`. |
| Port already in use | Run `./os-pulse-avatar -port 8718` and open [port 8718](http://127.0.0.1:8718/). |
| Numbers update but the avatar is missing | Check WebGL 2 support and restore Miko. For a Muse Space, see [Troubleshoot the embedded viewer](muse.md#troubleshoot-the-embedded-viewer). |
| No live readings | Run `./os-pulse-avatar -check` on the same machine. If you get two lines, check the browser address and selected mode. |
| Network stays at zero | If `networkUnavailable` is `true`, no network reading is available. Traffic outside a VM's visible interfaces may also go uncounted. |
| A remote machine stops updating | Use the [dashboard status table](sharing.md#identify-devices-and-diagnose-updates) to distinguish a sampling failure from a connection issue. |

## Local API

Use `/state` for a single reading and `/events` for continuous updates. [Start the browser version](../README.md#quick-start) and run these commands in another terminal on the same machine.

```sh
curl -sS http://127.0.0.1:8714/state
curl -N http://127.0.0.1:8714/events
```

The first command returns one JSON object. The second prints lines beginning with `data:` until you press Ctrl+C. All paths below use GET on the UI port. Other processes on the same computer can read these endpoints. Keep the port local.

| Path | Result |
| --- | --- |
| `/state` | Latest local sample as JSON, or HTTP 503 until a fresh sample is available |
| `/events` | Local Server-Sent Events (SSE), normally every 500 ms. A sampling error emits `fault`. |
| `/events?demo=1` | Simulated SSE for this connection |
| `/devices` | One SSE stream for the dashboard. Each entry has an ID, name, status, receipt time and optional frame. |
| `/offline` | Download the standalone HTML viewer |

### Interpret a sample

| Frame fields | Meaning |
| --- | --- |
| `version`, `timeMs`, `source`, `scope` | Version 1, Unix milliseconds, `host` or `demo`, and the live CPU/memory scope (`os` or `cgroup`) |
| `cpu`, `memory` | Fractions from 0 to 1. OS mode uses all cores and gopsutil's memory usage ratio. macOS memory pressure is a separate measure. |
| `bytesPerSec`, `receivedPerSec`, `sentPerSec`, `writtenPerSec` | Total traffic, incoming, outgoing and disk writes in bytes per second, where available. Ignore network totals when `networkUnavailable` is true. |
| `busy`, `fatigue`, `traffic`, `receiving`, `writing` | Smoothed activity and intensity values from 0 to 1 |
| `sleepy`, `lowBattery`, `hot`, `event` | Optional flags and reactions such as `rush`, `relief`, `launch`, `wake` and `power`. In `/devices`, use the session and event sequence together to avoid replaying an event. |

In the `devices` array returned by `/devices`, each entry has a `status` of `waiting`, `live`, `stale` or `fault`. Treat `frame` as current only when the status is `live`. The hub records receipt time in `last`. The sender records measurement time in `frame.timeMs`.

## Development

Use Go 1.23 or later in the source root. To build the executable used above, run `go build -trimpath -o os-pulse-avatar .` on macOS or Linux, or `go build -trimpath -o os-pulse-avatar.exe .` on Windows.

Go manages dependencies through `go.mod` and `go.sum`. Run `go mod download` to fetch modules ahead of a build. After changing dependencies, run `go mod tidy` and review the changes to both files.

### Add an avatar format

Go computes model-independent state in `pulse.go` and `activity.go` and serves it through `server.go`. Each card interpolates its pose in `web/motion.js`. The bundled format is Mesh Avatar. The app includes no Live2D or VRM SDK.

Visible dashboard cards share one unpacked copy of Miko. Each card has its own renderer and motion state. The last visible user of the bundled model releases it when the card leaves the viewport or switches models. Custom files load separately.

1. Follow `web/mesh-adapter.js` to implement a loader that takes a canvas and a model and returns an object with `draw(pose, dt)` and `destroy()`. Let the dashboard control when its cards draw.
2. Register the extension and loader in `web/avatar.js`. Formats with external files need extra loading logic.
3. Include required files in the embed list in `server.go` and in `macos/build.sh`. Keep model-specific conversions in the adapter.

### Verify changes

```sh
go test ./...
go vet ./...
# macOS
go test -tags menubar ./...
# Optional model lifecycle tests with Node.js 22.3+
node --experimental-test-module-mocks --test scripts/avatar-sharing.test.mjs
# Optional browser tests with Chrome installed (macOS or Linux)
npm install --prefix build/browser-tests --no-save playwright@1.62.0
NODE_PATH=build/browser-tests/node_modules node --test scripts/viewer-csp.test.cjs
```

### Check binary ZIPs and license notices

Use Go, Bash and zip to build Windows and Linux ZIPs for amd64 and arm64 in `build/packages`. On a Mac the script also builds a command-line ZIP for that Mac. The final check uses Python 3.

```sh
bash scripts/package.sh
# Apple Silicon Mac
bash macos/build.sh
python3 scripts/check-packages.py
```

On Linux, skip `bash macos/build.sh`. For each target, `scripts/notices.sh` collects license texts from the Go module cache into `THIRD_PARTY.txt`.

The check reads the module names and versions from each ZIP's executable and the Mac menu bar app, then verifies that the packages include the corresponding license texts. It also checks the project's MIT license, the Mesh Avatar and fflate licenses and Miko terms. GitHub Actions runs the same checks.

### Create a release

To preview the downloads, select **Actions → Release → Run workflow** on GitHub. Download the `release-assets` artifact from the run. Manual runs never publish a release.

To publish, push a tag in the form `v1.2.3` for the commit you want to release. Once the Linux and macOS jobs pass, the workflow publishes five command-line ZIPs, the Apple Silicon menu bar app, the static viewer and `SHA256SUMS` to GitHub Releases. Tags with suffixes such as `-rc.1` do not trigger publication.

To prepare the same files locally on an Apple Silicon Mac, complete the build and license checks above. With Node.js and npm installed, run these commands from the project root. The ZIPs and checksums go into `build/release/`.

```sh
npm install --prefix build/viewer-tools --no-save --ignore-scripts --no-audit --no-fund esbuild@0.28.2
NODE_PATH=build/viewer-tools/node_modules node scripts/bundle-viewer.cjs
python3 scripts/package-release.py
(cd build/release && shasum -a 256 -c SHA256SUMS)
```
