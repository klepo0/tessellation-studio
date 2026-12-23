// Vector export: SVG, and a minimal single-page PDF written by hand.
import { SHADE, paint } from "./render.js";
export const n2 = (v) => +v.toFixed(2);
export function svgOut(S, w, h) {
  const o = [],
    p = (L, z) => "M" + L.map(n2).join(" ") + (z ? "Z" : "");
  let id = 0;
  paint(
    {
      rect: (a, b, f) => o.push(`<rect width="${a}" height="${b}" fill="${f}"/>`),
      poly: (L, f) => o.push(`<path d="${p(L, 1)}" fill="${f}"/>`),
      line: (L, s, lw, z) =>
        o.push(`<path d="${p(L, z)}" fill="none" stroke="${s}" stroke-width="${+lw.toFixed(3)}"/>`),
      clip: (L) =>
        o.push(`<clipPath id="c${++id}"><path d="${p(L, 1)}"/></clipPath><g clip-path="url(#c${id})">`),
      unclip: () => o.push("</g>"),
      shade: (x, y, r) =>
        o.push(
          `<radialGradient id="ball" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}" fx="${x - r * 0.35}" fy="${y - r * 0.4}">${SHADE.map(([s, f, a]) => `<stop offset="${s}" stop-color="${f ? "#fff" : "#000"}" stop-opacity="${a}"/>`).join("")}</radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#ball)"/>`,
        ),
    },
    S,
    w,
    h,
    2.5,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" stroke-linejoin="round" stroke-linecap="round">${o.join("")}</svg>`;
}
export function pdfOut(S, w, h) {
  const o = [`1 0 0 -1 0 ${h} cm 1 j 1 J`],
    rgb = (c) => [1, 3, 5].map((i) => +(parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3)).join(" "),
    p = (L, z) => {
      let s = "";
      for (let i = 0; i < L.length; i += 2) s += n2(L[i]) + " " + n2(L[i + 1]) + (i ? " l " : " m ");
      return s + (z ? "h" : "");
    };
  paint(
    {
      rect: (a, b, f) => o.push(`${rgb(f)} rg 0 0 ${a} ${b} re f`),
      poly: (L, f) => o.push(`${rgb(f)} rg ${p(L, 1)} f`),
      line: (L, s, lw, z) => o.push(`${rgb(s)} RG ${lw.toFixed(3)} w ${p(L, z)} S`),
      clip: (L) => o.push(`q ${p(L, 1)} W n`),
      unclip: () => o.push("Q"),
    },
    S,
    w,
    h,
    2.5,
  );
  const s = o.join("\n"),
    ob = [
      "<</Type/Catalog/Pages 2 0 R>>",
      "<</Type/Pages/Kids[3 0 R]/Count 1>>",
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<<>>/Contents 4 0 R>>`,
      `<</Length ${s.length}>>\nstream\n${s}\nendstream`,
    ];
  let f = "%PDF-1.4\n";
  const at = ob.map((b, i) => {
      const a = f.length;
      f += `${i + 1} 0 obj\n${b}\nendobj\n`;
      return a;
    }),
    x = f.length;
  return (
    f +
    `xref\n0 5\n0000000000 65535 f \n${at.map((a) => String(a).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size 5/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`
  );
}
