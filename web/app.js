import { pose, advance, react } from "./motion.js";
import { accepted, createAvatar, standard } from "./avatar.js";
const $ = (id) => document.getElementById(id);
const avatar = createAvatar(document.querySelector("canvas"), $("status"));
let stream, frame, last = 0, received = 0;

function clearMetrics(message) {
  frame = null;
  $("state").textContent = message;
  $("source").textContent = "更新待ち";
  $("source").dataset.mode = "waiting";
  $("rates").textContent = $("scope").textContent = "";
  document.querySelectorAll(".metrics b").forEach(el => el.textContent = "—");
  document.querySelectorAll(".metrics i").forEach(el => el.style.width = "0%");
}
function rate(bytes) {
  return bytes >= 1e6 ? (bytes / 1e6).toFixed(1) + " MB/s" : Math.round(bytes / 1e3) + " KB/s";
}
function start(demo) {
  stream?.close();
  clearMetrics("接続中…");
  pose.rush = pose.relief = 0;
  $("demo").setAttribute("aria-pressed", demo);
  $("host").setAttribute("aria-pressed", !demo);
  stream = new EventSource("/events" + (demo ? "?demo=1" : ""));
  stream.onmessage = (e) => {
    const f = JSON.parse(e.data);
    if (f.version !== 1) return;
    frame = f;
    $("source").textContent = demo ? "DEMO" : "LIVE";
    $("source").dataset.mode = demo ? "demo" : "live";
    $("scope").textContent = demo ? "模擬データ · 16秒周期"
      : f.scope === "cgroup" ? "CPU・メモリ · cgroup v2" : "CPU・メモリ · OS";
    $("rates").textContent = [
      f.receivedPerSec != null && "↓ " + rate(f.receivedPerSec),
      f.sentPerSec != null && "↑ " + rate(f.sentPerSec),
      f.writtenPerSec != null && "書込 " + rate(f.writtenPerSec),
    ].filter(Boolean).join("　");
    received = performance.now();
    react(f.event);
    const vals = [f.cpu, f.memory, f.traffic];
    document
      .querySelectorAll(".metrics i")
      .forEach(
        (el, i) => (el.style.width = Math.min(100, vals[i] * 100) + "%"),
      );
    document.querySelectorAll(".metrics b").forEach((el, i) => {
      if (i === 2 && f.networkUnavailable) {
        el.textContent = "取得不可";
        return;
      }
      const unit = document.createElement("small");
      unit.textContent = i < 2 ? "%" : "MB";
      el.replaceChildren(i < 2 ? Math.round(100 * vals[i]) : (f.bytesPerSec / 1e6).toFixed(2), unit);
    });
    $("state").textContent =
      pose.relief > 0.12
        ? "ふぅ、ひと休み"
        : f.busy > 0.62
          ? "せっせと作業中"
          : f.busy > 0.28
            ? "集中中"
            : "のんびり待機中";
  };
  stream.onerror = () => clearMetrics("再接続中…");
  stream.addEventListener("fault", () => clearMetrics("計測できません。ターミナルをご確認ください"));
}
setInterval(() => {
  if (frame && performance.now() - received > 3000) clearMetrics("更新停止");
}, 1000);
$("host").onclick = () => start(false);
$("demo").onclick = () => start(true);
start(new URLSearchParams(location.search).get("demo") === "1");

function tick(ms) {
  if (ms - last >= 32) {
    advance(frame, Math.min(0.1, (ms - last) / 1000));
    last = ms;
    avatar.draw(pose);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
async function swap(source = standard) {
  $("file").disabled = $("miko").disabled = true;
  if (await avatar.select(source)) {
    $("miko").setAttribute("aria-pressed", source === standard);
    $("model").textContent = source.name || "Mesh Avatar";
  }
  $("file").disabled = $("miko").disabled = false;
  $("file").value = "";
}
$("file").accept = accepted;
$("file").onchange = e => {
  if (e.target.files[0]) swap(e.target.files[0]);
};
$("miko").onclick = () => swap();
swap();
window.addEventListener("pagehide", e => {
  if (!e.persisted) { stream.close(); avatar.destroy(); }
});
