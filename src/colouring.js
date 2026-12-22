// Perfect colourings: homomorphisms sigma from the symmetry group to S_n such that
// tile g gets colour sigma(g)(0) and edge-neighbours always differ. colouring(d, G, n)
// returns the permutation of each edge-neighbour, or null when none exists.
import { ID, app, comp } from "./geometry.js";
const { abs, round } = Math;
export const pmul = (a, b) => b.map((i) => a[i]),
  pinv = (a) => {
    const r = [];
    a.forEach((x, i) => (r[x] = i));
    return r;
  },
  isI = (a) => a.every((x, i) => x == i);
export const perms = (n) =>
  n == 1
    ? [[0]]
    : perms(n - 1).flatMap((p) =>
        Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]),
      );
export const pw = (u, P, I) => u.reduce((s, i) => pmul(s, i > 0 ? P[i - 1] : pinv(P[-i - 1])), I),
  cache = {};
export function colouring(d, G, n) {
  const key = [d.g, n, d.g == "rot" || d.g == "mir" ? [d.p, d.q, d.r] : ""].join();
  if (key in cache) return cache[key];
  const I = [...Array(n).keys()],
    all = perms(n),
    near = [],
    seen = {},
    H = (z) => round(z[0] * 1e4) + "," + round(z[1] * 1e4),
    V = new Set(G.C.map(H));
  let q = [[ID, []]];
  seen[H(G.c)] = 1;
  for (let i = 0; i < q.length && q.length < 700; i++)
    G.N.forEach((M, j) => {
      const g = comp(q[i][0], M, G.K),
        h = H(app(g, G.c, G.K));
      if (seen[h]) return;
      seen[h] = 1;
      const u = [...q[i][1], ...G.nb[j]];
      if (!G.C.some((c) => V.has(H(app(g, c, G.K))))) return;
      q.push([g, u]);
      near.push(u);
    });
  const cand = G.gens.map((_, i) =>
    all.filter((p) => {
      const o = G.ord?.[i];
      if (o) {
        let r = I;
        for (let k = 0; k < o; k++) r = pmul(r, p);
        if (!isI(r)) return 0;
      }
      if (G.fix == i) return p[0] == 0;
      return !G.nb.some((u) => u.length == 1 && abs(u[0]) == i + 1) || p[0] != 0;
    }),
  );
  let best = null,
    bs = 1e9,
    cnt = 0;
  const go = (P) => {
    if (P.length < cand.length) {
      for (const p of cand[P.length]) {
        go([...P, p]);
        if (bs == 0 || cnt > 400) return;
      }
      return;
    }
    if (!G.rel.every((u) => isI(pw(u, P, I)))) return;
    const nb = G.nb.map((u) => pw(u, P, I));
    if (nb.some((p) => p[0] == 0)) return;
    const o = new Set([0]);
    for (const x of o)
      P.forEach((p) => {
        o.add(p[x]);
        o.add(pinv(p)[x]);
      });
    if (o.size < n) return;
    cnt++;
    const s = near.reduce((t, u) => t + (pw(u, P, I)[0] == 0), 0);
    if (s < bs) {
      bs = s;
      best = nb;
    }
  };
  go([]);
  return (cache[key] = best);
}
