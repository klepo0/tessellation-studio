import test from "node:test";
import assert from "node:assert/strict";
import { at, comp, ID, tr } from "../src/geometry.js";
import { build, crosses } from "../src/tile.js";
import { base, clean, PRE } from "../src/designs.js";
import { colouring, isI, pmul, pw } from "../src/colouring.js";
import { start, tiles } from "../src/render.js";
import { front } from "../src/render.js";
import { pdfOut, svgOut } from "../src/export.js";
import { ball, stlOut } from "../src/stl.js";

const edges = [
  [
    { x: 0.3, y: 0.1 },
    { x: 0.6, y: -0.07 },
  ],
  [
    { x: 0.3, y: 0.08 },
    { x: 0.7, y: 0.1, k: 1 },
  ],
  [{ x: 0.4, y: -0.1 }],
];
const cases = [
  { g: "p1", skew: 0.3 },
  { g: "hex", aspect: 1, skew: 0.2 },
  { g: "p2" },
  { g: "pg" },
  { g: "cm" },
  ...[
    [3, 3, 3],
    [4, 4, 2],
    [6, 3, 2],
    [7, 3, 2],
    [5, 4, 2],
    [2, 5, 4],
    [8, 8, 8],
    [5, 3, 2],
    [4, 3, 2],
    [2, 3, 3],
    [2, 2, 5],
  ].map(([p, q, r]) => ({ g: "rot", p, q, r })),
  ...[
    [3, 3],
    [4, 2],
    [4, 3],
    [3, 4],
    [5, 2],
    [8, 8],
    [3, 2],
    [2, 3],
    [2, 6],
  ].map(([p, q]) => ({ g: "mir", p, q })),
];
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

for (const c of cases) {
  const name = Object.values(c).join(" ");
  const G = build(base({ ...c, e: structuredClone(edges) }));

  test(`${name}: every boundary point lies on a neighbour's boundary`, () => {
    const around = G.N.flatMap((N) => G.poly.map((z) => at(N, z, G.K)));
    for (const z of G.poly.map((z) => at(ID, z, G.K)))
      assert.ok(Math.min(...around.map((w) => dist(w, z))) < 1e-6);
  });

  test(`${name}: the relations hold as isometries`, () => {
    for (const u of G.rel) {
      const M = G.word(u);
      for (const z of [G.c, G.C[0], G.C[1]]) assert.ok(dist(at(M, z, G.K), at(ID, z, G.K)) < 1e-6);
    }
  });

  test(`${name}: colourings are consistent on a patch`, () => {
    for (const n of [2, 3, 4, 5]) {
      const D = base({ ...c, n });
      const col = colouring(D, G, n);
      if (!col) continue;
      assert.ok(col.every((p) => p[0] !== 0));
      const key = (M) =>
        at(M, G.c, G.K)
          .map((v) => Math.round(v * 1e5))
          .join();
      const seen = new Map([[key(ID), 0]]);
      const queue = [[ID, [...Array(n).keys()]]];
      for (let i = 0; i < queue.length && queue.length < 400; i++)
        G.N.forEach((N, j) => {
          const M = comp(queue[i][0], N, G.K),
            p = pmul(queue[i][1], col[j]),
            k = key(M);
          if (seen.has(k)) return assert.equal(seen.get(k), p[0]);
          seen.set(k, p[0]);
          queue.push([M, p]);
        });
    }
  });
}

test("no perfect colouring of 732 with up to five colours", () => {
  const D = base({ g: "rot", p: 7, q: 3, r: 2 });
  for (const n of [2, 3, 4, 5]) assert.equal(colouring(D, build(D), n), null);
});

test("presets are simple tiles, survive a round trip and export", () => {
  for (const [name, make] of Object.entries(PRE)) {
    const D = clean(JSON.parse(JSON.stringify(make())));
    const G = build(D);
    assert.equal(crosses(G.poly), 0, name);
    const S = { D, G, V: start({ D, G }), zoom: 0, col: colouring(D, G, D.n), bp: [...Array(D.n).keys()] };
    assert.ok(S.col, name);
    assert.ok(tiles(S, 600, 600, 2.5).out.length >= 6, name);
    assert.match(svgOut(S, 600, 600), /^<svg.*<\/svg>$/s);
    const pdf = pdfOut(S, 600, 600);
    assert.equal(pdf.slice(+pdf.match(/startxref\n(\d+)/)[1]).slice(0, 4), "xref");
  }
});

test("invalid designs are rejected", () => {
  assert.throws(() => clean({ g: "nope" }));
  assert.throws(() => clean(null));
});

const scene = (o) => {
  const D = base(o),
    G = build(D);
  return { D, G, V: start({ D, G }), zoom: 0, col: colouring(D, G, D.n), bp: [...Array(D.n).keys()] };
};
const area = (Q) =>
  Q.reduce((s, p, i) => {
    const q = Q[(i + 1) % Q.length];
    return s + p[0] * q[1] - p[1] * q[0];
  }, 0) / 2;

test("spherical tilings have the right number of tiles", () => {
  for (const [o, n] of [
    [{ g: "rot", p: 5, q: 3, r: 2 }, 60],
    [{ g: "rot", p: 4, q: 3, r: 2 }, 24],
    [{ g: "rot", p: 3, q: 3, r: 2 }, 12],
    [{ g: "rot", p: 2, q: 2, r: 5 }, 10],
    [{ g: "mir", p: 3, q: 2 }, 12],
    [{ g: "mir", p: 2, q: 6 }, 12],
  ])
    assert.equal(tiles(scene(o), 600, 600, 2).out.length, n);
});

test("the visible parts of the tiles cover the front of the ball exactly", () => {
  for (const o of [
    { g: "rot", p: 5, q: 3, r: 2 },
    { g: "rot", p: 2, q: 2, r: 2 },
    { g: "rot", p: 2, q: 2, r: 5 },
    { g: "mir", p: 3, q: 2 },
    { g: "mir", p: 2, q: 2 },
  ])
    for (const tilt of [
      [0.3, 0.1],
      [-0.2, 0.7],
      [0.9, -0.4],
    ]) {
      const S = scene({ ...o, e: structuredClone(edges) });
      S.V = comp(tr(tilt, -1), S.V, -1);
      let sum = 0;
      for (const t of tiles(S, 600, 600, 2).out) sum += Math.abs(area(front(t.M, S.G.poly, 1)?.fill || []));
      assert.ok(Math.abs(sum - Math.PI) < 0.02, `${JSON.stringify(o)} ${tilt} ${sum}`);
    }
});

test("the printable ball is a closed surface", () => {
  const S = scene({ g: "mir", p: 3, q: 2, e: structuredClone(edges) });
  const { V, F } = ball(S, { level: 4 });
  const count = new Map();
  for (const f of F)
    for (let i = 0; i < 3; i++) {
      const k = f[i] + ">" + f[(i + 1) % 3];
      assert.ok(!count.has(k));
      count.set(k, 1);
    }
  for (const k of count.keys()) assert.ok(count.has(k.split(">").reverse().join(">")));
  const r = V.map((v) => Math.hypot(...v));
  assert.ok(Math.max(...r) <= 30.0001 && Math.min(...r) >= 29 && Math.min(...r) < 29.3);
  assert.equal(stlOut(S, { level: 4 }).byteLength, 84 + 50 * F.length);
});
