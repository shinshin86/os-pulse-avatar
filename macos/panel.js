import { accepted, createAvatar, standard } from "./avatar.js";
import { pose, advance, react } from "./motion.js";

const $ = id => document.getElementById(id);
const send = action => window.webkit.messageHandlers.menu.postMessage(action);
const avatar = createAvatar(document.querySelector("canvas"), $("error"), { manual: true });
const options = $("options");
function showOptions(open) {
  options.hidden = !open;
  $("settings").setAttribute("aria-expanded", open);
}
$("settings").onclick = () => showOptions(options.hidden);
$("dashboard").onclick = () => send("dashboard");
$("quit").onclick = () => send("quit");
$("choose").onclick = () => send("choose");
$("miko").onclick = () => load(standard);
for (const id of ["gentle", "reactions", "icon"])
  $(id).onchange = () => send(id);
document.addEventListener("keydown", e => {
  if (e.key === "Escape") options.hidden ? send("close") : showOptions(false);
});
document.querySelector("main").onclick = e => {
  if (!options.contains(e.target)) showOptions(false);
};

async function load(source) {
  $("miko").disabled = $("choose").disabled = true;
  const ok = await avatar.select(source);
  if (ok) {
    $("miko").setAttribute("aria-pressed", source === standard);
    if (source === standard) send("standard");
    showOptions(false);
  }
  if (source.startsWith("./candidate.")) send(ok ? "accept" : "discard");
  $("miko").disabled = $("choose").disabled = false;
  return ok;
}
window.loadCandidate = ext => { load("./candidate." + ext); };
window.fileError = () => {
  $("error").textContent = "対応する形式で64 MB 以下のモデルを選んでください。";
};
window.configure = async (custom, gentle, reactions, icon) => {
  $("gentle").checked = gentle;
  $("reactions").checked = reactions;
  $("icon").checked = icon;
  if (!custom || !await load("./current." + custom)) await load(standard);
};

let frame, previousTime = 0;
function metric(id, value, unit, fraction) {
  const label = $(id);
  const suffix = document.createElement("small");
  suffix.textContent = unit;
  label.replaceChildren(value, suffix);
  label.nextElementSibling.firstElementChild.style.width = Math.min(100, fraction * 100) + "%";
}

window.pulse = (f, state) => {
  $("state").textContent = !f && state !== "計測できません" ? "計測中…" : state;
  if (frame?.source !== f?.source) pose.rush = pose.relief = 0;
  frame = f;
  if ($("reactions").checked) react(f?.event);
  // WebKit can suspend animation frames while opening a popover.
  if (document.hidden) draw(performance.now());
  for (const key of ["cpu", "memory"]) {
    metric(key, f ? Math.round(f[key] * 100) : "—", f ? "%" : "", f?.[key] ?? 0);
  }
  if (!f || f.networkUnavailable) {
    metric("network", "—", "", 0);
  } else {
    const bytes = f.bytesPerSec;
    const [scale, unit] = bytes < 1e6 ? [1e3, "KB"] : bytes < 1e9 ? [1e6, "MB"] : [1e9, "GB"];
    metric("network", (bytes / scale).toFixed(bytes / scale < 10 ? 1 : 0), unit, f.traffic);
  }
};
send("ready:" + accepted);

function draw(t) {
  const dt = Math.min(0.1, (t - previousTime) / 1000);
  if (dt <= 0) return;
  advance(frame, dt, $("gentle").checked ? 0.5 : 1);
  previousTime = t;
  avatar.draw(pose, dt);
}
function tick(t) {
  draw(t);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.addEventListener("pagehide", () => avatar.destroy());
