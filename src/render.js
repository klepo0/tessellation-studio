// Enumerates the visible tiles and paints them on any target with rect/poly/line/clip.
// A scene is { D: design, G: built tile, V: view isometry, zoom, col, bp: base permutation }.
import { app, comp, norm, rot, tr } from "./geometry.js";
import { pmul } from "./colouring.js";
const PI = Math.PI,
  { cos, sin, hypot, abs, min, max, round, exp } = Math;
export const unit = ({ G, zoom }, w, h) =>
  G.K ? min(w, h) * 0.48 * exp(zoom) : ((min(w, h) * 0.2) / G.s) * exp(zoom);
export const start = ({ D, G }) => {
  const t = G.K && D.g == "mir" ? tr([-G.C[2][0], 0], 1) : tr([-G.c[0], -G.c[1]], G.K);
  return G.K && D.g == "mir" ? comp(rot(-PI / 2), t, 1) : t;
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
    H = (z) => round(z[0] * 2e4 + 0.317) + "," + round(z[1] * 2e4 + 0.317),
    mx = w / 2 / Z + G.s * 1.6,
    my = h / 2 / Z + G.s * 1.6;
  const s0 = 1 - K * (G.c[0] ** 2 + G.c[1] ** 2),
    add = (M, p) => {
      const z = app(M, G.c, K),
        f = (1 - K * (z[0] ** 2 + z[1] ** 2)) / s0,
        px = f * Z * G.s * 2;
      if (K ? px < minpx || f < 0.0012 : abs(z[0]) > mx || abs(z[1]) > my) return;
      const k = H(z);
      if (seen.has(k)) return;
      const t = { M, p, px, f, c: p ? p[0] : 0 };
      seen.set(k, t);
      if (!p) {
        const u = new Set(G.N.map((N) => seen.get(H(app(comp(M, N, K), G.c, K)))?.c));
        t.c = [...Array(D.n).keys()].find((i) => !u.has(i)) ?? out.length % D.n;
      }
      out.push(t);
    };
  add(V, col ? bp : null);
  for (let i = 0; i < out.length && out.length < 7000; i++)
    G.N.forEach((M, j) => add(comp(out[i].M, M, K), col ? pmul(out[i].p, col[j]) : null));
  return { out, Z };
}
export function paint(T, S, w, h, minpx) {
  const { D, G } = S,
    { out, Z } = tiles(S, w, h, minpx),
    K = G.K,
    cx = w / 2,
    cy = h / 2;
  const map = (M, P, st = 1) => {
      const r = [];
      for (let i = 0; i < P.length; i += st) {
        const z = app(M, P[i], K);
        r.push(cx + z[0] * Z, cy - z[1] * Z);
      }
      return r;
    },
    C = (k) => (k == "light" ? D.light : D.ink);
  T.rect(w, h, D.ink);
  const lines = [];
  for (const t of out) {
    const L = map(t.M, G.poly, t.px < 8 ? 5 : t.px < 26 ? 3 : t.px < 60 ? 2 : 1);
    T.poly(L, D.pal[t.c]);
    lines.push([L, (D.line / 100) * t.f * Z * G.s]);
    if (t.px > 12 && G.deco.length) {
      T.clip(L);
      for (const o of G.deco) {
        const l = map(t.M, o.line);
        if (o.fill) T.poly(l, C(o.fill));
        if (o.c) T.line(l, C(o.c), o.w * t.f * Z, !!o.fill);
      }
      T.unclip();
    }
  }
  if (D.line) for (const [L, lw] of lines) T.line(L, D.ink, max(lw, 0.12), 1);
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
  };
};
