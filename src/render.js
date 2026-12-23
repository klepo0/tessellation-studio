// Enumerates the visible tiles and paints them on any target with rect/poly/line/clip.
// A scene is { D: design, G: built tile, V: view isometry, zoom, col, bp: base permutation }.
import { app, at, comp, inv, norm, rot, tr } from "./geometry.js";
import { pmul } from "./colouring.js";
const PI = Math.PI,
  { cos, sin, atan2, hypot, abs, min, max, round, ceil, exp } = Math;
export const unit = ({ G, zoom }, w, h) =>
  G.K ? min(w, h) * 0.48 * exp(zoom) : ((min(w, h) * 0.2) / G.s) * exp(zoom);
export const start = ({ D, G }) => {
  const t = G.K > 0 && D.g == "mir" ? tr([-G.C[2][0], 0], 1) : tr([-G.c[0], -G.c[1]], G.K);
  return G.K > 0 && D.g == "mir" ? comp(rot(-PI / 2), t, 1) : t;
};
export function rebase(S) {
  const { G, col } = S;
  let { V, bp } = S;
  for (let i = 0; i < 400; i++) {
    let b = null,
      z = app(V, G.c, G.K),
      r = hypot(...z) - 1e-6;
    G.N.forEach((M, j) => {
      const X = comp(V, M, G.K),
        q = hypot(...app(X, G.c, G.K));
      if (q < r) {
        r = q;
        b = j;
      }
    });
    if (b == null) break;
    V = norm(comp(V, G.N[b], G.K), G.K);
    if (col) bp = pmul(bp, col[b]);
  }
  S.V = V;
  S.bp = bp;
}
export function tiles(S, w, h, minpx) {
  const { D, G, V, col, bp } = S,
    Z = unit(S, w, h),
    K = G.K,
    out = [],
    seen = new Map(),
    H = (z) => z.map((v) => round(v * 2e4 + 0.317)).join(),
    mx = w / 2 / Z + G.s * 1.6,
    my = h / 2 / Z + G.s * 1.6;
  const s0 = 1 - K * (G.c[0] ** 2 + G.c[1] ** 2),
    add = (M, p) => {
      const z = at(M, G.c, K),
        f = K < 0 ? 2 / s0 : (1 - K * (z[0] ** 2 + z[1] ** 2)) / s0,
        px = f * Z * G.s * 2;
      if (K < 0 ? 0 : K ? px < minpx || f < 0.0012 : abs(z[0]) > mx || abs(z[1]) > my) return;
      const k = H(z);
      if (seen.has(k)) return;
      const t = { M, p, px, f, z: z[2] ?? 1, c: p ? p[0] : 0 };
      seen.set(k, t);
      if (!p) {
        const u = new Set(G.N.map((N) => seen.get(H(at(comp(M, N, K), G.c, K)))?.c));
        t.c = [...Array(D.n).keys()].find((i) => !u.has(i)) ?? out.length % D.n;
      }
      out.push(t);
    };
  add(V, col ? bp : null);
  for (let i = 0; i < out.length && out.length < 7000; i++)
    G.N.forEach((M, j) => add(comp(out[i].M, M, K), col ? pmul(out[i].p, col[j]) : null));
  return { out, Z };
}
const inside = (z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = [P[i], P[j]];
    if (a[1] > z[1] != b[1] > z[1] && z[0] < ((b[0] - a[0]) * (z[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
// The visible part of a curve on the sphere, seen from the front. `fill` is a closed outline in
// which hidden points slide to the rim; `runs` are the visible stretches of the line itself.
export function front(M, P, closed) {
  const Q = P.map((z) => at(M, z, -1));
  if (Q.every((p) => p[2] <= 0)) return null;
  if (Q.every((p) => p[2] > 0)) return { fill: Q, runs: [Q] };
  const fill = [],
    runs = [];
  let run = null,
    rim = -1;
  const edge = (p) => {
      const r = hypot(p[0], p[1]) || 1;
      return [p[0] / r, p[1] / r, 0];
    },
    put = (p, hidden) => {
      const l = fill.at(-1);
      if (hidden && l && l[2] == 0) {
        const a = atan2(l[1], l[0]);
        let d = atan2(p[1], p[0]) - a;
        d -= 2 * PI * round(d / (2 * PI));
        for (let k = 1, n = ceil(abs(d) / 0.1); k < n; k++)
          fill.push([cos(a + (d * k) / n), sin(a + (d * k) / n), 0]);
      }
      if (hidden) rim = fill.length;
      fill.push(p);
    };
  const n = Q.length;
  for (let i = 0; i < n + (closed ? 1 : 0); i++) {
    const p = Q[i % n],
      o = i ? Q[i - 1] : null;
    if (o && o[2] > 0 != p[2] > 0) {
      const t = o[2] / (o[2] - p[2]),
        x = edge([0, 1].map((k) => o[k] + (p[k] - o[k]) * t));
      put(x, 1);
      if (run) run.push(x);
      else runs.push((run = [x]));
      if (p[2] <= 0) run = null;
    }
    if (p[2] > 0) {
      if (!run) runs.push((run = []));
      run.push(p);
      if (i < n) put(p, 0);
    } else if (i < n) put(edge(p), 1);
  }
  // A tile that covers the point opposite the viewer lies outside its own projected outline.
  if (closed && rim >= 0 && inside(app(inv(M), [1e9, 0], -1), P)) {
    const L = [...fill.slice(rim), ...fill.slice(0, rim + 1)],
      a = atan2(L[0][1], L[0][0]),
      s =
        L.reduce((t, p, i) => t + p[0] * L[(i + 1) % L.length][1] - p[1] * L[(i + 1) % L.length][0], 0) > 0
          ? -1
          : 1;
    for (let k = 1; k <= 90; k++) L.push([cos(a + (s * k * PI) / 45), sin(a + (s * k * PI) / 45), 0]);
    return { fill: L, runs };
  }
  return { fill, runs };
}
export function paint(T, S, w, h, minpx) {
  const { D, G } = S,
    { out, Z } = tiles(S, w, h, minpx),
    K = G.K,
    cx = w / 2,
    cy = h / 2;
  const flat = (Q) => Q.flatMap((z) => [cx + z[0] * Z, cy - z[1] * Z]),
    map = (M, P, st, closed) => {
      if (K < 0) {
        const v = front(M, P, closed);
        return v && { fill: flat(v.fill), runs: v.runs.map(flat), whole: v.fill == v.runs[0] };
      }
      const L = [];
      for (let i = 0; i < P.length; i += st) L.push(app(M, P[i], K));
      const F = flat(L);
      return { fill: F, runs: [F], whole: true };
    },
    C = (k) => (k == "light" ? D.light : D.ink);
  T.rect(w, h, D.ink);
  const lines = [];
  for (const t of out) {
    const L = map(t.M, G.poly, t.px < 8 ? 5 : t.px < 26 ? 3 : t.px < 60 ? 2 : 1, 1);
    if (!L) continue;
    T.poly(L.fill, D.pal[t.c]);
    lines.push([L, (D.line / 100) * t.f * Z * G.s]);
    if (t.px > 12 && G.deco.length) {
      T.clip(L.fill);
      const thin = K < 0 ? 0.4 + 0.6 * max(0, t.z) : 1;
      for (const o of G.deco) {
        const l = map(t.M, o.line, 1, !!o.fill);
        if (!l) continue;
        if (o.fill) T.poly(l.fill, C(o.fill));
        if (o.c) for (const q of l.runs) T.line(q, C(o.c), o.w * t.f * Z * thin, l.whole && !!o.fill);
      }
      T.unclip();
    }
  }
  if (D.line)
    for (const [L, lw] of lines) for (const q of L.runs) T.line(q, D.ink, max(lw, 0.12), L.whole ? 1 : 0);
  if (K < 0) T.shade?.(cx, cy, Z);
  if (K)
    T.line(
      Array.from({ length: 180 }, (_, i) => i).flatMap((i) => [
        cx + Z * cos((i * PI) / 90),
        cy + Z * sin((i * PI) / 90),
      ]),
      D.pal[0],
      1.2,
      1,
    );
  return out.length;
}
// Light on the ball: [offset, grey level, opacity].
export const SHADE = [
  [0, 255, 0.22],
  [0.45, 255, 0],
  [0.46, 0, 0],
  [1, 0, 0.42],
];
export const cv = (c) => {
  const path = (L) => {
    c.beginPath();
    for (let i = 0; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]);
  };
  c.lineJoin = c.lineCap = "round";
  return {
    rect: (w, h, f) => {
      c.fillStyle = f;
      c.fillRect(0, 0, w, h);
    },
    poly: (L, f) => {
      path(L);
      c.closePath();
      c.fillStyle = f;
      c.fill();
    },
    line: (L, s, w, z) => {
      path(L);
      if (z) c.closePath();
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke();
    },
    clip: (L) => {
      c.save();
      path(L);
      c.closePath();
      c.clip();
    },
    unclip: () => c.restore(),
    shade: (x, y, r) => {
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
      SHADE.forEach(([o, f, a]) => g.addColorStop(o, `rgba(${f},${f},${f},${a})`));
      c.beginPath();
      c.arc(x, y, r, 0, 2 * PI);
      c.fillStyle = g;
      c.fill();
    },
  };
};
