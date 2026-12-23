// Design format, palettes, presets and validation of loaded designs.
import { div } from "./geometry.js";
import { TYPES, group } from "./groups.js";
const { cos, sin, min, max, round } = Math;
export const PALS = [
  ["#f2c14e", "#e76f51", "#e9f1ec", "#2f8f9d", "#7b4b94"],
  ["#e4572e", "#f3e3c3", "#2a9d8f", "#e9b44c", "#5b6c9d"],
  ["#1d3557", "#d9a441", "#b5442e", "#8fb8a8", "#f1e6d2"],
  ["#111111", "#ffffff", "#9a9a9a", "#555555", "#d5d5d5"],
  ["#f7a1b5", "#fce8d5", "#7fb7be", "#d3f3ee", "#bf5a75"],
  ["#0f4c5c", "#fb8b24", "#e36414", "#9a031e", "#f4e9cd"],
];
export const base = (o) => ({
  g: "p2",
  p: 4,
  q: 3,
  r: 2,
  aspect: 2,
  skew: 0,
  amp: 1,
  e: [],
  deco: [],
  n: 3,
  pal: PALS[0],
  ink: "#14202b",
  light: "#fffaf0",
  line: 2.5,
  ...o,
});
export const pt = (x, y, k) => (k ? { x, y, k: 1 } : { x, y }),
  rel = (L, a, b) =>
    L.map(([x, y, k]) => {
      const w = div([x - a[0], y - a[1]], [b[0] - a[0], b[1] - a[1]]);
      return pt(w[0], w[1], k);
    });
export const fitDeco = (d, L, E) => {
  const G = group(d),
    f = (x, y) => [(x - G.c[0]) / G.s, (y - G.c[1]) / G.s],
    r = (v) => round(v * 1e4) / 1e4;
  d.deco = [
    ...L.map(([w, ...p]) => ({ t: "s", w: w / 100, c: "ink", p: p.flatMap((z) => f(...z)).map(r) })),
    ...E.map(([x, y, s]) => {
      const [a, b] = f(x, y);
      return { t: "e", x: r(a), y: r(b), r: r(s / G.s) };
    }),
  ];
  return d;
};
export const arc = (x, y, r, a, b, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n;
    return [x + r * cos(t), y + r * sin(t)];
  });
export const PRE = {
  Rays() {
    const L = [[1.6, [-0.36, 0], [-0.1, 0], [0.17, 0]]];
    for (const r of [0.1, 0.075, 0.05]) L.push([1.3, [r + 0.012, 0.035], [r, 0.055], [r - 0.012, 0.075]]);
    for (const [a, b, y] of [
      [0.02, -0.02, 0.2],
      [-0.03, -0.06, 0.17],
      [-0.08, -0.09, 0.12],
    ])
      L.push([1.3, [a, 0.02], [(a + b) / 2 + 0.02, y * 0.4], [(a + b) / 2 + 0.018, y * 0.65], [b, y]]);
    const f = [
      [0.12, 0.26],
      [0.35, 0.4],
      [0.6, 0.26],
      [0.82, 0.09],
    ];
    return fitDeco(
      base({ g: "mir", p: 4, q: 3, n: 4, e: [f.map(([t, a]) => pt(t * cos(a), t * sin(a)))] }),
      L,
      [[0.19, 0.05, 0.022]],
    );
  },
  Fish() {
    const W = 2.1,
      L = [
        [2, ...arc(2.45, 0.5, 0.8, 2.2, 4.08, 10)],
        [1.6, [2.5, 0.4], [2.36, 0.38], [2.24, 0.31]],
      ];
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 6; j++) {
        const x = 0.66 + i * 0.21 + (j % 2) * 0.105;
        if (x < 1.52) L.push([1.1, ...arc(x, 0.02 + j * 0.19, 0.1, 1.75, 4.53)]);
      }
    for (const y of [0.2, 0.4, 0.6, 0.8])
      L.push([1.1, [0.05, y + (y - 0.5) * 0.1], [0.3, 0.5 + (y - 0.5) * 0.7], [0.5, 0.5 + (y - 0.5) * 0.4]]);
    return fitDeco(
      base({
        aspect: W,
        pal: PALS[1],
        e: [
          rel(
            [
              [0.24, 0.1],
              [0.52, 0.22],
              [0.82, 0.15],
            ],
            [0, 0],
            [W, 0],
          ),
          rel(
            [
              [0.24, -0.115],
              [0.52, -0.25],
              [0.82, -0.18],
            ],
            [0, 0],
            [W, 0],
          ),
          rel(
            [
              [0.24, 0.2],
              [0.41, 0.42],
              [0.47, 0.5, 1],
              [0.4, 0.6],
              [0.23, 0.82],
            ],
            [0, 0],
            [0, 1],
          ),
        ],
      }),
      L,
      [[2.12, 0.66, 0.08]],
    );
  },
  Butterflies() {
    const b = 0.62,
      L = [[1.8, [0, 0.1], [0.045, 0.22], [0.05, 0.5], [0.055, 0.85], [0, 1.02]]];
    for (const [x, y] of [
      [0.36, 1.02],
      [0.6, 1.03],
      [0.8, 0.93],
    ])
      L.push([1.1, [0.07, 0.74], [(0.07 + x) / 2, (0.74 + y) / 2 - 0.03], [x, y]]);
    for (const [x, y] of [
      [0.78, 0.52],
      [0.55, 0.44],
      [0.3, 0.4],
    ])
      L.push([1.1, [0.07, 0.62], [(0.07 + x) / 2, (0.62 + y) / 2 + 0.03], [x, y]]);
    L.push([1.5, [0.07, 0.7], [0.45, 0.72], [0.88, 0.7]]);
    return fitDeco(
      base({
        g: "cm",
        aspect: 1 / b,
        pal: PALS[2],
        ink: "#f4ead5",
        light: "#111111",
        line: 2,
        e: [
          rel(
            [
              [0.05, 0.035],
              [0.085, 0.13],
              [0.1, 0.3],
              [0.2, 0.45],
              [0.42, 0.42],
              [0.66, 0.27],
              [0.82, 0.185],
              [0.915, 0.25],
              [0.945, 0.42],
              [0.965, 0.53],
            ],
            [0, 0],
            [1, b],
          ),
        ],
      }),
      L,
      [
        [0.78, 0.8, 0.055],
        [0.62, 0.9, 0.035],
      ],
    );
  },
  Swirl: () =>
    base({
      g: "rot",
      p: 5,
      q: 4,
      r: 2,
      n: 5,
      pal: PALS[5],
      light: "#fffaf0",
      e: [
        [pt(0.25, 0.2), pt(0.6, 0.24), pt(0.88, 0.06)],
        [pt(0.35, -0.25), pt(0.75, -0.18)],
      ],
    }),
  Pinwheel: () =>
    base({
      g: "rot",
      p: 4,
      q: 4,
      r: 2,
      n: 4,
      pal: PALS[4],
      line: 3,
      e: [
        [pt(0.3, 0.28), pt(0.55, 0.3, 1), pt(0.72, -0.08)],
        [pt(0.3, -0.12), pt(0.62, 0.26)],
      ],
    }),
  Puzzle: () =>
    base({
      g: "hex",
      aspect: 1,
      n: 3,
      pal: PALS[1],
      e: [0, 1, 2].map((i) => [
        pt(0.36, 0.02),
        pt(0.3, 0.2 * (i == 1 ? -1 : 1)),
        pt(0.5, 0.33 * (i == 1 ? -1 : 1)),
        pt(0.7, 0.2 * (i == 1 ? -1 : 1)),
        pt(0.64, 0.02),
      ]),
    }),
  "Ray ball": () => ({ ...PRE.Rays(), p: 3, q: 2, n: 3 }),
  "Swirl ball": () => ({
    ...PRE.Swirl(),
    p: 5,
    q: 3,
    pal: PALS[0],
    deco: [{ t: "e", x: 0.3, y: 0.25, r: 0.07 }],
  }),
  "Beach ball": () =>
    base({
      g: "mir",
      p: 2,
      q: 3,
      n: 2,
      pal: PALS[1],
      line: 1,
      e: [[pt(0.25, 0.09), pt(0.5, -0.05), pt(0.75, 0.05)]],
    }),
};
export const clean = (d) => {
  const b = base({}),
    num = (v, a, z, f) => (Number.isFinite(+v) ? min(z, max(a, +v)) : f),
    hex = (c, f) => (/^#[0-9a-f]{6}$/i.test(c) ? c : f);
  if (!d || !TYPES.some((t) => t[0] == d.g)) throw 0;
  const o = { g: d.g };
  for (const [k, a, z] of [
    ["p", 2, 8],
    ["q", 2, 8],
    ["r", 2, 8],
    ["n", 2, 5],
  ])
    o[k] = round(num(d[k], a, z, b[k]));
  for (const [k, a, z] of [
    ["aspect", 0.4, 3],
    ["skew", -1, 1],
    ["amp", 0, 1],
    ["line", 0, 8],
  ])
    o[k] = num(d[k], a, z, b[k]);
  o.pal = b.pal.map((c, i) => hex(d.pal?.[i], c));
  o.ink = hex(d.ink, b.ink);
  o.light = hex(d.light, b.light);
  o.e = (d.e || [])
    .slice(0, 3)
    .map((l) => l.slice(0, 40).map((p) => pt(num(p.x, -3, 3, 0), num(p.y, -3, 3, 0), p.k)));
  o.deco = (d.deco || []).slice(0, 600).map((s) =>
    s.t == "e"
      ? { t: "e", x: num(s.x, -3, 3, 0), y: num(s.y, -3, 3, 0), r: num(s.r, 0.001, 1, 0.03) }
      : {
          t: "s",
          w: num(s.w, 0.001, 1, 0.02),
          c: s.c == "light" ? "light" : "ink",
          p: s.p.slice(0, 2000).map((v) => num(v, -3, 3, 0)),
        },
  );
  return o;
};
