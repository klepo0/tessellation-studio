// Deformed edges, the tile outline and its markings.
import { app, mul } from "./geometry.js";
import { group } from "./groups.js";
const PI = Math.PI,
  { cos, sin, sqrt, hypot, min, max } = Math;
export const full = (E, pts, amp) => {
  let P = pts.map((p, i) => {
    const t = ((i + 1) / (pts.length + 1)) * (E.c ? 0.5 : 1);
    return { x: p.x * amp + t * (1 - amp), y: p.y * amp, k: p.k, i };
  });
  if (E.c)
    P = [
      ...P,
      { x: 0.5, y: 0, i: -1 },
      ...P.map((p) => ({ x: 1 - p.x, y: -p.y, k: p.k, i: p.i, f: 1 })).reverse(),
    ];
  return [{ x: 0, y: 0, k: 1, i: -1 }, ...P, { x: 1, y: 0, k: 1, i: -1 }];
};
export function spline(P, n) {
  const out = [],
    m = P.length,
    h = [];
  for (let i = 0; i < m - 1; i++) h[i] = sqrt(hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y)) + 1e-6;
  const tan = (i, side, c) => {
    const v = (j) => (P[j + 1][c] - P[j][c]) / h[j];
    if (!P[i].k && i > 0 && i < m - 1) return (v(i - 1) * h[i] + v(i) * h[i - 1]) / (h[i] + h[i - 1]);
    const j = side ? i : i - 1,
      o = side ? i + 1 : i - 1;
    if (P[o].k || o <= 0 || o >= m - 1) return v(j);
    return (3 * v(j) - tan(o, 0, c)) / 2;
  };
  for (let i = 0; i < m - 1; i++) {
    const a = P[i],
      b = P[i + 1],
      T = ["x", "y"].map((c) => [tan(i, 1, c) * h[i], tan(i + 1, 0, c) * h[i]]);
    for (let j = 0; j < n; j++) {
      const t = j / n,
        t2 = t * t,
        t3 = t2 * t,
        A = 2 * t3 - 3 * t2 + 1,
        B = t3 - 2 * t2 + t,
        C = 3 * t2 - 2 * t3,
        D = t3 - t2;
      out.push([
        a.x * A + T[0][0] * B + b.x * C + T[0][1] * D,
        a.y * A + T[1][0] * B + b.y * C + T[1][1] * D,
        i,
      ]);
    }
  }
  out.push([1, 0, m - 2]);
  return out;
}
export const place = (e, w, K) => app(e.T, mul(e.v, w), K);
export function build(d) {
  const G = group(d);
  G.P = G.E.map((e, k) => full(e, d.e[k] || [], d.amp));
  G.Q = G.P.map((P) => spline(P, P.length < 3 ? 10 : 9));
  const cv = G.Q.map((Q, k) => Q.map((w) => place(G.E[k], w, G.K))),
    out = [];
  G.S.forEach(([k, M, r]) => {
    let c = cv[k].map((z) => app(M, z, G.K));
    if (r) c.reverse();
    out.push(...c.slice(0, -1));
  });
  G.poly = out;
  G.deco = [];
  const un = (x, y) => [G.c[0] + x * G.s, G.c[1] + y * G.s];
  for (const o of d.deco) {
    let L;
    if (o.t == "s") {
      const p = [];
      for (let i = 0; i < o.p.length; i += 2) p.push(un(o.p[i], o.p[i + 1]));
      L = [{ line: p, w: o.w * G.s, c: o.c }];
    } else {
      const c = (r, f) => ({
        line: Array.from({ length: 20 }, (_, i) =>
          un(o.x + r * cos((i * PI) / 10), o.y + r * sin((i * PI) / 10)),
        ),
        fill: f,
      });
      L = [{ ...c(o.r, "light"), w: o.r * 0.28 * G.s, c: "ink" }, c(o.r * 0.45, "ink")];
    }
    G.deco.push(...L);
    if (G.m) G.deco.push(...L.map((l) => ({ ...l, line: l.line.map((z) => app(G.m, z, G.K)) })));
  }
  return G;
}
export function crosses(P) {
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i],
      b = P[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (!i && j == n - 1) continue;
      const c = P[j],
        e = P[(j + 1) % n];
      if (
        max(a[0], b[0]) < min(c[0], e[0]) ||
        max(c[0], e[0]) < min(a[0], b[0]) ||
        max(a[1], b[1]) < min(c[1], e[1]) ||
        max(c[1], e[1]) < min(a[1], b[1])
      )
        continue;
      const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      const e1 = o(a, b, c) * o(a, b, e),
        e2 = o(c, e, a) * o(c, e, b);
      if (e1 < -1e-14 && e2 < -1e-14) return 1;
    }
  }
  return 0;
}
