# Monitor a Linux VM on Muse or another host

[README](../README.md) · [日本語](muse.ja.md)

To ask Muse to set up a private Space, [copy the one-line request](../README.md#set-up-in-muse). The [setup guide](muse-setup.md) covers installation, live data and how to check the source.

**OS Pulse Avatar shows the CPU and memory usage of a Linux virtual machine alongside an animated avatar.** On Muse, you can watch the load change while your agent builds a project. By default, readings cover the OS as seen from the VM. They cannot show the load on a remote inference server or confirm that a task has finished.

| Goal | Where to start | What you see |
| --- | --- | --- |
| Find out which counters are available | [Check the VM](#check-the-vm) | Two real samples |
| Watch the VM while it works | [Open the browser inside the VM](#watch-the-vm-live) | Live readings about twice a second |
| Review a sample on your computer | [Transfer a snapshot](#open-a-snapshot-on-your-computer) | The last reading in the file |
| Monitor the VM alongside other machines | [Add it to a dashboard](#optional-sharing) | The latest report from the VM |
| Put Miko in a Muse Space | [Embed the viewer](#show-miko-in-a-muse-space) | A demo, a saved sample or live readings from a connected data source |

## Check the VM

Use `-check` to measure CPU and memory even if you have no browser in the VM. It runs without a server or sharing settings.

### Choose a Linux package

Run these commands **inside the VM** or ask Muse to run them there. The VM may use a different CPU architecture from your computer.

```sh
uname -s
uname -m
```

| OS and architecture | File to transfer |
| --- | --- |
| `Linux` and `x86_64` | `os-pulse-avatar-linux-amd64.zip` |
| `Linux` and `aarch64` or `arm64` | `os-pulse-avatar-linux-arm64.zip` |

Transfer only the matching [binary ZIP](../README.md#run-a-binary-zip) to the VM. You don't need to send any `.local` files.

### Read the results

Extract the ZIP into a new folder. From that folder, run the following commands.

```sh
chmod +x os-pulse-avatar
./os-pulse-avatar -check
```

`-check` takes two samples about half a second apart, prints one JSON object per line and exits. Each sample includes its timestamp in `timeMs`. The defaults on a Linux VM are `"os":"linux"`, `"source":"host"` and `"scope":"os"`.

- `cpu` and `memory` are fractions. A CPU reading of `0.25` means 25%.
- `bytesPerSec` covers visible interfaces. Other paths may carry traffic even if this value is zero. If `networkUnavailable` is `true`, the reading is unavailable.

<details>
<summary>Example request to send to Muse with the ZIP</summary>

> Check that the attached OS Pulse Avatar ZIP matches the Linux VM's architecture. Extract it into a new private folder. If execution is allowed, run `chmod +x os-pulse-avatar` and `./os-pulse-avatar -check` there. Report the exit code, both sample timestamps, OS, architecture, scope, CPU and memory percentages, and whether network counters were available. If a step fails, report the error without private paths or credentials. Do not start a server, enable sharing, change other permissions or install a background service.

</details>

### If the check fails

| Symptom | What to check |
| --- | --- |
| `Exec format error` | Match `uname -m` to the package architecture. |
| `Permission denied` | Check the executable bit and whether the environment allows uploaded programs to run. |
| Counter read error | Check which OS statistics the VM exposes. Avoid granting extra privileges for this check. |

### Measure usage against container limits

The default `-scope os` uses OS statistics visible to the process. In a container, that may include the host. To measure usage against the current group's CPU and memory limits, run a separate check.

```sh
./os-pulse-avatar -scope cgroup -check
```

This requires the standard cgroup v2 mount, readable `cpu.stat` and `memory.current`, and finite `cpu.max` and `memory.max`. CPU time is measured against the quota and memory against the limit. Parent limits are excluded. If available, `io.stat` supplies the write rate. Both scopes count visible network interfaces, so a VPN may cause double counting.

Include `-scope cgroup` each time you want to measure usage against these limits. If the limits are unavailable, omit the flag to see OS-wide usage.

## Watch the VM live

If you have a browser in the VM, start the server from the extracted folder.

```sh
./os-pulse-avatar
```

Open [the avatar](http://127.0.0.1:8714/) **in the VM's browser**. In **LIVE** mode, CPU and memory readings update about twice a second. Stop the server with Ctrl+C.

If Miko is missing, leave the server running and use another shell in the VM to run `curl -sS http://127.0.0.1:8714/state` twice, a second apart. If `timeMs` advances, sampling works. Check WebGL 2 support in the browser.

## Open a snapshot on your computer

Your computer's `localhost` points to your computer. To review VM readings without exposing its UI port, create these two files in the VM. Choose unused filenames.

```sh
./os-pulse-avatar -check > sample.jsonl
./os-pulse-avatar -export-html os-pulse-avatar.html
```

1. Transfer both files privately. The recording includes timestamps, platform details and activity data.
2. Open the HTML in a WebGL 2 browser. The initial **デモ** view uses simulated values.
3. Select **計測ファイルを開く** and open `sample.jsonl`. **記録** shows the last reading and its timestamp. Miko keeps moving while the numbers stay fixed.

## Optional sharing

To watch the VM from your own [multi-device dashboard](sharing.md#connect-separate-machines), transfer only the sender file issued for that VM.

[Muse controls outgoing connections](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse). Even with the [Tailscale integration](https://tailscale.com/blog/meta-muse-ai-agent-tailscale), check that the VM can repeatedly reach the receiver. After about five seconds without a report, the card shows **更新停止** (updates stopped). It shows the latest readings when reports resume. A stale card alone cannot tell you whether the VM is asleep, disconnected or no longer running the program.

## Show Miko in a Muse Space

Embed the viewer in a Space to display CPU usage, memory usage and network traffic alongside Miko.

| Mode | What you need | What the viewer shows |
| --- | --- | --- |
| デモ (demo) | The viewer alone | Simulated activity alternating between idle and busy on a 16-second loop. |
| 記録 (recording) | The viewer and a [sample file](#open-a-snapshot-on-your-computer) | The last reading in the file and its timestamp. |
| 実測 (live) | The viewer and a [function that returns the latest sample](#live-data) | New readings as they arrive. |

**To monitor your agent's VM, you need to pass samples from that VM to the Space.** OS Pulse Avatar does not send them automatically. If a Space server action reads Linux statistics from `/proc`, those readings describe the load visible to the Space's execution environment.

### Embed the viewer

1. [Export the standalone HTML](#open-a-snapshot-on-your-computer) or download `os-pulse-avatar-viewer.zip` from [GitHub Releases](https://github.com/shinshin86/os-pulse-avatar/releases). The demo needs no sample file.
2. Ask Muse to create a private Space and embed the viewer directly in the page. The local OS Pulse Avatar web UI blocks iframe embedding.
3. The Space opens in demo mode by default. To view a recording, select **計測ファイルを開く** (open sample file) and choose `sample.jsonl`. For live readings, define [`window.readPulse()`](#live-data) before the viewer starts.

<details>
<summary>Example request to embed the viewer in Muse</summary>

> Embed the attached OS Pulse Avatar viewer directly in a private Space that only I can access. For a ZIP, load the markup from `index.html` and the styles in `viewer.css`, then run `viewer.js` once. It includes the model and renderer. For a standalone HTML file, extract the embedded modules, replace `data:` URLs and dynamic imports with static imports, and bundle them with the Space's build tools. Keep the model and renderer intact and scope the CSS to the viewer. Do not publish the Space or change its security settings.

</details>

### Troubleshoot the embedded viewer

| Symptom | What to do |
| --- | --- |
| Stuck on 準備中 (preparing) | If the Space restricts inline scripts or `data:` URLs, embed the JavaScript and CSS from the viewer ZIP directly in the page. |
| `TypeError: Failed to fetch` | Older exports can fail when reading JSON from Blob URLs. Generate a new HTML file with a binary that includes the [fix in mesh-avatar 0.11.1](https://github.com/shinshin86/mesh-avatar-studio/issues/121). |
| Miko appears in the preview but is missing in the Space | Open the standalone HTML directly in a browser on the same device and check WebGL 2 support. Review how the page loads scripts and keep the Space's security settings intact. |

<details>
<summary>Build the viewer from source and check rendering requirements</summary>

With Node.js and npm on macOS or Linux, run these commands from the source root. They produce `index.html`, `viewer.css` and `viewer.js` in `build/viewer/`.

```sh
npm install --prefix build/browser-tests --no-save esbuild@0.28.2 playwright@1.62.0
NODE_PATH=build/browser-tests/node_modules node scripts/bundle-viewer.cjs
```

The standalone HTML uses `connect-src 'none'` and decodes the model in memory. With WebGL 2 and `createImageBitmap` it can also render under `img-src 'none'`. The fallback loads images from `data:` URLs.

</details>

## Live data

To display live readings in a Space or your own app, define `window.readPulse()` on the host page before the viewer starts. Return the latest [sample object](guide.md#interpret-a-sample) or a promise that resolves to it.

To monitor a VM, run this command inside the VM. It prints a JSON line about every half second without opening the UI port. Press Ctrl+C to stop.

```sh
./os-pulse-avatar -stream
```

1. Keep one process running to preserve fatigue and event history.
2. Parse each JSON line in your integration and make the latest object available to `window.readPulse()`. For a Space, provide a way to transfer the data from the VM using a channel available to both environments.

The viewer calls the function roughly once a second. It displays **実測** (live) when a new `timeMs` arrives and **更新停止** (updates stopped) after five seconds without a newer sample.
