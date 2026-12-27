import { createAvatar, accepted } from "./avatar.js";
import { createMotion } from "./motion.js";

const $ = (s, root = document) => root.querySelector(s);
const cards = new Map();
const themes = [
  ["#ffe7cb","#f6b9ac","#f4b69da8"],
  ["#ece8ff","#bfc8ff","#c3b9fa"],
  ["#e0f6f6","#a1ded3","#aee5dd"],
  ["#e2f2ff","#a9cff5","#b3d8ff"],
];

// Only an explicit opt-in writes the model. Preferences contain no model bytes.
async function modelStore(id, action, file) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("pulse-avatars", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("models");
    req.onsuccess = () => resolve(req.result);
    req.onerror = req.onblocked = reject;
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("models", action === "get" ? "readonly" : "readwrite");
      const store = tx.objectStore("models");
      const req = action === "put" ? store.put(file, id) : store[action](id);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = reject;
    });
  } finally { db.close(); }
}

function styleCard(c) {
  const { name, color, order } = c.prefs;
  const label = name || c.device.name;
  $("h2", c.el).textContent = label;
  $("h2", c.el).title = label;
  c.el.style.order = order;
  const theme = themes[color] || themes[0];
  ["--start","--end","--ring"].forEach((key, i) => c.el.style.setProperty(key, theme[i]));
}

const visible = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const c = cards.get(entry.target.dataset.id);
    if (!c || c.el !== entry.target) continue;
    c.visible = entry.isIntersecting;
    if (c.visible) {
      c.dirty = true;
      if (!c.avatar) loadCard(c);
    } else if (c.avatar && c !== editing) {
      c.avatar.destroy();
      c.avatar = null;
    }
  }
});

async function loadCard(c) {
  const avatar = createAvatar($("canvas", c.el), $("output", c.el), {
    manual: true, shareStandard: true,
  });
  c.avatar = avatar;
  const button = $("button", c.el);
  button.disabled = true;
  if (c.prefs.saved && !c.file) {
    try { c.file = await modelStore(c.device.id, "get"); } catch {}
  }
  let loaded = await avatar.select(c.file);
  if (!loaded && c.file && c.avatar === avatar) {
    c.file = null;
    loaded = await avatar.select();
  }
  if (c.avatar === avatar) {
    if (loaded && c.prefs.saved && !c.file) $("output", c.el).textContent = "保存したモデルを読み込めませんでした";
    button.disabled = false;
    c.dirty = true;
  }
}

function createCard(device, index) {
  const el = $("template").content.firstElementChild.cloneNode(true);
  const key = "pulse.display." + device.id;
  let prefs = { order:index + 1, color:index % themes.length };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(key))); } catch {}
  const c = { el, device, key, prefs, motion:createMotion(), lastDraw:0 };
  cards.set(device.id, c);
  el.dataset.id = device.id;
  el.classList.toggle("local", device.id === "local");
  $("button", el).onclick = () => edit(c);
  styleCard(c);
  $("section").append(el);
  visible.observe(el);
  return c;
}

function label(f, d) {
  if (f) {
    if (f.hot) return "熱がこもっています";
    if (f.lowBattery) return "バッテリー残量わずか";
    if (f.busy > .6) return "せっせと作業中";
    if (f.sleepy) return "うとうと…";
    if (f.fatigue > .65) return "ひと休み中";
    return f.busy > .26 ? "集中中" : "のんびり待機中";
  }
  if (d.status === "fault") return "計測できません";
  if (!d.last) return "受信待ち";
  return "更新停止 · 最終受信 " + new Date(d.last).toLocaleTimeString("ja-JP");
}

function update(d, index) {
  const c = cards.get(d.id) || createCard(d, index);
  const renamed = c.device.name !== d.name;
  c.device = d;
  if (renamed) styleCard(c);
  const { el } = c, f = d.frame;
  const event = d.session + "/" + d.eventSeq;
  if (f?.event && event !== c.lastEvent) {
    if (c.visible && !document.hidden) c.motion.react(f.event);
    c.lastEvent = event;
  }
  el.classList.toggle("stale", !f);
  el.style.setProperty("--lamp", f?.busy > .6 ? "#ffbc65" : "#85ebce");
  $("strong", el).textContent = label(f, d);
  $("small", el).textContent = (d.id === "local" ? "ローカル" : "リモート") + (f?.scope === "cgroup" ? " · cgroup" : "");
  el.querySelectorAll("aside div").forEach((v,i) => {
    const ok = f && !(i === 2 && f.networkUnavailable);
    const n = ok ? [f.cpu,f.memory,f.traffic][i] : 0;
    const value = $("b", v);
    value.textContent = !ok ? "—" : i < 2 ? Math.round(n * 100) : (f.bytesPerSec / 1e6).toFixed(2);
    if (ok) value.appendChild(document.createElement("small")).textContent = i < 2 ? "%" : "MB";
    $("i", v).style.width = (n * 100) + "%";
  });
}

let lastMessage = Date.now();
const stream = new EventSource("./devices");
stream.onmessage = e => {
  const { devices, sending, receiving } = JSON.parse(e.data);
  lastMessage = Date.now();
  for (const [id, c] of cards) {
    if (devices.some(d => d.id === id)) continue;
    if (editing === c) settings.close();
    visible.unobserve(c.el);
    c.avatar?.destroy();
    cards.delete(id);
    c.el.remove();
  }
  devices.forEach(update);
  $("#count").textContent = devices.filter(d => d.frame).length + " / " + devices.length + " 台が更新中";
  const send = {waiting:"送信待ち",sent:"送信中",error:"再送待ち",denied:"送信拒否 · 設定を確認してください"};
  $("#role").textContent = [receiving && "受信有効",send[sending]].filter(Boolean).join(" · ") || "共有オフ";
};
function disconnected() {
  $("#count").textContent = "接続を再試行中";
  $("#role").textContent = "サーバーに接続できません";
  for (const c of cards.values()) update({...c.device, frame:null, status:"stale"});
}
stream.onerror = disconnected;
setInterval(() => { if (Date.now() - lastMessage > 5000) disconnected(); }, 1000);

function loop(now) {
  for (const c of cards.values()) {
    if (!c.visible || !c.avatar || (!c.device.frame && !c.dirty)) continue;
    const elapsed = now - c.lastDraw;
    if (elapsed < 1000 / (c.el.matches(":hover, :focus-within") ? 30 : 15) - 1) continue;
    c.lastDraw = now;
    c.dirty = false;
    const dt = Math.min(.1, elapsed / 1000);
    c.motion.advance(c.device.frame, dt);
    c.avatar.draw(c.motion.pose, dt);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

let editing;
const settings = $("#settings"), form = $("form");
$("#model").accept = accepted;
function edit(c) {
  editing = c;
  form.reset();
  $("#label").value = c.prefs.name || c.device.name;
  $("#color").selectedIndex = c.prefs.color;
  $("#order").value = c.prefs.order;
  $("#current").textContent = c.file?.name || "ミコ";
  $("#remember").checked = !!c.prefs.saved;
  $("#notice").textContent = "";
  settings.showModal();
}
$("#model").onchange = () => { $("#restore").checked = false; };
$("#restore").onchange = () => {
  if ($("#restore").checked) {
    $("#model").value = "";
    $("#remember").checked = false;
  }
};
$("#settings button").onclick = () => settings.close();
settings.onclose = () => {
  if (editing && !editing.visible) {
    editing.avatar?.destroy();
    editing.avatar = null;
  }
  editing = null;
  form.reset();
};
settings.oncancel = e => { if ($(".primary", form).disabled) e.preventDefault(); };
form.onsubmit = async e => {
  e.preventDefault();
  const c = editing, file = $("#model").files[0], reset = $("#restore").checked;
  const prefs = { name:$("#label").value.trim(), color:$("#color").selectedIndex, order:Number($("#order").value) };
  const remember = $("#remember").checked;
  const button = $(".primary", form);
  button.disabled = $("button", form).disabled = true;
  try {
    if (file || reset) {
      if (file?.size > 64 * 1024 * 1024) {
        $("#notice").textContent = "64 MiB 以下のモデルを選んでください。";
        return;
      }
      if (!await c.avatar.select(file)) {
        const output = $("output", c.el);
        $("#notice").textContent = output.textContent;
        if (c.avatar) output.textContent = "";
        return;
      }
      c.dirty = true;
      c.file = file;
    }
    prefs.saved = !!(remember && c.file);
    if (prefs.saved) await modelStore(c.device.id, "put", c.file);
    else if (c.prefs.saved) await modelStore(c.device.id, "delete");
    c.prefs = prefs;
    styleCard(c);
    localStorage.setItem(c.key, JSON.stringify(prefs));
    settings.close();
  } catch {
    $("#notice").textContent = "設定を保存できませんでした。ブラウザの保存許可と空き容量をご確認ください。";
  } finally { button.disabled = $("button", form).disabled = false; }
};
$("#help").onclick = () => $("#guide").showModal();
$("#guide button").onclick = () => $("#guide").close();
