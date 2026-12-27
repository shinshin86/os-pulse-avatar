import { mesh, modelLoadMessage } from "./mesh-adapter.js";
import { pose, advance, react } from "./motion.js";

const $ = (sel) => document.querySelector(sel);
const mode = $("#mode");
const model = "__MODEL__";
let frame,
  last = 0,
  renderer,
  started = performance.now(),
  lastDemo = -1,
  lastUpdate = 0;
const read = window.readPulse; // Optional function provided by the embedding application.
let source = typeof read === "function" ? "bridge" : "demo";
const ratio = (x) => Number.isFinite(x) && x >= 0 && x <= 1;
function valid(f) {
  return (
    f?.version === 1 &&
    f.source === "host" &&
    Number.isSafeInteger(f.timeMs) &&
    f.timeMs > 0 &&
    f.timeMs < 8.64e15 &&
    [f.cpu, f.memory, f.busy, f.fatigue, f.traffic].every(ratio) &&
    Number.isFinite(f.bytesPerSec) &&
    f.bytesPerSec >= 0 &&
    (!("writing" in f) || ratio(f.writing)) &&
    (!("receiving" in f) || ratio(f.receiving))
  );
}
function display(f) {
  frame = f;
  document.body.classList.toggle("stale", !f);
  mode.dataset.kind = !f ? "stale" : source === "bridge" ? "live" : source;
  mode.textContent = !f
    ? "更新停止"
    : source === "bridge"
    ? "実測"
    : source === "file"
    ? "記録"
    : "デモ";
  $("#demo").setAttribute("aria-pressed", source === "demo");
  if (f) {
    if (["rush", "relief", "launch", "power", "wake"].includes(f.event))
      react(f.event);
    $("#scope").textContent =
      source === "demo"
        ? "模擬データ"
        : (["darwin", "windows", "linux"].includes(f.os)
            ? { darwin: "macOS", windows: "Windows", linux: "Linux" }[f.os]
            : "計測値") + (f.scope === "cgroup" ? " · cgroup v2" : " · OS");
    $("time").textContent =
      source === "demo"
        ? "16秒で一周"
        : new Date(f.timeMs).toLocaleString("ja-JP", { hour12: false });
  }
  $("#mood").textContent = !f
    ? "新しい計測値を待っています"
    : f.sleepy
    ? "うとうと…"
    : f.event === "relief"
    ? "ひと休み"
    : f.fatigue > 0.65
    ? "ちょっとお疲れ"
    : f.busy > 0.62
    ? "せっせと作業中"
    : f.busy > 0.28
    ? "集中中"
    : "のんびり待機中";
  const net = f?.bytesPerSec,
    scale = net >= 1e9 ? 1e9 : net >= 1e6 ? 1e6 : 1e3;
  document.querySelectorAll("section div").forEach((el, i) => {
    const value = el.querySelector("b");
    value.textContent = "—";
    el.querySelector("em").style.width = "0%";
    if (!f || (i === 2 && f.networkUnavailable)) return;
    const r = [f.cpu, f.memory, f.traffic][i];
    const suffix = document.createElement("small");
    suffix.textContent =
      i < 2 ? "%" : scale === 1e9 ? "GB" : scale === 1e6 ? "MB" : "KB";
    value.replaceChildren(
      i < 2
        ? String(Math.round(r * 100))
        : (net / scale).toFixed(net / scale < 10 ? 1 : 0),
      suffix
    );
    el.querySelector("em").style.width = r * 100 + "%";
  });
}
function cycle() {
  const step = Math.floor((performance.now() - started) / 500) % 32;
  if (lastDemo === step) return;
  lastDemo = step;
  const busy = step >= 6 && step < 22;
  display({
    cpu: busy ? 0.87 : 0.08,
    memory: busy ? 0.79 : 0.36,
    busy: busy ? 0.91 : 0.09,
    traffic: busy ? 0.85 : 0.1,
    bytesPerSec: busy ? 4300000 : 22000,
    fatigue: busy ? step / 38 : 0.1,
    event: step === 6 ? "rush" : step === 22 ? "relief" : null,
  });
}
$("#demo").onclick = () => {
  $("#note").textContent =
    "計測ファイルはこの画面だけで読み込みます。";
  source = "demo";
  started = performance.now();
  lastDemo = -1;
  pose.rush = pose.relief = 0;
  $("#error").textContent = "";
  cycle();
};
$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 65536) throw Error();
    const raw = await file.text();
    const lines = raw
      .trim()
      .split(/\r?\n/)
      .filter((s) => s.trim());
    const f = JSON.parse(lines.at(-1));
    if (!valid(f)) throw Error();
    source = "file";
    pose.rush = pose.relief = 0;
    $("#error").textContent = "";
    display(f);
    $("#note").textContent = "ファイルの最終観測値です。自動更新はありません。";
  } catch {
    $("#error").textContent =
      "読み込めません。-check の出力を保存したファイルを選んでください。";
  } finally {
    e.target.value = "";
  }
};
async function poll() {
  try {
    const f = await read();
    if (valid(f) && f.timeMs > lastUpdate) {
      lastUpdate = f.timeMs;
      last = performance.now();
      display(f);
    }
  } catch {}
  setTimeout(poll, 1000);
}
if (source === "bridge") {
  $("nav").hidden = true;
  display(null);
  $("#note").textContent = "連携先の計測値を表示しています。";
  poll();
}
setInterval(() => {
  if (source === "demo") cycle();
  if (source === "bridge" && frame && performance.now() - last > 5000)
    display(null);
}, 150);
let prev = 0;
function tick(t) {
  if (frame && t - prev > 31) {
    advance(frame, Math.min(0.1, (t - prev) / 1000));
    prev = t;
    renderer.draw(pose);
  }
  requestAnimationFrame(tick);
}
(async () => {
  if (source === "demo") cycle();
  // A failed fetch alone does not identify the host's security policy.
  // Browsers can dispatch the violation after the load promise rejects.
  let blocked;
  function onViolation(event) {
    if (event.disposition !== "enforce") return;
    const scheme = /^(blob|data)(:|$)/.exec(event.blockedURI)?.[1];
    if (!scheme) return;
    if (!["connect-src", "img-src"].includes(event.effectiveDirective)) return;
    blocked = { directive: event.effectiveDirective, scheme };
    if (!$("figcaption").hidden) showRestriction();
  }
  function showRestriction() {
    const asset = blocked.directive === "img-src" ? "画像" : "データ";
    $("#reason").textContent = `モデルの${asset}がブロックされました。\nHTMLをブラウザで直接開いてください。`;
    $("#diagnostic").textContent = `CSP · ${blocked.directive} · ${blocked.scheme}:`;
  }
  document.addEventListener("securitypolicyviolation", onViolation);
  try {
    renderer = await mesh(
      $("canvas"),
      Uint8Array.from(atob(model), (c) => c.charCodeAt(0))
    );
    requestAnimationFrame(tick);
  } catch (error) {
    $("#mood").hidden = true;
    $("canvas").hidden = true;
    if (blocked) showRestriction();
    else $("#reason").textContent = modelLoadMessage(error);
    $("figcaption").hidden = false;
  } finally {
    setTimeout(() => document.removeEventListener("securitypolicyviolation", onViolation), 0);
  }
})();
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) renderer?.destroy();
});
