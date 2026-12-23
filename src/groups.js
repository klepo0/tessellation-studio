// Symmetry types. group(d) returns the undeformed tile of design d:
//   C corners, E base edges, S sides (edge, isometry, reversed), gens generators,
//   nb edge-neighbours as words in the generators (N: as isometries),
//   rel/ord a presentation, m the tile's own mirror, K geometry (see geometry.js), c centre, s radius.
import { ID, about, app, comp, inv, tr } from "./geometry.js";
const PI = Math.PI,
  { cos, sin, hypot, max, acosh, tanh, acos, tan } = Math;
// Inverse of the side length's cosine, and distance to disk radius, in each curved geometry.
const arc = (K, v) => (K > 0 ? acosh(v) : acos(max(-1, v))),
  rad = (K, v) => (K > 0 ? tanh(v) : tan(v));
export const TYPES = [
  ["p2", "Half turns (p2)"],
  ["cm", "Mirror creature (cm)"],
  ["p1", "Shift, four sides (p1)"],
  ["hex", "Shift, six sides (p1)"],
  ["pg", "Glide reflection (pg)"],
  ["rot", "Rotations p q r"],
  ["mir", "Mirror creature with rotations p*q"],
];
export const curv = (d) =>
  d.g == "rot" ? 1 - 1 / d.p - 1 / d.q - 1 / d.r : d.g == "mir" ? 1 - 2 / d.p - 1 / d.q : 0;
export function group(d) {
  const W = d.aspect,
    k = d.skew,
    w = (...a) => a;
  let K = curv(d) > 1e-9 ? 1 : curv(d) < -1e-9 ? -1 : 0,
    G;
  if (d.g == "p1" || d.g == "p2" || d.g == "pg") {
    const a = [W, 0],
      b = [d.g == "p1" ? k : 0, 1],
      ab = [a[0] + b[0], 1],
      T = tr(a, 0);
    if (d.g == "p1") {
      const S = tr(b, 0);
      G = {
        C: [[0, 0], a, ab, b],
        E: [
          { a: [0, 0], b: a },
          { a: [0, 0], b },
        ],
        S: [
          [0, ID, 0],
          [1, T, 0],
          [0, S, 1],
          [1, ID, 1],
        ],
        gens: [T, S],
        nb: [[-2], [1], [2], [-1]],
        rel: [[1, 2, -1, -2]],
      };
    }
    if (d.g == "p2") {
      const h = about([W / 2, 1], PI, 0),
        l = about([W / 2, 0], PI, 0);
      G = {
        C: [[0, 0], a, ab, b],
        E: [
          { a: [0, 0], b: a, c: 1 },
          { a: b, b: ab, c: 1 },
          { a: [0, 0], b },
        ],
        S: [
          [0, ID, 0],
          [2, T, 0],
          [1, ID, 1],
          [2, ID, 1],
        ],
        gens: [T, h, l],
        nb: [[3], [1], [2], [-1]],
        ord: [0, 2, 2],
        rel: [
          [2, 1, 2, 1],
          [3, 1, 3, 1],
        ],
      };
    }
    if (d.g == "pg") {
      const g = comp(tr([W, 1], 0), [0, 1, 0, 0, 1], 0);
      G = {
        C: [[0, 0], a, ab, b],
        E: [
          { a: [0, 0], b: a },
          { a: [0, 0], b },
        ],
        S: [
          [0, ID, 0],
          [1, T, 0],
          [0, g, 0],
          [1, ID, 1],
        ],
        gens: [T, g],
        nb: [[-2], [1], [2], [-1]],
        rel: [[2, 1, -2, 1]],
      };
    }
  } else if (d.g == "cm") {
    const b = 1 / W,
      u = [1, b],
      v = [-1, b],
      m = [0, 1, 0, 0, 1],
      U = tr(u, 0),
      V = tr(v, 0);
    G = {
      C: [[0, 0], u, [0, 2 * b], v],
      E: [{ a: [0, 0], b: u }],
      S: [
        [0, ID, 0],
        [0, comp(U, m, 0), 0],
        [0, V, 1],
        [0, m, 1],
      ],
      gens: [U, m],
      m,
      nb: [[2, -1, 2], [1], [2, 1, 2], [-1]],
      ord: [0, 2],
      fix: 1,
      rel: [[1, 2, 1, 2, -1, 2, -1, 2]],
    };
  } else if (d.g == "hex") {
    const V = [];
    for (let i = 0; i < 6; i++) {
      const t = (PI / 3) * i - (2 * PI) / 3,
        x = cos(t),
        y = sin(t);
      V.push([x * W + k * y, y]);
    }
    const t = (i, j) => tr([V[j][0] - V[i][0], V[j][1] - V[i][1]], 0),
      A = t(0, 4),
      B = t(1, 5),
      D = t(2, 0);
    G = {
      C: V,
      E: [
        { a: V[0], b: V[1] },
        { a: V[1], b: V[2] },
        { a: V[2], b: V[3] },
      ],
      S: [
        [0, ID, 0],
        [1, ID, 0],
        [2, ID, 0],
        [0, A, 1],
        [1, B, 1],
        [2, D, 1],
      ],
      gens: [A, B],
      nb: [[-1], [-2], [1, -2], [1], [2], [-1, 2]],
      rel: [[1, 2, -1, -2]],
    };
  } else if (d.g == "rot") {
    const a = PI / d.p,
      b = PI / d.q,
      c = PI / d.r;
    let x, l;
    if (K) {
      const f = (p, q, r) => arc(K, (cos(r) + cos(p) * cos(q)) / (sin(p) * sin(q)));
      x = rad(K, f(a, b, c) / 4);
      l = rad(K, f(a, c, b) / 2);
    } else {
      x = 0.7;
      l = (1.4 * sin(b)) / sin(c);
    }
    const A = [-x, 0],
      B = [x, 0],
      C = app(tr(A, K), [l * cos(a), l * sin(a)], K),
      c2 = [C[0], -C[1]],
      R = about(A, 2 * a, K),
      Q = about(B, 2 * b, K);
    G = {
      C: [A, c2, B, C],
      E: [
        { a: A, b: C },
        { a: B, b: C },
      ],
      S: [
        [0, inv(R), 0],
        [1, Q, 1],
        [1, ID, 0],
        [0, ID, 1],
      ],
      gens: [R, Q],
      nb: [[-1], [2], [-2], [1]],
      ord: [d.p, d.q],
      rel: [Array(d.r).fill([1, 2]).flat()],
    };
  } else {
    const a = PI / d.p,
      b = PI / 2 / d.q;
    let x, h;
    if (K) {
      x = rad(K, arc(K, cos(a) / sin(b)) / 2);
      h = rad(K, arc(K, cos(b) / sin(a)) / 2);
    } else {
      x = sin(a);
      h = cos(a);
    }
    const A = [-x, 0],
      B = [x, 0],
      O = [0, h],
      P = [0, -h],
      m = [1, 0, 0, 0, 1],
      R = about(O, -2 * a, K),
      mR = comp(m, R, K);
    G = {
      C: [A, P, B, O],
      E: [{ a: O, b: B }],
      S: [
        [0, mR, 1],
        [0, m, 0],
        [0, ID, 1],
        [0, R, 0],
      ],
      gens: [R, m],
      m,
      nb: [[2, 1, 2], [2, -1, 2], [-1], [1]],
      ord: [d.p, 2],
      fix: 1,
      rel: [Array(d.q).fill([2, 1, 2, -1]).flat()],
    };
  }
  G.K = K;
  const n = G.C.length;
  G.c = [0, 1].map((i) => G.C.reduce((s, p) => s + p[i], 0) / n);
  G.s = max(...G.C.map((p) => hypot(p[0] - G.c[0], p[1] - G.c[1])));
  G.word = (u) => u.reduce((M, i) => comp(M, i > 0 ? G.gens[i - 1] : inv(G.gens[-i - 1]), K), ID);
  G.N = G.nb.map(G.word);
  G.E.forEach((e) => {
    e.T = tr(e.a, K);
    e.v = app(inv(e.T), e.b, K);
    e.Ti = inv(e.T);
  });
  return G;
}
