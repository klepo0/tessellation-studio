// Printable ball: an icosphere with grooves along the outlines and markings.
import { at } from "./geometry.js";
import { tiles } from "./render.js";
const { floor, hypot, max, ceil } = Math;

export function icosphere(level) {
  const t = (1 + Math.sqrt(5)) / 2,
    unit = (p) => p.map((v) => v / hypot(...p));
  const P = [
    [-1, t, 0],
    [1, t, 0],
    [-1, -t, 0],
    [1, -t, 0],
    [0, -1, t],
    [0, 1, t],
    [0, -1, -t],
    [0, 1, -t],
    [t, 0, -1],
    [t, 0, 1],
    [-t, 0, -1],
    [-t, 0, 1],
  ].map(unit);
  let F = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];
  for (let l = 0; l < level; l++) {
    const mid = new Map(),
      m = (a, b) => {
        const k = a < b ? a * 4194304 + b : b * 4194304 + a;
        if (!mid.has(k)) mid.set(k, P.push(unit(P[a].map((v, i) => v + P[b][i]))) - 1);
        return mid.get(k);
      };
    F = F.flatMap(([a, b, c]) => {
      const x = m(a, b),
        y = m(b, c),
        z = m(c, a);
      return [
        [a, x, z],
        [b, y, x],
        [c, z, y],
        [x, y, z],
      ];
    });
  }
  return { P, F };
}

// Samples of every line on the unit sphere, as [point, half-width].
function grooves(S) {
  const { D, G } = S,
    out = [];
  const add = (M, L, w, closed) => {
    const Q = L.map((z) => at(M, z, -1));
    if (closed) Q.push(Q[0]);
    for (let i = 1; i < Q.length; i++) {
      const a = Q[i - 1],
        b = Q[i],
        n = ceil(hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.006) || 1;
      for (let j = 0; j < n; j++) {
        const p = a.map((v, k) => v + ((b[k] - v) * j) / n),
          r = hypot(...p);
        out.push([p.map((v) => v / r), w]);
      }
    }
  };
  for (const t of tiles(S, 100, 100, 0).out) {
    add(t.M, G.poly, max(0.02, (D.line / 200) * t.f * G.s), 1);
    for (const o of G.deco) add(t.M, o.line, max(0.015, ((o.w || 0) * t.f) / 2), !!o.fill);
  }
  return out;
}

export function ball(S, { radius = 30, depth = 0.03, level = 7 } = {}) {
  const { P, F } = icosphere(level),
    L = grooves(S),
    cell = L.reduce((m, l) => max(m, l[1]), 0.02),
    grid = new Map(),
    key = (x, y, z) => (x + 128) * 65536 + (y + 128) * 256 + z + 128;
  for (const l of L) {
    const k = key(...l[0].map((v) => floor(v / cell)));
    grid.has(k) ? grid.get(k).push(l) : grid.set(k, [l]);
  }
  const V = P.map((p) => {
    const [x, y, z] = p.map((v) => floor(v / cell));
    let g = 0;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (let k = -1; k < 2; k++)
          for (const [q, w] of grid.get(key(x + i, y + j, z + k)) || []) {
            const d = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / w;
            if (d < 1) g = max(g, (1 - d * d) ** 2);
          }
    return p.map((v) => v * radius * (1 - depth * g));
  });
  return { V, F };
}

export function stlOut(S, options) {
  const { V, F } = ball(S, options),
    b = new DataView(new ArrayBuffer(84 + F.length * 50));
  b.setUint32(80, F.length, true);
  F.forEach((f, i) => {
    const o = 84 + i * 50,
      [a, c, d] = f.map((j) => V[j]),
      u = c.map((v, k) => v - a[k]),
      w = d.map((v, k) => v - a[k]),
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      r = hypot(...n) || 1;
    [...n.map((v) => v / r), ...a, ...c, ...d].forEach((v, k) => b.setFloat32(o + 4 * k, v, true));
  });
  return b.buffer;
}
