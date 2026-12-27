# Monitor multiple machines on one dashboard

[README](../README.md) · [日本語](sharing.ja.md)

**See which of your computers, servers and VMs are busy without opening a monitor on each one.** The machine where you view the dashboard is the **hub**. Each **sender** reports its own readings and can display its own avatar or run without a GUI.

- [Try two cards on one computer](#try-two-cards-on-one-computer) using two terminals and no network setup.
- [Connect separate machines](#connect-separate-machines) over a private HTTPS route to the hub.
- Review [what leaves a sender](#what-leaves-a-sender) before choosing which devices to share. Sharing is off by default.

Use the [binary for each machine's OS and CPU](../README.md#run-a-binary-zip). Run commands in the folder containing that executable. On Windows, replace `./os-pulse-avatar` with `.\os-pulse-avatar.exe`.

**The files created by `-setup` contain plaintext bearer tokens.** Use configurations you generated yourself, restrict access to the files and keep them out of source control, chat messages and public links.

## Try two cards on one computer

Run the hub and a sender on the same machine to check the connection and see what happens when updates stop. If OS Pulse Avatar is already using port 8714, stop it with Ctrl+C first.

**In terminal 1, start the hub.** The first command creates a new settings folder and refuses to overwrite an existing one. On subsequent runs, use only the second command.

```sh
./os-pulse-avatar -setup local-test -hub http://127.0.0.1:8716 -devices "Test device"
./os-pulse-avatar -config local-test/hub.local
```

**In terminal 2, start the sender.** Port 8717 gives it a separate web UI on the same computer.

```sh
./os-pulse-avatar -port 8717 -config local-test/sender-01.local
```

Open the [hub dashboard](http://127.0.0.1:8714/dashboard.html). Look for **この端末** (this computer), **Test device** and **2 / 2 台が更新中** (both updating). Both cards measure the same computer. You can also open the [sender's own view](http://127.0.0.1:8717/).

Press Ctrl+C in terminal 2. After about five seconds its card should show **更新停止** (updates stopped). Run the sender command again to resume updates. Stop both processes when you finish.

## Connect separate machines

This example adds a Mac mini and a VM. A hub accepts up to 32 remote devices.

### Set up a private route to the receiver

Use a private HTTPS endpoint such as [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve). Forward requests only to the receiver and [restrict access](https://tailscale.com/docs/reference/syntax/grants) to your senders. The app does not configure your VPN or proxy.

| Service | Default address on the hub | Access |
| --- | --- | --- |
| Receiver | `127.0.0.1:8716` | Forward private HTTPS requests here. |
| Browser UI and API | `127.0.0.1:8714` | Open on the hub only. Do not forward. |
| Mac app dashboard | Usually `127.0.0.1:8715` | Open via **一覧** in the app. Do not forward. |

### Create the settings on the hub

Replace `https://hub.example` with your private HTTPS origin, without a path. Plain HTTP is accepted only for local tests at `127.0.0.1` with an explicit port. To change the receiver port, add `-receive-port` and the port number to the first command and update the forwarding destination.

```sh
./os-pulse-avatar -setup private-settings -hub https://hub.example -devices "Mac mini,VM"
./os-pulse-avatar -config private-settings/hub.local
```

The hub dashboard should show **受信有効** (receiver enabled). Cards awaiting their first report show **受信待ち**. On subsequent runs, use only the second command.

### Give each sender its own file

The files in `private-settings` follow the order in `-devices`. Keep `hub.local` on the hub. Transfer only the matching sender file to each device over a trusted channel and place it next to the executable.

**On the Mac mini, with its own web UI**

```sh
./os-pulse-avatar -config sender-01.local
```

**On the VM, without a UI listener**

```sh
./os-pulse-avatar -headless -config sender-02.local
```

Open the [dashboard on the hub](http://127.0.0.1:8714/dashboard.html). Readings for all three machines and **3 / 3 台が更新中** confirm that the hub and both senders are updating.

### Use the Mac menu bar app

Once the files exist, the menu bar app can take the place of a process started with `-config`. Stop any process using the same receiver port. Right-click the icon, choose **共有設定を読み込む…** (load sharing settings) and select `hub.local` on the hub or the sender's own file on a sender. Check the receiver port or destination before starting.

## Identify devices and diagnose updates

Open **表示設定** at the top right of a card. Choose a name, background, display order and avatar, then click **適用** (apply). Lower numbers appear first. A custom model is saved only if you select **モデルファイルをこのブラウザに保存**. Settings are separate for each browser, host and port, including the Mac app's web view.

| Status | Meaning and next step |
| --- | --- |
| 受信待ち | No report has arrived. Check that the sender is running with the right file and destination. |
| 更新停止 | No report has arrived for five seconds. The card clears the numbers and shows the last receipt time. Check the sender process and route. |
| 計測できません | Sampling failed. Run `./os-pulse-avatar -check` on that machine. |
| 送信拒否 (`denied`) | The hub or proxy rejected the report. Check the sender file and access rules. |
| 再送待ち (`error`) | Delivery failed. Check the HTTPS destination and receiver port. |

## Stop sharing

Press Ctrl+C to stop a command-line process. Restart without `-config` to keep monitoring locally. In the Mac app, choose **共有を停止** (stop sharing). Relaunching starts with sharing off. Each sender's local display can keep running while the hub is offline.

To revoke one device, remove its entry from `devices` in `hub.local` and restart the hub or reload its configuration. To remove the last device, stop sharing.

## What leaves a sender

About once a second, each sender posts to `/v1/pulse`. The hub identifies the device by its write-only token and keeps its latest sample in memory. It cannot run remote commands.

- **Each report includes** the sample time and scope, CPU and memory usage, network and available write rates, avatar states and events, a session ID and sequence numbers. States can reveal inactivity, low battery or thermal pressure.
- **Reports exclude** models, screen images, app names, input content, working filenames, network destinations and payloads, exact battery percentages and idle durations.
