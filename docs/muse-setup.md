# Set up OS Pulse Avatar in Muse

[README](../README.md#set-up-in-muse) · [日本語](muse-setup.ja.md)

A setup request in Muse includes the Linux monitor and a **private Space** showing Miko with live measurements. Return the Space link, the measurement source and how to stop monitoring. Use the user's language.

## Install the monitor and viewer

Use a new private directory in the agent's Linux VM. Leave existing Spaces and installations intact. Use the [official release](https://github.com/shinshin86/os-pulse-avatar/releases/latest). The commands below require Bash, curl, awk, sha256sum and unzip. If a download or checksum fails, stop before running the binary. If downloads are unavailable, ask for the matching ZIPs and `SHA256SUMS`.

```sh
set -eu
umask 077
case "$(uname -s)/$(uname -m)" in
  Linux/x86_64) arch=amd64 ;;
  Linux/aarch64|Linux/arm64) arch=arm64 ;;
  *) echo "Unsupported VM" >&2; exit 1 ;;
esac
base=https://github.com/shinshin86/os-pulse-avatar/releases/latest/download
cli=os-pulse-avatar-linux-$arch.zip
viewer=os-pulse-avatar-viewer.zip
for file in SHA256SUMS "$cli" "$viewer"; do
  curl -fLsS --proto '=https' --proto-redir '=https' "$base/$file" -o "$file"
done
for file in "$cli" "$viewer"; do
  awk -v name="$file" '$2 == name {print $1 "  " name}' SHA256SUMS | sha256sum -c -
done
unzip -q "$cli" -d monitor
unzip -q "$viewer" -d viewer
chmod u+x monitor/os-pulse-avatar
./monitor/os-pulse-avatar -check
```

Check that both lines have `source: "host"` and increasing `timeMs` values. CPU and memory are fractions between 0 and 1. The default scope is the OS as seen from the VM.

## Connect live readings

1. Create an owner-only Space named **OS Pulse Avatar**. Use the Space's supported private data channel. Keep network permissions unchanged. No public ports, external relays, Tailscale, administrator access or startup registration are required.
2. First check whether a private Space server action can read the `-check` output from the agent's VM. If the check succeeds, start one instance of `./monitor/os-pulse-avatar -stream` on that VM. Keep the latest complete JSON line in memory and have the action return the parsed object. If the environments share private files, the producer can atomically replace one snapshot that the action reads. Keep the original sample time. Avoid accumulating a log.
3. If the Space cannot read VM measurements, use live counters from the **Space runtime** if available. Label the source on screen and in the reply. If this setup started a VM stream or a dedicated writer, stop only those processes and verify that they have exited. For Linux, use consecutive counter readings from `/proc/stat` and `/proc/net/dev` and memory from `/proc/meminfo`. Follow the [sample format](guide.md#interpret-a-sample) and derive motion from actual readings. If neither source is available, report the limitation. Never present demo data or a replay as live.
4. Embed the body of `viewer/index.html` and `viewer/viewer.css` directly in the Space. Keep the original Miko model, renderer and license notices. Define `window.readPulse` **before** loading `viewer/viewer.js` once. The function should call the private action and return the latest sample or a promise for it. Use the Space's asset bundler if required. Do not embed the VM's localhost page in an iframe.

## Open the Space

Check the saved Space, including after a reload. Look for **実測** (live), an advancing timestamp, changing readings and visible movement from Miko. Compare the time and CPU percentage with the source. The viewer shows **更新停止** if no fresh sample arrives for five seconds.

Share the link privately with the requester. Include brief instructions to stop and resume the data source. If the VM sleeps or a permission is missing, explain what stopped and what still works. See [live data and troubleshooting](muse.md#show-miko-in-a-muse-space).
