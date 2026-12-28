# OS Pulse Avatar

English · [日本語](README.ja.md)

**OS Pulse Avatar is a system monitor that uses animated avatars to show how busy your PCs and virtual machines are.** You can build it for macOS (Apple Silicon), Windows and Linux.

Your avatar moves faster during a heavy build or video export and takes a breather when the load drops. A quick glance tells you how busy the machine is while you work on something else.

- **On your computer**, see CPU usage, memory usage and network traffic below the avatar. In the Mac menu bar app, the icon changes expression even with the panel closed.
- **Across multiple machines**, assign a different avatar to each PC or server and see which ones are busy on a single dashboard.
- **In Meta Muse**, see Miko react to live CPU, memory and network readings in a private Space.

[Quick start](#quick-start) · [Choose a ZIP](#run-a-binary-zip) · [Mac menu bar](#mac-menu-bar) · [Multiple machines](#multiple-machines) · [Muse](#set-up-in-muse)

## Set up in Muse

Send this one line to [Muse](https://muse.ai/).

> Set up https://github.com/shinshin86/os-pulse-avatar

Muse follows the [setup guide](docs/muse-setup.md) to install the Linux monitor and show Miko with live readings in a **private Space**. Open the link Muse sends you. Look for **実測** (live), a changing timestamp and the measurement source. If **更新停止** (updates paused) appears at startup, allow a few seconds for the first reading to arrive.

If the Space can't read measurements from the agent's virtual machine (VM), it measures its own runtime. The load you see may then differ from the load on the agent's VM. See [VM and Space options](docs/muse.md) for details.

![Mac menu bar panel showing Miko reacting as simulated CPU usage rises from 3% to 88% and drops again](docs/demo.gif)

*Mac menu bar panel with simulated readings.*

The app runs locally by default. It needs no camera, microphone or account. Sharing is optional. The interface is in Japanese, with the button labels translated below.

## Quick start

Choose one way to start the browser version on the machine you want to monitor. For a persistent icon on macOS, go to the [menu bar app](#mac-menu-bar).

| Goal | Method | Requirements |
| --- | --- | --- |
| Run the app without building it | [Download a binary ZIP](#run-a-binary-zip) | A ZIP for your OS and CPU |
| Install the command without cloning the repository | [Install with Go](#install-with-go) | Go 1.23 or later |
| Read or modify the code | [Clone the repository](#run-from-source) | Git and Go 1.23 or later |

### Run a binary ZIP

You don't need Go or Node.js. Download the ZIP for your OS and CPU from [GitHub Releases](https://github.com/shinshin86/os-pulse-avatar/releases) and extract it. The `Source code (zip)` archive contains no executable.

| OS | CPU | Package |
| --- | --- | --- |
| macOS | Apple Silicon | `os-pulse-avatar-darwin-arm64.zip` |
| Linux | x86_64 | `os-pulse-avatar-linux-amd64.zip` |
| Linux | aarch64 / arm64 | `os-pulse-avatar-linux-arm64.zip` |
| Windows | x64 | `os-pulse-avatar-windows-amd64.zip` |
| Windows | ARM64 | `os-pulse-avatar-windows-arm64.zip` |

To check the download, compare the ZIP's SHA-256 hash with its entry in `SHA256SUMS` from the same release. If no matching ZIP is available, [install with Go](#install-with-go) or [run from source](#run-from-source).

**Mac users** may see a warning on first launch. Apple has not notarized the Mac builds, so macOS may block them. [Apple's guide to opening apps safely](https://support.apple.com/en-us/102445) explains what each warning means.

Open a terminal in the extracted folder and run the commands for your OS.

**macOS and Linux**

```sh
chmod +x os-pulse-avatar
./os-pulse-avatar
```

**Windows PowerShell**

```powershell
.\os-pulse-avatar.exe
```

Leave the terminal open while the app runs.

### Open the monitor

Open [127.0.0.1:8714](http://127.0.0.1:8714/) or [localhost:8714](http://localhost:8714/) on the same machine. **LIVE** means the readings come from your OS. The avatar needs a browser with WebGL 2.

| Button | Action |
| --- | --- |
| デモ / 実測 | Preview a 16-second load cycle, then return to live readings. This affects only the current view. |
| ＋ モデルを開く / ミコ | Load a trusted Mesh Avatar Studio `.mavatar` file or return to Miko, the included avatar. Reloading the page restores Miko. |
| デバイス一覧 / 単体表示 | Switch between the dashboard and the local avatar. |

Press **Ctrl+C** in the terminal to stop monitoring and any configured sharing. Closing the browser leaves the process running.

## Install with Go

With [Go](https://go.dev/doc/install) 1.23 or later, you can install the browser version without cloning the repository. On macOS, use the latest stable Go release.

```sh
go install github.com/shinshin86/os-pulse-avatar@latest
os-pulse-avatar
```

On subsequent runs, just type `os-pulse-avatar`. If your shell can't find the command, add the directory printed by `go env GOBIN` to your `PATH`. If the output is empty, use the `bin` subdirectory of the path printed by `go env GOPATH`.

Once the server starts, [open the monitor](#open-the-monitor).

## Run from source

Install [Go](https://go.dev/doc/install) 1.23 or later. To get the source, run these Git commands where you want to keep the project. If you already have the source, skip this step and open a terminal in the folder containing `go.mod`.

```sh
git clone https://github.com/shinshin86/os-pulse-avatar.git
cd os-pulse-avatar
```

Start the browser version with this command.

```sh
go run .
```

On the first build, Go downloads missing modules using `go.mod` and verifies them against `go.sum`. The avatar and renderer are included in the source tree. When the terminal shows the URL, [open the monitor](#open-the-monitor).

## Mac menu bar

Click Miko's icon for live readings, **設定** for model and motion settings, or **一覧** for a dedicated dashboard window.

On Apple Silicon with macOS 13 or later, download `os-pulse-avatar-menubar-darwin-arm64.zip` from [GitHub Releases](https://github.com/shinshin86/os-pulse-avatar/releases). Extract it, move `OS Pulse Avatar.app` to Applications and open it there.

**macOS may display a warning on first launch.** The app uses an ad hoc signature and is not notarized by Apple. If macOS blocks the app, see [Apple's guide to opening apps safely](https://support.apple.com/en-us/102445).

To build locally, install Go and Xcode Command Line Tools, [clone the repository](#run-from-source) and run these commands in the folder containing `go.mod`.

```sh
bash macos/build.sh
open "build/OS Pulse Avatar.app"
```

See [menu bar controls and behavior](docs/guide.md#mac-menu-bar-app).

## Multiple machines

Give each machine a different avatar, name and background so you can tell them apart at a glance. Open the [dashboard](http://127.0.0.1:8714/dashboard.html) on the machine where you want to see them together.

![Dashboard with three avatars and separate CPU, memory and network readings](docs/dashboard.png)

The dashboard starts with one card for the local machine. To add devices, create sharing settings on the dashboard machine and give each sender its own file. A server can send readings without running a GUI.

[Try two cards locally](docs/sharing.md#try-two-cards-on-one-computer) · [Connect separate machines](docs/sharing.md#connect-separate-machines) · [What gets shared](docs/sharing.md#what-leaves-a-sender)

## Guides

| I want to… | Guide |
| --- | --- |
| See how busy a VM is while my agent works | [Linux VMs and Muse](docs/muse.md) |
| Check CPU and memory from a terminal | [Command-line measurements](docs/guide.md#command-line-measurements) |
| Save a reading and view it on another computer | [Offline viewer](docs/guide.md#offline-viewer) |
| Fix a missing avatar or a connection error | [Troubleshooting](docs/guide.md#troubleshooting) |
| Use live readings in my own app | [Local API and event stream](docs/guide.md#local-api) |
| Add an avatar format or build a release | [Development and testing](docs/guide.md#development) |

## Credits and asset terms

The OS Pulse Avatar code is available under the [MIT License](LICENSE). Miko and third-party components have their own terms.

Miko is the official character of AITuber OnAir. © Yuki Shindo (AITuber OnAir). The model is included as part of the app. Do not redistribute the assets on their own. See the [Japanese character guidelines](https://miko.aituberonair.com/#terms) and the summary in `MIKO_ASSET_TERMS.md` (under `web/` in the source tree).

The [Mesh Avatar Studio](https://github.com/shinshin86/mesh-avatar-studio) runtime license is in `web/LICENSE-mesh.txt`. The header of `web/mesh.js` contains the fflate license.

The [packaging scripts](docs/guide.md#development) collect notices for Go, the modules used by each target, Mesh Avatar and fflate in `THIRD_PARTY.txt`. The command-line ZIPs include this file and `MIKO_ASSET_TERMS.md` next to the executable. The Mac menu bar app includes both in `Contents/Resources/`.
