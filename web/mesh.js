/*! fflate
MIT License

Copyright (c) 2026 Arjun Barrett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function ot(e, t) {
  const n = [0];
  for (let a = 1; a < e.length; a++) n.push(n.at(-1) + Math.hypot(e[a][0] - e[a - 1][0], e[a][1] - e[a - 1][1]));
  const o = Math.max(0, Math.min(1, t)) * n.at(-1);
  let r = 1;
  for (; r < e.length - 1 && n[r] < o; ) r++;
  const s = (o - n[r - 1]) / Math.max(1e-9, n[r] - n[r - 1]);
  return e[r - 1].map((a, h) => a + (e[r][h] - a) * s);
}
const en = (e) => e.slice(1).reduce((t, n, o) => t + Math.hypot(n[0] - e[o][0], n[1] - e[o][1]), 0);
function Ao(e, t) {
  let n = 0;
  const o = en(e), r = [];
  for (let a = 1; a < e.length; a++) {
    const h = e[a - 1], g = e[a], d = g[0] - h[0], u = g[1] - h[1], l = Math.hypot(d, u);
    for (let c = 1; c < t.length; c++) {
      const m = t[c - 1], f = t[c], p = f[0] - m[0], y = f[1] - m[1], b = d * y - u * p;
      if (Math.abs(b) < 1e-9) continue;
      const i = ((m[0] - h[0]) * y - (m[1] - h[1]) * p) / b, v = ((m[0] - h[0]) * u - (m[1] - h[1]) * d) / b;
      i >= -1e-8 && i <= 1 + 1e-8 && v >= -1e-8 && v <= 1 + 1e-8 && r.push((n + i * l) / o);
    }
    n += l;
  }
  const s = r.filter((a, h) => r.findIndex((g) => Math.abs(a - g) < 1e-7) === h);
  if (s.length !== 1) throw new RangeError("Each tier must cross every column exactly once");
  return s[0];
}
function Gn(e) {
  const t = !!(e.seams?.length || e.tiers?.length), n = e.seams?.length || (e.columns ?? 8), o = e.seams?.length ? e.seams : Array.from({ length: n }, (u, l) => [ot(e.waist, l / (n - 1)), ot(e.hem, l / (n - 1))]);
  if (t && o.some((u) => en(u) < 1)) throw new RangeError("Columns must have nonzero source length");
  const r = o.map((u) => [0, ...e.tiers?.length ? e.tiers.map((l) => Ao(u, l)) : [0.5], 1]);
  for (const u of r) if (u.some((l, c) => c > 0 && l - u[c - 1] < 1e-3)) throw new RangeError("Tier intersections must be ordered from waist to hem, with nonzero links");
  const s = r[0].length - 1, a = t ? Math.max(2, Math.ceil(((e.rows ?? 5) - 1) / s)) : 0, h = t ? s * a + 1 : e.rows ?? 5, g = new Float64Array(h * n * 2), d = [];
  for (let u = 0; u < n; u++) {
    d[u] = [];
    for (let l = 0; l < h; l++) {
      const c = t ? Math.min(s - 1, Math.floor(l / a)) : 0, m = t ? (l - c * a) / a : l / (h - 1), f = t ? r[u][c] + (r[u][c + 1] - r[u][c]) * m : m;
      d[u].push(f), g.set(ot(o[u], f), (l * n + u) * 2);
    }
  }
  if (t) for (let u = 0; u < h - 1; u++) for (let l = 0; l < n - 1; l++) {
    const c = (u * n + l) * 2, m = c + 2, f = c + n * 2, p = f + 2, y = (b, i, v) => (g[i] - g[b]) * (g[v + 1] - g[b + 1]) - (g[i + 1] - g[b + 1]) * (g[v] - g[b]);
    if (y(c, m, p) <= 1e-6 || y(c, p, f) <= 1e-6) throw new RangeError("Columns must be ordered left to right without crossing");
  }
  return { custom: t, cols: n, rows: h, rest: g, seams: o, joints: r, fractions: d, lengths: o.map(en), top: o.map((u) => u[0]) };
}
const me = (e, t, n) => {
  (typeof e != "number" || !Number.isFinite(e)) && n.push(`${t}: expected a finite number`);
}, Se = (e, t, n) => {
  me(e, t, n), typeof e == "number" && e <= 0 && n.push(`${t}: must be positive`);
}, Ze = (e, t, n) => {
  me(e, t, n), typeof e == "number" && e < 0 && n.push(`${t}: must be nonnegative`);
}, Eo = (e, t, n) => {
  Ze(e, t, n), typeof e == "number" && (!Number.isInteger(e) || e > 8) && n.push(`${t}: expected an integer from 0 to 8`);
}, Fe = (e, t, n) => {
  Se(e, t, n), typeof e == "number" && !Number.isInteger(e) && n.push(`${t}: expected an integer`);
}, mt = (e, t, n) => {
  me(e, t, n), typeof e == "number" && !Number.isInteger(e) && n.push(`${t}: expected an integer`);
}, Ot = (e, t, n) => {
  (typeof e != "string" || !e.trim()) && n.push(`${t}: expected a non-empty string`);
}, Le = (e, t = 0, n = 1 / 0) => (o, r, s) => {
  if (!Array.isArray(o)) {
    s.push(`${r}: expected an array`);
    return;
  }
  (o.length < t || o.length > n) && s.push(`${r}: expected ${t}..${n} items`), o.forEach((a, h) => e(a, `${r}[${h}]`, s));
}, ve = Le(me, 2, 2), ke = (e, t, n) => {
  ve(e, t, n), Array.isArray(e) && e.length === 2 && e[0] >= e[1] && n.push(`${t}: start must be less than end`);
}, de = (e, t = []) => (n, o, r) => {
  if (!n || typeof n != "object" || Array.isArray(n)) {
    r.push(`${o}: expected an object`);
    return;
  }
  const s = n;
  for (const [a, h] of Object.entries(e))
    s[a] === void 0 && t.includes(a) || h(s[a], `${o}.${a}`, r);
}, Mt = { cx: me, cy: me, rx: Se, ry: Se }, ze = de(Mt), at = Le(ve, 3), Pe = Le(ve, 2), it = (e, t, n) => {
  me(e, t, n), typeof e == "number" && (e < 0 || e > 1) && n.push(`${t}: must be between 0 and 1`);
}, So = (e) => de({
  version: (t, n, o) => {
    t !== 1 && o.push(`${n}: only version 1 is supported`);
  },
  image: de({ width: Fe, height: Fe }),
  head: de({
    ...Mt,
    shiftX: me,
    shiftY: me,
    pivotX: me,
    pivotY: me,
    maxRoll: me,
    weightBand: ke,
    turnBand: ke,
    weightOutline: at,
    weightFeather: Se
  }, ["weightOutline", "weightFeather"]),
  body: de({
    pivotX: me,
    pivotY: me,
    maxRoll: me,
    breathBand: ke,
    rollBand: ke,
    chest: ze,
    shoulders: Le(ze),
    hip: de({ shift: me, band: ke })
  }, ["hip"]),
  face: de({
    nose: ze,
    mouth: ze,
    eyeA: ze,
    eyeB: ze,
    earL: ze,
    earR: ze,
    brow: de({ ...Mt, band: ke }),
    jaw: de({ ...Mt, band: ke })
  }),
  buns: de({ bunL: ze, bunR: ze }, ["bunL", "bunR"]),
  eyes: Le(de({
    opening: at,
    roi: at,
    x0: me,
    x1: me,
    top: Le(me, 24, 24),
    bot: Le(me, 24, 24)
  }, e ? ["x0", "x1", "top", "bot"] : []), 2, 2),
  mouth: de({
    cx: me,
    cy: me,
    angle: me,
    halfLen: Se,
    bow: me,
    area: de({ ...Mt, angle: me })
  }),
  cheeks: Le(ve, 2, 2),
  strands: Le(de({ name: Ot, nodes: Pe, sigma: Se, k: Se, max: Se })),
  accessories: Le(de({
    name: Ot,
    pivot: ve,
    tip: ve,
    split: it,
    box: Le(mt, 4, 4),
    color: de({ redness: it, minRed: me })
  })),
  hand: de({
    outline: at,
    jaw: Pe,
    jawRange: ke,
    background: at,
    elbow: ve,
    wrist: ve,
    knuckle: ve,
    contact: ve,
    forearmShare: it,
    armBand: ke,
    wristBand: ke,
    handBand: ke,
    fingerXBand: ke,
    fingerYBand: ke,
    pinBand: ke
  }),
  cloth: Le(de({
    name: Ot,
    outline: at,
    waist: Pe,
    hem: Pe,
    columns: Fe,
    rows: Fe,
    stiffness: Se,
    damping: Se,
    max: Se,
    tierGain: Se,
    highModeDamping: Se,
    responseGain: Se,
    swing: Se,
    follow: it,
    cohesion: Eo,
    wind: Ze,
    behind: (t, n, o) => {
      typeof t != "boolean" && o.push(`${n}: expected a boolean`);
    },
    parent: Ot,
    scale: Se,
    seams: Le(Pe, 0, 64),
    tiers: Le(Pe, 0, 8)
  }, ["tierGain", "highModeDamping", "seams", "tiers", "responseGain", "columns", "rows", "stiffness", "damping", "max", "swing", "follow", "cohesion", "wind", "behind", "parent", "scale"])),
  legs: de({
    spine: it,
    bob: Ze,
    twist: Ze,
    pelvis: ve,
    shift: Ze,
    tilt: Ze,
    bend: Ze,
    band: ke,
    split: Pe,
    left: de({ hip: ve, knee: ve, ankle: ve }),
    right: de({ hip: ve, knee: ve, ankle: ve })
  }, ["spine", "bob", "twist"]),
  arms: de({
    swing: Ze,
    bend: Ze,
    inward: it,
    left: de({ shoulder: ve, elbow: ve, wrist: ve, split: Pe }),
    right: de({ shoulder: ve, elbow: ve, wrist: ve, split: Pe })
  }, ["swing", "bend", "inward"]),
  mesh: de({
    baseCell: Fe,
    fine: de({
      x0: mt,
      x1: mt,
      y0: mt,
      y1: mt,
      cell: Fe
    }),
    handCell: Fe,
    tasselCell: Fe,
    eyeBallCell: Fe,
    eyeCell: Fe,
    spriteCell: Fe,
    clothCell: Fe
  }, ["clothCell"]),
  view: de({ padTop: me, padSide: me, gazeCenter: ve, irisTravel: Se }, ["gazeCenter", "irisTravel"])
}, ["buns", "strands", "accessories", "hand", "cloth", "legs", "arms"]);
function qn(e, t = {}) {
  const n = [];
  if (So(t.draft ?? !1)(e, "rig", n), n.length) return n;
  const o = e;
  o.eyes.forEach((s, a) => {
    const h = ["x0", "x1", "top", "bot"];
    if (!(t.draft && h.every((g) => s[g] === void 0))) {
      if (h.some((g) => s[g] === void 0)) {
        n.push(`rig.eyes[${a}]: supply all x0/x1/top/bot fields or omit all in a draft`);
        return;
      }
      s.x0 >= s.x1 && n.push(`rig.eyes[${a}].x1: must exceed x0`), s.top.some((g, d) => g > s.bot[d]) && n.push(`rig.eyes[${a}].top: must not exceed bottom curve`);
    }
  }), (o.mesh.fine.x0 >= o.mesh.fine.x1 || o.mesh.fine.y0 >= o.mesh.fine.y1) && n.push("rig.mesh.fine: rectangle must have positive area"), (o.view.padTop <= -1 || o.view.padTop >= 1 || o.view.padSide <= -0.5) && n.push("rig.view: margins must leave a positive viewport");
  for (const [s, a] of (o.strands ?? []).entries())
    a.nodes.some((h, g) => g > 0 && h[0] === a.nodes[g - 1][0] && h[1] === a.nodes[g - 1][1]) && n.push(`rig.strands[${s}].nodes: consecutive nodes must differ`);
  for (const [s, a] of (o.accessories ?? []).entries())
    (a.box[0] < 0 || a.box[1] < 0 || a.box[2] > o.image.width || a.box[3] > o.image.height) && n.push(`rig.accessories[${s}].box: rectangle must stay inside the image`), (a.split <= 0 || a.split >= 1) && n.push(`rig.accessories[${s}].split: must be strictly between 0 and 1`), a.pivot.every((h, g) => h === a.tip[g]) && n.push(`rig.accessories[${s}].tip: must differ from pivot`), (a.box[0] >= a.box[2] || a.box[1] >= a.box[3]) && n.push(`rig.accessories[${s}].box: rectangle must have positive area`);
  const r = /* @__PURE__ */ new Set();
  if (o.legs) {
    (o.legs.twist ?? 0) > 15 && n.push("rig.legs.twist: must be between 0 and 15 degrees");
    const s = o.legs;
    for (const a of ["left", "right"]) {
      const h = s[a];
      s.band[0] < h.hip[1] && h.hip[1] < h.knee[1] && h.knee[1] < h.ankle[1] || n.push(`rig.legs.${a}: require band start < hip y < knee y < ankle y`);
    }
    s.split.some((a, h) => h > 0 && a[1] <= s.split[h - 1][1]) && n.push("rig.legs.split: y coordinates must increase");
  }
  if (o.arms) {
    (o.arms.swing ?? 4) > 10 && n.push("rig.arms.swing: must be between 0 and 10 degrees"), (o.arms.bend ?? 6) > 12 && n.push("rig.arms.bend: must be between 0 and 12 degrees");
    for (const s of ["left", "right"]) {
      const a = o.arms[s], h = `rig.arms.${s}`;
      a.shoulder[1] < a.elbow[1] && a.elbow[1] < a.wrist[1] || n.push(`${h}: require shoulder y < elbow y < wrist y`);
      for (const [g, d] of Object.entries({ shoulder: [a.shoulder], elbow: [a.elbow], wrist: [a.wrist], split: a.split }))
        d.some(([u, l]) => u < 0 || l < 0 || u >= o.image.width || l >= o.image.height) && n.push(`${h}.${g}: points must stay inside the image`);
      if (a.split.some((g, d) => d > 0 && g[1] <= a.split[d - 1][1]))
        n.push(`${h}.split: y coordinates must increase`);
      else {
        const g = (d) => {
          let u = 0;
          for (; u < a.split.length - 2 && d > a.split[u + 1][1]; ) u++;
          const l = a.split[u], c = a.split[u + 1], m = Math.max(0, Math.min(1, (d - l[1]) / (c[1] - l[1])));
          return l[0] + (c[0] - l[0]) * m;
        };
        [a.elbow, a.wrist].some(([d, u]) => s === "left" ? g(u) <= d : g(u) >= d) && n.push(`${h}.split: must lie on the body side of elbow and wrist`);
      }
    }
  }
  for (const [s, a] of (o.cloth ?? []).entries()) {
    if ((!/^[A-Za-z0-9_-]+$/.test(a.name) || r.has(a.name)) && n.push(`rig.cloth[${s}].name: must be a unique layer-safe name`), a.parent !== void 0 && !r.has(a.parent) && n.push(`rig.cloth[${s}].parent: must name an earlier cloth entry`), ((a.columns ?? 2) < 2 || (a.rows ?? 2) < 2) && n.push(`rig.cloth[${s}]: columns and rows must be at least 2`), a.seams?.length === 1 && n.push(`rig.cloth[${s}].seams: at least two columns required`), a.seams?.length || a.tiers?.length) {
      a.seams?.some((h) => h.some((g, d) => d > 0 && g[1] <= h[d - 1][1])) && n.push(`rig.cloth[${s}].seams: y must increase from waist to hem`);
      try {
        Gn(a);
      } catch (h) {
        n.push(`rig.cloth[${s}]: ${h instanceof Error ? h.message : String(h)}`);
      }
    }
    r.add(a.name);
  }
  return n;
}
function un(e) {
  const t = qn(e);
  if (t.length) throw new Error(`Invalid rig:
${t.join(`
`)}`);
  return structuredClone(e);
}
const Jn = /* @__PURE__ */ new WeakMap();
function Oo(e, t) {
  Jn.set(e, t);
}
function To(e) {
  return e && Jn.get(e);
}
const ko = (e, t, n) => {
  const o = Math.min(1, Math.max(0, (n - e) / (t - e)));
  return o * o * (3 - 2 * o);
}, Ro = 16;
function Kn(e) {
  const t = e?.weightOutline;
  if (!Array.isArray(t) || t.length < 3) return null;
  const n = Number.isFinite(e.weightFeather) && e.weightFeather > 0 ? e.weightFeather : Ro;
  function o(r, s) {
    let a = !1, h = 1 / 0;
    for (let g = 0, d = t.length - 1; g < t.length; d = g++) {
      const [u, l] = t[d], [c, m] = t[g];
      l > s != m > s && r < u + (s - l) * (c - u) / (m - l) && (a = !a);
      const f = c - u, p = m - l, y = Math.min(1, Math.max(0, ((r - u) * f + (s - l) * p) / (f * f + p * p || 1)));
      h = Math.min(h, Math.hypot(r - u - f * y, s - l - p * y));
    }
    return a ? 0 : h;
  }
  return (r, s) => 1 - ko(0, n, o(r, s));
}
const lt = (e, t, n) => Math.max(t, Math.min(n, e)), Be = (e, t, n) => {
  const o = lt((n - e) / (t - e), 0, 1);
  return o * o * (3 - 2 * o);
}, $t = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]), Tt = (e, t, n) => {
  const o = e[0] - t[0], r = e[1] - t[1], s = Math.cos(n), a = Math.sin(n);
  return [t[0] + o * s - r * a, t[1] + o * a + r * s];
};
function En(e, t, n, o) {
  const r = $t(e, t), s = $t(n, o), a = (t[0] - e[0]) / r, h = (t[1] - e[1]) / r, g = (o[0] - n[0]) / s, d = (o[1] - n[1]) / s, u = s / r, l = [
    g * u * a + d * h,
    g * u * h - d * a,
    d * u * a - g * h,
    d * u * h + g * a
  ];
  return [...l, n[0] - l[0] * e[0] - l[1] * e[1], n[1] - l[2] * e[0] - l[3] * e[1]];
}
const Sn = (e, t) => [t[0] * e[0] + t[1] * e[1] + t[4], t[2] * e[0] + t[3] * e[1] + t[5]], zt = Object.freeze({ spine: 0.7, bob: 2, twist: 0 });
function Lo(e, t, n = null) {
  if (!e) return null;
  const o = [e.left, e.right].map((Y, N) => {
    const L = $t(Y.hip, Y.knee), T = $t(Y.knee, Y.ankle), E = Math.min(L, T) * 0.05, O = Math.hypot(L, E), U = Math.hypot(T, E), B = Y.ankle[0] - Y.hip[0], S = Y.ankle[1] - Y.hip[1], q = B * (Y.knee[1] - Y.hip[1]) - S * (Y.knee[0] - Y.hip[0]);
    return { ...Y, u: O, v: U, depth: E, lateral: q / Math.hypot(B, S), side: Math.sign(q) || (N ? 1 : -1) };
  }), r = Kn(n), s = (e.twist ?? 0) > 0, a = (e.twist ?? 0) * Math.PI / 180, h = Math.max(1, ...o.map((Y) => Math.abs(Y.hip[0] - e.pelvis[0]) * 1.35)), g = Math.max(t.chest.rx, ...t.shoulders.map((Y) => Math.abs(Y.cx - t.chest.cx) + Y.rx)), d = [0, 0], u = [0, 0];
  let l = 0;
  const c = (Y, N, L, T) => {
    const E = Y - N, O = Math.max(0, 1 - (E / L) ** 2);
    return E * (Math.cos(T) - 1) + L * 0.75 * O * O * Math.sin(T);
  }, m = [0, 0, 0], f = [0, 0, 0];
  let p = 0, y = 0, b = 0, i = 0, v;
  function M(Y, N) {
    const L = lt(Y.weightShift ?? 0, -1, 1), T = Math.min(Math.max(N, 0), 0.05), E = u[0], O = s ? a * lt(0.4 * L + (T ? 0.6 * Math.tanh((L - b) / T) : 0), -1, 1) : 0;
    if (!T)
      s && (d.fill(O), u.fill(0), l = 0), m.fill(L), f.fill(0), p = 0, y = 0;
    else {
      const U = (e.bob ?? zt.bob) * Math.min(1, Math.abs(L - b) / T / 1.5), B = Math.ceil(T * 240), S = T / B;
      for (let q = 0; q < B; q++) {
        for (let W = 0; W < 3; W++) {
          const J = W ? m[W - 1] : L;
          f[W] += (576 * (J - m[W]) - 2 * 0.9 * 24 * f[W]) * S, m[W] += f[W] * S;
        }
        if (s) for (let W = 0; W < 2; W++) {
          const J = W ? d[0] : O;
          u[W] += (196 * (J - d[W]) - 2 * 0.95 * 14 * u[W]) * S, d[W] += u[W] * S;
        }
        y += (576 * (U - p) - 2 * 0.9 * 24 * y) * S, p += y * S;
      }
    }
    s && T && (l = (u[0] - E) / T), b = L, i++;
  }
  const x = Math.min(...o.map((Y) => Y.ankle[1]));
  let A, _, P;
  function Z(Y) {
    const N = lt(Y.weightShift ?? 0, -1, 1), L = lt(Y.bodyAngleX ?? 0, -10, 10);
    if (N === A && L === _ && i === v) return P;
    A = N, _ = L, v = i;
    const T = -e.tilt * N, E = e.shift * N + L / 10 * (t.hip?.shift ?? e.shift), O = s ? i ? d[0] : a * 0.4 * N : 0, U = s ? -(1 - (e.spine ?? zt.spine)) * (i ? d[1] : O) : 0, B = (z) => {
      const oe = Tt(z, e.pelvis, T);
      return s && (oe[0] += c(z[0], e.pelvis[0], h, O)), oe[0] += E, oe;
    }, S = o.map((z) => B(z.hip)), q = o.map((z, oe) => z.lateral + z.side * e.bend * Math.max(0, oe ? -N : N) ** 2), W = N * N + (L / 10) ** 2, J = e.bend ** 2 / Math.min(...o.map((z) => z.u + z.v)) * W, ee = (z) => (z + Math.hypot(z, J)) / 2;
    let re = p + e.bend ** 2 / Math.min(...o.map((z) => z.u + z.v)) * N * N;
    for (let z = 0; z < o.length; z++) {
      const oe = o[z], w = S[z], R = w[0] - oe.ankle[0], k = Math.sqrt(Math.max(0, oe.u * oe.u - q[z] ** 2)) + Math.sqrt(Math.max(0, oe.v * oe.v - q[z] ** 2)), I = oe.ankle[1] - Math.sqrt(Math.max(0, k * k - R * R)) - w[1];
      re += ee(I - re);
    }
    const se = o.map((z, oe) => {
      const w = [S[oe][0], S[oe][1] + re], R = z.ankle;
      if (!N && !L && !p && !O) return {
        hip: z.hip,
        knee: z.knee,
        ankle: R,
        hip3: [...z.hip, 0],
        knee3: [...z.knee, z.depth],
        ankle3: [...R, 0],
        upper: [1, 0, 0, 1, 0, 0],
        lower: [1, 0, 0, 1, 0, 0]
      };
      const k = R[0] - w[0], I = R[1] - w[1], V = Math.hypot(k, I), D = (z.u * z.u - z.v * z.v + V * V) / (2 * V), X = Math.sqrt(Math.max(0, z.u * z.u - D * D)), Q = [
        w[0] + k / V * D - I / V * q[oe],
        w[1] + I / V * D + k / V * q[oe]
      ], K = Math.sqrt(Math.max(0, X * X - q[oe] ** 2));
      return {
        hip: w,
        knee: Q,
        ankle: R,
        hip3: [...w, 0],
        knee3: [...Q, K],
        ankle3: [...R, 0],
        upper: En(z.hip, z.knee, w, Q),
        lower: En(z.knee, z.ankle, Q, R)
      };
    });
    return P = {
      ws: N,
      bx: L,
      angle: T,
      shift: E,
      drop: re,
      bones: se,
      ...s && { twist: { pelvis: O, shoulder: U, head: 0, acceleration: l } },
      trunk: { spine: m[0], chest: m[1], head: m[2], bob: p }
    }, P;
  }
  function $(Y) {
    const N = e.split;
    let L = 0;
    for (; L < N.length - 2 && Y > N[L + 1][1]; ) L++;
    const T = N[L], E = N[L + 1], O = lt((Y - T[1]) / (E[1] - T[1]), 0, 1);
    return T[0] + (E[0] - T[0]) * O;
  }
  function H(Y, N) {
    const L = N >= e.split[0][1] ? +(Y >= $(N)) : Be($(N) - 4, $(N) + 4, Y), T = o.map((E) => ({
      leg: Be(e.band[0], E.hip[1], N),
      shin: Be(E.knee[1] - 45, E.knee[1] + 45, N),
      pin: 1 - Be(E.ankle[1] - 55, E.ankle[1], N)
    }));
    return r ? { right: L, perBone: T, headSide: r(Y, N) } : { right: L, perBone: T };
  }
  function F(Y, N, L, T, E) {
    const O = Z(E);
    if (!O.ws && !O.bx && !O.trunk.chest && !O.trunk.head && !p && !O.twist?.pelvis && !O.twist?.shoulder) return;
    const U = [e.pelvis[0] + O.shift, e.pelvis[1] + O.drop], B = 1 - Be(Math.min(t.chest.cy, e.pelvis[1] - 1), e.pelvis[1], L), S = 1 - Be(...e.band, L), q = e.spine ?? zt.spine, W = e.tilt * (1 - q) * O.trunk.chest, J = e.shift * (1.12 * O.trunk.chest - O.ws) + Math.sin(W) * Math.max(0, e.pelvis[1] - t.chest.cy), ee = (w) => {
      const R = Tt(w, e.pelvis, O.angle);
      R[0] += O.shift, R[1] += O.drop;
      const k = Tt(R, U, (W - O.angle) * S);
      return k[0] += J * B, k;
    }, re = ee(Y), se = T.headSide ?? 1;
    if (n) {
      const w = (1 - Be(...n.weightBand, L)) * se, R = ee([n.pivotX, n.pivotY]), k = -e.tilt * (1 - q) * O.trunk.head * w, I = Tt(re, R, k);
      re[0] = I[0] + e.shift * 1.12 * (O.trunk.head - O.trunk.chest) * w, re[1] = I[1];
    }
    if (s) {
      const w = t.chest.cy + Math.max(40, (e.pelvis[1] - t.chest.cy) * 0.5), R = Be(t.chest.cy, w, L), k = O.twist.shoulder + (O.twist.pelvis - O.twist.shoulder) * R, I = t.chest.cx + (e.pelvis[0] - t.chest.cx) * R, V = g + (h - g) * R, D = n ? se === 1 ? Be(...n.weightBand, L) : 1 - (1 - Be(...n.weightBand, L)) * se : 1;
      re[0] += c(N, I, V, k) * D;
    }
    let z = 0, oe = 0;
    o.forEach((w, R) => {
      const k = O.bones[R], I = T.perBone[R], V = Sn(Y, k.upper), D = Sn(Y, k.lower), X = V[0] + (D[0] - V[0]) * I.shin, Q = V[1] + (D[1] - V[1]) * I.shin, K = R ? T.right : 1 - T.right;
      z += ((re[0] - Y[0]) * (1 - I.leg) + (X - Y[0]) * I.leg) * I.pin * K, oe += ((re[1] - Y[1]) * (1 - I.leg) + (Q - Y[1]) * I.leg) * I.pin * K;
    }), Y[0] += z, Y[1] += oe;
  }
  function G(Y) {
    return 1 - Be(x - 55, x, Y);
  }
  return { frame: Z, weights: H, apply: F, pin: G, step: M };
}
const tt = (e, t, n) => Math.max(t, Math.min(n, e)), pt = (e, t = 0) => Number.isFinite(e) ? e : t, dt = (e, t, n) => {
  const o = tt((n - e) / Math.max(1e-6, t - e), 0, 1);
  return o * o * (3 - 2 * o);
}, Xt = (e, t, n) => {
  const o = e[0] - t[0], r = e[1] - t[1], s = Math.cos(n), a = Math.sin(n);
  return [t[0] + o * s - r * a, t[1] + o * a + r * s];
}, At = Object.freeze({ swing: 4, bend: 6, inward: 0.4 });
function _o(e, t, n = null) {
  if (!e) return null;
  const o = tt(pt(e.swing, At.swing), 0, 10) * Math.PI / 180, r = tt(pt(e.bend, At.bend), 0, 12) * Math.PI / 180, s = tt(pt(e.inward, At.inward), 0, 1), a = [e.left, e.right];
  function h(l, c) {
    let m = 0;
    for (; m < l.length - 2 && c > l[m + 1][1]; ) m++;
    const f = l[m], p = l[m + 1], y = tt((c - f[1]) / Math.max(1e-6, p[1] - f[1]), 0, 1);
    return f[0] + (p[0] - f[0]) * y;
  }
  function g(l, c) {
    return a.map((m, f) => {
      const p = Math.max(1, m.elbow[1] - m.shoulder[1]), y = Math.max(1, m.wrist[1] - m.elbow[1]), b = Math.max(1, Math.min(p, y, t.chest.ry) * 0.2), i = h(m.split, c), v = f ? l - i : i - l, M = +(v >= 0), x = dt(-b, b, v), A = dt(m.split[0][1] - b, m.split[0][1], c);
      return {
        arm: (x + (M - x) * A) * dt(m.shoulder[1], m.shoulder[1] + p * 0.55, c) * (1 - dt(m.split.at(-1)[1], m.split.at(-1)[1] + b, c)),
        forearm: dt(m.elbow[1] - b, m.elbow[1] + b, c)
      };
    });
  }
  function d(l, c = (m) => [...m]) {
    return a.map((m, f) => {
      const p = f ? "R" : "L", y = f ? -1 : 1, b = tt(pt(l[`armSwing${p}`]), -1, 1);
      return {
        shoulder: c(m.shoulder),
        elbow: c(m.elbow),
        swing: y * o * b * (b < 0 ? s : 1),
        // Flex inward; negative values never hyper-extend the elbow.
        bend: -y * r * tt(pt(l[`elbowBend${p}`]), 0, 1)
      };
    });
  }
  function u(l, c, m, f, p, y = d(p)) {
    const b = [...l];
    y.forEach((i, v) => {
      if (!f[v].arm || !i.swing && !i.bend) return;
      const M = i.swing ? Xt(b, i.shoulder, i.swing) : b, x = i.swing ? Xt(i.elbow, i.shoulder, i.swing) : i.elbow, A = i.bend ? Xt(M, x, i.bend) : M;
      l[0] += (M[0] - b[0] + (A[0] - M[0]) * f[v].forearm) * f[v].arm, l[1] += (M[1] - b[1] + (A[1] - M[1]) * f[v].forearm) * f[v].arm;
    });
  }
  return { weights: g, frame: d, apply: u };
}
const kt = [
  { id: "angleX", label: "Face angle X", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "angleY", label: "Face angle Y", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "angleZ", label: "Face roll", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "bodyAngleX", label: "Body angle X", min: -10, max: 10, def: 0, group: "Head and body" },
  { id: "bodyAngleZ", label: "Body roll", min: -10, max: 10, def: 0, group: "Head and body" },
  { id: "breath", label: "Breath", min: 0, max: 1, def: 0, group: "Head and body" },
  { id: "eyeLOpen", label: "Left eye open", min: 0, max: 1.25, def: 1, group: "Eyes and brows" },
  { id: "eyeROpen", label: "Right eye open", min: 0, max: 1.25, def: 1, group: "Eyes and brows" },
  { id: "eyeSmile", label: "Eye smile", min: 0, max: 1, def: 0, group: "Eyes and brows" },
  { id: "gazeX", label: "Gaze X", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "gazeY", label: "Gaze Y", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "browY", label: "Brow Y", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "browAngle", label: "Brow angle", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "mouthOpen", label: "Mouth open", min: 0, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "mouthForm", label: "Mouth form (i to o)", min: -1, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "blush", label: "Blush", min: 0, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "armAngle", label: "Arm angle", min: -10, max: 10, def: 0, group: "Hand" },
  { id: "handAngle", label: "Wrist angle", min: -10, max: 10, def: 0, group: "Hand" },
  { id: "fingerTap", label: "Finger tap", min: 0, max: 1, def: 0, group: "Hand" },
  { id: "weightShift", label: "Weight shift", min: -1, max: 1, def: 0, group: "Legs" },
  ...["L", "R"].flatMap((e) => [
    { id: `armSwing${e}`, label: `Arm swing ${e}`, min: -1, max: 1, def: 0, group: "Arms" },
    { id: `elbowBend${e}`, label: `Elbow bend ${e}`, min: 0, max: 1, def: 0, group: "Arms" }
  ])
];
function Fo(e) {
  const t = { w: e.image.width, h: e.image.height }, n = (w, R, k) => k ? Math.exp(-(((w - k.cx) / k.rx) ** 2 + ((R - k.cy) / k.ry) ** 2)) : 0, o = 24, r = e.eyes;
  function s(w, R) {
    const k = Math.min(1, Math.max(0, R)) * (o - 1), I = Math.min(Math.floor(k), o - 2), V = k - I;
    return w[I] + (w[I + 1] - w[I]) * V;
  }
  function a(w, R, k, I) {
    R = Math.min(1, Math.max(0, R));
    const V = s(w.top, R), D = s(w.bot, R), X = 1 - k, Q = 4 * R * (1 - R), K = s(w.bot, 0.5) - s(w.top, 0.5), ie = w.top[0] + (w.top[o - 1] - w.top[0]) * R - 0.3 * K * Q, te = Math.max(V, D + 1 + (ie - D - 1) * I);
    return [(te - V) * Math.max(X, -0.07), X > 0 ? (te - D) * X * I : 0];
  }
  const h = [[-2, 1], [-1, 2], [0, 3], [1, 2], [2, 1]], g = 5;
  function d(w, R, k, I) {
    let V = 0, D = 0;
    for (const [ie, te] of h) {
      const [ne, le] = a(w, (R + ie * g - w.x0) / (w.x1 - w.x0), k, I);
      V += ne * te / 9, D += le * te / 9;
    }
    const X = Math.min(1, Math.max(0, (R - w.x0) / (w.x1 - w.x0))), Q = s(w.top, X), K = s(w.bot, X);
    return { top: Q, bot: K, b: 1 - k, lid: Q + V, bc: K + D };
  }
  function u(w, R, k, I, V, D) {
    const X = d(w, k, V, D);
    return R === "lash" ? X.lid - (X.top - I) * (1 - 0.3 * Math.min(1, Math.max(0, X.b))) : R === "low" ? I + (X.bc - X.bot) : R === "crease" ? I + (X.lid - X.top) * 0.22 : I;
  }
  function l(w, R, k) {
    const I = Math.min(1, Math.max(0, 1 - R));
    return w === "low" ? 1 - Math.min(1, I * k * 1.2) : w === "crease" ? 1 - 0.45 * I : 1;
  }
  const c = e.mouth, m = e.cheeks, f = e.head, p = e.body, y = Lo(e.legs, p, f), b = _o(e.arms, p, e.legs), i = (w, R, k) => {
    const I = Math.min(1, Math.max(0, (k - w) / (R - w)));
    return I * I * (3 - 2 * I);
  }, v = Kn(f) ?? (() => 1);
  function M(w, R) {
    return (1 - i(...f.weightBand, R)) * v(w, R);
  }
  function x(w, R) {
    return (1 - i(...f.turnBand, R)) * v(w, R);
  }
  const A = e.strands ?? [];
  function _(w, R, k) {
    let I = 1 / 0, V = 0;
    const D = k.length - 1;
    for (let X = 0; X < D; X++) {
      const [Q, K] = k[X], [ie, te] = k[X + 1], ne = ie - Q, le = te - K, ce = Math.min(1, Math.max(0, ((w - Q) * ne + (R - K) * le) / (ne * ne + le * le))), pe = Math.hypot(w - Q - ne * ce, R - K - le * ce);
      pe < I && (I = pe, V = (X + ce) / D);
    }
    return [I, V];
  }
  function P(w, R, k) {
    if (k < 0.02) return [];
    const I = [];
    let V = 0;
    A.forEach((X, Q) => {
      const [K, ie] = _(w, R, X.nodes), te = Math.exp(-((K / X.sigma) ** 2));
      te < 0.02 || (I.push([Q, te, ie]), V += te);
    });
    const D = Math.max(1, V);
    return I.map(([X, Q, K]) => [X, k * Q / D * i(0.04, 0.55, K), K]);
  }
  function Z(w, R, k = 1) {
    return {
      head: M(w, R),
      turn: x(w, R),
      strands: P(w, R, k),
      bunL: n(w, R, e.buns?.bunL),
      bunR: n(w, R, e.buns?.bunR),
      brow: n(w, R, e.face.brow) * (1 - i(...e.face.brow.band, R)),
      // chin below the mouth line drops a little when the mouth opens
      jaw: n(w, R, e.face.jaw) * i(...e.face.jaw.band, R),
      // per-feature depth for head turns (nose sticks out most, ears sit at the back)
      nose: n(w, R, e.face.nose),
      mouth: n(w, R, e.face.mouth),
      eyeA: n(w, R, e.face.eyeA),
      eyeB: n(w, R, e.face.eyeB),
      earR: n(w, R, e.face.earR),
      earL: n(w, R, e.face.earL),
      chest: n(w, R, p.chest),
      breath: 1 - i(...p.breathBand, R),
      shoulder: p.shoulders.reduce((I, V) => I + n(w, R, V), 0),
      ...y && { legs: y.weights(w, R) },
      ...b && { arms: b.weights(w, R) }
    };
  }
  function $(w, R, k, I) {
    const V = (w - f.cx) / f.rx, D = (R - f.cy) / f.ry, X = 1 - V * V - D * D;
    if (X <= 0) return [0, 0];
    const Q = i(0, 0.84, X);
    return [k * f.shiftX * Q, -I * f.shiftY * Q];
  }
  function H(w, R, k, I) {
    const V = Math.cos(I), D = Math.sin(I), X = w[0] - R, Q = w[1] - k;
    w[0] = R + X * V - Q * D, w[1] = k + X * D + Q * V;
  }
  function F(w, R, k, I = R) {
    const V = $(w[0], w[1], k.angleX / 30, k.angleY / 30);
    w[0] += V[0] * I, w[1] += V[1] * I, !(R <= 0) && H(w, f.pivotX, f.pivotY, -k.angleZ / 30 * f.maxRoll * R);
  }
  function G(w, R, k, I = 0, V = 1, D = 0, X) {
    y && y.apply(w, w[0], R, X ?? y.weights(w[0], R), k);
    const Q = w[0], K = w[1], ie = k.breath;
    w[1] -= ie * (5 * V + 4 * D), w[0] += (w[0] - p.chest.cx) * 0.012 * ie * I;
    const te = p.hip;
    if (y || (w[0] += k.bodyAngleX / 10 * (te ? te.shift * (1 - i(...te.band, R)) : 7 + 9 * I)), H(w, p.pivotX, p.pivotY, -k.bodyAngleZ / 10 * p.maxRoll * (1 - i(...p.rollBand, R))), y) {
      const ne = y.pin(R);
      w[0] = Q + (w[0] - Q) * ne, w[1] = K + (w[1] - K) * ne;
    }
  }
  let Y, N;
  function L(w) {
    const R = y?.frame(w);
    Y && Y[0] === w.angleX && Y[1] === w.angleY && Y[2] === w.angleZ && Y[3] === w.bodyAngleX && Y[4] === w.bodyAngleZ && Y[5] === w.breath && Y[6] === w.armSwingL && Y[7] === w.armSwingR && Y[8] === w.elbowBendL && Y[9] === w.elbowBendR && Y[10] === R || (Y = [
      w.angleX,
      w.angleY,
      w.angleZ,
      w.bodyAngleX,
      w.bodyAngleZ,
      w.breath,
      w.armSwingL,
      w.armSwingR,
      w.elbowBendL,
      w.elbowBendR,
      R
    ], N = b.frame(w, (k) => {
      const I = [0.5, 0.5], V = Z(k[0], k[1], 0);
      return I[0] = k[0], I[1] = k[1], F(I, V.head, w, V.turn), G(I, k[1], w, V.chest, V.breath, V.shoulder, V.legs), I;
    }));
  }
  function T(w, R, k, I, V, D) {
    const X = D;
    if (X[0] = w, X[1] = R, y && !y.pin(R)) return X;
    const Q = V.gain;
    for (const [te, ne, le] of k.strands) {
      const ce = V.strands?.[te];
      if (!ce) continue;
      const pe = le * 3, fe = Math.min(2, Math.floor(pe)), xe = pe - fe;
      X[0] += (ce[fe][0] + (ce[fe + 1][0] - ce[fe][0]) * xe) * ne * Q, X[1] += (ce[fe][1] + (ce[fe + 1][1] - ce[fe][1]) * xe) * ne * Q;
    }
    if (X[0] += (V.bunL[0] * k.bunL + V.bunR[0] * k.bunR) * Q, X[1] += (V.bunL[1] * k.bunL + V.bunR[1] * k.bunR) * Q, X[1] -= I.browY * 7 * k.brow, k.brow > 0.01) {
      const te = I.browAngle * 0.12 * k.brow;
      X[1] += (w - e.face.brow.cx) * Math.sin(te);
    }
    X[1] += I.mouthOpen * 3.5 * k.jaw;
    const K = I.angleX / 30, ie = I.angleY / 30;
    return X[0] += K * (8 * k.nose + 5 * k.mouth) + (w - e.face.eyeA.cx) * 0.12 * K * k.eyeA - (w - e.face.eyeB.cx) * 0.12 * K * k.eyeB - K * 9 * k.earR + K * 4 * k.earL - K * 10 * (k.bunL + k.bunR), X[1] -= ie * (6 * k.nose + 3 * k.mouth), X[1] += (R - e.face.eyeA.cy) * -0.06 * Math.abs(ie) * k.eyeA + (R - e.face.eyeB.cy) * -0.06 * Math.abs(ie) * k.eyeB, F(X, k.head, I, k.turn), G(X, R, I, k.chest, k.breath, k.shoulder, k.legs), b && k.arms.some((te) => te.arm > 0) && (L(I), b.apply(X, w, R, k.arms, I, N)), X;
  }
  const E = e.hand, O = E?.elbow ?? [0, 0], U = E?.wrist ?? [0, 0], B = E?.knuckle ?? [0, 0], S = E?.contact ?? [0, 0], q = E?.forearmShare ?? 0;
  function W(w, R) {
    return E ? {
      arm: 1 - i(...E.armBand, R),
      wrist: 1 - i(...E.wristBand, R),
      hand: 1 - i(...E.handBand, R),
      finger: i(...E.fingerXBand, w) * (1 - i(...E.fingerYBand, R)),
      pinBottom: i(...E.pinBand, R)
    } : { arm: 0, wrist: 0, hand: 0, finger: 0, pinBottom: 0 };
  }
  const J = (w, R, k, I) => {
    const V = w[0] - R[0], D = w[1] - R[1];
    return [R[0] + V * k - D * I, R[1] + V * I + D * k];
  }, ee = (w) => Math.atan2(w[1], w[0]);
  function re(w) {
    const R = [...S];
    F(R, M(...S), w, x(...S)), G(R, S[1], w, 0, 1, 0);
    const k = [...O];
    G(k, O[1], w, 0, 0, 0);
    const V = (ee([R[0] - k[0], R[1] - k[1]]) - ee([S[0] - O[0], S[1] - O[1]])) * q, D = Math.cos(V), X = Math.sin(V), Q = (le) => {
      const ce = J(le, O, D, X);
      return [ce[0] + k[0] - O[0], ce[1] + k[1] - O[1]];
    }, K = Q(U), ie = Q(S), te = ee([R[0] - K[0], R[1] - K[1]]) - ee([ie[0] - K[0], ie[1] - K[1]]), ne = Math.min(1.03, Math.max(0.97, Math.hypot(R[0] - K[0], R[1] - K[1]) / Math.hypot(ie[0] - K[0], ie[1] - K[1])));
    return { tr: Q, w: K, b: te, k: ne };
  }
  function se(w, R, k, I, V, D) {
    let X = [w, R];
    X = J(X, B, Math.cos(I.fingerTap * 0.07 * k.finger), Math.sin(I.fingerTap * 0.07 * k.finger));
    const Q = -I.handAngle / 10 * 0.045 * k.wrist, K = -I.armAngle / 10 * 0.015 * k.arm;
    X = J(X, U, Math.cos(Q), Math.sin(Q)), X = J(X, O, Math.cos(K), Math.sin(K)), X = V.tr(X);
    const ie = V.b * k.hand, te = 1 + (V.k - 1) * k.hand;
    return X = J(X, V.w, Math.cos(ie) * te, Math.sin(ie) * te), X[1] += (R - X[1]) * k.pinBottom, D[0] = X[0], D[1] = X[1], D;
  }
  const z = e.accessories ?? [];
  function oe(w, R, k, I) {
    const V = Z(w.pivot[0], w.pivot[1]);
    return T(w.pivot[0], w.pivot[1], V, R, k, I);
  }
  return { legs: y, stepBody: (w, R) => y?.step(w, R), IMG: t, EYES: r, MOUTH: c, CHEEKS: m, STRANDS: A, TASSELS: z, headWeight: M, turnWeight: x, baseWeights: Z, deformBase: T, applyHead: F, applyBody: G, handWeights: W, handFrame: re, deformHand: se, eyePartY: u, eyePartAlpha: l, tasselAnchor: oe };
}
function jo(e, t, n, o = !1) {
  const r = o ? Math.max(t, n) * 2 : 1, s = new Float32Array(e.length), a = Math.SQRT2;
  for (let h = 0; h < n; h++) for (let g = 0; g < t; g++) {
    const d = h * t + g;
    e[d] <= 3 || (s[d] = Math.min(
      g ? s[d - 1] + 1 : r,
      h ? s[d - t] + 1 : r,
      g && h ? s[d - t - 1] + a : r,
      h && g + 1 < t ? s[d - t + 1] + a : r
    ));
  }
  for (let h = n - 1; h >= 0; h--) for (let g = t - 1; g >= 0; g--) {
    const d = h * t + g;
    !e[d] || e[d] <= 3 || (s[d] = Math.min(
      s[d],
      g + 1 < t ? s[d + 1] + 1 : r,
      h + 1 < n ? s[d + t] + 1 : r,
      g && h + 1 < n ? s[d + t - 1] + a : r,
      g + 1 < t && h + 1 < n ? s[d + t + 1] + a : r
    ));
  }
  return s;
}
function Ct(e, t, n) {
  return Math.exp(-(((e - n.cx) / n.rx) ** 2 + ((t - n.cy) / n.ry) ** 2));
}
function $o(e, t, n) {
  const o = ((e - n.head.cx) / n.head.rx) ** 2 + ((t - n.head.cy) / n.head.ry) ** 2;
  let r = n.head.rx * 0.8 * Math.sqrt(Math.max(0, 1 - o)) + n.body.chest.rx * 0.23 * Ct(e, t, n.body.chest);
  r += n.face.nose.rx * 0.2 * Ct(e, t, n.face.nose);
  for (const [s, a] of n.cheeks) r += n.head.rx * 0.012 * Ct(e, t, { cx: s, cy: a, rx: n.head.rx * 0.3, ry: n.head.ry * 0.16 });
  return r;
}
function Ut(e, t, n, o) {
  const r = new Float32Array(e.length), s = new Float32Array(e.length), a = (h, g, d, u, l, c) => {
    for (let m = 0; m < u; m++) {
      const f = m * c;
      let p = 0, y = 0;
      for (let b = 0; b < Math.min(o, d - 1) + 1; b++)
        p += h[f + b * l], y++;
      for (let b = 0; b < d; b++) {
        g[f + b * l] = p / y;
        const i = b + o + 1, v = b - o;
        i < d && (p += h[f + i * l], y++), v >= 0 && (p -= h[f + v * l], y--);
      }
    }
  };
  return a(e, r, t, n, 1, t), a(r, s, n, t, t, 1), s;
}
function Uo(e, t, n, o) {
  const r = Ut(e, n, o, 1), s = Ut(e, n, o, 6), a = new Float32Array(e.length);
  for (let d = 0; d < a.length; d++) a[d] = t[d] > 128 ? r[d] - s[d] : 0;
  const h = new Float32Array(e.length * 2), g = (d, u) => a[Math.max(0, Math.min(o - 1, u)) * n + Math.max(0, Math.min(n - 1, d))];
  for (let d = 0; d < o; d++) for (let u = 0; u < n; u++) {
    const l = d * n + u;
    t[l] <= 128 || (h[2 * l] = Math.max(-1, Math.min(1, -(g(u + 1, d) - g(u - 1, d)) * 4)), h[2 * l + 1] = Math.max(-1, Math.min(1, -(g(u, d + 1) - g(u, d - 1)) * 4)));
  }
  return h;
}
function Bo(e, t, n, o, r, s = !0, a) {
  const h = !!r && o[0] === 0 && o[1] === 0 && o[2] === r.image.width && o[3] === r.image.height, g = jo(e, t, n, h), d = new Float32Array(e.length), u = o[2] / t, l = o[3] / n, c = Math.min(u, l), m = Math.min(o[2], o[3]) * 0.08;
  for (let i = 0; i < n; i++) for (let v = 0; v < t; v++) {
    const M = i * t + v;
    d[M] = (s ? Math.sqrt(g[M] * c * m) * 0.55 : 0) + (r ? $o(o[0] + (v + 0.5) * u, o[1] + (i + 0.5) * l, r) : 0);
  }
  const f = Math.max(1, Math.round(Math.min(t, n) * 0.02));
  d.set(Ut(Ut(d, t, n, f), t, n, f));
  const p = a ? Uo(a, e, t, n) : null, y = new Uint8Array(t * n * 4), b = (i, v) => d[Math.max(0, Math.min(n - 1, v)) * t + Math.max(0, Math.min(t - 1, i))];
  for (let i = 0; i < n; i++) for (let v = 0; v < t; v++) {
    const M = -(b(v + 2, i) - b(v - 2, i)) / (4 * u), x = -(b(v, i + 2) - b(v, i - 2)) / (4 * l), A = Math.hypot(M, x, 1), _ = (i * t + v) * 4, P = i * t + v;
    y[_] = Math.round((M / A * 0.5 + 0.5) * 255), y[_ + 1] = Math.round((x / A * 0.5 + 0.5) * 255), y[_ + 2] = Math.round(((p?.[2 * P] ?? 0) * 0.5 + 0.5) * 255), y[_ + 3] = Math.round(((p?.[2 * P + 1] ?? 0) * 0.5 + 0.5) * 255);
  }
  return y;
}
const On = /* @__PURE__ */ new WeakMap();
function Io(e, t, n, o) {
  const r = JSON.stringify([t, n.head, n.body.chest, n.face.nose, n.cheeks, o]), s = On.get(e);
  if (s?.key === r) return { ...s, computed: !1, ms: 0 };
  const a = performance.now(), h = Math.min(1, 512 / Math.max(e.width, e.height)), g = Math.max(1, Math.round(e.width * h)), d = Math.max(1, Math.round(e.height * h)), u = document.createElement("canvas");
  u.width = g, u.height = d;
  const l = u.getContext("2d", { willReadFrequently: !0 });
  l.drawImage(e, 0, 0, g, d);
  const c = l.getImageData(0, 0, g, d).data, m = new Uint8Array(g * d), f = new Float32Array(g * d);
  for (let y = 0; y < m.length; y++)
    m[y] = c[4 * y + 3], f[y] = (0.2126 * c[4 * y] + 0.7152 * c[4 * y + 1] + 0.0722 * c[4 * y + 2]) / 255;
  const p = { key: r, data: Bo(m, g, d, t, n, o, o ? f : void 0), width: g, height: d };
  return On.set(e, p), { ...p, computed: !0, ms: performance.now() - a };
}
const ut = Object.freeze({
  enabled: !1,
  x: 0.2,
  y: 0.2,
  z: 0.45,
  color: 16777215,
  strength: 0.8,
  intensity: 0.8,
  ambient: 0.4,
  mode: "soft",
  shadow: !1,
  reach: 1.2,
  ambientColor: 15659256,
  softness: 0.45,
  specular: 0.12,
  rim: 0.3,
  detail: 0.4
}), Tn = {
  x: [0, 1],
  y: [0, 1],
  z: [0.1, 2],
  color: [0, 16777215],
  strength: [0, 1],
  intensity: [0, 2],
  ambient: [0, 1],
  reach: [0.2, 3],
  ambientColor: [0, 16777215],
  softness: [0, 1],
  specular: [0, 1],
  rim: [0, 1],
  detail: [0, 1]
}, No = /* @__PURE__ */ new Set(["color", "ambientColor"]);
function Yo(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) return null;
  const t = e;
  if (Object.keys(t).length !== Object.keys(ut).length || Object.keys(t).some((o) => !(o in ut)) || ![!0, !1].includes(t.enabled) || ![!0, !1].includes(t.shadow) || !["soft", "cel"].includes(t.mode)) return null;
  const n = { ...ut, enabled: t.enabled, shadow: t.shadow, mode: t.mode };
  for (const o of Object.keys(Tn)) {
    const r = t[o], [s, a] = Tn[o];
    if (typeof r != "number" || !Number.isFinite(r) || No.has(o) && !Number.isInteger(r)) return null;
    n[o] = Math.max(s, Math.min(a, r));
  }
  return n;
}
function ms(e) {
  return `#${e.toString(16).padStart(6, "0")}`;
}
const Rt = -0.1, zo = 0.9, Xo = 1, Co = 1.06;
function Do(e, t) {
  return [(0.5 - e) * 0.12, (0.5 - t) * 0.12];
}
function Po(e, t, n, o) {
  const r = e * Math.PI / 180, s = t * Math.PI / 180, a = -n / 30 * o, h = Math.cos(r), g = Math.sin(r), d = Math.cos(s), u = Math.sin(s), l = Math.cos(a), c = Math.sin(a);
  return [
    l * h,
    c * h,
    -g,
    l * g * u - c * d,
    c * g * u + l * d,
    h * u,
    l * g * d + c * u,
    c * g * d - l * u,
    h * d
  ];
}
class Vo {
  constructor(t, n) {
    this.gl = t, this.program = n(t, `#version 300 es
      out vec2 vUv;
      void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0, 1); }`, `#version 300 es
      precision highp float; in vec2 vUv; out vec4 o;
      uniform sampler2D uTex; uniform vec2 uStep; uniform vec2 uShift; uniform int uPass;
      float alphaAt(vec2 p) { if (any(lessThan(p, vec2(0))) || any(greaterThan(p, vec2(1)))) return 0.0; return texture(uTex, p).a; }
      void main() {
        if (uPass == 2) { o = texture(uTex, vUv); return; }
        vec2 p = vUv - uShift;
        float a = alphaAt(p) * 0.227027;
        a += (alphaAt(p + uStep * 1.384615) + alphaAt(p - uStep * 1.384615)) * 0.316216;
        a += (alphaAt(p + uStep * 3.230769) + alphaAt(p - uStep * 3.230769)) * 0.070270;
        o = uPass == 0 ? vec4(0, 0, 0, a) : vec4(vec3(0.035, 0.045, 0.065) * a * 0.28, a * 0.28);
      }`), this.vao = t.createVertexArray(), this.targets = [];
  }
  target(t, n) {
    const o = this.gl, r = o.createTexture(), s = o.createFramebuffer();
    if (o.bindTexture(o.TEXTURE_2D, r), o.texImage2D(o.TEXTURE_2D, 0, o.RGBA, t, n, 0, o.RGBA, o.UNSIGNED_BYTE, null), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_MIN_FILTER, o.LINEAR), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_MAG_FILTER, o.LINEAR), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_WRAP_S, o.CLAMP_TO_EDGE), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_WRAP_T, o.CLAMP_TO_EDGE), o.bindFramebuffer(o.FRAMEBUFFER, s), o.framebufferTexture2D(o.FRAMEBUFFER, o.COLOR_ATTACHMENT0, o.TEXTURE_2D, r, 0), o.checkFramebufferStatus(o.FRAMEBUFFER) !== o.FRAMEBUFFER_COMPLETE) throw new Error("Shadow framebuffer unavailable");
    return { texture: r, framebuffer: s };
  }
  begin(t, n) {
    const o = this.gl;
    (this.width !== t || this.height !== n) && (this.clearTargets(), this.width = t, this.height = n, this.targets = [this.target(t, n), this.target(Math.ceil(t / 2), Math.ceil(n / 2))]), o.bindFramebuffer(o.FRAMEBUFFER, this.targets[0].framebuffer), o.viewport(0, 0, t, n), o.clearColor(0, 0, 0, 0), o.clear(o.COLOR_BUFFER_BIT);
  }
  composite(t) {
    const n = this.gl, { prog: o, u: r } = this.program, s = this.width, a = this.height;
    n.useProgram(o), n.bindVertexArray(this.vao), n.activeTexture(n.TEXTURE0), n.uniform1i(r.uTex, 0), n.disable(n.BLEND), n.bindFramebuffer(n.FRAMEBUFFER, this.targets[1].framebuffer), n.viewport(0, 0, Math.ceil(s / 2), Math.ceil(a / 2)), n.bindTexture(n.TEXTURE_2D, this.targets[0].texture), n.uniform1i(r.uPass, 0), n.uniform2f(r.uShift, 0, 0), n.uniform2f(r.uStep, 3 / s, 0), n.drawArrays(n.TRIANGLES, 0, 3), n.bindFramebuffer(n.FRAMEBUFFER, null), n.viewport(0, 0, s, a), n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), n.enable(n.BLEND), n.bindTexture(n.TEXTURE_2D, this.targets[1].texture);
    const h = Do(t.x, t.y);
    n.uniform1i(r.uPass, 1), n.uniform2f(r.uShift, h[0], -h[1]), n.uniform2f(r.uStep, 0, 3 / a), n.drawArrays(n.TRIANGLES, 0, 3), n.bindTexture(n.TEXTURE_2D, this.targets[0].texture), n.uniform1i(r.uPass, 2), n.drawArrays(n.TRIANGLES, 0, 3), n.bindVertexArray(null);
  }
  clearTargets() {
    for (const t of this.targets)
      this.gl.deleteTexture(t.texture), this.gl.deleteFramebuffer(t.framebuffer);
    this.targets = [];
  }
  destroy() {
    this.clearTargets(), this.gl.deleteProgram(this.program.prog), this.gl.deleteVertexArray(this.vao);
  }
}
function kn(e) {
  if (e == null) return null;
  if (typeof e != "object") throw new Error("viewport must be an object with scale, x and y, or null");
  const { scale: t, x: n, y: o } = (
    /** @type {Record<string, unknown>} */
    e
  );
  if (typeof t != "number" || !Number.isFinite(t) || t <= 0) throw new Error("viewport.scale must be a positive finite number");
  if (typeof n != "number" || !Number.isFinite(n) || typeof o != "number" || !Number.isFinite(o)) throw new Error("viewport.x and viewport.y must be finite numbers");
  return { scale: t, x: n, y: o };
}
function Ho(e, t, n, o, r, s, a) {
  if (a) {
    const u = n > 0 ? e / n : 1, l = a.scale * u;
    return { s: l, ox: -a.x * l, oy: -a.y * l };
  }
  const h = (s === "cover" ? Math.max : Math.min)(e / (o.w * (1 + 2 * r.side)), t / (o.h * (1 + r.top))), g = (e - o.w * h) / 2, d = (t - o.h * h) / (s === "cover" ? 2 : 1);
  return { s: h, ox: g, oy: d };
}
function Zo(e, t) {
  const { IMG: n, EYES: o, MOUTH: r, CHEEKS: s } = e, a = `#version 300 es
  in vec2 aPos; in vec2 aUv;
  uniform vec2 uScale; uniform vec2 uOffset;
  out vec2 vUv;
  void main() { vUv = aUv; gl_Position = vec4(aPos * uScale + uOffset, 0.0, 1.0); }`, h = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uTex;
  uniform vec4 uRect;        // layer rect in source px
  uniform int uFace;
  uniform float uAlpha;
  uniform vec4 uEyeBox[2];   // x0, x1, -, -
  uniform float uEyeTop[48]; // 2 eyes x EYE_N samples
  uniform float uEyeBot[48];
  uniform vec4 uEyeState[2]; // open, smile, ballX(px), ballY(px)
  uniform vec4 uMouth;       // cx, cy, angle, halfLen
  uniform vec4 uMouthState;  // open, form, bow, -
  uniform vec4 uCheeks;      // x0, y0, x1, y1
  uniform float uCheek;

  const int EYE_N = 24;
  float crv(int e, bool top, float u) {
    float f = clamp(u, 0.0, 1.0) * float(EYE_N - 1);
    int i = min(int(floor(f)), EYE_N - 2);
    float t = f - float(i);
    int k = e * EYE_N + i;
    return top ? mix(uEyeTop[k], uEyeTop[k + 1], t) : mix(uEyeBot[k], uEyeBot[k + 1], t);
  }

  // Upper lid line and lower lid line of eye e at column u, for the current open/smile state.
  // Must match eyeLids() in rig.js, which moves the lash meshes to the same lines.
  // Must match eyeLidsRaw() / eyeLids() in rig.js.
  vec2 eyeLidsRaw(int e, float u) {
    u = clamp(u, 0.0, 1.0);
    vec4 st = uEyeState[e];
    float top = crv(e, true, u), bot = crv(e, false, u);
    float b = 1.0 - st.x, smile = st.y, hump = 4.0 * u * (1.0 - u);
    float H = crv(e, false, 0.5) - crv(e, true, 0.5);
    float arc = mix(uEyeTop[e * EYE_N], uEyeTop[e * EYE_N + EYE_N - 1], u) - 0.3 * H * hump;
    float closed = max(top, bot + 1.0 + (arc - bot - 1.0) * smile);
    return vec2((closed - top) * max(b, -0.07), b > 0.0 ? (closed - bot) * b * smile : 0.0);
  }

  vec2 eyeLids(int e, float u, float top, float bot) {
    vec4 box = uEyeBox[e];
    float du = 5.0 / (box.y - box.x);
    vec2 raw = eyeLidsRaw(e, u);
    vec2 d = (eyeLidsRaw(e, u - 2.0 * du) + 2.0 * eyeLidsRaw(e, u - du) + 3.0 * raw
            + 2.0 * eyeLidsRaw(e, u + du) + eyeLidsRaw(e, u + 2.0 * du)) / 9.0;
    // for hiding the ball take whichever closes more: the smoothed lash can sit a little
    // above the raw lid near the corners, and the gap must show lid skin, not eye white
    return vec2(top + max(d.x, raw.x), bot + min(d.y, raw.y));
  }

  vec4 texAt(vec2 p) { return texture(uTex, (p - uRect.xy) / uRect.zw); }

  // Half-eye sprites share the open eye's rig curves. Use the middle of that
  // opening for gaze, tapering travel near the painted lids and corners.
  vec2 halfEyeUv(int e, vec2 p) {
    vec2 gaze = uEyeState[e].zw;
    vec2 box = uEyeBox[e].xy;
    float span = box.y - box.x;
    float u = (p.x - box.x) / span;
    if (all(equal(gaze, vec2(0.0))) || u <= 0.0 || u >= 1.0) return vUv;
    float top = crv(e, true, u), bottom = crv(e, false, u);
    float height = bottom - top;
    if (height < 2.0) return vUv;
    float v = (p.y - top) / height;
    float w = smoothstep(0.18, 0.34, v) * (1.0 - smoothstep(0.70, 0.85, v))
            * smoothstep(0.0, 0.23, min(u, 1.0 - u));
    if (w == 0.0) return vUv;
    float x = p.x - clamp(gaze.x * 0.8, -0.08 * span, 0.08 * span) * w;
    float sourceU = (x - box.x) / span;
    float dy = clamp(gaze.y / height, -0.05, 0.05) * w;
    float y = mix(crv(e, true, sourceU), crv(e, false, sourceU), v - dy);
    return (vec2(x, y) - uRect.xy) / uRect.zw;
  }

  // Eye white + iris layer: shown only between the lids (the lids cover it, it never squashes);
  // the iris slides inside the opening for the gaze.
  vec4 eyeBall(int e, vec2 p) {
    vec4 box = uEyeBox[e]; vec4 st = uEyeState[e];
    float u = clamp((p.x - box.x) / (box.y - box.x), 0.0, 1.0);
    float top = crv(e, true, u), bot = crv(e, false, u);
    vec2 lids = eyeLids(e, u, top, bot);
    float v = clamp((p.y - top) / max(bot - top, 1.0), 0.0, 1.0);
    float w = sqrt(4.0 * u * (1.0 - u)) * sqrt(4.0 * v * (1.0 - v));
    vec4 c = texAt(p - vec2(st.z, st.w) * w);
      // the lash covers ~2px of the ball's upper edge, so the cut can sit under it (no seam)
    return c * smoothstep(lids.x - 1.0, lids.x + 0.5, p.y) * (1.0 - smoothstep(lids.y - 0.9, lids.y + 0.6, p.y));
  }

  vec4 mouth(vec2 p, vec4 base) {
    float open = uMouthState.x;
    if (open < 0.01) return base;
    vec2 d = vec2(cos(uMouth.z), sin(uMouth.z)), n = vec2(-d.y, d.x);
    vec2 r = p - uMouth.xy;
    float s = dot(r, d) / uMouth.w, t = dot(r, n);
    float form = uMouthState.y;                       // -1 wide "i" .. +1 round "o"
    float wf = mix(0.78, 0.46, clamp(form * 0.5 + 0.5, 0.0, 1.0));
    float k = 1.0 - (s / wf) * (s / wf);
    if (k <= 0.0) return base;
    float line = uMouthState.z * (1.0 - s * s);
    float hk = pow(k, mix(0.55, 0.85, clamp(form, 0.0, 1.0)));
    float H = mix(20.0, 26.0, clamp(form, 0.0, 1.0));
    float up = line - 0.6 - open * 2.5 * hk;
    float lo = line + open * H * hk;
    float cov = smoothstep(-0.7, 0.7, t - up) * smoothstep(-0.7, 0.7, lo - t);
    if (cov <= 0.0) return base;
    float tv = clamp((t - up) / max(lo - up, 1.0), 0.0, 1.0);
    vec3 col = mix(vec3(0.24, 0.05, 0.08), vec3(0.48, 0.15, 0.19), tv);
    float tongue = smoothstep(0.5, 0.78, tv) * (1.0 - smoothstep(0.45, 0.8, abs(s) / wf));
    col = mix(col, vec3(0.86, 0.44, 0.47), tongue * 0.9);
    float teeth = (1.0 - smoothstep(0.12, 0.22, tv)) * smoothstep(0.25, 0.45, open) * (1.0 - smoothstep(0.55, 0.85, abs(s) / wf));
    col = mix(col, vec3(0.99, 0.96, 0.94), teeth);
    float rim = 1.0 - smoothstep(0.6, 1.8, lo - t);
    col = mix(col, vec3(0.36, 0.09, 0.11), rim * 0.85);
    return vec4(mix(base.rgb, col, cov), 1.0);
  }

  void main() {
    vec2 p = uRect.xy + vUv * uRect.zw;
    vec2 materialUv = vUv;
    vec4 c;
    if (uFace == 1) {
      c = mouth(p, texAt(p));
      float blush = exp(-dot((p - uCheeks.xy) / vec2(48.0, 22.0), (p - uCheeks.xy) / vec2(48.0, 22.0)))
                  + exp(-dot((p - uCheeks.zw) / vec2(40.0, 20.0), (p - uCheeks.zw) / vec2(40.0, 20.0)));
      c.rgb = mix(c.rgb, c.rgb * vec3(1.0, 0.62, 0.64) , clamp(blush * uCheek * 0.55, 0.0, 1.0) * c.a);
    } else if (uFace >= 4) {
      materialUv = halfEyeUv(uFace - 4, p);
      c = texture(uTex, materialUv);
    } else if (uFace >= 2) {
      c = eyeBall(uFace - 2, p);
    } else {
      c = texAt(p);
    }
    outColor = c * uAlpha;
  }`, g = a.replace("out vec2 vUv;", "in float aHeadWeight; out float vHeadWeight; out vec2 vScreen; out vec2 vUv;").replace("vUv = aUv;", "vHeadWeight = aHeadWeight; vScreen = vec2((aPos.x * uScale.x + uOffset.x + 1.0) * 0.5, (1.0 - aPos.y * uScale.y - uOffset.y) * 0.5); vUv = aUv;"), d = h.replace("uniform sampler2D uTex;", `uniform sampler2D uTex;
    uniform sampler2D uNormal; in float vHeadWeight; in vec2 vScreen;
    uniform mat3 uHeadRotation; uniform vec3 uLight; uniform vec3 uLightColor; uniform vec3 uAmbientColor;
    uniform vec4 uLighting; uniform vec4 uSurface; uniform float uAspect; uniform int uCel;`).replace("outColor = c * uAlpha;", `
      // RG hold the smooth surface normal, BA the painting's relief (see lighting/normals.ts).
      vec4 encoded = texture(uNormal, materialUv);
      vec2 base = encoded.rg * 2.0 - 1.0;
      vec3 n = vec3(base, sqrt(max(0.0, 1.0 - dot(base, base))));
      n = normalize(n + vec3((encoded.ba * 2.0 - 1.0) * uSurface.w * ${zo.toFixed(3)}, 0.0));
      n = normalize(mix(n, uHeadRotation * n, vHeadWeight));
      vec2 toLight = (uLight.xy - vScreen) * vec2(uAspect, 1.0);
      vec3 light = normalize(vec3(toLight, uLight.z));
      float ndl = dot(n, light);
      float diffuse;
      if (uCel == 1) {
        float w = 0.01 + uSurface.x * 0.08;
        diffuse = 0.2 + 0.45 * smoothstep(${Rt.toFixed(3)} - w, ${Rt.toFixed(3)} + w, ndl) + 0.35 * smoothstep(0.55 - w, 0.55 + w, ndl);
      } else {
        float s = 0.05 + uSurface.x * 0.5;
        diffuse = smoothstep(${Rt.toFixed(3)} - s, ${Rt.toFixed(3)} + s, ndl) * (0.35 + 0.65 * max(0.0, ndl));
      }
      float reach = dot(toLight, toLight) / (uLighting.w * uLighting.w);
      float attenuation = 1.0 / (1.0 + reach);
      vec3 radiance = uLightColor * uLighting.y * attenuation;
      // A light close to the surface may brighten a little, but must not bleach painted colours.
      vec3 irradiance = min(uAmbientColor * uLighting.z + radiance * diffuse, vec3(${Co.toFixed(3)}));
      // Painted shadows are deeper versions of the base colour, not grey: multiply by the colour
      // itself as the surface turns away from the light.
      vec3 albedo = c.rgb / max(c.a, 1e-4);
      float dark = 1.0 - clamp(dot(irradiance, vec3(0.3333)), 0.0, 1.0);
      vec3 shaded = c.rgb * mix(vec3(1.0), albedo, dark * ${Xo.toFixed(3)}) * irradiance;
      float specular = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 60.0) * uSurface.y;
      if (uCel == 1) specular = smoothstep(0.3, 0.35, specular) * uSurface.y;
      vec2 side = length(n.xy) > 0.001 ? normalize(n.xy) : vec2(0.0);
      float rim = pow(1.0 - max(n.z, 0.0), 4.0) * smoothstep(-0.2, 0.7, dot(side, normalize(toLight + vec2(1e-4)))) * uSurface.z;
      shaded += radiance * (specular * max(0.0, ndl) + rim) * c.a;
      // Strength blends between the original painting and the relit result; alpha is unchanged.
      c.rgb = clamp(mix(c.rgb, shaded, uLighting.x), vec3(0.0), vec3(c.a));
      outColor = c * uAlpha;`), u = `#version 300 es
  in vec2 aPos; uniform vec2 uScale; uniform vec2 uOffset;
  void main() { gl_Position = vec4(aPos * uScale + uOffset, 0.0, 1.0); gl_PointSize = 7.0; }`, l = `#version 300 es
  precision mediump float; uniform vec4 uColor; out vec4 o; void main() { o = uColor; }`;
  function c(y, b, i) {
    const v = y.createProgram();
    for (const [A, _] of [[y.VERTEX_SHADER, b], [y.FRAGMENT_SHADER, i]]) {
      const P = y.createShader(A);
      if (y.shaderSource(P, _), y.compileShader(P), !y.getShaderParameter(P, y.COMPILE_STATUS)) throw new Error(y.getShaderInfoLog(P));
      y.attachShader(v, P), y.deleteShader(P);
    }
    if (y.bindAttribLocation(v, 0, "aPos"), y.bindAttribLocation(v, 1, "aUv"), y.bindAttribLocation(v, 2, "aHeadWeight"), y.linkProgram(v), !y.getProgramParameter(v, y.LINK_STATUS)) throw new Error(y.getProgramInfoLog(v));
    const M = {}, x = y.getProgramParameter(v, y.ACTIVE_UNIFORMS);
    for (let A = 0; A < x; A++) {
      const _ = y.getActiveUniform(v, A).name.replace("[0]", "");
      M[_] = y.getUniformLocation(v, _);
    }
    return { prog: v, u: M };
  }
  function m(y, b, i, v) {
    const M = [y];
    let x = y;
    for (; x < y + b - 0.5; ) {
      const A = v && x >= v.from && x < v.to ? v.cell : i;
      x = Math.min(y + b, x + A), M.push(x);
    }
    return M;
  }
  function f(y, b, i, v, M = null) {
    const [x, A, _, P] = y, Z = m(x, _, b, M && { from: M.x0, to: M.x1, cell: M.cell }), $ = m(A, P, b, M && { from: M.y0, to: M.y1, cell: M.cell }), H = Z.length - 1, F = $.length - 1, G = (H + 1) * (F + 1), Y = new Float32Array(G * 2), N = new Float32Array(G * 2);
    for (let U = 0; U <= F; U++) for (let B = 0; B <= H; B++) {
      const S = U * (H + 1) + B;
      Y[S * 2] = Z[B], Y[S * 2 + 1] = $[U], N[S * 2] = (Z[B] - x) / _, N[S * 2 + 1] = ($[U] - A) / P;
    }
    const L = [], T = [], E = i.length / v, O = v === 1 ? 0 : 1;
    for (let U = 0; U < F; U++) for (let B = 0; B < H; B++) {
      const S = Math.floor(Z[B] - x) * O - 2, q = Math.ceil(Z[B + 1] - x) * O + 2, W = Math.floor($[U] - A) * O - 2, J = Math.ceil($[U + 1] - A) * O + 2;
      let ee = !1;
      for (let w = Math.max(0, W); w < Math.min(E, J) && !ee; w += 1)
        for (let R = Math.max(0, S); R < Math.min(v, q); R += 1)
          if (i[w * v + R] > 3) {
            ee = !0;
            break;
          }
      if (!ee) continue;
      const re = U * (H + 1) + B, se = re + 1, z = re + H + 1, oe = z + 1;
      L.push(re, se, z, se, oe, z), T.push(re, se, re, z, se, z), B === H - 1 && T.push(se, oe), U === F - 1 && T.push(z, oe);
    }
    return { rect: y, cols: H, rows: F, rest: Y, uv: N, pos: new Float32Array(Y), tris: new Uint32Array(L), lines: new Uint32Array(T) };
  }
  class p {
    // padTop / padSide: margin around the image, as a share of its height / width. A negative
    // padTop pushes the top of the image above the canvas (hides a cut-off top edge).
    // viewport: { scale, x, y } shows that part of the source image instead (see view.js).
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {{ padTop?: number, padSide?: number, fit?: 'contain' | 'cover', viewport?: import('./view.js').Viewport | null }} [options]
     */
    constructor(b, { padTop: i = 0, padSide: v = 0, fit: M = "contain", viewport: x = null } = {}) {
      this.pad = { top: i, side: v }, this.fit = M, this.viewport = kn(x);
      const A = b.getContext("webgl2", { premultipliedAlpha: !0, antialias: !0, alpha: !0, preserveDrawingBuffer: !0 });
      if (!A) throw new Error("WebGL2 is not available");
      this.gl = A, this.canvas = b, this.main = c(A, a, h), this.line = c(A, u, l), this.layers = [], this.lighting = ut, this.lightingStats = { normalMs: 0, computedLayers: 0, cachedLayers: 0 }, A.enable(A.BLEND), A.blendFunc(A.ONE, A.ONE_MINUS_SRC_ALPHA);
    }
    texture(b) {
      const i = this.gl, v = i.createTexture();
      return i.bindTexture(i.TEXTURE_2D, v), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !0), i.texImage2D(i.TEXTURE_2D, 0, i.RGBA, i.RGBA, i.UNSIGNED_BYTE, b), i.generateMipmap(i.TEXTURE_2D), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, i.LINEAR_MIPMAP_LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_S, i.CLAMP_TO_EDGE), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_T, i.CLAMP_TO_EDGE), v;
    }
    addLayer(b, i, v, M = {}) {
      const x = this.gl, A = x.createVertexArray();
      x.bindVertexArray(A);
      const _ = x.createBuffer();
      x.bindBuffer(x.ARRAY_BUFFER, _), x.bufferData(x.ARRAY_BUFFER, v.pos, x.DYNAMIC_DRAW);
      for (const Y of [this.main, this.line]) {
        const N = x.getAttribLocation(Y.prog, "aPos");
        x.enableVertexAttribArray(N), x.vertexAttribPointer(N, 2, x.FLOAT, !1, 0, 0);
      }
      const P = x.createBuffer();
      x.bindBuffer(x.ARRAY_BUFFER, P), x.bufferData(x.ARRAY_BUFFER, v.uv, x.STATIC_DRAW);
      const Z = x.getAttribLocation(this.main.prog, "aUv");
      x.enableVertexAttribArray(Z), x.vertexAttribPointer(Z, 2, x.FLOAT, !1, 0, 0);
      const $ = x.createBuffer();
      x.bindBuffer(x.ELEMENT_ARRAY_BUFFER, $), x.bufferData(x.ELEMENT_ARRAY_BUFFER, v.tris, x.STATIC_DRAW), x.bindVertexArray(null);
      const H = x.createBuffer();
      x.bindBuffer(x.ELEMENT_ARRAY_BUFFER, H), x.bufferData(x.ELEMENT_ARRAY_BUFFER, v.lines, x.STATIC_DRAW);
      let F = M.face ? 1 : 0;
      M.eyeBall !== void 0 && (F = 2 + M.eyeBall), M.halfEye !== void 0 && (F = 4 + M.halfEye);
      const G = { name: b, image: i, mesh: v, tex: this.texture(i), vao: A, posBuf: _, uvBuf: P, triBuf: $, lineBuf: H, visible: !0, faceMode: F, color: M.color || [1, 1, 1, 1] };
      return this.layers.push(G), G;
    }
    destroy() {
      const b = this.gl;
      for (const i of this.layers) {
        b.deleteTexture(i.tex), i.normal && b.deleteTexture(i.normal), i.headBuf && b.deleteBuffer(i.headBuf), b.deleteVertexArray(i.vao);
        for (const v of [i.posBuf, i.uvBuf, i.triBuf, i.lineBuf]) b.deleteBuffer(v);
      }
      b.deleteProgram(this.main.prog), b.deleteProgram(this.line.prog), this.lit && b.deleteProgram(this.lit.prog), this.shadow?.destroy(), this.layers.length = 0;
    }
    setLighting(b) {
      if (this.lighting = Yo({ ...ut, ...b }) ?? ut, !this.lighting.enabled) return;
      const i = this.gl;
      this.lit || (this.lit = c(i, g, d));
      for (const v of this.layers) {
        if (v.normal || v.overlay) continue;
        const M = Io(v.image, v.mesh.rect, t, !/^(eye|mouth)/.test(v.name));
        this.lightingStats.normalMs += M.ms, this.lightingStats[M.computed ? "computedLayers" : "cachedLayers"]++, v.normal = i.createTexture(), i.activeTexture(i.TEXTURE0), i.bindTexture(i.TEXTURE_2D, v.normal), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), i.texImage2D(i.TEXTURE_2D, 0, i.RGBA, M.width, M.height, 0, i.RGBA, i.UNSIGNED_BYTE, M.data), i.generateMipmap(i.TEXTURE_2D), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, i.LINEAR_MIPMAP_LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_S, i.CLAMP_TO_EDGE), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_T, i.CLAMP_TO_EDGE);
        const x = new Float32Array(v.mesh.rest.length / 2);
        for (let A = 0; A < x.length; A++) x[A] = e.headWeight(v.mesh.rest[A * 2], v.mesh.rest[A * 2 + 1]);
        v.headBuf = i.createBuffer(), i.bindVertexArray(v.vao), i.bindBuffer(i.ARRAY_BUFFER, v.headBuf), i.bufferData(i.ARRAY_BUFFER, x, i.STATIC_DRAW), i.enableVertexAttribArray(2), i.vertexAttribPointer(2, 1, i.FLOAT, !1, 0, 0);
      }
      i.bindVertexArray(null), this.lighting.shadow && !this.shadow && (this.shadow = new Vo(i, c));
    }
    resize() {
      const b = this.canvas, i = Math.min(window.devicePixelRatio || 1, 2), v = Math.round(b.clientWidth * i), M = Math.round(b.clientHeight * i);
      (b.width !== v || b.height !== M) && (b.width = v, b.height = M);
      const { s: x, ox: A, oy: _ } = Ho(v, M, b.clientWidth, n, this.pad, this.fit, this.viewport);
      this.scale = [2 * x / v, -2 * x / M], this.offset = [-1 + 2 * A / v, 1 - 2 * _ / M], this.pxScale = x, this.pxOff = [A, _];
    }
    // Takes effect from the next draw; null restores the configured fit and padding.
    setViewport(b) {
      this.viewport = kn(b);
    }
    draw(b) {
      const i = this.gl;
      this.resize(), i.viewport(0, 0, this.canvas.width, this.canvas.height), i.clearColor(0, 0, 0, 0), i.clear(i.COLOR_BUFFER_BIT);
      const v = this.lighting.enabled, M = v && this.lighting.shadow;
      M && this.shadow.begin(this.canvas.width, this.canvas.height);
      const x = v ? this.lit : this.main;
      if (this.current = x, i.useProgram(x.prog), v) {
        const A = this.lighting;
        i.uniform1i(x.u.uNormal, 1), i.uniform3f(x.u.uLight, A.x, A.y, A.z), i.uniform3f(x.u.uLightColor, (A.color >> 16 & 255) / 255, (A.color >> 8 & 255) / 255, (A.color & 255) / 255), i.uniform3f(x.u.uAmbientColor, (A.ambientColor >> 16 & 255) / 255, (A.ambientColor >> 8 & 255) / 255, (A.ambientColor & 255) / 255), i.uniform4f(x.u.uLighting, A.strength, A.intensity, A.ambient, A.reach), i.uniform4f(x.u.uSurface, A.softness, A.specular, A.rim, A.detail), i.uniform1f(x.u.uAspect, this.canvas.width / this.canvas.height), i.uniform1i(x.u.uCel, A.mode === "cel" ? 1 : 0), i.uniformMatrix3fv(x.u.uHeadRotation, !1, Po(b.angleX ?? 0, b.angleY ?? 0, b.angleZ ?? 0, t.head.maxRoll));
      }
      i.uniform2fv(x.u.uScale, this.scale), i.uniform2fv(x.u.uOffset, this.offset), i.uniform1i(x.u.uTex, 0), i.uniform4fv(x.u.uEyeBox, o.flatMap((A) => [A.x0, A.x1, 0, 0])), i.uniform1fv(x.u.uEyeTop, o.flatMap((A) => A.top)), i.uniform1fv(x.u.uEyeBot, o.flatMap((A) => A.bot)), i.uniform4fv(x.u.uEyeState, b.eyes), i.uniform4f(x.u.uMouth, r.cx, r.cy, r.angle, r.halfLen), i.uniform4f(x.u.uMouthState, b.mouthOpen, b.mouthForm, r.bow, 0), i.uniform4f(x.u.uCheeks, s[0][0], s[0][1], s[1][0], s[1][1]), i.uniform1f(x.u.uCheek, b.cheek), i.activeTexture(i.TEXTURE0);
      for (const A of this.layers)
        !A.visible || A.overlay || this.drawLayer(A, A.alpha ?? 1);
      if (this.original && b.originalAlpha > 0 && this.drawLayer(this.original, b.originalAlpha), M && this.shadow.composite(this.lighting), b.showMesh) {
        const A = this.line;
        i.useProgram(A.prog), i.uniform2fv(A.u.uScale, this.scale), i.uniform2fv(A.u.uOffset, this.offset);
        for (const _ of this.layers)
          !_.visible || _.overlay || (i.bindVertexArray(_.vao), i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, _.lineBuf), i.uniform4fv(A.u.uColor, _.color), i.drawElements(i.LINES, _.mesh.lines.length, i.UNSIGNED_INT, 0), i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, _.triBuf));
        b.joints?.length && this.drawPoints(b.joints), i.bindVertexArray(null);
      }
    }
    drawLayer(b, i) {
      const v = this.gl, M = this.current;
      v.useProgram(M.prog), v.bindVertexArray(b.vao), v.bindBuffer(v.ARRAY_BUFFER, b.posBuf), v.bufferSubData(v.ARRAY_BUFFER, 0, b.mesh.pos), this.lighting.enabled && (v.activeTexture(v.TEXTURE1), v.bindTexture(v.TEXTURE_2D, b.normal), v.activeTexture(v.TEXTURE0)), v.bindTexture(v.TEXTURE_2D, b.tex), v.uniform4fv(M.u.uRect, b.mesh.rect), v.uniform1i(M.u.uFace, b.faceMode), v.uniform1f(M.u.uAlpha, i), v.drawElements(v.TRIANGLES, b.mesh.tris.length, v.UNSIGNED_INT, 0);
    }
    drawPoints(b) {
      const i = this.gl, v = this.line;
      if (!this.pointBuf) {
        this.pointBuf = i.createBuffer(), this.pointVao = i.createVertexArray(), i.bindVertexArray(this.pointVao), i.bindBuffer(i.ARRAY_BUFFER, this.pointBuf);
        const M = i.getAttribLocation(v.prog, "aPos");
        i.enableVertexAttribArray(M), i.vertexAttribPointer(M, 2, i.FLOAT, !1, 0, 0);
      }
      i.bindVertexArray(this.pointVao), i.bindBuffer(i.ARRAY_BUFFER, this.pointBuf), i.bufferData(i.ARRAY_BUFFER, new Float32Array(b.flat()), i.DYNAMIC_DRAW), i.uniform4f(v.u.uColor, 1, 0.85, 0.2, 1), i.drawArrays(i.POINTS, 0, b.length);
    }
    // canvas CSS px -> source image px
    toImage(b, i) {
      if (!this.pxOff) return null;
      const v = this.canvas.width / this.canvas.clientWidth;
      return [(b * v - this.pxOff[0]) / this.pxScale, (i * v - this.pxOff[1]) / this.pxScale];
    }
  }
  return { Renderer: p, buildGrid: f };
}
function Wo(e, t) {
  const { applyHead: n, applyBody: o, TASSELS: r, tasselAnchor: s } = e, a = (t.strands ?? []).map((i) => {
    if (i.nodes.length === 4) return i;
    const v = Array.from({ length: 4 }, (M, x) => {
      const A = x / 3 * (i.nodes.length - 1), _ = Math.min(i.nodes.length - 2, Math.floor(A)), P = A - _;
      return [0, 1].map((Z) => i.nodes[_][Z] + (i.nodes[_ + 1][Z] - i.nodes[_][Z]) * P);
    });
    return { ...i, nodes: v };
  }), h = [0, 300, 200, 140], g = 0.9, d = 7, u = { stiff: 1.7, damp: 1.6, couple: 0.85, reach: 0.9, bind: 4 }, l = Math.min(6, a.filter((i) => i.name.startsWith("bang")).length), c = { freq: 0.7, zeta: 0.22, hang: 0.85, inertia: 0.32, wind: 0.03, max: 0.55, smooth: 6 }, m = (i, v) => [i[0] * Math.cos(v) - i[1] * Math.sin(v), i[0] * Math.sin(v) + i[1] * Math.cos(v)], f = (i, v) => {
    const M = Math.hypot(i[0], i[1]);
    if (M < 1e-6) return i;
    const x = v * Math.tanh(M / v) / M;
    return [i[0] * x, i[1] * x];
  }, p = Object.fromEntries(Object.entries(t.buns ?? {}).map(([i, v]) => [i, { at: [v.cx, v.cy], k: 260, c: 11, hang: 3, max: 4 }])), y = (i, v) => {
    const M = Math.hypot(i[0], i[1]);
    M > v && (i[0] *= v / M, i[1] *= v / M);
  };
  class b {
    constructor() {
      this.gain = 1, this.out = { gain: 1, bunL: [0, 0], bunR: [0, 0] }, this.hair = {};
      for (const v of Object.keys(p))
        this.hair[v] = { p: null, v: [0, 0] }, this.out[v] = [0, 0];
      this.strands = a.map(() => ({ p: null, v: [[0, 0], [0, 0], [0, 0], [0, 0]] })), this.out.strands = a.map(() => [[0, 0], [0, 0], [0, 0], [0, 0]]), this.chains = r.map((v) => {
        const M = v.tip[0] - v.pivot[0], x = v.tip[1] - v.pivot[1], A = Math.hypot(M, x), _ = [M / A, x / A];
        return { t: v, dir: _, L1: A * v.split, L2: A * (1 - v.split), pts: null, prev: null, phi: [0, 0], anchor: [0, 0] };
      }), this.time = 0;
    }
    hairAnchor(v, M) {
      const x = [v[0], v[1]];
      return n(x, 1, M), o(x, v[1], M), x;
    }
    step(v, M) {
      e.stepBody?.(v, M);
      const x = Math.max(1, Math.ceil(M / (1 / 240))), A = Math.min(M, 0.05) / x, _ = -v.angleZ / 30 * t.head.maxRoll - v.bodyAngleZ / 10 * t.body.maxRoll, P = this.gain;
      a.forEach(($, H) => {
        const F = this.strands[H], G = this.out.strands[H], Y = $.nodes.map((L) => this.hairAnchor(L, v));
        F.p || (F.p = Y.map((L) => [...L]));
        const N = H * 1.7;
        for (let L = 0; L < x; L++) {
          const T = this.time + L * A;
          for (let E = 1; E < 4; E++) {
            const O = Math.hypot($.nodes[E][0] - $.nodes[0][0], $.nodes[E][1] - $.nodes[0][1]), U = (Math.sin(T * 1.3) * 0.5 + Math.sin(T * 3.1) * 0.3 + Math.sin(T * 4.7 + N) * 0.2) * $.max * 0.1 * E / 3, B = [F.p[E - 1][0] - Y[E - 1][0], F.p[E - 1][1] - Y[E - 1][1]], S = Y[E][0] + B[0] * g * u.couple - Math.sin(_) * O * 0.12 + U, q = Y[E][1] + B[1] * g * u.couple, W = h[E] * $.k * u.stiff / Math.max(0.35, P), J = d * u.damp * Math.sqrt(u.stiff) / Math.max(0.5, Math.sqrt(P)), ee = F.v[E], re = F.p[E];
            ee[0] += (W * (S - re[0]) - J * ee[0]) * A, ee[1] += (W * (q - re[1]) - J * ee[1]) * A, re[0] += ee[0] * A, re[1] += ee[1] * A;
          }
          F.p[0] = [...Y[0]];
        }
        for (let L = 0; L < 4; L++) {
          const T = [F.p[L][0] - Y[L][0], F.p[L][1] - Y[L][1]];
          G[L] = f(T, Math.max(0.5, $.max * u.reach * Math.max(1, P) * L / 3));
        }
      });
      for (const [$, H] of Object.entries(p)) {
        const F = this.hair[$], G = this.hairAnchor(H.at, v), Y = Math.sin(this.time * 1.3 + H.at[0] * 0.01) * 0.6 + Math.sin(this.time * 2.9 + H.at[1] * 0.02) * 0.4, N = G[0] - Math.sin(_) * H.hang + Y * H.max * 0.12, L = G[1];
        F.p || (F.p = [N, L]);
        const T = H.k / Math.max(0.35, P), E = H.c / Math.max(0.5, Math.sqrt(P));
        for (let U = 0; U < x; U++)
          F.v[0] += (T * (N - F.p[0]) - E * F.v[0]) * A, F.v[1] += (T * (L - F.p[1]) - E * F.v[1]) * A, F.p[0] += F.v[0] * A, F.p[1] += F.v[1] * A;
        const O = [F.p[0] - G[0], F.p[1] - G[1]];
        y(O, H.max * Math.max(1, P)), this.out[$] = O;
      }
      this.out.gain = 1;
      const Z = this.out.strands;
      for (let $ = 0; $ < u.bind; $++) for (let H = 1; H < 4; H++) {
        const F = Z.slice(0, l).map((G) => [...G[H]]);
        for (let G = 0; G < l; G++) {
          const Y = F[Math.max(0, G - 1)], N = F[Math.min(l - 1, G + 1)];
          for (const L of [0, 1]) Z[G][H][L] = F[G][L] * 0.5 + (Y[L] + N[L]) * 0.25;
        }
      }
      for (const $ of this.chains) {
        const H = s($.t, v, this.out, [0, 0]);
        $.st || ($.st = { th: [0, 0], w: [0, 0], pos: [...H], vel: [0, 0], acc: [0, 0] });
        const F = $.st, G = c, Y = [(H[0] - F.pos[0]) / Math.max(M, 1e-3), (H[1] - F.pos[1]) / Math.max(M, 1e-3)], N = 1 - Math.exp(-M * G.smooth), L = [(Y[0] - F.vel[0]) / Math.max(M, 1e-3), (Y[1] - F.vel[1]) / Math.max(M, 1e-3)];
        F.acc = [F.acc[0] + (L[0] - F.acc[0]) * N, F.acc[1] + (L[1] - F.acc[1]) * N], F.vel = [F.vel[0] + (Y[0] - F.vel[0]) * N, F.vel[1] + (Y[1] - F.vel[1]) * N], F.pos = [...H];
        const T = [-$.dir[1], $.dir[0]], E = -(F.acc[0] * T[0] + F.acc[1] * T[1]) / ($.L1 + $.L2) * G.inertia, O = (Math.sin(this.time * 0.9 + $.t.pivot[0]) * 0.6 + Math.sin(this.time * 0.37 + $.t.pivot[1]) * 0.4) * G.wind, U = -_ * G.hang + O, B = 2 * Math.PI * G.freq / Math.sqrt(Math.max(0.4, P)), S = B * 1.35;
        for (let ee = 0; ee < x; ee++) {
          const re = -B * B * (F.th[0] - U) - 2 * G.zeta * B * F.w[0] + E;
          F.w[0] += re * A, F.th[0] += F.w[0] * A;
          const se = -S * S * (F.th[1] - F.th[0]) - 2 * G.zeta * S * F.w[1] + E * 0.4 + re * 0.5;
          F.w[1] += se * A, F.th[1] += F.w[1] * A;
        }
        F.th[0] = Math.max(-0.55, Math.min(G.max, F.th[0])), F.th[1] = Math.max(-0.55 * 1.4, Math.min(G.max * 1.4, F.th[1])), $.phi = [F.th[0], F.th[1]];
        const q = m($.dir, F.th[0]), W = m($.dir, F.th[1]), J = [H[0] + q[0] * $.L1, H[1] + q[1] * $.L1];
        $.pts = [[...H], J, [J[0] + W[0] * $.L2, J[1] + W[1] * $.L2]], $.anchor = H;
      }
      return this.time += M, this.out;
    }
  }
  return { Physics: b };
}
const Qn = (e, t) => e.reduce((n, o, r) => n + o * t[r], 0);
function Go(e, t) {
  const n = t.length, o = Array.from({ length: n }, () => Array(n).fill(0));
  for (let a = 0; a < n; a++) for (let h = 0; h <= a; h++) {
    let g = e[a][h];
    for (let d = 0; d < h; d++) g -= o[a][d] * o[h][d];
    o[a][h] = a === h ? Math.sqrt(Math.max(1e-18, g)) : g / o[h][h];
  }
  const r = [], s = [];
  for (let a = 0; a < n; a++) r[a] = (t[a] - Qn(o[a].slice(0, a), r)) / o[a][a];
  for (let a = n - 1; a >= 0; a--) {
    let h = r[a];
    for (let g = a + 1; g < n; g++) h -= o[g][a] * s[g];
    s[a] = h / o[a][a];
  }
  return s;
}
function qo(e) {
  const t = e.map((r) => [...r]), n = t.length, o = t.map((r, s) => t.map((a, h) => +(s === h)));
  for (let r = 0; r < 100 * n * n; r++) {
    let s = 0, a = 1, h = 0;
    for (let f = 0; f < n; f++) for (let p = f + 1; p < n; p++) Math.abs(t[f][p]) > h && (h = Math.abs(t[f][p]), s = f, a = p);
    if (h < 1e-12) break;
    const g = 0.5 * Math.atan2(2 * t[s][a], t[a][a] - t[s][s]), d = Math.cos(g), u = Math.sin(g), l = t[s][s], c = t[a][a], m = t[s][a];
    for (let f = 0; f < n; f++) if (f !== s && f !== a) {
      const p = t[f][s], y = t[f][a];
      t[f][s] = t[s][f] = d * p - u * y, t[f][a] = t[a][f] = u * p + d * y;
    }
    t[s][s] = d * d * l - 2 * u * d * m + u * u * c, t[a][a] = u * u * l + 2 * u * d * m + d * d * c, t[s][a] = t[a][s] = 0;
    for (let f = 0; f < n; f++) {
      const p = o[f][s], y = o[f][a];
      o[f][s] = d * p - u * y, o[f][a] = u * p + d * y;
    }
  }
  return { values: t.map((r, s) => r[s]), vectors: o };
}
function Jo(e, t, n, o = 1) {
  const r = e.map((l, c) => e.slice(c).reduce((m, f) => m + f, 0)), s = e.map((l, c) => e.map((m, f) => r[Math.max(c, f)] * l * m)), a = e.map((l, c) => t * r[c] * l), h = a.map(Math.sqrt), g = qo(s.map((l, c) => l.map((m, f) => m / h[c] / h[f]))), d = g.values.indexOf(Math.max(...g.values)), u = e.map((l, c) => e.map((m, f) => h[c] * h[f] * g.values.reduce((p, y, b) => p + g.vectors[c][b] * g.vectors[f][b] * 2 * n * Math.sqrt(y) * (b === d ? 1 : o), 0)));
  return { lengths: e, mass: r, coefficient: s, stiffness: a, damping: u, frequencies: g.values.map((l) => 1 / Math.sqrt(l) / (2 * Math.PI)).sort((l, c) => l - c), angles: e.map(() => 0), velocities: e.map(() => 0) };
}
function Dt(e, t = e.angles, n = e.velocities) {
  let o = e.stiffness.reduce((r, s, a) => r + s * (1 - Math.cos(t[a])), 0);
  for (let r = 0; r < t.length; r++) for (let s = 0; s < t.length; s++) o += 0.5 * e.coefficient[r][s] * Math.cos(t[r] - t[s]) * n[r] * n[s];
  return o;
}
function Ko(e, t, n = 0, o = 1) {
  const r = e.angles, s = e.velocities, a = e.coefficient.map((u, l) => u.map((c, m) => c * Math.cos(r[l] - r[m]))), h = r.map((u, l) => Qn(a[l], s) + t * (-e.stiffness[l] * o * Math.sin(u) - n * e.mass[l] * e.lengths[l] * Math.cos(u) - e.coefficient[l].reduce((c, m, f) => c + m * Math.sin(u - r[f]) * s[f] * s[f], 0)));
  let g = Go(a.map((u, l) => u.map((c, m) => c + t * e.damping[l][m])), h), d = r.map((u, l) => u + t * g[l]);
  if (n === 0 && o === 1) {
    const u = Dt(e), l = Dt(e, d, g.map(() => 0)), c = Dt(e, d, g);
    if (c > u)
      if (l > u)
        d = [...r], g = s.map((m) => m * 0.999);
      else {
        const m = Math.sqrt(Math.max(0, (u - l) / Math.max(1e-30, c - l)));
        g = g.map((f) => f * m);
      }
  }
  e.angles = d, e.velocities = g;
}
const eo = Object.freeze({
  responseGain: 1,
  swing: 1,
  stiffness: 1,
  damping: 1,
  follow: 0.85,
  cohesion: 3,
  wind: 0.05,
  max: 20
}), to = Object.freeze({ tierGain: 1, highModeDamping: 1 });
function Qo(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new TypeError("Expected cloth tuning");
  for (const [t, n] of Object.entries(e)) {
    if (!Object.hasOwn(eo, t) && !Object.hasOwn(to, t)) throw new RangeError(`Unknown cloth tuning: ${t}`);
    if (typeof n != "number" || !Number.isFinite(n)) throw new RangeError(`${t}: expected a finite number`);
    if (["tierGain", "highModeDamping", "responseGain", "swing", "stiffness", "damping", "max"].includes(t) && n <= 0) throw new RangeError(`${t}: must be positive`);
    if (["follow", "wind"].includes(t) && (n < 0 || t === "follow" && n > 1)) throw new RangeError(`${t}: out of range`);
    if (t === "cohesion" && (!Number.isInteger(n) || n < 0 || n > 8)) throw new RangeError("cohesion: expected an integer from 0 to 8");
  }
}
function Rn(e, t) {
  const n = [0];
  for (let r = 1; r < e.length; r++)
    n.push(n[r - 1] + Math.hypot(e[r][0] - e[r - 1][0], e[r][1] - e[r - 1][1]));
  const o = n.at(-1);
  return Array.from({ length: t }, (r, s) => {
    const a = o * s / (t - 1);
    let h = 1;
    for (; h < e.length - 1 && n[h] < a; ) h++;
    const g = (a - n[h - 1]) / Math.max(1e-9, n[h] - n[h - 1]);
    return [0, 1].map((d) => e[h - 1][d] + (e[h][d] - e[h - 1][d]) * g);
  });
}
function er(e, t) {
  const { baseWeights: n, deformBase: o } = e, r = { bounceHz: 2.6, zeta: 0.25 }, s = t.legs ? 0.8 / ((Math.hypot(...t.legs.left.ankle.map((c, m) => c - t.legs.left.hip[m])) + Math.hypot(...t.legs.right.ankle.map((c, m) => c - t.legs.right.hip[m]))) / 2) : 1.6 / t.image.height, a = 0.8, h = (t.cloth ?? []).map((c) => {
    const m = Gn(c), f = m.custom ? m.cols : c.columns ?? 8, p = m.custom ? m.rows : c.rows ?? 5, y = Rn(c.waist, f), b = Rn(c.hem, f), i = new Float64Array(p * f * 2);
    for (let M = 0; M < p; M++) for (let x = 0; x < f; x++) {
      const A = M / (p - 1), _ = (M * f + x) * 2;
      i[_] = y[x][0] + (b[x][0] - y[x][0]) * A, i[_ + 1] = y[x][1] + (b[x][1] - y[x][1]) * A;
    }
    m.custom && i.set(m.rest);
    const v = Array.from({ length: f }, (M, x) => {
      const A = x * 2, _ = ((p - 1) * f + x) * 2;
      return !m.custom && Math.hypot(i[_] - i[A], i[_ + 1] - i[A + 1]) <= 1;
    });
    return {
      grid: m,
      pinned: v,
      pendulums: (
        /** @type {ReturnType<typeof pendulumSystem>[]} */
        []
      ),
      systemKey: null,
      c,
      gravity: 9.80665 / (c.scale === void 0 ? s : c.scale / 1e3),
      tuning: Object.fromEntries(Object.entries({ ...eo, ...to }).map(([M, x]) => [M, c[M] ?? x])),
      cols: f,
      rows: p,
      rest: i,
      top: m.custom ? m.top : y,
      weights: (m.custom ? m.top : y).map(([M, x]) => n(M, x, 0)),
      target: new Float64Array(i.length),
      previous: null,
      pivotVelocity: new Float64Array(f * 2),
      angle: new Float64Array(f),
      angularVelocity: new Float64Array(f),
      lowerAngle: new Float64Array(f),
      lowerAngularVelocity: new Float64Array(f),
      bounce: new Float64Array(f),
      bounceVelocity: new Float64Array(f),
      out: Float64Array.from(i),
      physicalOut: Float64Array.from(i),
      parent: null,
      parentLoc: null,
      meshes: []
    };
  }), g = Object.fromEntries(h.map((c) => [c.c.name, c]));
  function d(c, m, f) {
    const p = c.grid.custom || c.pinned.some(Boolean);
    let y = null;
    for (let b = 0; b < c.rows - 1; b++) for (let i = 0; i < c.cols - 1; i++) {
      const v = [(b * c.cols + i) * 2, (b * c.cols + i + 1) * 2, ((b + 1) * c.cols + i + 1) * 2, ((b + 1) * c.cols + i) * 2], [M, x, A, _, P, Z, $, H] = v.flatMap((N) => [c.rest[N], c.rest[N + 1]]);
      let F = 0.5, G = 0.5;
      for (let N = 0; N < 10; N++) {
        const L = M * (1 - F) * (1 - G) + A * F * (1 - G) + P * F * G + $ * (1 - F) * G - m, T = x * (1 - F) * (1 - G) + _ * F * (1 - G) + Z * F * G + H * (1 - F) * G - f, E = (A - M) * (1 - G) + (P - $) * G, O = (_ - x) * (1 - G) + (Z - H) * G, U = ($ - M) * (1 - F) + (P - A) * F, B = (H - x) * (1 - F) + (Z - _) * F, S = E * B - O * U;
        if (Math.abs(S) < 1e-9) break;
        F -= (L * B - T * U) / S, G -= (E * T - O * L) / S;
      }
      let Y = Math.max(0, -F, F - 1) + Math.max(0, -G, G - 1);
      if (p) {
        const N = Math.max(0, Math.min(1, F)), L = Math.max(0, Math.min(1, G)), T = M * (1 - N) * (1 - L) + A * N * (1 - L) + P * N * L + $ * (1 - N) * L, E = x * (1 - N) * (1 - L) + _ * N * (1 - L) + Z * N * L + H * (1 - N) * L;
        Y = Math.hypot(T - m, E - f);
      }
      (!y || Y < y.miss) && (y = { q: v, s: F, t: G, miss: Y });
    }
    if (y.s = Math.min(p ? 1 : 4, Math.max(p ? 0 : -3, y.s)), y.t = Math.min(p ? 1 : 4, Math.max(p ? 0 : -3, y.t)), p) {
      const b = [0, 0];
      u(c.rest, y, b), y.offset = [m - b[0], f - b[1]];
    }
    return y;
  }
  function u(c, m, f) {
    const { q: p, s: y, t: b } = m, i = [(1 - y) * (1 - b), y * (1 - b), y * b, (1 - y) * b];
    f[0] = m.offset?.[0] ?? 0, f[1] = m.offset?.[1] ?? 0;
    for (let v = 0; v < 4; v++)
      f[0] += c[p[v]] * i[v], f[1] += c[p[v] + 1] * i[v];
    return f;
  }
  for (const c of h) c.c.parent && (c.parent = g[c.c.parent], c.parentLoc = c.top.map(([m, f]) => d(c.parent, m, f)));
  class l {
    constructor() {
      this.gain = 1, this.time = 0;
    }
    setTuning(m, f) {
      if (Qo(f), m !== null && !Object.hasOwn(g, m)) throw new RangeError(`Unknown cloth: ${m}`);
      for (const p of h) (m === null || p.c.name === m) && Object.assign(p.tuning, f);
    }
    /** Skin a layer mesh (rest/pos arrays in source px) to the named garment. */
    attach(m, f) {
      const p = g[m], y = [];
      for (let b = 0; b < f.rest.length; b += 2) y.push(d(p, f.rest[b], f.rest[b + 1]));
      p.meshes.push({ mesh: f, locs: y });
    }
    step(m, f, p) {
      if (f < 0) return;
      const y = Math.min(f, 0.05), b = Math.max(1, Math.ceil(y * 240)), i = y / b, v = [0, 0];
      for (const M of h) {
        const { cols: x, rows: A, rest: _, target: P, out: Z, angle: $, angularVelocity: H, lowerAngle: F, lowerAngularVelocity: G, bounce: Y, bounceVelocity: N } = M, { stiffness: L, damping: T, max: E, swing: O, follow: U, cohesion: B, wind: S, responseGain: q, tierGain: W, highModeDamping: J } = M.tuning, ee = this.gain * (q ?? 1), re = new Float64Array(x * 2), se = new Float64Array(x * 2), z = new Float64Array(x * 2);
        for (let k = 0; k < x; k++) {
          M.parent ? u(M.parent.physicalOut, M.parentLoc[k], v) : o(M.top[k][0], M.top[k][1], M.weights[k], m, p, v), re[k * 2] = v[0], re[k * 2 + 1] = v[1], M.parent && u(M.parent.out, M.parentLoc[k], v), se[k * 2] = v[0], se[k * 2 + 1] = v[1];
          for (let I = 0; I < 2; I++) {
            const V = k * 2 + I, D = M.previous && y > 0 ? (re[V] - M.previous[V]) / y : 0;
            z[V] = y > 0 ? (D - M.pivotVelocity[V]) / y : 0, M.pivotVelocity[V] = D;
          }
          for (let I = 0; I < A; I++) {
            const V = (I * x + k) * 2;
            P[V] = _[V] + v[0] - M.top[k][0], P[V + 1] = _[V + 1] + v[1] - M.top[k][1];
          }
        }
        M.previous = re;
        const oe = O * Math.sqrt(L), w = 2 * Math.PI * r.bounceHz;
        if (M.grid.custom) {
          const k = `${oe}:${T}:${J}`;
          if (M.systemKey !== k) {
            const Q = M.pendulums;
            M.pendulums = M.grid.lengths.map((K, ie) => {
              const te = M.grid.joints[ie], ne = Jo(te.slice(1).map((le, ce) => (le - te[ce]) * K * a), M.gravity * oe ** 2, r.zeta * T, J);
              return Q[ie] && (ne.angles = Q[ie].angles, ne.velocities = Q[ie].velocities), ne;
            }), M.systemKey = k;
          }
          const I = Math.max(...M.pendulums.flatMap((Q) => Q.frequencies)), V = Math.max(b, Math.ceil(y * I * 32)), D = y / V;
          for (let Q = 0; Q < V; Q++) {
            const K = this.time + (Q + 1) * D, ie = (Math.sin(K * 1.1) * 0.6 + Math.sin(K * 2.3) * 0.4) * E * S;
            for (let te = 0; te < x; te++) {
              const ne = z[te * 2 + 1], le = Math.max(M.gravity * 0.1, M.gravity - ne), ce = Math.max(-8 * M.gravity, Math.min(8 * M.gravity, z[te * 2])) - le * ie / M.grid.lengths[te];
              Ko(M.pendulums[te], D, ce, le / M.gravity), N[te] += (-(w ** 2) * Y[te] - 2 * w * N[te] - ne * 0.15) * D, Y[te] += N[te] * D;
            }
          }
          for (let Q = 0; y > 0 && Q < B; Q++) for (const K of ["angles", "velocities"]) {
            const ie = M.pendulums.map((te) => [...te[K]]);
            M.pendulums.forEach((te, ne) => {
              te[K] = ie[ne].map((le, ce) => 0.5 * le + 0.25 * (ie[Math.max(0, ne - 1)][ce] + ie[Math.min(x - 1, ne + 1)][ce]));
            });
          }
          const X = (Q, K, ie, te = 1) => {
            for (let ne = 0; ne < x; ne++) {
              const le = M.grid.joints[ne], ce = M.grid.seams[ne], pe = M.grid.lengths[ne], fe = E * 0.1 * Math.tanh(Y[ne] * ie / (E * 0.1)), xe = 2 * Math.asin(Math.min(0.95, (E - Math.abs(fe)) / (2 * pe))), Ne = M.pendulums[ne].angles[0], Ae = M.pendulums[ne].angles.map((C) => {
                const ae = te === 1 ? C : Ne + (C - Ne) * te;
                return xe * Math.tanh(ae * ie / xe);
              }), j = [Array.from(K.slice(ne * 2, ne * 2 + 2))];
              for (let C = 0; C < Ae.length; C++) {
                const ae = ot(ce, le[C]), he = ot(ce, le[C + 1]), ge = he[0] - ae[0], be = he[1] - ae[1], Me = Ae[C];
                j.push([j[C][0] + ge * Math.cos(Me) + be * Math.sin(Me), j[C][1] - ge * Math.sin(Me) + be * Math.cos(Me)]);
              }
              for (let C = 0; C < A; C++) {
                const ae = M.grid.fractions[ne][C];
                let he = 0;
                for (; he < Ae.length - 1 && ae > le[he + 1] + 1e-9; ) he++;
                const ge = ot(ce, le[he]), be = ot(ce, ae), Me = (ae - le[he]) / (le[he + 1] - le[he]), Ee = Ae[he] * (1 - 0.1 * (1 - U) * (1 - Me)), Ue = be[0] - ge[0], Je = be[1] - ge[1], Ye = (C * x + ne) * 2;
                Q[Ye] = j[he][0] + Ue * Math.cos(Ee) + Je * Math.sin(Ee), Q[Ye + 1] = j[he][1] - Ue * Math.sin(Ee) + Je * Math.cos(Ee) + fe * ae;
              }
            }
          };
          X(M.physicalOut, re, 1), X(Z, se, ee, W);
          continue;
        }
        for (let k = 0; k < b; k++) {
          const I = this.time + (k + 1) * i, V = (Math.sin(I * 1.1) * 0.6 + Math.sin(I * 2.3) * 0.4) * E * S;
          for (let D = 0; D < x; D++) {
            if (M.pinned[D]) continue;
            const X = D * 2, Q = ((A - 1) * x + D) * 2, K = Math.max(1, Math.hypot(_[Q] - _[X], _[Q + 1] - _[X + 1])), ie = Math.max(M.gravity * 0.1, M.gravity - z[X + 1]), te = a * K / 2, ne = ie / te * oe * oe, le = Math.sqrt(ne), ce = r.zeta * T, pe = le * Math.sqrt(2 - Math.SQRT2), fe = le * Math.sqrt(2 + Math.SQRT2), xe = 2 * ce * pe * fe / (pe + fe), Ne = 2 * ce / (pe + fe), Ae = $[D] - F[D], j = Math.cos(Ae), C = Math.sin(Ae), ae = H[D], he = G[D], be = (Math.max(-8 * M.gravity, Math.min(8 * M.gravity, z[X])) - ie * V / K) / te, Me = xe * (2 * ae + j * he) + Ne * 2 * ne * ae, Ee = xe * (j * ae + he) + Ne * ne * he, Ue = -2 * ne * Math.sin($[D]) - C * he * he - 2 * be * Math.cos($[D]) - Me, Je = -ne * Math.sin(F[D]) + C * ae * ae - be * Math.cos(F[D]) - Ee, Ye = 2 - j * j;
            H[D] += (Ue - j * Je) / Ye * i, G[D] += (2 * Je - j * Ue) / Ye * i, $[D] += H[D] * i, F[D] += G[D] * i, N[D] += (-w * w * Y[D] - 2 * w * N[D] - z[X + 1] * 0.15) * i, Y[D] += N[D] * i;
          }
        }
        for (let k = 0; y > 0 && k < B; k++) for (const I of [$, H, F, G]) {
          const V = I.slice();
          for (let D = 0; D < x; D++) I[D] = M.pinned[D] ? 0 : V[D] * 0.5 + (V[Math.max(0, D - 1)] + V[Math.min(x - 1, D + 1)]) * 0.25;
        }
        const R = (k, I, V) => {
          for (let D = 0; D < x; D++) {
            const X = D * 2, Q = ((A - 1) * x + D) * 2;
            if (M.pinned[D]) {
              for (let Ae = 0; Ae < A; Ae++) {
                const j = (Ae * x + D) * 2;
                k[j] = _[j] + I[X] - _[X], k[j + 1] = _[j + 1] + I[X + 1] - _[X + 1];
              }
              continue;
            }
            const K = Math.max(1, Math.hypot(_[Q] - _[X], _[Q + 1] - _[X + 1])), ie = E * 0.1 * Math.tanh(Y[D] * V / (E * 0.1)), te = 2 * Math.asin(Math.min(0.95, (E - Math.abs(ie)) / (2 * K))), ne = te * Math.tanh($[D] * V / te), le = te * Math.tanh(F[D] * V / te), ce = 0.1 * (1 - U), pe = (_[Q] - _[X]) / 2, fe = (_[Q + 1] - _[X + 1]) / 2, xe = I[X] + pe * Math.cos(ne) + fe * Math.sin(ne), Ne = I[X + 1] - pe * Math.sin(ne) + fe * Math.cos(ne);
            for (let Ae = 0; Ae < A; Ae++) {
              const j = Ae / (A - 1), C = (Ae * x + D) * 2, ae = j <= 0.5, he = ae ? j * 2 : (j - 0.5) * 2, ge = (ae ? ne : le) * (1 - ce + ce * he), be = Math.cos(ge), Me = Math.sin(ge), Ee = pe * he, Ue = fe * he;
              k[C] = (ae ? I[X] : xe) + Ee * be + Ue * Me, k[C + 1] = (ae ? I[X + 1] : Ne) - Ee * Me + Ue * be + ie * j;
            }
          }
        };
        R(M.physicalOut, re, 1), R(Z, se, ee);
      }
      this.time += y;
    }
    deform() {
      const m = [0, 0];
      for (const f of h) for (const { mesh: p, locs: y } of f.meshes)
        for (let b = 0; b < y.length; b++)
          u(f.out, y[b], m), p.pos[b * 2] = m[0], p.pos[b * 2 + 1] = m[1];
    }
    /** Grid nodes per garment, for debug overlays. */
    get grids() {
      return h.map((m) => ({ name: m.c.name, cols: m.cols, rows: m.rows, nodes: m.out }));
    }
  }
  return { Cloth: l, garments: h };
}
const tr = /* @__PURE__ */ new Set(["mouth_a", "mouth_a_half", "mouth_i", "mouth_o", "mouth_e", "mouth_u"]);
function nr(e, t) {
  const { baseWeights: n, deformBase: o, MOUTH: r } = e, s = (x, A, _) => {
    const P = Math.min(1, Math.max(0, (_ - x) / (A - x)));
    return P * P * (3 - 2 * P);
  }, a = t.mouth.area, h = {
    a: { sprite: "mouth_a", ref: 0.9, width: 1 },
    aHalf: { sprite: "mouth_a_half", ref: 0.55, width: 1 },
    i: { sprite: "mouth_i", ref: 0.55, width: 1 },
    e: { sprite: "mouth_a_half", ref: 0.65, width: 1.06 },
    o: { sprite: "mouth_o", ref: 0.75, width: 1 },
    u: { sprite: "mouth_o", ref: 0.75, width: 0.78 }
  }, g = 0.16, d = {
    angry: "mouth_angry",
    sad: "mouth_sad",
    smile: "mouth_smile",
    shy: "mouth_shy",
    halfLidded: "mouth_half_lidded"
  };
  function u(x, A) {
    const P = (H, F, G) => H >= F - (A ? 0.07 : 0) && H < G + (A ? 0.07 : 0), Z = [["i", -9, -0.55], ["e", -0.55, -0.2], ["a", -0.2, 0.35], ["o", 0.35, 0.75], ["u", 0.75, 9]], $ = A && Z.find((H) => H[0] === A || A === "aHalf" && H[0] === "a");
    return $ && P(x, $[1], $[2]) ? $[0] : Z.find((H) => x >= H[1] && x < H[2])[0];
  }
  const l = 0.75, c = 0.3, m = 0.06, f = {
    sad: "eyes_sad",
    surprise: "eyes_surprise",
    angry: "eyes_angry",
    shy: "eyes_shy",
    halfLidded: "eyes_half_lidded"
  };
  function p(x, A, _ = null) {
    return _ && x >= c ? _ : x >= l ? null : x < c ? A >= 0.5 ? "eyes_smile" : "eyes_closed" : "eyes_half";
  }
  function y(x, A, _ = null) {
    if (x < g) return null;
    const P = u(A, _);
    return P === "a" ? x >= 0.6 ? "a" : "aHalf" : P;
  }
  function b(x) {
    return r.cy + (x - r.cx) * Math.tan(r.angle);
  }
  function i() {
    return a.cx;
  }
  function v(x, A) {
    const _ = Math.cos(-a.angle), P = Math.sin(-a.angle), Z = x - a.cx, $ = A - a.cy, H = (Z * _ - $ * P) / a.rx, F = (Z * P + $ * _) / a.ry;
    return 1 - s(0.55, 0.95, Math.hypot(H, F));
  }
  function M(x, A, _, P, Z) {
    const $ = /* @__PURE__ */ Object.create(null), H = (S) => /^eyes_(closed|smile)(?:_[01])?$/.test(S), F = (S) => H(S) ? 1 : S.startsWith("eyes_") ? 0 : tr.has(S) ? 3 : 2, G = Object.entries(A.layers).sort((S, q) => F(S[0]) - F(q[0]));
    for (const [S, q] of G) {
      const W = P(q, t.mesh.spriteCell, Z(_[S]), _[S].width), J = [], ee = [];
      for (let z = 0; z < W.rest.length / 2; z++) {
        const oe = W.rest[z * 2], w = W.rest[z * 2 + 1];
        J.push(n(oe, w, 0)), ee.push(S.startsWith("mouth") ? v(oe, w) : 0);
      }
      const re = S === "eyes_half_0" ? 0 : S === "eyes_half_1" ? 1 : void 0, se = x.addLayer(S, _[S], W, { color: [0.4, 1, 0.8, 0.6], halfEye: re });
      se.visible = !1, $[S] = { mesh: W, W: J, inner: ee, layer: se };
    }
    const Y = [0, 1].map((S) => !!($[`eyes_closed_${S}`] && $[`eyes_half_${S}`])), N = { ...h };
    $.mouth_e && (N.e = { sprite: "mouth_e", ref: 0.65, width: 1 }), $.mouth_u && (N.u = { sprite: "mouth_u", ref: 0.75, width: 1 });
    const L = Object.values(N).some((S) => $[S.sprite]), T = (S, q) => (S === "eyes_smile" && !$[`eyes_smile_${q}`] && (S = "eyes_closed"), S === "open" || $[`${S}_${q}`] ? S : "open"), E = [0, 0];
    let O = null;
    const U = [0, 1].map(() => ({ cur: "open", prev: "open", t: 1 }));
    function B(S, q, W, J, ee = 1) {
      const re = S.mesh.rest, se = S.mesh.pos;
      for (let z = 0; z < S.W.length; z++) {
        let oe = re[z * 2], w = re[z * 2 + 1];
        const R = S.inner[z];
        if (R > 0) {
          const k = b(oe);
          w = k + (w - k) * (1 + (J - 1) * R), oe = i() + (oe - i()) * (1 + (ee - 1) * R);
        }
        o(oe, w, S.W[z], q, W, E), se[z * 2] = E[0], se[z * 2 + 1] = E[1];
      }
    }
    return {
      /**
       * Show / hide and deform the sprites for this frame.
       * Returns which eyes are covered by a sprite, so the layered eye parts can be hidden, and
       * whether a drawing shows the mouth, so the shader mouth can be left out.
       * @param {string | { eyes?: string | null, blink?: boolean, mouth?: string | null } | null} mood
       * Built-in mood or explicit sprite names for a custom expression.
       */
      update(S, q, W = 1 / 60, J = null) {
        for (const D of Object.values($)) D.layer.visible = !1;
        const ee = typeof J == "string" ? { eyes: f[J], mouth: d[J] } : J, re = [!1, !1];
        [
          [S.eyeROpen, S.eyeSmile],
          [S.eyeLOpen, S.eyeSmileL ?? S.eyeSmile]
        ].forEach(([D, X], Q) => {
          const K = U[Q], ie = ee?.eyes && $[`${ee.eyes}_${Q}`] ? ee.eyes : null, te = T((ie && ee.blink === !1 ? ie : p(D, X, ie)) ?? "open", Q);
          te !== K.cur && (K.prev = K.cur, K.cur = te, K.t = 0), K.t = W > 0 ? Math.min(1, K.t + W / m) : 1;
          const ne = s(0, 1, K.t), le = (pe, fe) => {
            if (pe === "open" || fe <= 1e-3) return;
            const xe = $[`${pe}_${Q}`];
            xe && (xe.layer.visible = !0, xe.layer.alpha = fe, B(xe, S, q, 1));
          }, ce = (pe) => pe === "open" ? -1 : H(pe) ? 1 : 0;
          K.t >= 1 ? le(K.cur, 1) : ce(K.cur) > ce(K.prev) ? (le(K.prev, 1), le(K.cur, ne)) : (le(K.cur, 1), le(K.prev, 1 - ne)), re[Q] = K.cur !== "open" && ne >= 0.999;
        });
        const z = y(S.mouthOpen, S.mouthForm, O);
        O = z;
        const oe = z && N[z], w = oe && $[oe.sprite], R = ee?.mouth && $[ee.mouth], k = !!(R && (!w || S.mouthOpen < g + 0.04));
        if (k && (R.layer.visible = !0, R.layer.alpha = 1, B(R, S, q, 1)), w && !(k && w === R)) {
          w.layer.visible = !0, w.layer.alpha = s(g, g + 0.04, S.mouthOpen);
          const D = Math.min(1.1, Math.max(0.5, S.mouthOpen / oe.ref));
          B(w, S, q, D, oe.width);
        }
        return { eyes: re, mouth: z, mouthDrawn: k && !(J === "angry" || J === "sad") || L && (!oe || !!w) };
      },
      /** Whether each eye has the closed and half-closed drawings, so the layered eye stays open. */
      eyesDrawn: Y
    };
  }
  return { createSprites: M, mouthShape: y, eyeSprite: p };
}
const Ln = {
  angry: "angry",
  angryTalk: "angry",
  sad: "sad",
  sadTalk: "sad",
  surprise: "surprise",
  surprisedTalk: "surprise"
}, _n = {
  halfLidded: "halfLidded",
  jito: "halfLidded",
  shy: "shy",
  smile: "smile",
  happyTalk: "smile"
};
function or(e, t) {
  return e && e !== "neutral" ? Ln[e] ?? null : (t && Ln[t]) ?? null;
}
function rr(e, t, n) {
  if (e) return { eyes: e.eyes, blink: e.blink, mouth: e.mouth };
  const o = t && t !== "neutral" ? t : n;
  return Object.hasOwn(_n, o) ? _n[o] : or(t, n);
}
function sr(e, t, n, o = 6) {
  let r = t, s = n, a = -1, h = -1;
  for (let u = 0; u < n; u++) {
    const l = u * t;
    for (let c = 0; c < t; c++)
      e[l + c] > 3 && (c < r && (r = c), c > a && (a = c), u < s && (s = u), u > h && (h = u));
  }
  if (a < 0) return null;
  const g = Math.max(0, r - o), d = Math.max(0, s - o);
  return [g, d, Math.min(t, a + 1 + o) - g, Math.min(n, h + 1 + o) - d];
}
function ar(e, t, n, o, r, s, a = 16, h, g, d) {
  const u = /* @__PURE__ */ new Map();
  for (const l of t.overlays) {
    const c = n[l.name];
    if (h !== void 0 && c.width !== h || g !== void 0 && c.height !== g)
      throw new Error(`overlay ${l.name}: image size does not match base.png`);
    const m = r(c), f = sr(m, c.width, c.height);
    if (!f) continue;
    const [p, y, b, i] = f, v = new Uint8Array(b * i);
    for (let _ = 0; _ < i; _++) v.set(m.subarray((y + _) * c.width + p, (y + _) * c.width + p + b), _ * b);
    const M = o(f, a, v, b), x = [];
    for (let _ = 0; _ < M.rest.length; _ += 2) {
      const P = s(M.rest[_], M.rest[_ + 1], 0);
      x.push({ ...P, brow: 0, jaw: 0 });
    }
    const A = e.addLayer(`overlay_${l.name}`, d(c, f), M);
    A.visible = !1, u.set(l.name, { mesh: M, weights: x, layer: A });
  }
  return {
    /** Shows the named overlays and hides the rest. Unknown names are ignored. */
    set(l) {
      const c = new Set(l);
      for (const [m, f] of u) f.layer.visible = c.has(m);
    },
    update(l, c, m, f) {
      for (const { mesh: p, weights: y, layer: b } of u.values())
        if (b.visible)
          for (let i = 0; i < y.length; i++)
            m(p.rest[i * 2], p.rest[i * 2 + 1], y[i], l, c, f), p.pos[i * 2] = f[0], p.pos[i * 2 + 1] = f[1];
    }
  };
}
function fn(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new TypeError("lipSync: expected an object");
  const t = e, n = {};
  for (const o of ["granularity", "openness", "closeSpeed"]) {
    const r = t[o];
    if (r !== void 0) {
      if (typeof r != "number" || !Number.isFinite(r) || r < 0 || r > 1)
        throw new RangeError(`lipSync.${o}: expected 0–1`);
      n[o] = r;
    }
  }
  if (t.preset !== void 0) {
    if (!["calm", "default", "lively", "subtle", "big", "custom"].includes(t.preset))
      throw new RangeError("lipSync.preset: expected calm, default, lively, subtle, big or custom");
    n.preset = t.preset;
  }
  return n;
}
function Fn(e = {}, t = {
  granularity: 0.5,
  openness: 0.5,
  closeSpeed: 0.5
}) {
  const n = fn(e);
  return {
    granularity: n.granularity ?? t.granularity,
    openness: n.openness ?? t.openness,
    closeSpeed: n.closeSpeed ?? t.closeSpeed
  };
}
const We = (e, t, n, o) => e === 0.5 ? n : e < 0.5 ? t + (n - t) * e * 2 : n + (o - n) * (e - 0.5) * 2;
function jn(e) {
  return {
    arm: We(e.granularity, 0.2, 0.6, 0.9),
    trigger: We(e.granularity, 0.65, 0.8, 0.95),
    relax: We(e.granularity, 1.5, 5, 12),
    range: We(e.granularity, 0.7, 0.3, 0.05),
    risePower: We(e.granularity, 0.05, 0.3, 0.8),
    openness: We(e.openness, 0.55, 1, 1.25),
    audioRelease: We(e.closeSpeed, 6, 32, 45),
    kanaRelease: We(e.closeSpeed, 6, 22, 45)
  };
}
const ir = /* @__PURE__ */ new Set([
  "angleX",
  "angleY",
  "angleZ",
  "bodyAngleX",
  "bodyAngleZ",
  "armAngle",
  "handAngle",
  "gazeX",
  "gazeY"
]), mn = {
  nod: {
    label: "Nod",
    dur: 1.7,
    tracks: {
      angleY: [[0, 0], [0.32, -13], [0.62, 2], [0.95, -9], [1.3, 1], [1.7, 0]],
      angleZ: [[0, 0], [0.4, -2], [1, -1], [1.7, 0]],
      bodyAngleX: [[0, 0], [0.5, -1.5], [1.7, 0]],
      eyeSmile: [[0, 0], [0.3, 0.45], [1.3, 0.45], [1.7, 0]],
      eyeOpen: [[0, 1], [0.3, 0.72], [1.3, 0.72], [1.7, 1]],
      mouthOpen: [[0, 0], [0.3, 0.12], [1.3, 0.12], [1.7, 0]],
      mouthForm: [[0, 0], [0.3, -0.6], [1.7, -0.3]]
    }
  },
  tilt: {
    label: "Head tilt",
    dur: 2.6,
    tracks: {
      angleZ: [[0, 0], [0.55, 17], [2, 15], [2.6, 0]],
      angleX: [[0, 0], [0.6, 8], [2, 7], [2.6, 0]],
      angleY: [[0, 0], [0.6, 4], [2.6, 0]],
      bodyAngleZ: [[0, 0], [0.8, 3], [2, 3], [2.6, 0]],
      gazeX: [[0, 0], [0.4, 0.5], [2.1, 0.4], [2.6, 0]],
      gazeY: [[0, 0], [0.4, 0.35], [2.1, 0.3], [2.6, 0]],
      browAngle: [[0, 0], [0.5, -0.7], [2.1, -0.6], [2.6, 0]],
      browY: [[0, 0], [0.5, 0.35], [2.1, 0.3], [2.6, 0]]
      // closed mouth: a barely open round mouth read as a squashed blob
    }
  },
  think: {
    label: "Thinking",
    dur: 3.6,
    tracks: {
      angleX: [[0, 0], [0.7, -11], [3, -9], [3.6, 0]],
      angleY: [[0, 0], [0.7, 9], [3, 8], [3.6, 0]],
      angleZ: [[0, 0], [0.8, 6], [3, 5], [3.6, 0]],
      gazeX: [[0, 0], [0.35, -0.8], [3.1, -0.7], [3.6, 0]],
      gazeY: [[0, 0], [0.35, 0.7], [3.1, 0.6], [3.6, 0]],
      handAngle: [[0, 0], [0.6, 3], [3, 3], [3.6, 0]],
      fingerTap: [
        [0, 0],
        [0.9, 0],
        [1.05, 1],
        [1.2, 0],
        [1.4, 1],
        [1.55, 0],
        [1.75, 1],
        [1.9, 0],
        [2.3, 0],
        [2.45, 1],
        [2.6, 0],
        [3.6, 0]
      ],
      browY: [[0, 0], [0.6, 0.25], [3, 0.2], [3.6, 0]],
      browAngle: [[0, 0], [0.6, -0.3], [3, -0.3], [3.6, 0]],
      mouthForm: [[0, 0], [0.6, 0.4], [3.6, 0]]
    }
  },
  giggle: {
    label: "Chuckle",
    dur: 2.2,
    tracks: {
      eyeOpen: [[0, 1], [0.2, 0], [1.8, 0], [2.2, 1]],
      eyeSmile: [[0, 0], [0.2, 1], [1.8, 1], [2.2, 0]],
      mouthOpen: [[0, 0], [0.2, 0.5], [0.45, 0.32], [0.7, 0.55], [0.95, 0.34], [1.2, 0.5], [1.8, 0.3], [2.1, 0]],
      mouthForm: [[0, 0], [0.2, -0.8], [2.2, -0.2]],
      blush: [[0, 0], [0.3, 0.7], [1.8, 0.7], [2.2, 0.1]],
      angleY: [[0, 0], [0.2, -5], [0.45, -1], [0.7, -6], [0.95, -2], [1.2, -5], [1.6, -2], [2.2, 0]],
      angleZ: [[0, 0], [0.3, -6], [1.8, -5], [2.2, 0]],
      bodyAngleZ: [[0, 0], [0.25, 2], [0.5, -1], [0.75, 2], [1, -1], [1.3, 1.5], [2.2, 0]],
      browY: [[0, 0], [0.3, 0.3], [1.8, 0.3], [2.2, 0]]
    }
  },
  surprise: {
    label: "Surprise",
    dur: 2,
    tracks: {
      angleY: [[0, 0], [0.12, 10], [0.5, 6], [1.5, 5], [2, 0]],
      angleX: [[0, 0], [0.12, -4], [2, 0]],
      bodyAngleX: [[0, 0], [0.15, -4], [1.5, -3], [2, 0]],
      eyeOpen: [[0, 1], [0.1, 1.25], [1.5, 1.2], [2, 1]],
      browY: [[0, 0], [0.1, 1], [1.5, 0.9], [2, 0]],
      mouthOpen: [[0, 0], [0.12, 0.6], [1.4, 0.45], [2, 0]],
      mouthForm: [[0, 0], [0.12, 0.6], [1.5, 0.55], [2, 0]],
      // o
      armAngle: [[0, 0], [0.15, -4], [1.5, -3], [2, 0]]
    }
  },
  shy: {
    label: "Shy",
    dur: 3.2,
    tracks: {
      angleX: [[0, 0], [0.6, 14], [2.6, 12], [3.2, 0]],
      angleY: [[0, 0], [0.6, -9], [2.6, -8], [3.2, 0]],
      angleZ: [[0, 0], [0.7, -8], [2.6, -7], [3.2, 0]],
      gazeX: [[0, 0], [0.3, 0.8], [1.6, 0.8], [1.9, -0.3], [2.2, 0.8], [2.8, 0.6], [3.2, 0]],
      gazeY: [[0, 0], [0.3, -0.5], [2.8, -0.4], [3.2, 0]],
      eyeOpen: [[0, 1], [0.5, 0.75], [2.7, 0.75], [3.2, 1]],
      eyeSmile: [[0, 0], [0.5, 0.5], [2.7, 0.5], [3.2, 0]],
      blush: [[0, 0], [0.8, 1], [2.7, 1], [3.2, 0]],
      browAngle: [[0, 0], [0.5, -0.6], [2.7, -0.5], [3.2, 0]],
      mouthForm: [[0, 0], [0.5, -0.4], [3.2, 0]],
      handAngle: [[0, 0], [0.8, 4], [2.6, 4], [3.2, 0]]
    }
  },
  no: {
    label: "Shake head",
    dur: 1.9,
    tracks: {
      angleX: [[0, 0], [0.2, 13], [0.45, -13], [0.7, 12], [0.95, -10], [1.2, 5], [1.5, 0]],
      angleY: [[0, 0], [0.2, -3], [1.3, -3], [1.9, 0]],
      bodyAngleX: [[0, 0], [0.3, 1.5], [0.6, -1.5], [0.9, 1], [1.3, 0]],
      eyeOpen: [[0, 1], [0.15, 0], [1.4, 0], [1.9, 1]],
      eyeSmile: [[0, 0], [0.15, 1], [1.4, 1], [1.9, 0]],
      // closed mouth while shaking the head
      browAngle: [[0, 0], [0.2, -0.5], [1.4, -0.5], [1.9, 0]]
    }
  },
  wink: {
    label: "Wink",
    dur: 2,
    tracks: {
      angleZ: [[0, 0], [0.35, -13], [1.5, -12], [2, 0]],
      angleX: [[0, 0], [0.35, 9], [1.5, 8], [2, 0]],
      bodyAngleZ: [[0, 0], [0.5, -2], [1.5, -2], [2, 0]],
      eyeOpenL: [[0, 1], [0.25, 1], [0.4, 0], [1.4, 0], [1.6, 1]],
      eyeSmileL: [[0, 0], [0.3, 1], [1.5, 1], [1.7, 0]],
      mouthOpen: [[0, 0], [2, 0]],
      // wink with a closed smile
      mouthForm: [[0, 0], [0.35, -0.8], [2, 0]],
      blush: [[0, 0], [0.4, 0.5], [1.6, 0.5], [2, 0]]
    }
  },
  greet: {
    label: "Greeting",
    dur: 2.6,
    tracks: {
      angleY: [[0, 0], [0.7, -18], [1.2, -17], [1.9, 2], [2.6, 0]],
      bodyAngleX: [[0, 0], [0.8, 2], [1.8, 0]],
      bodyAngleZ: [[0, 0], [0.8, 1.5], [2, 0]],
      armAngle: [[0, 0], [0.8, 3], [2, 0]],
      eyeOpen: [[0, 1], [0.5, 0], [1.4, 0], [1.8, 1]],
      eyeSmile: [[0, 0], [0.5, 1], [1.6, 1], [2.3, 0.4], [2.6, 0]],
      mouthOpen: [[0, 0], [1.6, 0], [1.8, 0.3], [2.3, 0.2], [2.6, 0]],
      mouthForm: [[0, 0], [1.6, -0.8], [2.6, -0.3]],
      blush: [[0, 0], [1.6, 0.3], [2.6, 0]]
    }
  }
}, pn = {
  lookAround: {
    label: "Look around",
    dur: 5.2,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.25, -0.85], [1.5, -0.8], [1.8, 0.1], [2.1, 0.85], [3.4, 0.8], [3.7, 0], [5.2, 0]],
      gazeY: [[0, 0], [0.25, 0.15], [1.8, 0.25], [2.1, 0.1], [3.7, 0], [5.2, 0]],
      angleX: [[0, 0], [0.7, -20], [1.6, -18], [2.5, 19], [3.5, 17], [4.4, 0], [5.2, 0]],
      angleY: [[0, 0], [0.7, 3], [1.8, 5], [2.5, 3], [4.4, 0]],
      angleZ: [[0, 0], [0.8, 4], [1.8, 0], [2.6, -4], [4.4, 0]],
      bodyAngleX: [[0, 0], [1, -4], [2.8, 4], [4.6, 0]],
      bodyAngleZ: [[0, 0], [1, 1.5], [2.8, -1.5], [4.6, 0]],
      handAngle: [[0, 0], [1, -2], [2.8, 2], [4.6, 0]],
      browY: [[0, 0], [0.5, 0.35], [3.6, 0.3], [4.4, 0]],
      // curious: a quick inhale, held while looking, let out at the end
      breath: [[0, 0.2], [0.6, 0.85], [3.6, 0.7], [4.6, 0], [5.2, 0.1]]
    }
  },
  glance: {
    label: "Side glance",
    dur: 4.6,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.18, 0.9], [2.6, 0.85], [2.9, 0.15], [3.2, 0], [4.6, 0]],
      gazeY: [[0, 0], [0.18, 0.4], [2.6, 0.35], [3.2, 0]],
      angleX: [[0, 0], [0.6, 13], [2.6, 11], [3.6, 0]],
      angleY: [[0, 0], [0.6, 6], [2.6, 5], [3.6, 0]],
      angleZ: [[0, 0], [0.7, -5], [2.6, -4], [3.6, 0]],
      bodyAngleX: [[0, 0], [1, 2.5], [2.8, 2], [4, 0]],
      eyeOpen: [[0, 1], [0.3, 1.06], [2.5, 1.05], [2.8, 0.85], [3.4, 1]],
      browY: [[0, 0], [0.4, 0.4], [2.5, 0.35], [3.4, 0]],
      browAngle: [[0, 0], [0.4, -0.2], [2.5, -0.2], [3.4, 0]],
      breath: [[0, 0], [0.5, 0.6], [2.6, 0.55], [3.8, 0], [4.6, 0.3]]
    }
  },
  sway: {
    label: "Sway",
    dur: 7,
    idle: !0,
    tracks: {
      bodyAngleZ: [[0, 0], [1.6, 6], [3.4, -6], [5.2, 5], [7, 0]],
      bodyAngleX: [[0, 0], [1.6, 3], [3.4, -3], [5.2, 2.5], [7, 0]],
      angleZ: [[0, 0], [1.8, -10], [3.6, 10], [5.4, -8], [7, 0]],
      angleX: [[0, 0], [1.8, 6], [3.6, -6], [5.4, 5], [7, 0]],
      angleY: [[0, 0], [0.9, 3], [1.8, 0], [2.7, 3], [3.6, 0], [4.5, 3], [5.4, 0], [7, 0]],
      armAngle: [[0, 0], [1.6, 3], [3.4, -3], [5.2, 2], [7, 0]],
      handAngle: [[0, 0], [1.8, -4], [3.6, 4], [5.4, -3], [7, 0]],
      gazeX: [[0, 0], [1.8, -0.3], [3.6, 0.3], [5.4, -0.2], [7, 0]],
      eyeOpen: [[0, 1], [0.8, 0.82], [6.2, 0.82], [7, 1]],
      eyeSmile: [[0, 0], [0.8, 0.35], [6.2, 0.35], [7, 0]],
      // slow, even breaths in time with the sway
      breath: [[0, 0], [0.9, 1], [1.8, 0], [2.7, 1], [3.6, 0], [4.5, 1], [5.4, 0], [6.3, 0.8], [7, 0]]
    }
  },
  sigh: {
    label: "Sigh",
    dur: 5.6,
    idle: !0,
    tracks: {
      breath: [[0, 0], [1.3, 1.25], [1.9, 1.25], [3.6, 0], [5.6, 0]],
      angleY: [[0, 0], [1.3, 9], [1.9, 9], [3.3, -9], [4.6, -6], [5.6, 0]],
      angleZ: [[0, 0], [1.3, -3], [3.3, 5], [5.6, 0]],
      bodyAngleX: [[0, 0], [1.3, -2.5], [3.3, 2.5], [5.6, 0]],
      bodyAngleZ: [[0, 0], [1.9, 1], [3.3, -1.5], [5.6, 0]],
      armAngle: [[0, 0], [1.3, -2.5], [3.3, 2], [5.6, 0]],
      gazeY: [[0, 0], [1.2, 0.4], [2, 0.3], [3.2, -0.4], [4.8, -0.2], [5.6, 0]],
      eyeOpen: [[0, 1], [1, 0.95], [1.9, 0.6], [3.4, 0.6], [4.6, 0.78], [5.6, 1]],
      browY: [[0, 0], [1.3, 0.35], [3.2, -0.2], [5.6, 0]],
      browAngle: [[0, 0], [1.9, -0.4], [4.6, -0.35], [5.6, 0]]
    }
  },
  doze: {
    label: "Drowsy",
    dur: 7.2,
    idle: !0,
    tracks: {
      eyeOpen: [[0, 1], [1.8, 0.78], [3.2, 0.62], [4.5, 0.55], [4.75, 1.1], [5.6, 1.05], [7.2, 1]],
      angleY: [[0, 0], [1.8, -6], [3.2, -9], [4.5, -17], [4.75, 5], [5.6, 2], [7.2, 0]],
      angleZ: [[0, 0], [2, 4], [4.5, 10], [4.75, -2], [7.2, 0]],
      angleX: [[0, 0], [4.5, -4], [4.75, 3], [5.4, -6], [6.2, 5], [7.2, 0]],
      bodyAngleZ: [[0, 0], [4.5, 3], [4.8, -2], [7.2, 0]],
      bodyAngleX: [[0, 0], [4.5, 2], [4.8, -1.5], [7.2, 0]],
      armAngle: [[0, 0], [4.5, 3], [4.8, -2], [7.2, 0]],
      handAngle: [[0, 0], [4.5, 5], [4.8, -1], [7.2, 0]],
      gazeY: [[0, 0], [4.5, -0.4], [4.75, 0.2], [7.2, 0]],
      gazeX: [[0, 0], [4.8, 0], [5.3, -0.6], [6.1, 0.6], [6.8, 0]],
      browY: [[0, 0], [4.5, -0.35], [4.75, 0.8], [5.8, 0.3], [7.2, 0]],
      // long, slow, deepening breaths; a sharp inhale on waking
      breath: [[0, 0], [1.1, 0.7], [2.6, 0], [3.8, 0.6], [4.5, 0.2], [4.8, 1.1], [6, 0.2], [7.2, 0]]
    }
  },
  stretch: {
    label: "Stretch",
    dur: 6.2,
    idle: !0,
    tracks: {
      angleZ: [[0, 0], [1.3, -22], [2.3, -21], [3.8, 20], [4.8, 19], [6.2, 0]],
      angleY: [[0, 0], [1.3, 5], [2.3, 7], [3.1, -3], [3.8, 5], [4.8, 6], [6.2, 0]],
      angleX: [[0, 0], [1.3, -5], [3.8, 5], [6.2, 0]],
      bodyAngleZ: [[0, 0], [1.3, 4], [3.8, -4], [6.2, 0]],
      bodyAngleX: [[0, 0], [1.3, -2], [3.8, 2], [6.2, 0]],
      armAngle: [[0, 0], [1.3, 2], [3.8, -2], [6.2, 0]],
      eyeOpen: [[0, 1], [0.8, 0.62], [4.9, 0.62], [5.6, 1]],
      browAngle: [[0, 0], [1, -0.3], [4.9, -0.3], [5.8, 0]],
      breath: [[0, 0], [1.3, 1.1], [2.3, 0.9], [3.1, 0.2], [3.8, 1.1], [4.8, 0.9], [6.2, 0]]
    }
  },
  lean: {
    label: "Peek",
    dur: 4.8,
    idle: !0,
    tracks: {
      bodyAngleX: [[0, 0], [0.9, 6], [3.4, 6], [4.4, 0]],
      bodyAngleZ: [[0, 0], [0.9, -3], [3.4, -3], [4.4, 0]],
      angleX: [[0, 0], [0.9, 9], [2, 7], [2.6, 10], [3.4, 8], [4.4, 0]],
      angleY: [[0, 0], [0.9, -6], [3.4, -5], [4.4, 0]],
      angleZ: [[0, 0], [0.9, 10], [2.2, 12], [3.4, 9], [4.4, 0]],
      armAngle: [[0, 0], [0.9, -3], [3.4, -3], [4.4, 0]],
      handAngle: [[0, 0], [0.9, 3], [3.4, 3], [4.4, 0]],
      gazeY: [[0, 0], [0.6, 0.45], [3.4, 0.4], [4.2, 0]],
      gazeX: [[0, 0], [1.5, 0], [1.8, -0.3], [2.3, 0.2], [2.8, 0], [4.2, 0]],
      eyeOpen: [[0, 1], [0.6, 1.1], [3.4, 1.08], [4.2, 1]],
      browY: [[0, 0], [0.6, 0.45], [3.4, 0.4], [4.2, 0]],
      browAngle: [[0, 0], [0.6, -0.3], [3.4, -0.3], [4.2, 0]],
      blush: [[0, 0], [1.2, 0.25], [3.4, 0.25], [4.4, 0]],
      breath: [[0, 0], [0.8, 0.8], [3.4, 0.6], [4.4, 0], [4.8, 0.2]]
    }
  },
  hum: {
    label: "Listen",
    dur: 5.6,
    idle: !0,
    tracks: {
      angleY: [[0, 0], [0.45, -5], [0.9, 2], [1.35, -5], [1.8, 2], [2.25, -5], [2.7, 2], [3.15, -5], [3.6, 2], [4.05, -4], [4.8, 0]],
      angleZ: [[0, 0], [0.9, 8], [1.8, -8], [2.7, 8], [3.6, -8], [4.6, 0]],
      angleX: [[0, 0], [0.9, 4], [1.8, -4], [2.7, 4], [3.6, -4], [4.6, 0]],
      bodyAngleZ: [[0, 0], [0.9, -3], [1.8, 3], [2.7, -3], [3.6, 3], [4.6, 0]],
      bodyAngleX: [[0, 0], [1.8, 2], [3.6, -2], [4.8, 0]],
      handAngle: [[0, 0], [0.9, 3], [1.8, -3], [2.7, 3], [3.6, -3], [4.6, 0]],
      fingerTap: [[0, 0], [0.45, 1], [0.9, 0], [1.35, 1], [1.8, 0], [2.25, 1], [2.7, 0], [3.15, 1], [3.6, 0], [5.6, 0]],
      gazeX: [[0, 0], [0.9, 0.3], [1.8, -0.3], [2.7, 0.3], [3.6, -0.3], [4.6, 0]],
      eyeOpen: [[0, 1], [0.4, 0.72], [4.6, 0.72], [5.3, 1]],
      eyeSmile: [[0, 0], [0.4, 0.55], [4.6, 0.55], [5.3, 0]],
      blush: [[0, 0], [0.8, 0.3], [4.6, 0.3], [5.6, 0]],
      browY: [[0, 0], [0.5, 0.25], [4.6, 0.25], [5.4, 0]],
      breath: [[0, 0], [0.9, 0.9], [1.8, 0.2], [2.7, 0.9], [3.6, 0.2], [4.6, 0.8], [5.6, 0]]
    }
  },
  tap: {
    label: "Tap",
    dur: 5,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.3, -0.6], [2.2, -0.5], [2.5, -0.1], [2.8, -0.6], [4.2, -0.5], [4.7, 0]],
      gazeY: [[0, 0], [0.3, 0.55], [4.2, 0.5], [4.7, 0]],
      angleX: [[0, 0], [0.8, -11], [2.4, -9], [3, -12], [4.2, -10], [5, 0]],
      angleY: [[0, 0], [0.8, 8], [4.2, 7], [5, 0]],
      angleZ: [[0, 0], [0.8, 6], [2.4, 4], [3, 7], [4.2, 5], [5, 0]],
      bodyAngleX: [[0, 0], [1, -2], [4.2, -2], [5, 0]],
      handAngle: [[0, 0], [0.8, 3], [4.2, 3], [5, 0]],
      fingerTap: [
        [0, 0],
        [0.9, 0],
        [1.05, 1],
        [1.2, 0],
        [1.4, 1],
        [1.55, 0],
        [1.75, 1],
        [1.9, 0],
        [2.6, 0],
        [2.75, 1],
        [2.9, 0],
        [3.1, 1],
        [3.25, 0],
        [5, 0]
      ],
      browY: [[0, 0], [0.6, 0.3], [4.2, 0.25], [5, 0]],
      browAngle: [[0, 0], [0.6, -0.35], [4.2, -0.3], [5, 0]],
      eyeOpen: [[0, 1], [0.6, 0.9], [4.2, 0.9], [5, 1]],
      breath: [[0, 0], [0.8, 0.7], [2.2, 0.4], [3.2, 0.8], [4.4, 0], [5, 0.2]]
    }
  },
  readNote: {
    label: "Read script",
    dur: 2.6,
    idle: !0,
    tracks: {
      // a quick look down at the notes on the desk and back to the camera
      gazeY: [[0, 0], [0.2, -0.85], [1.5, -0.8], [1.75, 0], [2.6, 0]],
      gazeX: [[0, 0], [0.2, -0.15], [1.5, -0.1], [1.75, 0]],
      angleY: [[0, 0], [0.45, -9], [1.5, -8], [2, 1], [2.6, 0]],
      angleZ: [[0, 0], [0.5, 2], [1.6, 2], [2.6, 0]],
      eyeOpen: [[0, 1], [0.3, 0.78], [1.5, 0.78], [1.75, 1]],
      breath: [[0, 0.3], [0.8, 0.5], [1.8, 0.2], [2.6, 0.4]]
    }
  },
  waiting: {
    label: "Fidget",
    dur: 6.4,
    idle: !0,
    tracks: {
      // shifts her weight, checks the viewer, looks away, shifts back
      bodyAngleZ: [[0, 0], [0.9, 5], [2.4, 4], [3.3, -5], [5.2, -4], [6.4, 0]],
      bodyAngleX: [[0, 0], [0.9, 3], [3.3, -3], [5.2, -2], [6.4, 0]],
      angleZ: [[0, 0], [1, -6], [2.4, -4], [3.4, 6], [5.2, 5], [6.4, 0]],
      angleX: [[0, 0], [1.2, -8], [2.2, 2], [3.6, 12], [5, 10], [6.2, 0]],
      angleY: [[0, 0], [1.2, -3], [2.2, 2], [3.6, -2], [6.2, 0]],
      armAngle: [[0, 0], [0.9, 3], [3.3, -3], [5.2, -2], [6.4, 0]],
      handAngle: [[0, 0], [1.2, 3], [3.4, -3], [6.4, 0]],
      fingerTap: [[0, 0], [4.2, 0], [4.35, 1], [4.5, 0], [4.7, 1], [4.85, 0], [6.4, 0]],
      gazeX: [[0, 0], [0.9, -0.7], [1.9, -0.6], [2.1, 0], [2.7, 0], [2.9, 0.8], [5, 0.7], [5.4, 0], [6.4, 0]],
      gazeY: [[0, 0], [0.9, -0.2], [2.1, 0], [2.9, 0.3], [5.4, 0]],
      eyeOpen: [[0, 1], [2, 1], [2.2, 1.06], [2.8, 1.05], [3.1, 0.85], [5.4, 0.85], [6.2, 1]],
      browAngle: [[0, 0], [0.9, -0.35], [2, -0.35], [2.3, 0], [3.1, -0.4], [5.4, -0.35], [6.4, 0]],
      browY: [[0, 0], [2.2, 0.4], [2.8, 0.35], [3.2, 0], [6.4, 0]],
      breath: [[0, 0.3], [0.9, 0.8], [2, 0.3], [2.6, 0.9], [3.4, 0.2], [4.4, 0.8], [5.6, 0], [6.4, 0.2]]
    }
  },
  spaceOut: {
    label: "Daydream",
    dur: 7.4,
    idle: !0,
    tracks: {
      // gaze drifts up and away, breaths get slow and long, one slow blink
      gazeX: [[0, 0], [1.4, -0.55], [4.8, -0.6], [5.6, 0.1], [7, 0]],
      gazeY: [[0, 0], [1.4, 0.6], [4.8, 0.55], [5.6, 0], [7, 0]],
      angleX: [[0, 0], [2, -9], [4.8, -10], [6, 2], [7.4, 0]],
      angleY: [[0, 0], [2, 7], [4.8, 8], [6, -2], [7.4, 0]],
      angleZ: [[0, 0], [2, 9], [4.8, 11], [6, 2], [7.4, 0]],
      bodyAngleZ: [[0, 0], [2.2, 3], [4.8, 3.5], [6.4, 0]],
      bodyAngleX: [[0, 0], [2.2, -2], [4.8, -2], [6.4, 0]],
      handAngle: [[0, 0], [2.2, 4], [4.8, 5], [6.4, 0]],
      armAngle: [[0, 0], [2.2, 2], [4.8, 2], [6.4, 0]],
      eyeOpen: [[0, 1], [1.4, 0.8], [3, 0.8], [3.35, 0.56], [3.8, 0.8], [4.8, 0.8], [5.6, 1.04], [6.4, 1]],
      browY: [[0, 0], [1.6, 0.15], [4.8, 0.15], [5.6, 0.35], [6.6, 0]],
      breath: [[0, 0], [1.6, 0.9], [3.4, 0], [5, 0.9], [6.2, 0.1], [7.4, 0]]
    }
  }
};
function lr(e, t) {
  if (t <= e[0][0]) return e[0][1];
  const n = e.length - 1;
  if (t >= e[n][0]) return e[n][1];
  let o = 0;
  for (; t > e[o + 1][0]; ) o++;
  const [r, s] = e[o], [a, h] = e[o + 1], g = (p) => p <= 0 || p >= n ? 0 : (e[p + 1][1] - e[p - 1][1]) / (e[p + 1][0] - e[p - 1][0]), d = a - r, u = (t - r) / d, l = g(o) * d, c = g(o + 1) * d, m = u * u, f = m * u;
  return (2 * f - 3 * m + 1) * s + (f - 2 * m + u) * l + (-2 * f + 3 * m) * h + (f - m) * c;
}
const ct = {
  a: { open: 0.9, form: 0, label: "あ" },
  i: { open: 0.5, form: -0.85, label: "い" },
  u: { open: 0.4, form: 0.9, label: "う" },
  e: { open: 0.62, form: -0.4, label: "え" },
  o: { open: 0.75, form: 0.6, label: "お" },
  n: { open: 0, form: null, label: "ん" }
  // closes with the previous shape
}, cr = {
  a: "あかさたなはまやらわがざだばぱぁ",
  i: "いきしちにひみりぎじぢびぴぃ",
  u: "うくすつぬふむゆるぐずづぶぷぅゔ",
  e: "えけせてねへめれげぜでべぺぇ",
  o: "おこそとのほもよろをごぞどぼぽぉ"
}, no = {};
for (const [e, t] of Object.entries(cr)) for (const n of t) no[n] = e;
const hr = /* @__PURE__ */ new Set([..."まみむめもばびぶべぼぱぴぷぺぽ"]), ur = /* @__PURE__ */ new Set([..."あいうえおぁぃぅぇぉ"]), $n = { ゃ: "a", ゅ: "u", ょ: "o" }, fr = /* @__PURE__ */ new Set([..."、。，．,.！？!? 　…"]), mr = (e) => e.replace(/[ァ-ヶ]/g, (t) => String.fromCharCode(t.charCodeAt(0) - 96));
function pr(e, t = 0.14) {
  const n = [];
  for (const o of mr(e)) {
    const r = n[n.length - 1];
    if ($n[o] && r) {
      r.vowel = $n[o];
      continue;
    }
    if (o === "ー" && r) {
      r.dur += t;
      continue;
    }
    if (o === "っ") {
      n.push({ vowel: "n", dur: t * 0.8, onset: null });
      continue;
    }
    if (o === "ん") {
      n.push({ vowel: "n", dur: t, onset: null });
      continue;
    }
    if (fr.has(o)) {
      n.push({ vowel: "n", dur: t * 2.2, onset: null });
      continue;
    }
    const s = no[o];
    s && n.push({ vowel: s, dur: t, onset: hr.has(o) ? "lips" : ur.has(o) ? null : "consonant" });
  }
  return n;
}
function dr(e, t, n = 0.5) {
  if (n !== 0.5) return gr(e, t, n);
  let o = 0;
  for (const r of e) {
    if (t < o + r.dur) {
      const s = (t - o) / r.dur, a = ct[r.vowel], h = r.onset === "lips" ? 0.05 : r.onset === "consonant" ? 0.45 : 1, g = s < 0.35 ? h + (1 - h) * (s / 0.35) : 1;
      return { open: a.open * g, form: a.form, vowel: r.vowel };
    }
    o += r.dur;
  }
  return null;
}
function gr(e, t, n) {
  const o = n < 0.5 ? (0.5 - n) * 0.72 : 0;
  let r = 0, s = 0, a = null;
  for (const h of e) {
    let g = h.vowel;
    if (h.vowel === "n" ? o && h.dur <= 0.2 && a ? g = a : (s = 0, a = null) : ((!a || s >= o) && (a = h.vowel, s = 0), s += h.dur, o && (g = a)), t < r + h.dur) {
      const d = ct[g], u = h.onset === "lips" ? 0.05 : h.onset === "consonant" ? 0.45 : 1, l = n < 0.5 ? 1 - (1 - u) * n * 2 : u * (2 - n * 2), c = Math.min(h.dur * 0.35, 0.05), m = (t - r) / c;
      return { open: d.open * (m < 1 ? l + (1 - l) * m : 1), form: d.form, vowel: g };
    }
    r += h.dur;
  }
  return null;
}
const Pt = { ...mn, ...pn }, Un = { amp: 1, stiff: 1.8 }, yr = /^(angle|bodyAngle|armAngle|handAngle)/, vr = /* @__PURE__ */ new Set([
  "eyeOpen",
  "eyeOpenL",
  "eyeSmileL",
  "eyeSmile",
  "mouthOpen",
  "mouthForm",
  "blush",
  "browY",
  "browAngle"
]), Lt = (e, t, n) => {
  const o = Math.min(1, Math.max(0, (n - e) / (t - e)));
  return o * o * (3 - 2 * o);
};
function Bn(e, t) {
  const n = Math.floor(e), o = e - n, r = (a) => {
    const h = Math.sin((a + t * 57.3) * 127.1) * 43758.5453;
    return h - Math.floor(h);
  }, s = o * o * (3 - 2 * o);
  return (r(n) * (1 - s) + r(n + 1) * s) * 2 - 1;
}
const Ve = (e, t) => Bn(e, t) * 0.7 + Bn(e * 2.3, t + 9) * 0.3, Re = (e, t, n) => Math.max(t, Math.min(n, e));
function ht(e) {
  e.switchVowel = null, e.switchTime = e.switchWeight = e.switchGap = 0;
}
function br(e, t) {
  const { sample: n, confidence: o } = e;
  if (n && n === e.locked && o >= 0.55) {
    ht(e);
    return;
  }
  if (!n || n === e.locked) {
    e.switchVowel && (e.switchGap += t) > 0.05 && ht(e);
    return;
  }
  n !== e.switchVowel && (ht(e), e.switchVowel = n), e.switchGap = 0, e.switchTime += t, e.switchWeight += t * o, e.switchTime >= 0.15 && e.switchWeight >= 0.45 * e.switchTime && (e.locked = n, ht(e));
}
const dn = {
  normal: { label: "Neutral", p: {} },
  smile: { label: "Smile", p: { eyeOpen: 0, eyeSmile: 1, blush: 0.35, browY: 0.2 } },
  shy: { label: "Blush", p: { eyeOpen: 0.78, eyeSmile: 0.5, blush: 1, browAngle: -0.5, browY: -0.1, glance: [0.7, 0.35] } },
  jito: { label: "Half-lidded", p: { eyeOpen: 0.5, browY: -0.5, browAngle: 0.6 } },
  surprise: { label: "Surprise", p: { eyeOpen: 1.22, browY: 1, mouthOpen: 0.6, mouthForm: 0.6 } },
  wink: { label: "Wink", p: { eyeOpenL: 0, eyeSmileL: 1, blush: 0.3 } },
  // talking faces for AITuber OnAir emotion tags: eyes stay mostly open (closed / ^^ eyes are
  // what a single image fakes worst, and they would stay shut for a whole sentence)
  happyTalk: { label: "happy", p: { eyeOpen: 0.8, eyeSmile: 0.45, blush: 0.35, browY: 0.25, mouthForm: -0.5 } },
  sadTalk: { label: "sad", p: { eyeOpen: 0.78, browAngle: -0.8, browY: -0.2, mouthForm: 0.3, glance: [0, -0.35] } },
  angryTalk: { label: "angry", p: { eyeOpen: 0.72, browAngle: 0.85, browY: -0.55, mouthForm: 0.2 } },
  surprisedTalk: { label: "surprised", p: { eyeOpen: 1.18, browY: 0.9, mouthForm: 0.9 } },
  relaxedTalk: { label: "relaxed", p: { eyeOpen: 0.82, eyeSmile: 0.35, blush: 0.15, browY: 0.1 } }
}, In = {
  happy: ["happyTalk", "nod"],
  sad: ["sadTalk", "sigh"],
  angry: ["angryTalk", "no"],
  surprised: ["surprisedTalk", "surprise"],
  relaxed: ["relaxedTalk", "sway"],
  neutral: ["normal", null]
}, wr = {
  gazeX: [260, 0.9],
  gazeY: [260, 0.9],
  angleX: [55, 0.72],
  angleY: [55, 0.72],
  angleZ: [45, 0.75],
  bodyAngleX: [14, 0.9],
  bodyAngleZ: [12, 0.9],
  weightShift: [14, 0.9],
  armAngle: [20, 0.85],
  handAngle: [30, 0.8]
};
function xr(e) {
  const n = (e + 0.45) % 5, o = n < 2.5 ? -0.7 : 0.7, r = -o, s = n % 2.5;
  if (s >= 0.9) return r;
  const a = s / 0.9, h = a * a * a * (10 + a * (-15 + 6 * a));
  return o + (r - o) * h;
}
class Mr {
  /** @param {number[]} gazeCenter @param {boolean} [planted] @param {import('../rig/types').Rig|null} [armRig] */
  constructor(t, n = !1, o = null) {
    this.armRig = o, this.armFollow = 0, this.armVelocity = 0, this.planted = n, this.mode = "auto", this.P = Object.fromEntries(kt.map((r) => [r.id, r.def])), this.manual = { ...this.P }, this.cur = { ...this.P }, this.vel = Object.fromEntries(kt.map((r) => [r.id, 0])), this.expr = "normal", this.exprMix = {}, this.t = 0, this.blink = { t: 0, start: 1.5, double: !1 }, this.gaze = { x: 0, y: 0, next: 0 }, this.tap = { next: 4, until: -1 }, this.pointer = null, this.faceCenter = [...t], this.lipOpen = null, this.lipForm = 0, this.speaking = !1, this.voice = 0, this.mouth = 0, this.vowel = "a", this.vowelForm = 0, this.lipSync = Fn(), this.lipMotion = jn(this.lipSync), this.syllableArmed = !0, this.vowelVoteTime = 0, this.voiceHints = null, this.voicePeak = 0, this.voiceTrough = 0, this.kana = null, this.lipHold = null, this.emotionUntil = 0, this.talkGain = 1, this.play = null, this.autoMotion = !0, this.nextAuto = 14, this.autoIdle = !0, this.nextIdle = 3, this.lastAuto = null, this.onMotion = null;
  }
  setExpression(t) {
    this.expr = t;
  }
  hasMotion(t) {
    return t in Pt;
  }
  // ---- speech (driven from outside, e.g. by the TTS audio analyser) ----
  setVoiceLevel(t) {
    this.voice = Math.min(1, Math.max(0, Number(t) || 0));
  }
  /** @param {VoiceVowel | null} vowel */
  setVoiceVowel(t, n = 1) {
    if (t === null) {
      this.voiceHints && !this.kana && !this.lipHold && (this.vowelForm = ct[this.vowel].form), this.voiceHints = null;
      return;
    }
    if (t !== "a" && t !== "i" && t !== "u" && t !== "e" && t !== "o") return;
    const o = this.voiceHints ??= {
      sample: null,
      confidence: 0,
      locked: null,
      votes: { a: 0, i: 0, u: 0, e: 0, o: 0 },
      switchVowel: null,
      switchTime: 0,
      switchWeight: 0,
      switchGap: 0
    };
    o.confidence = Number.isNaN(n) ? 0 : Re(n, 0, 1), o.sample = o.confidence >= 0.25 ? t : null;
  }
  getVoiceVowel() {
    return this.speaking && this.voice >= 0.035 && !this.kana && !this.lipHold ? this.voiceHints?.locked ?? null : null;
  }
  setLipSync(t) {
    this.lipSync = Fn(t, this.lipSync), this.lipMotion = jn(this.lipSync);
  }
  setSpeaking(t) {
    t !== this.speaking && (this.speaking = !!t, t || (this.emotionUntil = this.t + 1.2, this.voice = 0));
  }
  /** `playMotion: false` changes only the face (a caller that picks motions itself). */
  setEmotion(t, { playMotion: n = !0 } = {}) {
    const o = In[t] ?? In.neutral;
    this.expr = o[0], this.emotionUntil = 1 / 0, o[1] && n && this.playMotion(o[1]);
  }
  /** Mouth shapes from kana text, without audio (preview / tuning). */
  /** @param {string} text @param {{ speed?: number, loop?: boolean }} [options] */
  speakKana(t, { speed: n, loop: o = !1 } = {}) {
    this.lipHold = null;
    const r = pr(t, n === void 0 ? 0.14 : 1 / Re(Number(n) || 7, 4, 12));
    this.kana = r.length ? { moras: r, t: 0, loop: o, duration: r.reduce((s, a) => s + a.dur, 0) } : null;
  }
  holdMouth(t) {
    this.kana = null, this.lipHold = Object.hasOwn(ct, t) ? t : null;
  }
  stopLipSync() {
    this.kana = null, this.lipHold = null, this.lipOpen = null, this.mouth = 0;
  }
  getLipSyncState() {
    return { active: this.kana !== null || this.lipHold !== null, open: this.P.mouthOpen, form: this.P.mouthForm };
  }
  // Mouth from the TTS loudness. A volume signal has no vowel information, so each syllable
  // (the voice dipping and rising again) gets one vowel at random, weighted towards a, and
  // keeps it until the next syllable: the drawn mouths must not change shape mid-syllable.
  // Syllables are found relative to the recent peak (not an absolute level), and the mouth
  // is scaled by where the voice sits between the recent trough and peak, so it closes in
  // the dip before each mora even when a loud voice never gets quiet.
  speechMouth(t) {
    if (this.kana || this.lipHold) {
      let m;
      if (this.lipHold ? m = ct[this.lipHold] : (this.kana.t += t, this.kana.loop && (this.kana.t %= this.kana.duration), m = dr(this.kana.moras, this.kana.t, this.lipSync.granularity)), !m)
        return this.kana = null, this.mouth > 0.01 ? [this.mouth *= this.lipSync.closeSpeed === 0.5 ? 0.6 : Math.exp(-t * this.lipMotion.kanaRelease), this.vowelForm] : null;
      const f = this.lipMotion.openness === 1 ? m.open : Math.min(1, m.open * this.lipMotion.openness), p = f > this.mouth ? 1 - Math.exp(-t * 30) : 1 - Math.exp(-t * this.lipMotion.kanaRelease);
      return this.mouth += (f - this.mouth) * p, m.form !== null && (this.vowelForm = m.form), [this.mouth, this.vowelForm];
    }
    const n = this.speaking ? this.voice : 0, o = 1 - Math.exp(-t * this.lipMotion.relax);
    this.voicePeak = n > this.voicePeak ? n : this.voicePeak + (n - this.voicePeak) * o, this.voiceTrough = n < this.voiceTrough ? n : this.voiceTrough + (n - this.voiceTrough) * o;
    const r = Math.max(this.voicePeak, 0.05), s = this.voiceHints;
    if (n < r * this.lipMotion.arm)
      this.syllableArmed = !0, this.vowelVoteTime = 0, s && n <= 0.075 && ht(s);
    else if (this.syllableArmed && n > r * this.lipMotion.trigger && n > 0.1) {
      this.syllableArmed = !1;
      const m = Math.random();
      this.vowel = m < 0.4 ? "a" : m < 0.58 ? "o" : m < 0.74 ? "e" : m < 0.88 ? "i" : "u", this.vowelVoteTime = 0.12, s && (s.votes = { a: 0, i: 0, u: 0, e: 0, o: 0 }, ht(s));
    }
    if (this.vowelVoteTime > 0) {
      if (this.vowelVoteTime = Math.max(0, this.vowelVoteTime - t), s) {
        s.sample && (s.votes[s.sample] += s.confidence);
        const [[m, f], [, p]] = Object.entries(s.votes).sort((y, b) => b[1] - y[1]);
        f > 0 && (this.vowelVoteTime === 0 || f >= 1.45 && f - p >= 0.45) && (s.locked = /** @type {VoiceVowel} */
        m, this.vowelVoteTime = 0);
      }
    } else s && n > 0.075 && br(s, t);
    s && (s.sample = null);
    const a = this.voicePeak - this.voiceTrough, h = a < r * this.lipMotion.range ? 1 : Math.max(0, (n - this.voiceTrough) / a), g = ct[s?.locked ?? this.vowel ?? "a"], d = Math.min(1, Math.pow(n, 0.7) * 1.15) * Math.pow(h, this.lipMotion.risePower), u = this.speaking ? Math.min(0.95, d) * (0.45 + 0.55 * g.open / 0.9) : 0, l = this.lipMotion.openness === 1 ? u : Math.min(1, u * this.lipMotion.openness), c = l > this.mouth ? 1 - Math.exp(-t * 40) : 1 - Math.exp(-t * this.lipMotion.audioRelease);
    return this.mouth += (l - this.mouth) * c, this.speaking && (this.vowelForm = g.form), this.speaking || this.mouth > 0.01 ? [this.mouth, this.vowelForm] : null;
  }
  // Breathing: inhale ~40% of the cycle, a slower exhale, a short pause at the bottom,
  // and a period that drifts between ~3.2 and 4.6 s so it never looks metronomic.
  breathValue(t) {
    this.breathPhase = (this.breathPhase ?? 0) + t / (this.breathPeriod ?? 3.8), this.breathPhase >= 1 && (this.breathPhase -= 1, this.breathPeriod = 3.2 + Math.random() * 1.4);
    const n = this.breathPhase;
    return n < 0.4 ? Lt(0, 0.4, n) : n < 0.88 ? 1 - Lt(0.4, 0.88, n) : 0;
  }
  // pick one at random, never the one that just played
  playRandom(t) {
    const n = t.filter((o) => o !== this.lastAuto);
    this.playMotion(n[Math.floor(Math.random() * n.length)]);
  }
  playMotion(t) {
    this.lastAuto = t, this.play = { id: t, t: 0 }, this.onMotion?.(t);
  }
  blinkValue(t) {
    const n = this.blink;
    if (n.t += t, n.t < n.start) return 1;
    const o = (n.t - n.start) / 0.17;
    return o >= 1 ? (n.double ? (n.double = !1, n.start = n.t + 0.07) : (n.start = n.t + 1.8 + Math.random() * 4.2, n.double = Math.random() < 0.18), 1) : o < 0.45 ? 1 - o / 0.45 : (o - 0.45) / 0.55;
  }
  update(t) {
    this.t += t;
    const n = this.t, o = {};
    for (const f of kt) o[f.id] = f.def;
    if (this.mode === "manual")
      Object.assign(o, this.manual);
    else if (this.mode === "auto") {
      if (o.angleX = Ve(n * 0.18, 1) * 10 + this.gaze.x * 11, o.angleY = Ve(n * 0.15, 2) * 6 - 1 + this.gaze.y * 7, o.angleZ = Ve(n * 0.12, 3) * 10, o.bodyAngleX = Ve(n * 0.1, 4) * 5 * (this.planted ? 0.35 : 1), o.bodyAngleZ = Ve(n * 0.09, 5) * 4 * (this.planted ? 0.35 : 1), o.weightShift = this.planted ? xr(n) : 0.7 * Math.sin(n * Math.PI * 2 / 5), o.armAngle = Ve(n * 0.14, 6) * 5, o.handAngle = Ve(n * 0.21, 7) * 5, n > this.gaze.next) {
        const f = Math.random();
        this.gaze.x = f < 0.45 ? 0 : (Math.random() * 2 - 1) * 0.8, this.gaze.y = f < 0.45 ? 0 : (Math.random() * 2 - 1) * 0.5, this.gaze.next = n + 0.8 + Math.random() * 2.5;
      }
      if (o.gazeX = this.gaze.x + o.angleX / 60, o.gazeY = this.gaze.y + o.angleY / 60, n > this.tap.next && (this.tap.until = n + 1.1, this.tap.next = n + 5 + Math.random() * 6), this.speaking) {
        this.nextIdle = Math.max(this.nextIdle, n + 2.5), this.nextAuto = Math.max(this.nextAuto, n + 6);
        const f = this.talkGain;
        this.talkNod = (this.talkNod ?? 0) + (this.voice * 7 * f - (this.talkNod ?? 0)) * Math.min(1, t * 6), o.angleY -= this.talkNod, o.angleX += Ve(n * 0.6, 11) * 5 * f, o.angleZ += Ve(n * 0.5, 12) * 4 * f;
      }
      !this.speaking && n > this.emotionUntil && (this.expr = "normal", this.emotionUntil = 1 / 0), this.speaking || (!this.play && this.autoMotion && n > this.nextAuto ? (this.playRandom(Object.keys(mn).filter((f) => f !== "surprise")), this.nextAuto = n + 15 + Math.random() * 10, this.nextIdle = Math.max(this.nextIdle, n + 5)) : !this.play && this.autoIdle && n > this.nextIdle && (this.playRandom(Object.keys(pn)), this.nextIdle = n + 5 + Math.random() * 5));
    } else if (this.mode === "mouse" && this.pointer) {
      const f = (this.pointer[0] - this.faceCenter[0]) / 500, p = (this.pointer[1] - this.faceCenter[1]) / 500;
      o.angleX = Re(f * 30, -30, 30), o.angleY = Re(-p * 30, -30, 30), o.angleZ = Re(-f * p * 25, -12, 12), o.bodyAngleX = Re(f * 10, -10, 10) * 0.6, o.gazeX = Re(f * 1.4, -1, 1), o.gazeY = Re(-p * 1.4, -1, 1), o.handAngle = Re(f * 4, -5, 5);
    }
    this.mode !== "manual" && (o.breath = this.breathValue(t), n < this.tap.until && (o.fingerTap = Math.max(0, Math.sin((this.tap.until - n) * Math.PI * 3.6)) ** 2));
    let r = null, s = 0;
    if (this.play) {
      const f = Pt[this.play.id];
      if (this.play.t += t, this.play.t >= f.dur)
        this.play = null, this.onMotion?.(null);
      else {
        r = {};
        for (const [p, y] of Object.entries(f.tracks))
          r[p] = lr(y, this.play.t) * (f.idle && yr.test(p) ? Un.amp : 1);
        s = Lt(0, 0.15, this.play.t) * (1 - Lt(f.dur - 0.25, f.dur, this.play.t));
        for (const [p, y] of Object.entries(r))
          ir.has(p) ? o[p] += y : p === "breath" ? o[p] += (y - o[p]) * s : vr.has(p) || (o[p] = Math.max(o[p], Math.max(0, y)));
      }
    }
    if (this.mode !== "manual" && (o.angleY += o.breath * 1.6), this.armRig?.arms && this.mode !== "manual") {
      const { arms: f, body: p, legs: y } = this.armRig, b = -o.bodyAngleZ / 10 * p.maxRoll + (y ? y.tilt * (1 - (y.spine ?? 0.7)) * o.weightShift : 0), i = Re(t, 0, 0.05), v = Math.ceil(i * 240);
      for (let A = 0; A < v; A++) {
        const _ = i / v;
        this.armVelocity += (100 * (-b * 0.65 - this.armFollow) - 18 * this.armVelocity) * _, this.armFollow += this.armVelocity * _;
      }
      const M = (f.swing ?? At.swing) * Math.PI / 180, x = f.inward ?? At.inward;
      for (const [A, _] of [["L", 1], ["R", -1]]) {
        const P = _ * this.armFollow, Z = M * (P < 0 ? x : 1);
        o[`armSwing${A}`] = Re((Z > 0 ? P / Z : 0) + (o.breath - 0.5) * 0.06, -1, 1), o[`elbowBend${A}`] = o.breath * 0.025;
      }
    }
    const a = dn[this.expr].p, h = ["eyeOpen", "eyeOpenL", "eyeSmileL", "eyeSmile", "mouthOpen", "mouthForm", "blush", "browY", "browAngle", "gx", "gy"], g = {
      eyeOpen: a.eyeOpen ?? 1,
      eyeOpenL: a.eyeOpenL ?? a.eyeOpen ?? 1,
      eyeSmileL: a.eyeSmileL ?? a.eyeSmile ?? 0,
      eyeSmile: a.eyeSmile ?? 0,
      mouthOpen: a.mouthOpen ?? 0,
      mouthForm: a.mouthForm ?? 0,
      blush: a.blush ?? 0,
      browY: a.browY ?? 0,
      browAngle: a.browAngle ?? 0,
      gx: a.glance?.[0] ?? 0,
      gy: a.glance?.[1] ?? 0
    }, d = 1 - Math.exp(-t * 9);
    for (const f of h)
      this.exprMix[f] === void 0 && (this.exprMix[f] = g[f]), this.exprMix[f] += (g[f] - this.exprMix[f]) * d;
    const u = this.exprMix, l = {};
    for (const f of kt) {
      const p = f.id;
      if (this.mode === "manual" && !r) {
        l[p] = o[p], this.cur[p] = o[p], this.vel[p] = 0;
        continue;
      }
      let [y, b] = wr[p] ?? [120, 0.95];
      r && /^angle|^body/.test(p) && (Pt[this.play?.id ?? ""]?.idle ? (y *= Un.stiff, b = 0.8) : /^angle/.test(p) && (y *= 4.5, b = 0.75));
      const i = 2 * Math.sqrt(y) * b;
      this.vel[p] += (y * (o[p] - this.cur[p]) - i * this.vel[p]) * t, this.cur[p] += this.vel[p] * t, l[p] = this.cur[p];
    }
    let c = 1;
    if (this.mode !== "manual" ? (c = this.blinkValue(t), l.eyeROpen = u.eyeOpen * c, l.eyeLOpen = u.eyeOpenL * c, l.eyeSmile = u.eyeSmile, l.eyeSmileL = u.eyeSmileL, l.mouthOpen = u.mouthOpen, l.mouthForm = u.mouthForm, l.blush = u.blush, l.browY = u.browY + (l.angleY > 0 ? l.angleY / 60 : 0) - (1 - c) * 0.18, l.browAngle = u.browAngle, l.gazeX = Re(l.gazeX + u.gx, -1, 1), l.gazeY = Re(l.gazeY + u.gy, -1, 1)) : l.eyeSmileL = l.eyeSmile, r) {
      const f = (y, b) => {
        l[y] += (b - l[y]) * s;
      }, p = (y) => Math.min(1.3, Math.max(0, y));
      "eyeOpen" in r && (f("eyeROpen", p(r.eyeOpen) * c), "eyeOpenL" in r || f("eyeLOpen", p(r.eyeOpen) * c)), "eyeOpenL" in r && f("eyeLOpen", p(r.eyeOpenL) * c), "eyeSmile" in r && (f("eyeSmile", r.eyeSmile), "eyeSmileL" in r || f("eyeSmileL", r.eyeSmile)), "eyeSmileL" in r && f("eyeSmileL", r.eyeSmileL);
      for (const y of ["mouthOpen", "mouthForm", "blush", "browY", "browAngle"])
        y in r && f(y, y === "mouthOpen" || y === "blush" ? Math.max(0, r[y]) : r[y]);
    }
    const m = this.speechMouth(t);
    return m ? (this.lipOpen = m[0], this.lipForm = m[1]) : this.lipOpen !== null && !this.speaking && !this.kana && (this.lipOpen = null), this.lipOpen !== null && (l.mouthOpen = Math.max(l.mouthOpen * 0.3, this.lipOpen), l.mouthForm = Re(this.lipForm, -1, 1)), this.P = l, l;
  }
}
const rt = {
  neutral: "normal",
  smile: "smile",
  shy: "shy",
  surprise: "surprise",
  halfLidded: "jito",
  angry: "angryTalk",
  sad: "sadTalk",
  wink: "wink"
}, Ar = { sad: { pitch: -6, gy: -0.45 } }, gt = (e, t, n) => Math.max(t, Math.min(n, e)), yt = Object.freeze({ eyeOpen: 1, eyeOpenL: 1, eyeSmile: 0, eyeSmileL: 0, blush: 0, browY: 0, browAngle: 0, mouthOpen: 0, mouthForm: 0, gx: 0, gy: 0, pitch: 0 });
function Er(e, t = {}, n = []) {
  const o = n instanceof Map ? n.get(e) : n.find((h) => h.name === e);
  if (o && !Object.hasOwn(rt, e)) {
    const h = o.parameters ?? {};
    return {
      eyeOpen: h.eyeOpen ?? 1,
      eyeOpenL: h.eyeOpenL ?? h.eyeOpen ?? 1,
      eyeSmile: h.eyeSmile ?? 0,
      eyeSmileL: h.eyeSmileL ?? h.eyeSmile ?? 0,
      blush: h.blush ?? 0,
      browY: h.browY ?? 0,
      browAngle: h.browAngle ?? 0,
      mouthOpen: h.mouthOpen ?? 0,
      mouthForm: h.mouthForm ?? 0,
      gx: h.gazeX ?? 0,
      gy: h.gazeY ?? 0,
      pitch: h.pitch ?? 0
    };
  }
  const r = dn[rt[e]]?.p ?? {}, s = Ar[e] ?? {}, a = e === "neutral" ? void 0 : t[e]?.mouthOpen;
  return {
    eyeOpen: r.eyeOpen ?? 1,
    eyeOpenL: r.eyeOpenL ?? r.eyeOpen ?? 1,
    eyeSmile: r.eyeSmile ?? 0,
    eyeSmileL: r.eyeSmileL ?? r.eyeSmile ?? 0,
    blush: r.blush ?? 0,
    browY: r.browY ?? 0,
    browAngle: r.browAngle ?? 0,
    mouthOpen: a ?? r.mouthOpen ?? 0,
    mouthForm: r.mouthForm ?? 0,
    gx: r.glance?.[0] ?? 0,
    gy: s.gy ?? r.glance?.[1] ?? 0,
    pitch: s.pitch ?? 0
  };
}
function Sr(e, t) {
  const n = { ...e };
  return n.eyeROpen = (e.eyeROpen ?? 1) * t.eyeOpen, n.eyeLOpen = (e.eyeLOpen ?? 1) * t.eyeOpenL, n.eyeSmile = Math.max(e.eyeSmile ?? 0, t.eyeSmile), n.eyeSmileL = Math.max(e.eyeSmileL ?? e.eyeSmile ?? 0, t.eyeSmileL), n.blush = Math.max(e.blush ?? 0, t.blush), n.browY = gt((e.browY ?? 0) + t.browY, -1, 1), n.browAngle = gt((e.browAngle ?? 0) + t.browAngle, -1, 1), n.mouthOpen = Math.max(e.mouthOpen ?? 0, t.mouthOpen), t.mouthOpen > (e.mouthOpen ?? 0) && (n.mouthForm = t.mouthForm), n.gazeX = gt((e.gazeX ?? 0) + t.gx, -1, 1), n.gazeY = gt((e.gazeY ?? 0) + t.gy, -1, 1), n.angleY = gt((e.angleY ?? 0) + t.pitch, -30, 30), n;
}
class Or {
  /** @type {string} */
  name = "neutral";
  mix = { ...yt };
  /**
   * @param {Record<string, { mouthOpen?: number }>} [settings] parsed per-expression settings
   * @param {import('./custom-expressions').CustomExpression[]} [customExpressions]
   */
  constructor(t = {}, n = []) {
    this.settings = t, this.customExpressions = new Map(n.map((o) => [o.name, o]));
  }
  /** @param {string} name */
  set(t) {
    this.name = Object.hasOwn(rt, t) || this.customExpressions.has(t) ? t : "neutral";
  }
  get activeCustom() {
    return this.customExpressions.get(this.name) ?? null;
  }
  /** True while an expression is shown or still fading out. */
  get active() {
    return this.name !== "neutral" || Object.keys(yt).some((t) => Math.abs(this.mix[t] - yt[t]) > 1e-3);
  }
  apply(t, n) {
    if (!this.active)
      return this.mix = { ...yt }, t;
    const o = Er(this.name, this.settings, this.customExpressions), r = 1 - Math.exp(-Math.max(0, n) * 12);
    for (const s of Object.keys(yt)) this.mix[s] += (o[s] - this.mix[s]) * r;
    return Sr(t, this.mix);
  }
}
const Tr = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/, kr = /^eyes_[A-Za-z0-9_-]{1,58}$/, Rr = /^mouth_[A-Za-z0-9_-]{1,58}$/, Nn = 64, Yn = {
  eyeOpen: [0, 1.3],
  eyeOpenL: [0, 1.3],
  eyeSmile: [0, 1],
  eyeSmileL: [0, 1],
  blush: [0, 1],
  browY: [-1, 1],
  browAngle: [-1, 1],
  mouthOpen: [0, 1],
  mouthForm: [-1, 1],
  gazeX: [-1, 1],
  gazeY: [-1, 1],
  pitch: [-30, 30]
};
function Lr(e) {
  return typeof e == "string" && Tr.test(e) && !Object.hasOwn(rt, e) && !Object.hasOwn(Object.prototype, e) && e !== "prototype";
}
function oo(e, t) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new TypeError(`${t}: expected an object`);
  const n = Object.getPrototypeOf(e);
  if (n !== Object.prototype && n !== null) throw new TypeError(`${t}: expected a plain object`);
  return e;
}
function _r(e, t) {
  const n = oo(e, t), o = {};
  for (const r of Object.keys(Yn)) {
    if (!Object.hasOwn(n, r)) continue;
    const s = n[r], [a, h] = Yn[r];
    if (typeof s != "number" || !Number.isFinite(s) || s < a || s > h)
      throw new RangeError(`${t}.${r}: expected a number from ${a} to ${h}`);
    o[r] = s;
  }
  return o;
}
function ro(e) {
  if (!Array.isArray(e) || e.length > Nn)
    throw new TypeError(`expected an array of up to ${Nn} expressions`);
  const t = /* @__PURE__ */ new Set();
  return Array.from(e, (n, o) => {
    const r = `[${o}]`, { name: s, label: a, eyes: h, blink: g, mouth: d, parameters: u, overlays: l } = oo(n, r);
    if (!Lr(s)) throw new TypeError(`${r}.name: invalid or reserved expression ID`);
    if (t.has(s)) throw new TypeError(`${r}.name: duplicate expression ID "${s}"`);
    t.add(s);
    const c = { name: s };
    if (a !== void 0) {
      if (typeof a != "string" || !a.trim() || a.trim().length > 64)
        throw new TypeError(`${r}.label: expected 1–64 characters`);
      c.label = a.trim();
    }
    if (h !== void 0) {
      if (typeof h != "string" || !kr.test(h)) throw new TypeError(`${r}.eyes: invalid eye sprite name`);
      c.eyes = h;
    }
    if (g !== void 0) {
      if (typeof g != "boolean") throw new TypeError(`${r}.blink: expected a boolean`);
      c.blink = g;
    }
    if (d !== void 0) {
      if (typeof d != "string" || !Rr.test(d)) throw new TypeError(`${r}.mouth: invalid mouth sprite name`);
      c.mouth = d;
    }
    if (u !== void 0 && (c.parameters = _r(u, `${r}.parameters`)), l !== void 0) {
      if (!Array.isArray(l) || l.length > 16)
        throw new TypeError(`${r}.overlays: expected an array of up to 16 overlay names`);
      const m = Array.from(l, (f) => {
        if (typeof f != "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(f))
          throw new TypeError(`${r}.overlays: invalid overlay name`);
        return f;
      });
      if (new Set(m).size !== m.length) throw new TypeError(`${r}.overlays: duplicate overlay name`);
      c.overlays = m;
    }
    return c;
  });
}
const zn = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function gn(e) {
  if (!zn(e)) throw new TypeError("expressions: expected an object");
  const t = {};
  for (const [n, o] of Object.entries(e)) {
    if (n === "neutral" || !Object.hasOwn(rt, n)) continue;
    if (!zn(o)) throw new TypeError(`expressions.${n}: expected an object`);
    const r = {}, s = o.mouthOpen;
    if (s !== void 0) {
      if (typeof s != "number" || !Number.isFinite(s) || s < 0 || s > 1)
        throw new RangeError(`expressions.${n}.mouthOpen: expected 0–1`);
      r.mouthOpen = s;
    }
    t[n] = r;
  }
  return t;
}
function Fr(e = {}, t = {}) {
  const n = {};
  for (const o of /* @__PURE__ */ new Set([...Object.keys(e), ...Object.keys(t)]))
    n[o] = { ...e[o], ...t[o] };
  return n;
}
const Xn = ["ball", "low", "crease", "lash"], Vt = /* @__PURE__ */ new Map(), Ht = /* @__PURE__ */ new Map();
async function jr(e) {
  return Ht.has(e) || Ht.set(e, fetch(e).then((t) => {
    if (!t.ok) throw new Error(`failed to load ${e}`);
    return t.json();
  })), Ht.get(e);
}
function $r(e) {
  if (Vt.has(e)) return Vt.get(e);
  const t = so(e);
  return Vt.set(e, t), t;
}
function so(e, t = e) {
  return new Promise((n, o) => {
    const r = new Image();
    r.onload = () => n(r), r.onerror = () => o(new Error(`failed to load ${t}`)), r.src = e;
  });
}
function Zt(e, t) {
  const n = /* @__PURE__ */ new Set();
  let o = !1;
  return {
    async load(r, s) {
      if (!e) return $r(t(r, s));
      const a = e.readBytes(r);
      if (typeof createImageBitmap != "function") {
        let d = "";
        for (let u = 0; u < a.length; u += 32768)
          d += String.fromCharCode(...a.subarray(u, u + 32768));
        return so("data:image/png;base64," + btoa(d), r);
      }
      const h = new Blob([new Uint8Array(a)], { type: "image/png" }), g = await createImageBitmap(h, {
        imageOrientation: "from-image",
        premultiplyAlpha: "premultiply"
      });
      return o ? g.close() : n.add(g), g;
    },
    dispose() {
      o = !0;
      for (const r of n) r.close();
      n.clear();
    }
  };
}
function ao(e, t) {
  const n = document.createElement("canvas");
  n.width = e.width, n.height = e.height;
  const o = n.getContext("2d");
  o.drawImage(e, 0, 0);
  const r = o.getImageData(0, 0, n.width, n.height).data, s = new Uint8Array(n.width * n.height);
  for (let a = 0; a < s.length; a++) s[a] = r[a * 4 + t];
  return s;
}
const Qe = (e) => ao(e, 3);
function Ur(e, [t, n, o, r]) {
  const s = document.createElement("canvas");
  return s.width = o, s.height = r, s.getContext("2d").drawImage(e, t, n, o, r, 0, 0, o, r), s;
}
function Br(e, t) {
  const [n, o] = e.t.pivot, r = e.dir, s = e.pts, a = (m, f, p) => {
    const y = Math.min(1, Math.max(0, (p - m) / (f - m)));
    return y * y * (3 - 2 * y);
  }, h = Math.cos(e.phi[0]), g = Math.sin(e.phi[0]), d = Math.cos(e.phi[1]), u = Math.sin(e.phi[1]), l = t.rest, c = t.pos;
  for (let m = 0; m < l.length; m += 2) {
    const f = l[m] - n, p = l[m + 1] - o, y = f * r[0] + p * r[1], b = s[0][0] + f * h - p * g, i = s[0][1] + f * g + p * h, v = f - r[0] * e.L1, M = p - r[1] * e.L1, x = s[1][0] + v * d - M * u, A = s[1][1] + v * u + M * d, _ = a(e.L1 * 0.55, e.L1 * 1.35, y);
    c[m] = b + (x - b) * _, c[m + 1] = i + (A - i) * _;
  }
}
async function Ir(e, t) {
  if (!t.assets && t.assetsBase === void 0)
    throw new Error("createMeshAvatar requires assets or assetsBase.");
  const n = (t.assetsBase ?? "").replace(/\/?$/, "/"), o = (l, c) => {
    if (t.assets) {
      if (!t.assets[l]) throw new Error(`Missing project asset: ${l}`);
      return t.assets[l];
    }
    return `${n}${l}${c === void 0 ? "" : `?b=${c}`}`;
  }, r = To(t.assets), s = (l) => r ? r.readJson(l) : jr(o(l)), a = Zt(r, o), h = Zt(r, o), g = Zt(r, o), d = { metadata: s, required: a, spriteImages: h, overlayImages: g, archive: r, disposeResources: u, renderer: null };
  function u() {
    try {
      d.renderer?.destroy();
    } finally {
      a.dispose(), h.dispose(), g.dispose();
    }
  }
  try {
    return await Nr(e, t, d);
  } catch (l) {
    throw u(), l;
  }
}
async function Nr(e, t, n) {
  const { metadata: o, required: r, spriteImages: s, overlayImages: a, archive: h, disposeResources: g } = n, d = t.customExpressions === void 0 ? [] : ro(t.customExpressions), u = t.rig, l = Fo(u), {
    IMG: c,
    EYES: m,
    baseWeights: f,
    deformBase: p,
    eyePartY: y,
    eyePartAlpha: b,
    handWeights: i,
    handFrame: v,
    deformHand: M,
    TASSELS: x
  } = l, { Renderer: A, buildGrid: _ } = Zo(l, u), { Physics: P } = Wo(l, u), { Cloth: Z } = er(l, u), $ = u.cloth ?? [], { createSprites: H } = nr(l, u), F = await o("layers.json"), Y = [$.length ? "base_cloth" : "base", ...u.hand ? ["hand"] : [], ...x.map((j) => j.name), ...$.map((j) => `cloth_${j.name}`), ...[0, 1].flatMap((j) => Xn.map((C) => `eye${j}_${C}`)), "hairmask"], N = Object.fromEntries(await Promise.all(Y.map(async (j) => [j, await r.load(`${j}.png`, F.build)])));
  $.length && (N.base = N.base_cloth);
  const L = ao(N.hairmask, 0), T = (j, C) => L[Math.min(c.h - 1, Math.max(0, Math.round(C))) * c.w + Math.min(c.w - 1, Math.max(0, Math.round(j)))] / 255, E = new A(e, { padTop: t.padTop ?? u.view.padTop, padSide: t.padSide ?? u.view.padSide, fit: t.fit, viewport: t.viewport });
  n.renderer = E;
  const O = { base: [0, 0, c.w, c.h], ...F.layers }, U = new Z(), B = (j) => {
    const C = `cloth_${j.name}`, ae = _(O[C], u.mesh.clothCell ?? 8, Qe(N[C]), N[C].width);
    U.attach(j.name, ae), E.addLayer(C, N[C], ae);
  };
  $.filter((j) => j.behind).forEach(B);
  const S = _(O.base, u.mesh.baseCell, Qe(N.base), N.base.width, u.mesh.fine), q = [];
  for (let j = 0; j < S.rest.length / 2; j++) {
    const C = S.rest[j * 2], ae = S.rest[j * 2 + 1];
    q.push(f(C, ae, T(C, ae)));
  }
  E.addLayer("base", N.base, S, { face: !0 });
  const W = [];
  m.forEach((j, C) => {
    for (const ae of Xn) {
      const he = `eye${C}_${ae}`, ge = _(O[he], ae === "ball" ? u.mesh.eyeBallCell : u.mesh.eyeCell, Qe(N[he]), N[he].width), be = [];
      for (let Ee = 0; Ee < ge.rest.length / 2; Ee++) be.push(f(ge.rest[Ee * 2], ge.rest[Ee * 2 + 1], 0));
      const Me = E.addLayer(he, N[he], ge, { eyeBall: ae === "ball" ? C : void 0 });
      W.push({ e: j, eye: C, part: ae, mesh: ge, W: be, layer: Me });
    }
  });
  let J = null;
  try {
    {
      const j = await o("sprites/sprites.json"), C = Object.fromEntries(await Promise.all(Object.keys(j.layers).map(async (ae) => [ae, await s.load(`sprites/${ae}.png`, j.build)])));
      J = H(E, j, C, _, Qe);
    }
  } catch (j) {
    s.dispose(), console.warn("eye / mouth sprites not loaded:", j);
  }
  $.filter((j) => !j.behind).forEach(B);
  let ee = null;
  try {
    const j = await o("overlays/overlays.json"), C = Object.fromEntries(await Promise.all(j.overlays.map(async (ae) => [ae.name, await a.load(`overlays/${ae.file}`)])));
    ee = ar(E, j, C, _, Qe, f, u.mesh.spriteCell, c.w, c.h, Ur);
  } catch (j) {
    a.dispose(), (h ? h.has("overlays/overlays.json") : t.assets?.["overlays/overlays.json"]) && console.warn("overlay layers not loaded:", j);
  }
  const re = x.map((j) => {
    const C = _(O[j.name], u.mesh.tasselCell, Qe(N[j.name]), N[j.name].width);
    return E.addLayer(j.name, N[j.name], C);
  }), se = u.hand ? _(O.hand, u.mesh.handCell, Qe(N.hand), N.hand.width) : { rest: [], pos: [] }, z = [];
  for (let j = 0; j < se.rest.length / 2; j++) z.push(i(se.rest[j * 2], se.rest[j * 2 + 1]));
  u.hand && E.addLayer("hand", N.hand, se);
  const oe = new P(), w = new Mr(u.view.gazeCenter ?? [u.head.cx, u.head.cy], !!u.legs, u.arms ? u : null);
  t.lipSync !== void 0 && w.setLipSync(t.lipSync);
  const R = /* @__PURE__ */ new Set();
  w.onMotion = (j) => {
    for (const C of R) C(j);
  };
  let k = {}, I = 1, V = {}, D = {};
  const X = new Or(
    t.expressions === void 0 ? void 0 : gn(t.expressions),
    d
  ), Q = Object.freeze([
    ...Object.entries(rt).map(([j, C]) => ({
      id: j,
      label: dn[C].label.replace(/^[a-z]/, (ae) => ae.toUpperCase()),
      custom: !1
    })),
    ...d.map(({ name: j, label: C }) => ({ id: j, label: C ?? j, custom: !0 }))
  ]);
  let K = [];
  const ie = () => ee?.set([.../* @__PURE__ */ new Set([...K, ...X.activeCustom?.overlays ?? []])]);
  let te = !0;
  const ne = [0, 0];
  function le(j) {
    const C = { ...w.update(j) };
    for (const [ge, be] of Object.entries(k)) {
      const Me = I * (V[ge] ?? 1);
      C[ge] = Me === 1 ? be : (C[ge] ?? 0) + (be - (C[ge] ?? 0)) * Me;
    }
    w.lipOpen !== null && (C.mouthOpen = w.P.mouthOpen, (!t.preserveMouthForm || k.mouthForm === void 0 || w.speaking && w.voiceHints?.locked) && (C.mouthForm = w.P.mouthForm));
    const ae = X.apply(C, j), he = te ? ae : C;
    return te && X.activeCustom && w.lipOpen !== null && (he.mouthOpen = C.mouthOpen, he.mouthForm = C.mouthForm), D = he, he;
  }
  function ce(j) {
    const C = le(j), ae = oe.step(C, j), he = S.pos, ge = S.rest;
    for (let ue = 0; ue < q.length; ue++)
      p(ge[ue * 2], ge[ue * 2 + 1], q[ue], C, ae, ne), he[ue * 2] = ne[0], he[ue * 2 + 1] = ne[1];
    const be = (ue, st) => J?.eyesDrawn[st] ? 1 : ue;
    for (const ue of W) {
      const st = be(ue.eye === 0 ? C.eyeROpen : C.eyeLOpen, ue.eye), wn = ue.eye === 0 ? C.eyeSmile : C.eyeSmileL ?? C.eyeSmile;
      ue.layer.alpha = b(ue.part, st, wn);
      const xn = ue.mesh.rest, Mn = ue.mesh.pos;
      for (let Ke = 0; Ke < ue.W.length; Ke++) {
        const An = xn[Ke * 2], Mo = xn[Ke * 2 + 1];
        p(An, y(ue.e, ue.part, An, Mo, st, wn), ue.W[Ke], C, ae, ne), Mn[Ke * 2] = ne[0], Mn[Ke * 2 + 1] = ne[1];
      }
    }
    const Me = J?.update(C, ae, j, rr(X.activeCustom, X.name, w.mode === "manual" ? null : w.expr));
    if (Me) for (const ue of W) Me.eyes[ue.eye] && (ue.layer.alpha = 0);
    ee?.update(C, ae, p, ne);
    const Ee = se.pos, Ue = se.rest, Je = v(C);
    for (let ue = 0; ue < z.length; ue++)
      M(Ue[ue * 2], Ue[ue * 2 + 1], z[ue], C, Je, ne), Ee[ue * 2] = ne[0], Ee[ue * 2 + 1] = ne[1];
    oe.chains.forEach((ue, st) => Br(ue, re[st].mesh)), $.length && (U.step(C, j, ae), U.deform());
    const Ye = u.view.irisTravel ?? 7;
    E.draw({
      angleX: C.angleX,
      angleY: C.angleY,
      angleZ: C.angleZ,
      eyes: [
        be(C.eyeROpen, 0),
        C.eyeSmile,
        C.gazeX * Ye,
        -C.gazeY * Ye * 0.6,
        be(C.eyeLOpen, 1),
        C.eyeSmileL ?? C.eyeSmile,
        C.gazeX * Ye * 0.85,
        -C.gazeY * Ye * 0.6
      ],
      // with sprites the drawn mouths replace the shader-painted one
      mouthOpen: Me?.mouthDrawn ? 0 : C.mouthOpen,
      mouthForm: C.mouthForm,
      cheek: C.blush,
      showMesh: !1,
      originalAlpha: 0,
      joints: []
    });
  }
  let pe = 0, fe = performance.now(), xe = !1;
  const Ne = (j) => {
    const C = Math.min(0.05, (j - fe) / 1e3);
    fe = j, ce(C), pe = requestAnimationFrame(Ne);
  };
  return t.manual || (pe = requestAnimationFrame(Ne)), {
    motions: [
      ...Object.entries(mn).map(([j, C]) => ({ id: j, label: C.label, idle: !1 })),
      ...Object.entries(pn).map(([j, C]) => ({ id: j, label: C.label, idle: !0 }))
    ],
    expressions: Q,
    setParameters(j, C = 1, ae = {}) {
      k = { ...j }, I = Math.min(1, Math.max(0, Number(C) || 0)), V = Object.fromEntries(Object.entries(ae ?? {}).map(([he, ge]) => [he, Math.min(1, Math.max(0, Number(ge) || 0))]));
    },
    getParameters() {
      return { ...D };
    },
    /** 0..1 loudness of the voice being played (e.g. normalised RMS). */
    setVoiceLevel(j) {
      w.setVoiceLevel(j);
    },
    setVoiceVowel(j, C) {
      w.setVoiceVowel(j, C);
    },
    getVoiceVowel() {
      return w.getVoiceVowel();
    },
    /** Partial mouth-movement settings; omitted fields retain their current values. */
    setLipSync(j) {
      w.setLipSync(j);
    },
    /** true while TTS audio is playing: idle motions pause and the head nods along. */
    setSpeaking(j) {
      w.setSpeaking(j);
    },
    /** AITuber OnAir emotion tag: happy / sad / angry / surprised / relaxed / neutral (or null). */
    setEmotion(j, C) {
      w.setEmotion(j, C);
    },
    /** Live expression layered over tracking (see OVERLAY_EXPRESSIONS); 'neutral' clears it. */
    // parameters:false selects drawn expression sprites without changing numeric parameters.
    setExpression(j, { parameters: C = !0 } = {}) {
      X.set(j), te = C, d.length && ie();
    },
    /** Show the named overlay layers (built/overlays/overlays.json) and hide the others. */
    setOverlays(j) {
      if (!d.length) {
        ee?.set(j);
        return;
      }
      K = [...j], ie();
    },
    /**
     * @overload
     * @param {{ includeCustom: true }} options
     * @returns {{ name: string, active: boolean }}
     */
    /**
     * @overload
     * @returns {{ name: keyof typeof OVERLAY_EXPRESSIONS, active: boolean }}
     */
    /** @param {{ includeCustom?: boolean }} [options] */
    getExpression({ includeCustom: j = !1 } = {}) {
      return { name: j || !X.activeCustom ? X.name : "neutral", active: X.active };
    },
    /** How much the head moves with the voice while speaking (1 = default, calmer below). */
    setTalkGain(j) {
      w.talkGain = Math.max(0, Number(j) || 0);
    },
    /** Play a motion or idle motion by id (see `motions`). */
    play(j) {
      w.hasMotion(j) && w.playMotion(j);
    },
    /** Move the mouth through the vowels of kana text (no audio; for previews). */
    speakKana(j, C) {
      w.speakKana(String(j ?? ""), C);
    },
    holdMouth(j) {
      w.holdMouth(j);
    },
    stopLipSync() {
      w.stopLipSync();
    },
    getLipSyncState() {
      return w.getLipSyncState();
    },
    setAutoIdle(j) {
      w.autoIdle = !!j;
    },
    setLighting(j) {
      E.setLighting(j);
    },
    /** Show { scale, x, y } of the source image from the next frame; null restores the configured fit and padding. */
    setViewport(j) {
      E.setViewport(j);
    },
    getLightingStats() {
      return { ...E.lightingStats };
    },
    setAutoMotion(j) {
      w.autoMotion = !!j;
    },
    /** Hair / tassel sway multiplier (1 = default). */
    setSwayGain(j) {
      oe.gain = j, U.gain = j;
    },
    setClothTuning(j, C) {
      U.setTuning(j, C);
    },
    /** Called with the motion id when a motion starts and with null when it ends. */
    onMotion(j) {
      return R.add(j), () => R.delete(j);
    },
    /** Advance the simulation by `sec` and draw (for tests / hidden tabs). */
    advance(j, C = 60) {
      if (!xe)
        if (j === 0) ce(0);
        else for (let ae = 0; ae < Math.round(j * C); ae++) ce(1 / C);
    },
    /** Update motion and lip sync without drawing a hidden preview. */
    advanceParameters(j) {
      xe || le(j);
    },
    destroy() {
      xe || (xe = !0, cancelAnimationFrame(pe), R.clear(), g());
    }
  };
}
const ps = Object.keys(rt);
async function Yr(e, t) {
  return Ir(e, { ...t, rig: un(t.rig) });
}
const Bt = (e, t = 0, n = 1) => Math.min(n, Math.max(t, e)), vt = 512, je = 10, _t = 125, Ft = 25, Xe = 135, bt = (e) => ({ level: e, vowel: null, confidence: 0 });
function io(e, t = 1) {
  if (!e.length) return 0;
  let n = 0;
  for (const r of e) n += r * r;
  const o = (Math.sqrt(n / e.length) - 8e-3) * Bt(Number.isFinite(t) ? t : 0, 0, 10) * 5;
  return Number.isFinite(o) ? Bt(o) : 0;
}
function zr({ gain: e = 1 } = {}) {
  const t = new Float64Array(vt), n = new Float64Array(vt), o = new Float64Array(vt), r = new Float64Array(vt), s = new Float64Array(je + 1), a = new Float64Array(je + 1), h = new Float64Array(Xe * je), g = new Float64Array(Xe * je), d = new Float64Array(Xe), u = new Float64Array(Xe), l = new Float64Array(Xe + 1);
  let c = new Float64Array(0), m = 1, f = 0, p = 0, y = 0, b = 0, i = 0, v = !1;
  function M(L) {
    p = L, m = Math.max(1, Math.min(Math.round(L / 8e3), Math.floor(L / 7200))), f = L / m;
    const T = 6 * m;
    c = new Float64Array(2 * T + 1);
    const E = 0.43 / m;
    let O = 0;
    for (let U = -T; U <= T; U++) {
      const S = (U === 0 ? 2 * E : Math.sin(2 * Math.PI * E * U) / (Math.PI * U)) * (0.5 + 0.5 * Math.cos(Math.PI * U / T));
      c[U + T] = S, O += S;
    }
    for (let U = 0; U < c.length; U++) c[U] /= O;
    for (let U = 0; U < Xe; U++) {
      const B = 2 * Math.PI * (_t + U * Ft) / f;
      d[U] = 2 * Math.cos(B);
      for (let S = 0; S < je; S++)
        h[U * je + S] = Math.cos(B * (S + 1)), g[U * je + S] = Math.sin(B * (S + 1));
    }
  }
  function x(L) {
    const T = Math.min(vt, Math.floor((L.length - c.length) / m) + 1);
    if (T < 105) return 0;
    let E = 0;
    const O = L.length - c.length - (T - 1) * m;
    for (let U = 0; U < T; U++) {
      let B = 0;
      const S = O + U * m;
      for (let q = 0; q < c.length; q++) B += L[S + q] * c[q];
      t[U] = B, E += B;
    }
    E /= T;
    for (let U = 0; U < T; U++) t[U] -= E;
    return T;
  }
  function A(L, T) {
    const E = Math.max(2, Math.floor(f / 425)), O = Math.min(Math.floor(f / 55), Math.floor(T * 0.52));
    let U = 0, B = 0, S = 0, q = 0;
    for (let W = E; W <= O; W++) {
      let J = 0, ee = 0, re = 0;
      for (let z = W; z < T; z++) {
        const oe = L[z], w = L[z - W];
        J += oe * w, ee += oe * oe, re += w * w;
      }
      const se = J / (Math.sqrt(ee * re) || 1);
      if (U > B && U >= se && U > S) {
        S = U;
        const z = 0.5 * (B - se) / (B - 2 * U + se);
        if (q = W - 1 + z, S >= 0.84) break;
      }
      B = U, U = se;
    }
    return i = S, q;
  }
  function _(L) {
    const T = A(t, L);
    if (i >= 0.48) return f / T;
    let E = t[0];
    const O = 1 - Math.exp(-2 * Math.PI * 680 / f);
    for (let B = 0; B < L; B++)
      E += O * (t[B] - E), o[B] = E;
    const U = A(o, L);
    return i < 0.66 ? 0 : P(U, L) >= 0.32 ? f / U : 0;
  }
  function P(L, T) {
    let E = 0, O = 0, U = 0;
    const B = Math.ceil(L), S = B - L;
    for (let q = B; q < T; q++) {
      const W = t[q - B], J = t[q - B + 1], ee = t[q], re = W + (J - W) * S;
      E += ee * re, O += ee * ee, U += re * re;
    }
    return E / (Math.sqrt(O * U) || 1);
  }
  function Z(L) {
    if (y !== L) {
      y = L;
      for (let O = 0; O < L; O++) n[O] = 0.5 - 0.5 * Math.cos(2 * Math.PI * O / (L - 1));
    }
    let T = t[0];
    for (let O = 0; O < L; O++) {
      const U = t[O];
      o[O] = U * n[O], r[O] = (U - 0.7 * T) * n[O], T = U;
    }
    for (let O = 0; O <= je; O++) {
      let U = 0;
      for (let B = O; B < L; B++) U += r[B] * r[B - O];
      s[O] = U;
    }
    a.fill(0);
    let E = s[0] * 1.0001;
    if (E < 1e-9) return !1;
    for (let O = 1; O <= je; O++) {
      let U = s[O];
      for (let S = 1; S < O; S++) U += a[S] * s[O - S];
      const B = Bt(-U / E, -0.999, 0.999);
      for (let S = 1; S * 2 <= O; S++) {
        const q = O - S, W = a[S], J = a[q];
        a[S] = W + B * J, a[q] = J + B * W;
      }
      if (a[O] = B, E *= 1 - B * B, O === 2 && E < 1e-3 * s[0]) return !1;
    }
    for (let O = 0; O < Xe; O++) {
      let U = 1, B = 0;
      for (let S = 0; S < je; S++)
        U += a[S + 1] * h[O * je + S], B += a[S + 1] * g[O * je + S];
      u[O] = -Math.log(U * U + B * B + 1e-12);
    }
    return !0;
  }
  function $(L, T) {
    let E = 0, O = 0;
    for (let U = 0; U < T; U++) {
      const B = o[U] + L * E - O;
      O = E, E = B;
    }
    return Math.max(0, E * E + O * O - L * E * O);
  }
  function H(L, T) {
    const E = f / L, O = P(E, T), U = P(2 * E, T), B = 2 * Math.PI * L / f;
    let S = 0, q = 0, W = 0, J = 0, ee = $(2 * Math.cos(B * 0.5), T);
    for (let se = 1; se * L < 2900; se++) {
      const z = $(2 * Math.cos(B * se), T), oe = $(2 * Math.cos(B * (se + 0.5)), T);
      S += z, q += 0.5 * (ee + oe);
      const w = z - Math.max(ee, oe);
      w > W ? (J = W, W = w) : J = Math.max(J, w), ee = oe;
    }
    const re = O >= 0.65 ? O >= 0.82 || U >= 0.33 : O >= 0.52 && U >= 0.75;
    return v = S > 2.55 * q && re, O >= 0.44 && S > 1.35 * q && J > 4e-3 * W;
  }
  function F(L) {
    for (let T = 0; T < Xe; T++)
      l[T + 1] = l[T] + $(d[T], L);
  }
  function G(L, T) {
    const E = Math.max(0, Math.ceil((L * b - _t) / Ft)), O = Math.min(Xe, Math.ceil((T * b - _t) / Ft));
    return 10 * Math.log10(Math.max(0, l[O] - l[E]) / Math.max(1, O - E) + 1e-15);
  }
  function Y(L, T) {
    let E = -1 / 0;
    for (let O = L + 60; O <= T - 60; O += 30) E = Math.max(E, G(O - 60, O + 60));
    return E;
  }
  function N(L) {
    let T = 0, E = 0, O = !1;
    for (let te = 1; te < Xe - 1; te++) {
      const ne = u[te - 1], le = u[te], ce = u[te + 1];
      if (le <= ne || le < ce) continue;
      const pe = 0.5 * (ne - ce) / (ne - 2 * le + ce), fe = (_t + (te + pe) * Ft) / b;
      !T && fe >= 155 && fe <= 1080 ? T = fe : !E && fe >= Math.max(680, T + 180) && fe <= 1810 && (E = fe), fe >= 1700 && fe <= 3300 && (O = !0);
    }
    const U = G(0, 430), B = G(430, 700) - U, S = G(700, 1050) - U, q = G(1050, 1550) - U, W = G(1550, 2150) - U, J = G(2150, 3300) - U, ee = Y(1850, 3130) - U, re = Y(730, 1550) - U, se = ee - (G(1480, 1800) - U), z = re - ee, oe = T >= 650 && T <= 1050 && E > 1130 && E < 1665 && S > -12, w = T >= 390 && T < 630 && E >= 690 && E <= 1140 && z > 7, R = T >= 180 && T < 445 && E >= 1050 && (E < 1670 && q > S - 1 || E >= 1600 && W > S + 3 && W > J + 3), k = O && T <= 620 && se > 8 && z < 0;
    if (!v && !oe && !w && !R && !k) return bt(L);
    if (T >= 645 && S > -15 && (E > 1075 || S > 2 || z > 8 && S > B + 3) || S > -12 && z > 13 && S > B + 1.5 && (T >= 540 || E > 680 && E < 885 || !T))
      return { level: L, vowel: "a", confidence: 0.85 };
    const I = E >= 1050 && E < 1665 && (q > Math.max(B - 4, W + 2) && z > -1 || q > S - 3 && z > 2 && se < 7), V = E >= 1590 && T <= 407 && S < -20 && W > S + 2 && W > J + 2 && se < 7;
    if ((I || V) && T > 0 && T < 445) return { level: L, vowel: "u", confidence: 0.82 };
    const X = se >= 5.2 && (ee > -28.4 || se > 7.5), Q = ee > -26.5 && se >= 2.8 && z < 2.4 && T > 0 && T <= 300;
    if (O && (X || Q) && z < 5 && (T > 0 && T <= 333 && (B < -8.5 || z < -13 && se > 16) || T <= 385 && z < -15 && se > 13 && S < -11))
      return { level: L, vowel: "i", confidence: Q && !X ? 0.68 : 0.84 };
    if (T >= 350 && T < 650 && E > 0 && E < 1150 && z > 4.7 && (B > -10 || S - q > 5)) return { level: L, vowel: "o", confidence: 0.82 };
    if (T >= 315 && T <= 395 && S < -22 && B < -9 && ee < -20 && se < 9.5 && z > -7.5) return { level: L, vowel: "u", confidence: 0.74 };
    if (O && T >= 325 && T < 640 && B > -13 && S < B - 3 && z < 10.5 && (se > 5 || B - S > 11 && ee > -24 || z < -1 && ee > -10))
      return { level: L, vowel: "e", confidence: 0.78 };
    const ie = T >= 340 && (!E || E < 1060 || B > -6) || !T && B > -15 || E > 0 && E < 845 || B > -12 && S - q > 6.5 && S > -23 && T >= 307;
    return z > 5 && (B > -17 || S > -18) && S - q > 3.7 && ie ? { level: L, vowel: "o", confidence: 0.74 } : T > 0 && T < 451 && B > -17 && (z > 4.9 && (re > -26 || E > 0) || E >= 1050 && se < 6) ? { level: L, vowel: "u", confidence: 0.7 } : bt(L);
  }
  return {
    reset() {
      b = 0;
    },
    analyze(L, T) {
      const E = io(L, e);
      if (!(E > 0.025) || !Number.isFinite(T) || T < 8e3) return bt(E);
      p !== T && M(T);
      const O = x(L);
      if (!O) return bt(E);
      const U = _(O);
      if (!U || !Z(O) || !H(U, O)) return bt(E);
      const B = Bt(1 + (U - 145) * 85e-5, 0.93, 1.12);
      return b = b ? b + 0.06 * (B - b) : B, F(O), N(E);
    }
  };
}
const Cn = /* @__PURE__ */ new WeakMap();
function ds(e, t, n = {}) {
  const o = "context" in t ? t : void 0, r = "getAudioTracks" in t ? t : void 0, s = !o && !r ? t : void 0, a = s ? Cn.get(s) : void 0, h = o?.context ?? a?.input.context;
  if (n.context && h && n.context !== h)
    throw new TypeError("The source belongs to a different audio context.");
  const g = !h && !n.context ? new AudioContext() : void 0, d = h ?? n.context ?? g, u = n.connectToDestination ?? !!s, l = {};
  let c = a, m, f, p = !1;
  try {
    if (f = d.createAnalyser(), f.fftSize = 2048, s && !c && (c = { input: d.createMediaElementSource(s), monitoring: !1, users: /* @__PURE__ */ new Set(), audible: /* @__PURE__ */ new Set() }, Cn.set(s, c)), m = o ?? c?.input ?? d.createMediaStreamSource(r), m.connect(f), p = !0, c) {
      const $ = u || c.audible.size > 0;
      $ !== c.monitoring && ($ ? m.connect(d.destination) : m.disconnect(d.destination), c.monitoring = $), c.users.add(l), u && c.audible.add(l);
    } else u && f.connect(d.destination);
  } catch ($) {
    throw p && m?.disconnect(f), f?.disconnect(), (!s || !c) && g?.close().catch(() => {
    }), $;
  }
  let y = n.gain ?? 1, b = n.detectVowels ?? !0, i, v = !1, M = -1 / 0;
  const x = new Float32Array(f.fftSize), A = zr(), _ = () => {
    i !== void 0 && cancelAnimationFrame(i), i = void 0, M = -1 / 0, A.reset(), e.setSpeaking(!1), e.setVoiceLevel(0), e.setVoiceVowel(null);
  }, P = ($) => {
    if (i = void 0, v || s && (s.paused || s.ended)) return;
    f.getFloatTimeDomainData(x);
    const H = io(x, y);
    if (H >= ($ < M ? 0.035 : 0.075) && (M = $ + 180), e.setSpeaking($ < M), e.setVoiceLevel(H), b && H > 0.025) {
      const F = A.analyze(x, d.sampleRate);
      F.vowel !== null && e.setVoiceVowel(F.vowel, F.confidence);
    }
    !v && (!s || !s.paused && !s.ended) && (i = requestAnimationFrame(P));
  }, Z = () => {
    v || (!o && d.state === "suspended" && d.resume().catch(() => {
    }), i === void 0 && (i = requestAnimationFrame(P)));
  };
  return s?.addEventListener("play", Z), s?.addEventListener("pause", _), s?.addEventListener("ended", _), b || e.setVoiceVowel(null), (!s || !s.paused && !s.ended) && Z(), {
    setGain($) {
      y = $;
    },
    setDetectVowels($) {
      v || b === $ || (b = $, A.reset(), $ || e.setVoiceVowel(null));
    },
    disconnect() {
      if (!v) {
        v = !0, s?.removeEventListener("play", Z), s?.removeEventListener("pause", _), s?.removeEventListener("ended", _);
        try {
          try {
            m.disconnect(f);
          } catch {
          }
          f.disconnect(), c ? (c.users.delete(l), c.audible.delete(l), c.users.size && !c.audible.size && c.monitoring && (m.disconnect(d.destination), c.monitoring = !1)) : g?.state !== "closed" && g?.close().catch(() => {
          });
        } finally {
          _();
        }
      }
    }
  };
}
function ft(e) {
  if (!e || typeof e != "object" || Array.isArray(e))
    throw new Error("avatar.json: expected an object");
  const t = e, n = [];
  t.format !== "mesh-avatar" && n.push('avatar.json.format: expected "mesh-avatar"'), t.version !== 1 && n.push(`avatar.json.version: unsupported version ${JSON.stringify(t.version) ?? "missing"} (expected 1)`), (typeof t.name != "string" || !t.name.trim()) && n.push("avatar.json.name: expected a non-empty string");
  const o = { format: "mesh-avatar", version: 1, name: t.name };
  for (const r of ["author", "license", "thumbnail", "source"])
    t[r] !== void 0 && (typeof t[r] != "string" ? n.push(`avatar.json.${r}: expected a string`) : o[r] = t[r]);
  if (t.studio !== void 0) {
    const r = t.studio;
    !r || typeof r != "object" || Array.isArray(r) || !("version" in r) || typeof r.version != "string" || !r.version.trim() ? n.push("avatar.json.studio.version: expected a non-empty string") : o.studio = { version: r.version };
  }
  if (t.lipSync !== void 0)
    try {
      o.lipSync = fn(t.lipSync);
    } catch (r) {
      n.push(`avatar.json.lipSync: ${r instanceof Error ? r.message : String(r)}`);
    }
  if (t.expressions !== void 0)
    try {
      o.expressions = gn(t.expressions);
    } catch (r) {
      n.push(`avatar.json.expressions: ${r instanceof Error ? r.message : String(r)}`);
    }
  if (t.customExpressions !== void 0)
    try {
      o.customExpressions = ro(t.customExpressions);
    } catch (r) {
      n.push(`avatar.json.customExpressions: ${r instanceof Error ? r.message : String(r)}`);
    }
  if (n.length) throw new Error(n.join(`
`));
  return o;
}
function lo(e) {
  return ft({ format: "mesh-avatar", version: 1, name: e });
}
const jt = (e) => !!e && typeof e == "object" && !Array.isArray(e), et = (e, t) => Array.isArray(e) && e.length === t && e.every((n) => typeof n == "number" && Number.isFinite(n)), Wt = (e, t) => Object.hasOwn(e, t);
function co(e) {
  const t = [];
  function n(m, f = !0) {
    if (!Wt(e, m)) {
      f && t.push(`${m}: missing file`);
      return;
    }
    const p = e[m];
    if (!(p instanceof Uint8Array)) {
      t.push(`${m}: JSON bytes are required`);
      return;
    }
    let y;
    try {
      y = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(p));
    } catch {
      t.push(`${m}: invalid UTF-8 JSON`);
      return;
    }
    if (!jt(y)) {
      t.push(`${m}: expected an object`);
      return;
    }
    return y;
  }
  function o(m, f, p = !0) {
    return m.version === 1 || p && m.version === void 0 ? !0 : (t.push(`${f}.version: unsupported version ${JSON.stringify(m.version) ?? "missing"} (expected 1)`), !1);
  }
  function r(m) {
    if (!Wt(e, m)) {
      t.push(`${m}: missing file`);
      return;
    }
    const f = e[m], p = f instanceof Uint8Array ? f.byteLength : f?.size;
    (!Number.isSafeInteger(p) || p <= 0) && t.push(`${m}: expected a non-empty file`);
  }
  function s(m, f, p, y) {
    if (!jt(m)) {
      t.push(`${f}.layers: expected a layer rectangle map`);
      return;
    }
    for (const [b, i] of Object.entries(m)) {
      const v = `${f}.layers.${b}`;
      if (!/^[A-Za-z0-9_-]+$/.test(b)) {
        t.push(`${v}: expected a safe layer name (letters, digits, hyphens or underscores)`);
        continue;
      }
      !et(i, 4) || !i.every(Number.isInteger) || i[0] < 0 || i[1] < 0 || i[2] <= 0 || i[3] <= 0 ? t.push(`${v}: expected [x, y, width, height] with non-negative integer origins and positive integer dimensions`) : y && (i[0] + i[2] > y[0] || i[1] + i[3] > y[1]) && t.push(`${v}: rectangle must stay inside the image`), r(`${p}/${b}.png`);
    }
    return m;
  }
  function a(m, f) {
    (typeof m.build != "string" || !m.build.trim()) && t.push(`${f}.build: expected a non-empty string`);
  }
  const h = n("avatar.json", !1);
  if (h)
    try {
      ft(h);
    } catch (m) {
      t.push(m.message);
    }
  const g = n("rig.json");
  let d;
  if (g && o(g, "rig.json", !1)) {
    const m = qn(g);
    t.push(...m.map((f) => `rig.json: ${f}`)), m.length || (d = g);
  }
  r("built/base.png"), r("built/hairmask.png"), d?.cloth?.length && r("built/base_cloth.png");
  const u = n("built/layers.json");
  if (u && o(u, "built/layers.json")) {
    a(u, "built/layers.json");
    let m;
    !et(u.size, 2) || !u.size.every((p) => Number.isInteger(p) && p > 0) ? t.push("built/layers.json.size: expected [width, height] with positive integer dimensions") : (m = u.size, d && (m[0] !== d.image.width || m[1] !== d.image.height) && t.push("built/layers.json.size: must match rig.json.image"));
    const f = s(u.layers, "built/layers.json", "built", m);
    if (d && f) {
      const p = [
        ...d.eyes.flatMap((y, b) => ["ball", "low", "crease", "lash"].map((i) => `eye${b}_${i}`)),
        ...d.hand ? ["hand"] : [],
        ...(d.accessories ?? []).map((y) => y.name),
        ...(d.cloth ?? []).map((y) => `cloth_${y.name}`)
      ];
      for (const y of p) Wt(f, y) || t.push(`built/layers.json.layers.${y}: missing required layer`);
    }
    !Array.isArray(u.eyes) || u.eyes.length !== 2 ? t.push("built/layers.json.eyes: expected two eye curves") : u.eyes.forEach((p, y) => {
      const b = `built/layers.json.eyes[${y}]`;
      if (!jt(p)) {
        t.push(`${b}: expected an object`);
        return;
      }
      et([p.x0, p.x1], 2) && p.x0 < p.x1 || t.push(`${b}: expected finite x0 < x1`);
      for (const v of ["top", "bot"])
        et(p[v], 24) || t.push(`${b}.${v}: expected 24 finite numbers`);
      if (et(p.top, 24) && et(p.bot, 24) && p.top.some((v, M) => v > p.bot[M]) && t.push(`${b}.top: must not exceed bottom curve`), d) for (const v of ["x0", "x1", "top", "bot"]) {
        const M = p[v], x = d.eyes[y][v];
        (Array.isArray(x) ? et(M, x.length) && M.every((_, P) => _ === x[P]) : M === x) || t.push(`${b}.${v}: must match rig.json.eyes[${y}].${v}`);
      }
    });
  }
  const l = n("built/sprites/sprites.json", !1);
  l && o(l, "built/sprites/sprites.json") && (a(l, "built/sprites/sprites.json"), s(l.layers, "built/sprites/sprites.json", "built/sprites", d ? [d.image.width, d.image.height] : void 0));
  const c = n("built/overlays/overlays.json", !1);
  if (c && o(c, "built/overlays/overlays.json"))
    if (!Array.isArray(c.overlays)) t.push("built/overlays/overlays.json.overlays: expected an array");
    else {
      const m = /* @__PURE__ */ new Set();
      for (const [f, p] of c.overlays.entries()) {
        const y = `built/overlays/overlays.json.overlays[${f}]`;
        if (!jt(p) || typeof p.name != "string" || !/^[A-Za-z0-9_-]+$/.test(p.name) || typeof p.file != "string" || !/^[A-Za-z0-9_-]+\.png$/.test(p.file)) {
          t.push(`${y}: expected { name, file } with safe names`);
          continue;
        }
        m.has(p.name) && t.push(`${y}.name: duplicate overlay name`), m.add(p.name), r(`built/overlays/${p.file}`);
      }
    }
  return t;
}
var we = Uint8Array, _e = Uint16Array, yn = Int32Array, Nt = new we([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]), Yt = new we([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]), tn = new we([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]), ho = function(e, t) {
  for (var n = new _e(31), o = 0; o < 31; ++o)
    n[o] = t += 1 << e[o - 1];
  for (var r = new yn(n[30]), o = 1; o < 30; ++o)
    for (var s = n[o]; s < n[o + 1]; ++s)
      r[s] = s - n[o] << 5 | o;
  return { b: n, r };
}, uo = ho(Nt, 2), fo = uo.b, nn = uo.r;
fo[28] = 258, nn[258] = 28;
var mo = ho(Yt, 0), Xr = mo.b, Dn = mo.r, on = new _e(32768);
for (var ye = 0; ye < 32768; ++ye) {
  var Ge = (ye & 43690) >> 1 | (ye & 21845) << 1;
  Ge = (Ge & 52428) >> 2 | (Ge & 13107) << 2, Ge = (Ge & 61680) >> 4 | (Ge & 3855) << 4, on[ye] = ((Ge & 65280) >> 8 | (Ge & 255) << 8) >> 1;
}
var De = (function(e, t, n) {
  for (var o = e.length, r = 0, s = new _e(t); r < o; ++r)
    e[r] && ++s[e[r] - 1];
  var a = new _e(t);
  for (r = 1; r < t; ++r)
    a[r] = a[r - 1] + s[r - 1] << 1;
  var h;
  if (n) {
    h = new _e(1 << t);
    var g = 15 - t;
    for (r = 0; r < o; ++r)
      if (e[r])
        for (var d = r << 4 | e[r], u = t - e[r], l = a[e[r] - 1]++ << u, c = l | (1 << u) - 1; l <= c; ++l)
          h[on[l] >> g] = d;
  } else
    for (h = new _e(o), r = 0; r < o; ++r)
      e[r] && (h[r] = on[a[e[r] - 1]++] >> 15 - e[r]);
  return h;
}), qe = new we(288);
for (var ye = 0; ye < 144; ++ye)
  qe[ye] = 8;
for (var ye = 144; ye < 256; ++ye)
  qe[ye] = 9;
for (var ye = 256; ye < 280; ++ye)
  qe[ye] = 7;
for (var ye = 280; ye < 288; ++ye)
  qe[ye] = 8;
var Et = new we(32);
for (var ye = 0; ye < 32; ++ye)
  Et[ye] = 5;
var Cr = /* @__PURE__ */ De(qe, 9, 0), Dr = /* @__PURE__ */ De(qe, 9, 1), Pr = /* @__PURE__ */ De(Et, 5, 0), Vr = /* @__PURE__ */ De(Et, 5, 1), Gt = function(e) {
  for (var t = e[0], n = 1; n < e.length; ++n)
    e[n] > t && (t = e[n]);
  return t;
}, Ie = function(e, t, n) {
  var o = t / 8 | 0;
  return (e[o] | e[o + 1] << 8) >> (t & 7) & n;
}, qt = function(e, t) {
  var n = t / 8 | 0;
  return (e[n] | e[n + 1] << 8 | e[n + 2] << 16) >> (t & 7);
}, vn = function(e) {
  return (e + 7) / 8 | 0;
}, St = function(e, t, n) {
  return (t == null || t < 0) && (t = 0), (n == null || n > e.length) && (n = e.length), new we(e.subarray(t, n));
}, Hr = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "extra field too long",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data"
  // determined by unknown compression method
], Te = function(e, t, n) {
  var o = new Error(t || Hr[e]);
  if (o.code = e, Error.captureStackTrace && Error.captureStackTrace(o, Te), !n)
    throw o;
  return o;
}, Zr = function(e, t, n, o) {
  var r = e.length, s = o ? o.length : 0;
  if (!r || t.f && !t.l)
    return n || new we(0);
  var a = !n, h = a || t.i != 2, g = t.i;
  a && (n = new we(r * 3));
  var d = function(w) {
    var R = n.length;
    if (w > R) {
      var k = new we(Math.max(R * 2, w));
      k.set(n), n = k;
    }
  }, u = t.f || 0, l = t.p || 0, c = t.b || 0, m = t.l, f = t.d, p = t.m, y = t.n, b = r * 8;
  do {
    if (!m) {
      u = Ie(e, l, 1);
      var i = Ie(e, l + 1, 3);
      if (l += 3, i)
        if (i == 1)
          m = Dr, f = Vr, p = 9, y = 5;
        else if (i == 2) {
          var A = Ie(e, l, 31) + 257, _ = Ie(e, l + 10, 15) + 4, P = A + Ie(e, l + 5, 31) + 1;
          l += 14;
          for (var Z = new we(P), $ = new we(19), H = 0; H < _; ++H)
            $[tn[H]] = Ie(e, l + H * 3, 7);
          l += _ * 3;
          for (var F = Gt($), G = (1 << F) - 1, Y = De($, F, 1), H = 0; H < P; ) {
            var N = Y[Ie(e, l, G)];
            l += N & 15;
            var v = N >> 4;
            if (v < 16)
              Z[H++] = v;
            else {
              var L = 0, T = 0;
              for (v == 16 ? (T = 3 + Ie(e, l, 3), l += 2, L = Z[H - 1]) : v == 17 ? (T = 3 + Ie(e, l, 7), l += 3) : v == 18 && (T = 11 + Ie(e, l, 127), l += 7); T--; )
                Z[H++] = L;
            }
          }
          var E = Z.subarray(0, A), O = Z.subarray(A);
          p = Gt(E), y = Gt(O), m = De(E, p, 1), f = De(O, y, 1);
        } else
          Te(1);
      else {
        var v = vn(l) + 4, M = e[v - 4] | e[v - 3] << 8, x = v + M;
        if (x > r) {
          g && Te(0);
          break;
        }
        h && d(c + M), n.set(e.subarray(v, x), c), t.b = c += M, t.p = l = x * 8, t.f = u;
        continue;
      }
      if (l > b) {
        g && Te(0);
        break;
      }
    }
    h && d(c + 131072);
    for (var U = (1 << p) - 1, B = (1 << y) - 1, S = l; ; S = l) {
      var L = m[qt(e, l) & U], q = L >> 4;
      if (l += L & 15, l > b) {
        g && Te(0);
        break;
      }
      if (L || Te(2), q < 256)
        n[c++] = q;
      else if (q == 256) {
        S = l, m = null;
        break;
      } else {
        var W = q - 254;
        if (q > 264) {
          var H = q - 257, J = Nt[H];
          W = Ie(e, l, (1 << J) - 1) + fo[H], l += J;
        }
        var ee = f[qt(e, l) & B], re = ee >> 4;
        ee || Te(3), l += ee & 15;
        var O = Xr[re];
        if (re > 3) {
          var J = Yt[re];
          O += qt(e, l) & (1 << J) - 1, l += J;
        }
        if (l > b) {
          g && Te(0);
          break;
        }
        h && d(c + 131072);
        var se = c + W;
        if (c < O) {
          var z = s - O, oe = Math.min(O, se);
          for (z + c < 0 && Te(3); c < oe; ++c)
            n[c] = o[z + c];
        }
        for (; c < se; ++c)
          n[c] = n[c - O];
      }
    }
    t.l = m, t.p = S, t.b = c, t.f = u, m && (u = 1, t.m = p, t.d = f, t.n = y);
  } while (!u);
  return c != n.length && a ? St(n, 0, c) : n.subarray(0, c);
}, He = function(e, t, n) {
  n <<= t & 7;
  var o = t / 8 | 0;
  e[o] |= n, e[o + 1] |= n >> 8;
}, wt = function(e, t, n) {
  n <<= t & 7;
  var o = t / 8 | 0;
  e[o] |= n, e[o + 1] |= n >> 8, e[o + 2] |= n >> 16;
}, Jt = function(e, t) {
  for (var n = [], o = 0; o < e.length; ++o)
    e[o] && n.push({ s: o, f: e[o] });
  var r = n.length, s = n.slice();
  if (!r)
    return { t: go, l: 0 };
  if (r == 1) {
    var a = new we(n[0].s + 1);
    return a[n[0].s] = 1, { t: a, l: 1 };
  }
  n.sort(function(x, A) {
    return x.f - A.f;
  }), n.push({ s: -1, f: 25001 });
  var h = n[0], g = n[1], d = 0, u = 1, l = 2;
  for (n[0] = { s: -1, f: h.f + g.f, l: h, r: g }; u != r - 1; )
    h = n[n[d].f < n[l].f ? d++ : l++], g = n[d != u && n[d].f < n[l].f ? d++ : l++], n[u++] = { s: -1, f: h.f + g.f, l: h, r: g };
  for (var c = s[0].s, o = 1; o < r; ++o)
    s[o].s > c && (c = s[o].s);
  var m = new _e(c + 1), f = rn(n[u - 1], m, 0);
  if (f > t) {
    var o = 0, p = 0, y = f - t, b = 1 << y;
    for (s.sort(function(A, _) {
      return m[_.s] - m[A.s] || A.f - _.f;
    }); o < r; ++o) {
      var i = s[o].s;
      if (m[i] > t)
        p += b - (1 << f - m[i]), m[i] = t;
      else
        break;
    }
    for (p >>= y; p > 0; ) {
      var v = s[o].s;
      m[v] < t ? p -= 1 << t - m[v]++ - 1 : ++o;
    }
    for (; o >= 0 && p; --o) {
      var M = s[o].s;
      m[M] == t && (--m[M], ++p);
    }
    f = t;
  }
  return { t: new we(m), l: f };
}, rn = function(e, t, n) {
  return e.s == -1 ? Math.max(rn(e.l, t, n + 1), rn(e.r, t, n + 1)) : t[e.s] = n;
}, Pn = function(e) {
  for (var t = e.length; t && !e[--t]; )
    ;
  for (var n = new _e(++t), o = 0, r = e[0], s = 1, a = function(g) {
    n[o++] = g;
  }, h = 1; h <= t; ++h)
    if (e[h] == r && h != t)
      ++s;
    else {
      if (!r && s > 2) {
        for (; s > 138; s -= 138)
          a(32754);
        s > 2 && (a(s > 10 ? s - 11 << 5 | 28690 : s - 3 << 5 | 12305), s = 0);
      } else if (s > 3) {
        for (a(r), --s; s > 6; s -= 6)
          a(8304);
        s > 2 && (a(s - 3 << 5 | 8208), s = 0);
      }
      for (; s--; )
        a(r);
      s = 1, r = e[h];
    }
  return { c: n.subarray(0, o), n: t };
}, xt = function(e, t) {
  for (var n = 0, o = 0; o < t.length; ++o)
    n += e[o] * t[o];
  return n;
}, po = function(e, t, n) {
  var o = n.length, r = vn(t + 2);
  e[r] = o & 255, e[r + 1] = o >> 8, e[r + 2] = e[r] ^ 255, e[r + 3] = e[r + 1] ^ 255;
  for (var s = 0; s < o; ++s)
    e[r + s + 4] = n[s];
  return (r + 4 + o) * 8;
}, Vn = function(e, t, n, o, r, s, a, h, g, d, u) {
  He(t, u++, n), ++r[256];
  for (var l = Jt(r, 15), c = l.t, m = l.l, f = Jt(s, 15), p = f.t, y = f.l, b = Pn(c), i = b.c, v = b.n, M = Pn(p), x = M.c, A = M.n, _ = new _e(19), P = 0; P < i.length; ++P)
    ++_[i[P] & 31];
  for (var P = 0; P < x.length; ++P)
    ++_[x[P] & 31];
  for (var Z = Jt(_, 7), $ = Z.t, H = Z.l, F = 19; F > 4 && !$[tn[F - 1]]; --F)
    ;
  var G = d + 5 << 3, Y = xt(r, qe) + xt(s, Et) + a, N = xt(r, c) + xt(s, p) + a + 14 + 3 * F + xt(_, $) + 2 * _[16] + 3 * _[17] + 7 * _[18];
  if (g >= 0 && G <= Y && G <= N)
    return po(t, u, e.subarray(g, g + d));
  var L, T, E, O;
  if (He(t, u, 1 + (N < Y)), u += 2, N < Y) {
    L = De(c, m, 0), T = c, E = De(p, y, 0), O = p;
    var U = De($, H, 0);
    He(t, u, v - 257), He(t, u + 5, A - 1), He(t, u + 10, F - 4), u += 14;
    for (var P = 0; P < F; ++P)
      He(t, u + 3 * P, $[tn[P]]);
    u += 3 * F;
    for (var B = [i, x], S = 0; S < 2; ++S)
      for (var q = B[S], P = 0; P < q.length; ++P) {
        var W = q[P] & 31;
        He(t, u, U[W]), u += $[W], W > 15 && (He(t, u, q[P] >> 5 & 127), u += q[P] >> 12);
      }
  } else
    L = Cr, T = qe, E = Pr, O = Et;
  for (var P = 0; P < h; ++P) {
    var J = o[P];
    if (J > 255) {
      var W = J >> 18 & 31;
      wt(t, u, L[W + 257]), u += T[W + 257], W > 7 && (He(t, u, J >> 23 & 31), u += Nt[W]);
      var ee = J & 31;
      wt(t, u, E[ee]), u += O[ee], ee > 3 && (wt(t, u, J >> 5 & 8191), u += Yt[ee]);
    } else
      wt(t, u, L[J]), u += T[J];
  }
  return wt(t, u, L[256]), u + T[256];
}, Wr = /* @__PURE__ */ new yn([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]), go = /* @__PURE__ */ new we(0), Gr = function(e, t, n, o, r, s) {
  var a = s.z || e.length, h = new we(o + a + 5 * (1 + Math.ceil(a / 7e3)) + r), g = h.subarray(o, h.length - r), d = s.l, u = (s.r || 0) & 7;
  if (t) {
    u && (g[0] = s.r >> 3);
    for (var l = Wr[t - 1], c = l >> 13, m = l & 8191, f = (1 << n) - 1, p = s.p || new _e(32768), y = s.h || new _e(f + 1), b = Math.ceil(n / 3), i = 2 * b, v = function(I) {
      return (e[I] ^ e[I + 1] << b ^ e[I + 2] << i) & f;
    }, M = new yn(25e3), x = new _e(288), A = new _e(32), _ = 0, P = 0, Z = s.i || 0, $ = 0, H = s.w || 0, F = 0; Z + 2 < a; ++Z) {
      var G = v(Z), Y = Z & 32767, N = y[G];
      if (p[Y] = N, y[G] = Y, H <= Z) {
        var L = a - Z;
        if ((_ > 7e3 || $ > 24576) && (L > 423 || !d)) {
          u = Vn(e, g, 0, M, x, A, P, $, F, Z - F, u), $ = _ = P = 0, F = Z;
          for (var T = 0; T < 286; ++T)
            x[T] = 0;
          for (var T = 0; T < 30; ++T)
            A[T] = 0;
        }
        var E = 2, O = 0, U = m, B = Y - N & 32767;
        if (L > 2 && G == v(Z - B))
          for (var S = Math.min(c, L) - 1, q = Math.min(32767, Z), W = Math.min(258, L); B <= q && --U && Y != N; ) {
            if (e[Z + E] == e[Z + E - B]) {
              for (var J = 0; J < W && e[Z + J] == e[Z + J - B]; ++J)
                ;
              if (J > E) {
                if (E = J, O = B, J > S)
                  break;
                for (var ee = Math.min(B, J - 2), re = 0, T = 0; T < ee; ++T) {
                  var se = Z - B + T & 32767, z = p[se], oe = se - z & 32767;
                  oe > re && (re = oe, N = se);
                }
              }
            }
            Y = N, N = p[Y], B += Y - N & 32767;
          }
        if (O) {
          M[$++] = 268435456 | nn[E] << 18 | Dn[O];
          var w = nn[E] & 31, R = Dn[O] & 31;
          P += Nt[w] + Yt[R], ++x[257 + w], ++A[R], H = Z + E, ++_;
        } else
          M[$++] = e[Z], ++x[e[Z]];
      }
    }
    for (Z = Math.max(Z, H); Z < a; ++Z)
      M[$++] = e[Z], ++x[e[Z]];
    u = Vn(e, g, d, M, x, A, P, $, F, Z - F, u), d || (s.r = u & 7 | g[u / 8 | 0] << 3, u -= 7, s.h = y, s.p = p, s.i = Z, s.w = H);
  } else {
    for (var Z = s.w || 0; Z < a + d; Z += 65535) {
      var k = Z + 65535;
      k >= a && (g[u / 8 | 0] = d, k = a), u = po(g, u + 1, e.subarray(Z, k));
    }
    s.i = a;
  }
  return St(h, 0, o + vn(u) + r);
}, qr = /* @__PURE__ */ (function() {
  for (var e = new Int32Array(256), t = 0; t < 256; ++t) {
    for (var n = t, o = 9; --o; )
      n = (n & 1 && -306674912) ^ n >>> 1;
    e[t] = n;
  }
  return e;
})(), Jr = function() {
  var e = -1;
  return {
    p: function(t) {
      for (var n = e, o = 0; o < t.length; ++o)
        n = qr[n & 255 ^ t[o]] ^ n >>> 8;
      e = n;
    },
    d: function() {
      return ~e;
    }
  };
}, Kr = function(e, t, n, o, r) {
  if (!r && (r = { l: 1 }, t.dictionary)) {
    var s = t.dictionary.subarray(-32768), a = new we(s.length + e.length);
    a.set(s), a.set(e, s.length), e = a, r.w = s.length;
  }
  return Gr(e, t.level == null ? 6 : t.level, t.mem == null ? r.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(e.length))) * 1.5) : 20 : 12 + t.mem, n, o, r);
}, yo = function(e, t) {
  var n = {};
  for (var o in e)
    n[o] = e[o];
  for (var o in t)
    n[o] = t[o];
  return n;
}, Ce = function(e, t) {
  return e[t] | e[t + 1] << 8;
}, $e = function(e, t) {
  return (e[t] | e[t + 1] << 8 | e[t + 2] << 16 | e[t + 3] << 24) >>> 0;
}, Kt = function(e, t) {
  return $e(e, t) + $e(e, t + 4) * 4294967296;
}, Oe = function(e, t, n) {
  for (; n; ++t)
    e[t] = n, n >>>= 8;
};
function Qr(e, t) {
  return Kr(e, t || {}, 0, 0);
}
function es(e, t) {
  return Zr(e, { i: 2 }, t && t.out, t && t.dictionary);
}
var vo = function(e, t, n, o) {
  for (var r in e) {
    var s = e[r], a = t + r, h = o;
    Array.isArray(s) && (h = yo(o, s[1]), s = s[0]), ArrayBuffer.isView(s) ? n[a] = [s, h] : (n[a += "/"] = [new we(0), h], vo(s, a, n, o));
  }
}, Hn = typeof TextEncoder < "u" && /* @__PURE__ */ new TextEncoder(), sn = typeof TextDecoder < "u" && /* @__PURE__ */ new TextDecoder(), ts = 0;
try {
  sn.decode(go, { stream: !0 }), ts = 1;
} catch {
}
var ns = function(e) {
  for (var t = "", n = 0; ; ) {
    var o = e[n++], r = (o > 127) + (o > 223) + (o > 239);
    if (n + r > e.length)
      return { s: t, r: St(e, n - 1) };
    r ? r == 3 ? (o = ((o & 15) << 18 | (e[n++] & 63) << 12 | (e[n++] & 63) << 6 | e[n++] & 63) - 65536, t += String.fromCharCode(55296 | o >> 10, 56320 | o & 1023)) : r & 1 ? t += String.fromCharCode((o & 31) << 6 | e[n++] & 63) : t += String.fromCharCode((o & 15) << 12 | (e[n++] & 63) << 6 | e[n++] & 63) : t += String.fromCharCode(o);
  }
};
function Zn(e, t) {
  var n;
  if (Hn)
    return Hn.encode(e);
  for (var o = e.length, r = new we(e.length + (e.length >> 1)), s = 0, a = function(d) {
    r[s++] = d;
  }, n = 0; n < o; ++n) {
    if (s + 5 > r.length) {
      var h = new we(s + 8 + (o - n << 1));
      h.set(r), r = h;
    }
    var g = e.charCodeAt(n);
    g < 128 || t ? a(g) : g < 2048 ? (a(192 | g >> 6), a(128 | g & 63)) : g > 55295 && g < 57344 ? (g = 65536 + (g & 1047552) | e.charCodeAt(++n) & 1023, a(240 | g >> 18), a(128 | g >> 12 & 63), a(128 | g >> 6 & 63), a(128 | g & 63)) : (a(224 | g >> 12), a(128 | g >> 6 & 63), a(128 | g & 63));
  }
  return St(r, 0, s);
}
function os(e, t) {
  if (t) {
    for (var n = "", o = 0; o < e.length; o += 16384)
      n += String.fromCharCode.apply(null, e.subarray(o, o + 16384));
    return n;
  } else {
    if (sn)
      return sn.decode(e);
    var r = ns(e), s = r.s, n = r.r;
    return n.length && Te(8), s;
  }
}
var rs = function(e, t) {
  return t + 30 + Ce(e, t + 26) + Ce(e, t + 28);
}, ss = function(e, t, n) {
  var o = Ce(e, t + 28), r = Ce(e, t + 30), s = os(e.subarray(t + 46, t + 46 + o), !(Ce(e, t + 8) & 2048)), a = t + 46 + o, h = as(e, a, r, n, $e(e, t + 20), $e(e, t + 24), $e(e, t + 42)), g = h[0], d = h[1], u = h[2];
  return [Ce(e, t + 10), g, d, s, a + r + Ce(e, t + 32), u];
}, as = function(e, t, n, o, r, s, a) {
  var h = r == 4294967295, g = s == 4294967295, d = a == 4294967295, u = t + n, l = h + g + d;
  if (o && l) {
    for (; t + 4 < u; t += 4 + Ce(e, t + 2))
      if (Ce(e, t) == 1)
        return [
          h ? Kt(e, t + 4 + 8 * g) : r,
          g ? Kt(e, t + 4) : s,
          d ? Kt(e, t + 4 + 8 * (g + h)) : a,
          1
        ];
    o < 2 && Te(13);
  }
  return [r, s, a, 0];
}, an = function(e) {
  var t = 0;
  if (e)
    for (var n in e) {
      var o = e[n].length;
      o > 65535 && Te(9), t += o + 4;
    }
  return t;
}, Wn = function(e, t, n, o, r, s, a, h) {
  var g = o.length, d = n.extra, u = h && h.length, l = an(d);
  Oe(e, t, a != null ? 33639248 : 67324752), t += 4, a != null && (e[t++] = 20, e[t++] = n.os), e[t] = 20, t += 2, e[t++] = n.flag << 1 | (s < 0 && 8), e[t++] = r && 8, e[t++] = n.compression & 255, e[t++] = n.compression >> 8;
  var c = new Date(n.mtime == null ? Date.now() : n.mtime), m = c.getFullYear() - 1980;
  if ((m < 0 || m > 119) && Te(10), Oe(e, t, m << 25 | c.getMonth() + 1 << 21 | c.getDate() << 16 | c.getHours() << 11 | c.getMinutes() << 5 | c.getSeconds() >> 1), t += 4, s != -1 && (Oe(e, t, n.crc), Oe(e, t + 4, s < 0 ? -s - 2 : s), Oe(e, t + 8, n.size)), Oe(e, t + 12, g), Oe(e, t + 14, l), t += 16, a != null && (Oe(e, t, u), Oe(e, t + 6, n.attrs), Oe(e, t + 10, a), t += 14), e.set(o, t), t += g, l)
    for (var f in d) {
      var p = d[f], y = p.length;
      Oe(e, t, +f), Oe(e, t + 2, y), e.set(p, t + 4), t += 4 + y;
    }
  return u && (e.set(h, t), t += u), t;
}, is = function(e, t, n, o, r) {
  Oe(e, t, 101010256), Oe(e, t + 8, n), Oe(e, t + 10, n), Oe(e, t + 12, o), Oe(e, t + 16, r);
};
function ls(e, t) {
  t || (t = {});
  var n = {}, o = [];
  vo(e, "", n, t);
  var r = 0, s = 0;
  for (var a in n) {
    var h = n[a], g = h[0], d = h[1], u = d.level == 0 ? 0 : 8, l = Zn(a), c = l.length, m = d.comment, f = m && Zn(m), p = f && f.length, y = an(d.extra);
    c > 65535 && Te(11);
    var b = u ? Qr(g, d) : g, i = b.length, v = Jr();
    v.p(g), o.push(yo(d, {
      size: g.length,
      crc: v.d(),
      c: b,
      f: l,
      m: f,
      u: c != a.length || f && m.length != p,
      o: r,
      compression: u
    })), r += 30 + c + y + i, s += 76 + 2 * (c + y) + (p || 0) + i;
  }
  for (var M = new we(s + 22), x = r, A = s - r, _ = 0; _ < o.length; ++_) {
    var l = o[_];
    Wn(M, l.o, l, l.f, l.u, l.c.length);
    var P = 30 + l.f.length + an(l.extra);
    M.set(l.c, l.o + P), Wn(M, r, l, l.f, l.u, l.c.length, l.o, l.m), r += 16 + P + (l.m ? l.m.length : 0);
  }
  return is(M, r, o.length, A, x), M;
}
function cs(e, t) {
  for (var n = {}, o = e.length - 22; $e(e, o) != 101010256; --o)
    (!o || e.length - o > 65558) && Te(13);
  var r = Ce(e, o + 8);
  if (!r)
    return {};
  var s = $e(e, o + 16), a = $e(e, o - 20) == 117853008;
  if (a) {
    var h = $e(e, o - 12);
    a = $e(e, h) == 101075792, a && (r = $e(e, h + 32), s = $e(e, h + 48));
  }
  for (var g = t && t.filter, d = 0; d < r; ++d) {
    var u = ss(e, s, a), l = u[0], c = u[1], m = u[2], f = u[3], p = u[4], y = u[5], b = rs(e, y);
    s = p, (!g || g({
      name: f,
      size: c,
      originalSize: m,
      compression: l
    })) && (l ? l == 8 ? n[f] = es(e.subarray(b, b + c), { out: new we(m) }) : Te(14, "unknown compression type " + l) : n[f] = St(e, b, b + c));
  }
  return n;
}
const It = 200, ln = 64 * 1024 * 1024, cn = new TextDecoder("utf-8", { fatal: !0 });
function bn(e) {
  if (!e || e.startsWith("/") || /^[A-Za-z]:/.test(e) || e.includes("\\") || e.includes("\0") || e.split("/").includes(".."))
    throw new Error(`ZIP entry ${JSON.stringify(e)}: path must be relative, without .. or backslashes`);
}
function hn(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = (c = "(archive)") => {
    throw new Error(`ZIP entry ${JSON.stringify(c)}: invalid or truncated ZIP`);
  }, o = (c) => c >= 0 && c + 2 <= e.length ? t.getUint16(c, !0) : n(), r = (c) => c >= 0 && c + 4 <= e.length ? t.getUint32(c, !0) : n();
  let s = e.length - 22;
  for (; s >= Math.max(0, e.length - 65557) && !(r(s) === 101010256 && s + 22 + o(s + 20) === e.length); s--)
    ;
  (s < 0 || s < e.length - 65557) && n(), (o(s + 4) || o(s + 6) || o(s + 8) !== o(s + 10)) && n();
  const a = o(s + 10), h = r(s + 16), g = h + r(s + 12);
  g !== s && n();
  const d = [], u = /* @__PURE__ */ new Set();
  let l = h;
  for (let c = 0; c < a; c++) {
    (l + 46 > g || r(l) !== 33639248) && n();
    const m = o(l + 28), f = l + 46 + m + o(l + 30) + o(l + 32);
    f > g && n();
    let p;
    try {
      p = cn.decode(e.subarray(l + 46, l + 46 + m));
    } catch {
      throw new Error("ZIP entry (invalid UTF-8 name): invalid filename");
    }
    if (bn(p), c >= It) throw new Error(`ZIP entry ${JSON.stringify(p)}: more than ${It} entries`);
    if (u.has(p)) throw new Error(`ZIP entry ${JSON.stringify(p)}: duplicate entry`);
    u.add(p);
    const y = r(l + 24), b = r(l + 20), i = r(l + 42);
    if (y > ln || b > ln) throw new Error(`ZIP entry ${JSON.stringify(p)}: exceeds 64 MB`);
    if (o(l + 10) !== 0) throw new Error(`ZIP entry ${JSON.stringify(p)}: expected stored compression (method 0)`);
    if (o(l + 8) & 1) throw new Error(`ZIP entry ${JSON.stringify(p)}: encrypted entries are not supported`);
    (b !== y || i + 30 > h || r(i) !== 67324752) && n(p);
    const v = i + 30 + o(i + 26) + o(i + 28);
    (v + y > h || o(i + 8) !== 0 || o(i + 6) !== o(l + 8)) && n(p);
    let M;
    try {
      M = cn.decode(e.subarray(i + 30, i + 30 + o(i + 26)));
    } catch {
      n(p);
    }
    M !== p && n(p), d.push({ name: p, offset: i, start: v, size: y, central: l }), l = f;
  }
  return l !== g && n(), { files: d };
}
function hs(e) {
  const t = e instanceof Uint8Array ? e : new Uint8Array(e), n = hn(t), o = cs(t, { filter: (s) => s.name !== "__proto__" }), r = /* @__PURE__ */ Object.create(null);
  for (const s of n.files) {
    const a = s.name === "__proto__" ? t.slice(s.start, s.start + s.size) : o[s.name];
    if (!(a instanceof Uint8Array) || a.length !== s.size) throw new Error(`ZIP entry ${JSON.stringify(s.name)}: invalid size`);
    r[s.name] = a;
  }
  return r;
}
function gs(e, t = {}) {
  const n = Object.hasOwn(e, "avatar.json") ? e["avatar.json"] : void 0, o = n ? ft(JSON.parse(cn.decode(n))) : lo("Avatar"), r = n && !t.manifest ? n : new TextEncoder().encode(JSON.stringify(ft({ ...o, ...t.manifest }), null, 2) + `
`), s = /* @__PURE__ */ Object.create(null);
  s["avatar.json"] = r;
  for (const [c, m] of Object.entries(e)) c !== "avatar.json" && (s[c] = m);
  for (const [c, [m, f]] of Object.entries(s).entries()) {
    if (bn(m), c >= It) throw new Error(`ZIP entry ${JSON.stringify(m)}: more than ${It} entries`);
    if (f.byteLength > ln) throw new Error(`ZIP entry ${JSON.stringify(m)}: exceeds 64 MB`);
  }
  const a = co(s);
  if (a.length) throw new Error(a.join(`
`));
  let h = "proto0000";
  for (let c = 0; Object.hasOwn(s, h); c++) h = `proto${String(c + 1).padStart(4, "0")}`;
  const g = Object.fromEntries(Object.entries(s).map(([c, m]) => [c === "__proto__" ? h : c, m])), d = ls(g, { level: 0 });
  if (Object.hasOwn(s, "__proto__")) {
    const c = hn(d).files.find((f) => f.name === h), m = new TextEncoder().encode("__proto__");
    d.set(m, c.offset + 30), d.set(m, c.central + 46);
  }
  const u = hn(d), l = u.files.find((c) => c.name === "avatar.json");
  if (l.offset !== 0) {
    const c = l.start + l.size - l.offset, m = new Uint8Array(d.length);
    m.set(d.subarray(l.offset, l.offset + c)), m.set(d.subarray(0, l.offset), c), m.set(d.subarray(l.offset + c), l.offset + c);
    const f = new DataView(m.buffer);
    for (const p of u.files) f.setUint32(p.central + 42, p === l ? 0 : p.offset < l.offset ? p.offset + c : p.offset, !0);
    return m;
  }
  return d;
}
const us = (e) => JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
function nt(e, t) {
  try {
    return us(e);
  } catch {
    throw new Error(`${t}: invalid UTF-8 JSON`);
  }
}
function bo(e, t, n, o) {
  return [
    "layers.json",
    "base.png",
    "hairmask.png",
    ...o?.cloth?.length ? ["base_cloth.png"] : [],
    ...Object.keys(e?.layers ?? {}).map((r) => `${r}.png`),
    ...t ? ["sprites/sprites.json", ...Object.keys(t.layers ?? {}).map((r) => `sprites/${r}.png`)] : [],
    // malformed entries are left to validateAvatarFiles, which reports them
    ...n ? ["overlays/overlays.json", ...(Array.isArray(n.overlays) ? n.overlays : []).flatMap((r) => typeof r?.file == "string" ? [`overlays/${r.file}`] : [])] : []
  ];
}
function wo(e) {
  const t = co(e);
  if (t.length) throw new Error(t.join(`
`));
}
function xo(e) {
  return !!e && typeof e == "object" && "manifest" in e && "rig" in e && "assets" in e && "release" in e;
}
function Qt(e) {
  const t = hs(e);
  if (!Object.hasOwn(t, "avatar.json")) throw new Error("avatar.json: missing file in .mavatar archive");
  wo(t);
  const n = ft(nt(t["avatar.json"], "avatar.json")), o = un(nt(t["rig.json"], "rig.json")), r = t["built/overlays/overlays.json"] ? nt(t["built/overlays/overlays.json"], "built/overlays/overlays.json") : void 0, s = bo(
    nt(t["built/layers.json"], "built/layers.json"),
    t["built/sprites/sprites.json"] ? nt(t["built/sprites/sprites.json"], "built/sprites/sprites.json") : void 0,
    r,
    o
  ), a = {}, h = /* @__PURE__ */ new Map(), g = /* @__PURE__ */ new Map();
  let d = !1;
  function u(c) {
    if (d) throw new Error("Avatar package has been released");
    const m = h.get(c);
    if (!m) throw new Error(`Missing project asset: ${c}`);
    return m;
  }
  for (const c of new Set(s))
    h.set(c, t[`built/${c}`]), Object.defineProperty(a, c, {
      enumerable: !0,
      configurable: !0,
      get() {
        const m = g.get(c);
        if (m) return m;
        const f = c.endsWith(".json") ? "application/json" : "image/png", p = URL.createObjectURL(new Blob([new Uint8Array(u(c))], { type: f }));
        return g.set(c, p), p;
      }
    });
  Oo(a, {
    has: (c) => h.has(c),
    readBytes: u,
    readJson: (c) => nt(u(c), c)
  });
  function l() {
    if (!d) {
      d = !0, h.clear();
      for (const c of g.values()) URL.revokeObjectURL(c);
      g.clear();
    }
  }
  return { manifest: n, rig: o, assets: a, release: l };
}
async function fs(e, t = {}) {
  if (xo(e)) return e;
  if (e instanceof Blob) return Qt(await e.arrayBuffer());
  if (e instanceof ArrayBuffer || e instanceof Uint8Array) return Qt(e);
  const n = new URL(e, typeof location > "u" ? void 0 : location.href);
  if (/\.mavatar$/i.test(n.pathname)) {
    const y = await fetch(n);
    if (!y.ok) throw new Error(`.mavatar: could not load (${y.status})`);
    return Qt(await y.arrayBuffer());
  }
  n.pathname.endsWith("/") || (n.pathname += "/");
  const o = (y) => {
    const b = new URL(n);
    return b.pathname += y.split("/").map(encodeURIComponent).join("/"), t.version !== void 0 && b.searchParams.set("v", String(t.version)), b.href;
  }, r = {};
  async function s(y, b = !1) {
    const i = await fetch(o(y));
    if (b && (i.status === 404 || i.ok && i.headers.get("content-type")?.includes("text/html"))) return;
    if (!i.ok) throw new Error(`${y}: could not load (${i.status})`);
    const v = new Uint8Array(await i.arrayBuffer());
    return r[y] = v, nt(v, y);
  }
  const a = t.rigFile ?? "rig.json";
  bn(a);
  const [h, g, d, u, l] = await Promise.all([
    s(a),
    s("built/layers.json"),
    s("avatar.json", !0),
    s("built/sprites/sprites.json", !0),
    s("built/overlays/overlays.json", !0)
  ]);
  Array.isArray(h?.eyes) && Array.isArray(g?.eyes) && (h.eyes = h.eyes.map((y, b) => {
    if (!y || typeof y != "object") return y;
    const i = { ...y };
    for (const v of ["x0", "x1", "top", "bot"]) i[v] === void 0 && (i[v] = g.eyes[b]?.[v]);
    return i;
  })), r["rig.json"] = new TextEncoder().encode(JSON.stringify(h));
  const c = bo(g, u, l, h);
  for (const y of c) y.endsWith(".png") && (r[`built/${y}`] = { size: 1 });
  wo(r);
  const m = un(h), f = Object.fromEntries(c.map((y) => [y, o(`built/${y}`)])), p = decodeURIComponent(n.pathname.split("/").filter(Boolean).at(-1) ?? "Avatar");
  return { manifest: d === void 0 ? lo(p) : ft(d), rig: m, assets: f, release() {
  } };
}
async function ys(e, t, n = {}) {
  const o = !xo(t), r = await fs(t);
  try {
    const s = n.lipSync === void 0 ? r.manifest.lipSync : { ...r.manifest.lipSync, ...fn(n.lipSync) }, a = n.expressions === void 0 ? r.manifest.expressions : Fr(r.manifest.expressions, gn(n.expressions)), h = await Yr(e, {
      ...n,
      ...s === void 0 ? {} : { lipSync: s },
      ...a === void 0 ? {} : { expressions: a },
      customExpressions: n.customExpressions ?? r.manifest.customExpressions,
      rig: r.rig,
      assets: r.assets
    }), g = h.destroy.bind(h);
    let d = !1;
    return Object.assign(h, { package: r, destroy() {
      if (!d) {
        d = !0;
        try {
          g();
        } finally {
          o && r.release();
        }
      }
    } });
  } catch (s) {
    throw o && r.release(), s;
  }
}
export {
  At as ARM_DEFAULTS,
  Tr as CUSTOM_EXPRESSION_NAME_RE,
  Yn as CUSTOM_EXPRESSION_PARAMETER_RANGES,
  kr as CUSTOM_EYE_SPRITE_RE,
  Rr as CUSTOM_MOUTH_SPRITE_RE,
  ut as DEFAULT_LIGHTING,
  ps as LIVE_EXPRESSIONS,
  Nn as MAX_CUSTOM_EXPRESSIONS,
  kt as PARAMS,
  ds as attachAudioLipSync,
  ms as colorHex,
  Yr as createMeshAvatar,
  zr as createVowelDetector,
  Lr as isCustomExpressionName,
  ys as loadMeshAvatar,
  fs as openAvatar,
  gs as packAvatar,
  ro as parseCustomExpressions,
  Yo as parseLighting,
  ft as parseManifest,
  un as parseRig,
  hs as unpackAvatar,
  co as validateAvatarFiles,
  qn as validateRig
};
