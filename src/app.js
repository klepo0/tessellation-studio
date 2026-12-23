// Interface: tile editor, pattern view, controls, undo and autosave.
import { ID, app, comp, div, inv, norm, tr } from "./geometry.js";
import { TYPES, curv } from "./groups.js";
import { colouring } from "./colouring.js";
import { build, crosses, place } from "./tile.js";
import { PALS, PRE, clean, pt } from "./designs.js";
import { cv, paint, rebase, start, unit } from "./render.js";
import { pdfOut, svgOut } from "./export.js";
import { stlOut } from "./stl.js";
const $ = (i) => document.getElementById(i),
  { hypot, min, max, round } = Math;
let D = PRE.Rays(),
  V = ID,
  zoom = 0,
  G,
  tool = "shape",
  sel = null,
  pen = "ink",
  hist = [],
  fut = [],
  col = null,
  bp,
  live = null;
const scene = () => ({ D, G, V, zoom, col, bp });
const copy = (o) => JSON.parse(JSON.stringify(o)),
  KEY = "tess-studio-1";
const vc = $("view"),
  ec = $("ed"),
  fit = (c) => {
    const r = c.getBoundingClientRect(),
      k = min(devicePixelRatio || 1, 3),
      w = max(1, r.width),
      h = max(1, r.height);
    if (c.width != round(w * k) || c.height != round(h * k)) {
      c.width = round(w * k);
      c.height = round(h * k);
    }
    const x = c.getContext("2d");
    x.setTransform(k, 0, 0, k, 0, 0);
    return [x, w, h];
  };
let drag = null,
  fast = 0,
  req = 0,
  slow = 0,
  ES,
  EO;
function drawView() {
  const [x, w, h] = fit(vc);
  paint(cv(x), scene(), w, h, fast ? 5 : 1.6);
}
const e2s = (z) => [EO[0] + z[0] * ES, EO[1] - z[1] * ES],
  s2e = (x, y) => [(x - EO[0]) / ES, (EO[1] - y) / ES];
function handles() {
  const r = [];
  G.S.forEach(([k, M, rv], s) =>
    G.P[k].forEach((p) => {
      if (p.i < 0) return;
      r.push({
        k,
        s,
        M,
        i: p.i,
        f: p.f,
        z: e2s(app(M, place(G.E[k], [p.x, p.y], G.K), G.K)),
        c: p.k,
        own: M == ID,
      });
    }),
  );
  return r;
}
function drawEd() {
  const [x, w, h] = fit(ec),
    A = [...G.C, ...G.poly],
    xs = A.map((c) => c[0]),
    ys = A.map((c) => c[1]),
    bw = max(...xs) - min(...xs),
    bh = max(...ys) - min(...ys);
  if (!drag || !ES) {
    ES = min(w / (bw * 1.35), h / (bh * 1.35));
    EO = [w / 2 - ((max(...xs) + min(...xs)) / 2) * ES, h / 2 + ((max(...ys) + min(...ys)) / 2) * ES];
  }
  const T = cv(x),
    ink = getComputedStyle(ec).color,
    m = (M, P) => P.flatMap((z) => e2s(app(M, z, G.K)));
  x.clearRect(0, 0, w, h);
  x.globalAlpha = 0.22;
  G.N.forEach((M, j) => {
    const L = m(M, G.poly);
    // On the sphere a neighbour can reach the point at infinity.
    if (G.K >= 0 || L.every((v) => Math.abs(v) < 6 * (w + h)))
      T.poly(L, D.pal[col ? col[j][0] : 1 + (j % (D.n - 1))]);
  });
  x.globalAlpha = 1;
  const L = m(ID, G.poly),
    C = (k) => (k == "light" ? D.light : D.ink);
  T.poly(L, D.pal[0]);
  T.clip(L);
  for (const o of G.deco) {
    const l = m(ID, o.line);
    if (o.fill) T.poly(l, C(o.fill));
    if (o.c) T.line(l, C(o.c), o.w * ES, !!o.fill);
  }
  if (live) {
    T.line(m(ID, live.z), C(pen), live.w * ES);
    if (G.m) T.line(m(G.m, live.z), C(pen), live.w * ES);
  }
  T.unclip();
  T.line(L, ink, 2, 1);
  if (tool == "shape") {
    x.setLineDash([3, 5]);
    T.line(m(ID, G.C), ink, 1, 1);
    x.setLineDash([]);
    for (const c of G.C) {
      const [a, b] = e2s(c);
      x.fillStyle = ink;
      x.beginPath();
      x.arc(a, b, 4, 0, 7);
      x.fill();
    }
    const hs = handles(),
      R = hs.length > 28 ? 5.5 : 8;
    for (const p of hs) {
      const on = sel && sel.k == p.k && sel.i == p.i;
      x.beginPath();
      if (p.c) x.rect(p.z[0] - R + 1, p.z[1] - R + 1, 2 * R - 2, 2 * R - 2);
      else x.arc(...p.z, R, 0, 7);
      x.fillStyle = on ? "#c8321a" : "#fff";
      x.fill();
      x.lineWidth = 2;
      x.strokeStyle = "#111";
      x.stroke();
    }
  }
}
function render() {
  req = 0;
  drawView();
  drawEd();
}
function queue(q) {
  if (q) {
    fast = 1;
    clearTimeout(slow);
    slow = setTimeout(() => {
      fast = 0;
      queue();
    }, 160);
  }
  if (!req) req = requestAnimationFrame(render);
}
let lastCol = "";
function rebuild(q) {
  G = build(D);
  const ck = [D.g, D.n, D.p, D.q, D.r].join();
  if (ck != lastCol) {
    lastCol = ck;
    V = start({ D, G });
    col = colouring(D, G, D.n);
    bp = [...Array(D.n).keys()];
  }
  $("warn").hidden = !crosses(G.poly);
  queue(q);
}
const HINT = {
  shape: "Drag a handle. Tap an edge to add one. Matching sides move together.",
  draw: "Draw markings inside the tile.",
  eye: "Tap to place an eye.",
  erase: "Tap a line or an eye to remove it.",
};
const DESC = {
  p1: "The tile repeats by translation only.",
  hex: "Translations only, with six neighbours.",
  p2: "Top and bottom edges are symmetric under a half turn about their midpoints.",
  pg: "Rows alternate by a glide reflection.",
  cm: "Each tile has a mirror line. One curve makes all four sides.",
};
function ui() {
  document
    .querySelectorAll("#tools button")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.t == tool));
  $("hint").textContent = HINT[tool];
  $("oshape").hidden = tool != "shape";
  $("odraw").hidden = tool != "draw" && tool != "eye";
  $("cink").hidden = $("clight").hidden = tool != "draw";
  $("cink").setAttribute("aria-pressed", pen == "ink");
  $("clight").setAttribute("aria-pressed", pen == "light");
  const p = sel && D.e[sel.k]?.[sel.i];
  $("corner").disabled = $("del").disabled = !p;
  $("corner").textContent = p?.k ? "Make smooth" : "Make corner";
  $("undo").disabled = !hist.length;
  $("redo").disabled = !fut.length;
  $("group").value = D.g;
  for (const k of ["aspect", "skew", "amp", "line"]) $(k).value = D[k];
  $("zoom").value = zoom;
  $("laspect").hidden = D.g == "rot" || D.g == "mir";
  $("lskew").hidden = D.g != "p1" && D.g != "hex";
  const os = D.g == "rot" ? ["p", "q", "r"] : D.g == "mir" ? ["p", "q"] : [];
  $("orders").innerHTML = os
    .map(
      (k) =>
        `<span class="step" role="group" aria-label="Order ${k}"><button data-k="${k}" data-v="-1" aria-label="Lower ${k}">−</button><b>${D[k]}</b><button data-k="${k}" data-v="1" aria-label="Raise ${k}">+</button></span>`,
    )
    .join("");
  const geo =
    G.K > 0
      ? "Hyperbolic plane, Poincaré disk."
      : G.K < 0
        ? `Sphere, ${round(-2 / curv(D))} tiles.`
        : "Euclidean plane.";
  $("spin").hidden = $("xstl").hidden = $("ballnote").hidden = G.K >= 0;
  $("spin").setAttribute("aria-pressed", spin);
  $("ginfo").textContent =
    D.g == "rot"
      ? `${geo} Orbifold ${D.p}${D.q}${D.r}: rotation centres of order ${D.p}, ${D.q} and ${D.r}.`
      : D.g == "mir"
        ? `${geo} Orbifold ${D.p}*${D.q}: ${D.p} tiles turn about each side corner; ${D.q} mirrors cross at each end.`
        : DESC[D.g];
  $("ncol").innerHTML =
    [2, 3, 4, 5].map((n) => `<button data-n="${n}" aria-pressed="${n == D.n}">${n}</button>`).join("") +
    "<span>colours</span>";
  $("sw").innerHTML = [
    ...D.pal.slice(0, D.n).map((c, i) => [c, i, "Colour " + (i + 1)]),
    [D.ink, "ink", "Dark line colour"],
    [D.light, "light", "Light line colour"],
  ]
    .map(([c, i, l]) => `<input type="color" id="sw-${i}" value="${c}" aria-label="${l}" title="${l}">`)
    .join("");
  $("cinfo").textContent = col
    ? `Perfect ${D.n}-colouring: every symmetry permutes the colours.`
    : `No perfect ${D.n}-colouring keeps neighbours distinct here, so tiles are coloured one by one.`;
}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(D));
  } catch {}
}
const push = () => {
  hist.push(copy(D));
  if (hist.length > 80) hist.shift();
  fut = [];
};
const done = () => {
  rebuild();
  ui();
  persist();
};
const edit = (f) => {
  push();
  f();
  done();
};
const load = (d) => {
  sel = null;
  D = d;
  lastCol = "";
  zoom = 0;
  done();
};

const near = (x, y) => {
  let b = null,
    r = 24;
  for (const h of handles()) {
    const q = hypot(h.z[0] - x, h.z[1] - y) - (h.own ? 0.5 : 0);
    if (q < r) {
      r = q;
      b = h;
    }
  }
  return b;
};
const toW = (h, z) => {
  const e = G.E[h.k];
  let w = div(app(e.Ti, app(inv(h.M), z, G.K), G.K), e.v);
  if (h.f) w = [1 - w[0], -w[1]];
  const m = (v) => min(2.5, max(-2.5, v));
  return [m(w[0]), m(w[1])];
};
const xy = (e, c) => {
  const r = c.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
ec.onpointerdown = (e) => {
  if (drag) return;
  const [x, y] = xy(e, ec),
    z = s2e(x, y);
  ec.setPointerCapture(e.pointerId);
  const nz = [(z[0] - G.c[0]) / G.s, (z[1] - G.c[1]) / G.s];
  if (tool == "shape") {
    let h = near(x, y);
    if (h) {
      sel = { k: h.k, i: h.i };
      drag = { h, pre: copy(D), x, y };
    } else {
      let b = null,
        r = 20;
      G.S.forEach(([k, M]) =>
        G.Q[k].forEach((w) => {
          const p = e2s(app(M, place(G.E[k], w, G.K), G.K)),
            q = hypot(p[0] - x, p[1] - y);
          if (q < r) {
            r = q;
            b = { k, M, seg: w[2] };
          }
        }),
      );
      if (b && D.amp > 0.05) {
        push();
        while (D.e.length < G.E.length) D.e.push([]);
        const n = D.e[b.k].length,
          c = G.E[b.k].c;
        let i = b.seg;
        h = { k: b.k, M: b.M };
        if (c && b.seg > n) {
          h.f = 1;
          i = 2 * n + 1 - b.seg;
        }
        const w = toW(h, z);
        D.e[b.k].splice(i, 0, pt(w[0], w[1]));
        h.i = i;
        sel = { k: b.k, i };
        drag = { h, x, y, moved: 1 };
      } else sel = null;
    }
    rebuild(1);
    ui();
  } else if (tool == "draw") {
    live = { z: [z], n: [...nz], w: ($("size").value / 100) * G.s };
    drag = { draw: 1 };
    queue();
  } else if (tool == "eye") edit(() => D.deco.push({ t: "e", x: nz[0], y: nz[1], r: $("size").value / 60 }));
  else {
    let b = -1,
      r = 20 / ES / G.s;
    D.deco.forEach((o, i) => {
      const t = (px, py) => {
          const q = hypot(px - nz[0], py - nz[1]);
          if (q < r) {
            r = q;
            b = i;
          }
        },
        both = (a, c) => {
          t(a, c);
          if (G.m) D.g == "cm" ? t(-a, c) : t(a, -c);
        };
      if (o.t == "e") both(o.x, o.y);
      else
        for (let j = 0; j < o.p.length; j += 2) {
          both(o.p[j], o.p[j + 1]);
          if (j) both((o.p[j] + o.p[j - 2]) / 2, (o.p[j + 1] + o.p[j - 1]) / 2);
        }
    });
    if (b >= 0) edit(() => D.deco.splice(b, 1));
  }
};
ec.onpointermove = (e) => {
  if (!drag) return;
  const [x, y] = xy(e, ec),
    z = s2e(x, y);
  if (drag.draw) {
    const l = live.z.at(-1);
    if (hypot(z[0] - l[0], z[1] - l[1]) * ES > 3) {
      live.z.push(z);
      live.n.push((z[0] - G.c[0]) / G.s, (z[1] - G.c[1]) / G.s);
      queue();
    }
    return;
  }
  if (!drag.moved) {
    if (hypot(x - drag.x, y - drag.y) < 3) return;
    drag.moved = 1;
    hist.push(drag.pre);
    fut = [];
  }
  if (D.amp < 1) {
    D.amp = 1;
    $("amp").value = 1;
  }
  const w = toW(drag.h, z),
    p = D.e[drag.h.k][drag.h.i];
  p.x = w[0];
  p.y = w[1];
  rebuild(1);
};
ec.onpointerup = ec.onpointercancel = () => {
  if (!drag) return;
  if (drag.draw) {
    const l = live;
    live = null;
    if (l.n.length == 2) l.n.push(l.n[0] + 0.001, l.n[1]);
    edit(() => D.deco.push({ t: "s", w: l.w / G.s, c: pen, p: l.n.map((v) => round(v * 1e4) / 1e4) }));
  } else {
    drag = null;
    done();
  }
  drag = null;
};
ec.ondblclick = (e) => {
  if (tool == "shape" && sel && D.e[sel.k]?.[sel.i]) $("corner").click();
};

const ptr = new Map();
let pinch = 0;
const setZoom = (z) => {
  zoom = min(1.6, max(-1.6, z));
  $("zoom").value = zoom;
  queue(1);
};
vc.onpointerdown = (e) => {
  vc.setPointerCapture(e.pointerId);
  ptr.set(e.pointerId, xy(e, vc));
  pinch = 0;
};
vc.onpointermove = (e) => {
  const o = ptr.get(e.pointerId);
  if (!o) return;
  const n = xy(e, vc);
  ptr.set(e.pointerId, n);
  if (ptr.size > 1) {
    const [a, b] = [...ptr.values()],
      d = hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) setZoom(zoom + Math.log(d / pinch));
    pinch = d;
    return;
  }
  const r = vc.getBoundingClientRect(),
    Z = unit(scene(), r.width, r.height),
    f = (p) => {
      let z = [(p[0] - r.width / 2) / Z, (r.height / 2 - p[1]) / Z],
        m = hypot(...z);
      if (G.K && m > 0.93) z = z.map((v) => (v * 0.93) / m);
      return G.K < 0 ? z.map((v) => v / (1 + Math.sqrt(1 - min(m, 0.93) ** 2))) : z;
    },
    a = f(o),
    b = f(n);
  V = norm(comp(comp(tr(b, G.K), tr([-a[0], -a[1]], G.K), G.K), V, G.K), G.K);
  if (G.K >= 0) {
    const S = scene();
    rebase(S);
    V = S.V;
    bp = S.bp;
  }
  queue(1);
};
vc.onpointerup = vc.onpointercancel = (e) => {
  ptr.delete(e.pointerId);
  pinch = 0;
};
vc.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    setZoom(zoom - e.deltaY * 0.0015);
  },
  { passive: false },
);

$("presets").innerHTML = Object.keys(PRE)
  .map((k) => `<button data-p="${k}">${k}</button>`)
  .join("");
$("group").innerHTML = TYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
$("pals").innerHTML = PALS.map(
  (p, i) =>
    `<button data-i="${i}" aria-label="Palette ${i + 1}">${p.map((c) => `<i style="background:${c}"></i>`).join("")}</button>`,
).join("");
$("presets").onclick = (e) => {
  const k = e.target.dataset.p;
  if (k) {
    push();
    load(PRE[k]());
  }
};
$("tools").onclick = (e) => {
  if (e.target.dataset.t) {
    tool = e.target.dataset.t;
    ui();
    queue();
  }
};
$("pals").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) edit(() => (D.pal = [...PALS[b.dataset.i]]));
};
$("ncol").onclick = (e) => {
  const n = +e.target.dataset.n;
  if (n) edit(() => (D.n = n));
};
$("group").onchange = (e) =>
  edit(() => {
    D.g = e.target.value;
    sel = null;
    zoom = 0;
    if (D.g == "hex") {
      D.aspect = 1;
      D.skew = 0;
    }
  });
$("orders").onclick = (e) => {
  const { k, v } = e.target.dataset;
  if (!k) return;
  const n = D[k] + +v;
  if (n >= 2 && n <= 8) edit(() => (D[k] = n));
};
let pend = null;
for (const k of ["aspect", "skew", "amp", "line"]) {
  $(k).oninput = (e) => {
    pend ??= copy(D);
    D[k] = +e.target.value;
    rebuild(1);
  };
  $(k).onchange = () => {
    if (pend) {
      hist.push(pend);
      fut = [];
      pend = null;
    }
    done();
  };
}
$("sw").addEventListener("input", (e) => {
  pend ??= copy(D);
  const i = e.target.id.slice(3);
  if (i == "ink" || i == "light") D[i] = e.target.value;
  else {
    D.pal = [...D.pal];
    D.pal[i] = e.target.value;
  }
  rebuild(1);
});
$("sw").addEventListener("change", () => {
  if (pend) {
    hist.push(pend);
    fut = [];
    pend = null;
  }
  $("undo").disabled = !hist.length;
  persist();
});
$("zoom").oninput = (e) => setZoom(+e.target.value);
$("home").onclick = () => {
  zoom = 0;
  lastCol = "";
  rebuild();
  ui();
};
$("cink").onclick = () => {
  pen = "ink";
  ui();
};
$("clight").onclick = () => {
  pen = "light";
  ui();
};
$("corner").onclick = () =>
  edit(() => {
    const p = D.e[sel.k][sel.i];
    p.k ? delete p.k : (p.k = 1);
  });
$("del").onclick = () =>
  edit(() => {
    D.e[sel.k].splice(sel.i, 1);
    sel = null;
  });
$("flat").onclick = () =>
  edit(() => {
    D.e = [];
    sel = null;
  });
const step = (a, b) => {
  if (!a.length) return;
  b.push(copy(D));
  D = a.pop();
  sel = null;
  done();
};
$("undo").onclick = () => step(hist, fut);
$("redo").onclick = () => step(fut, hist);
addEventListener("keydown", (e) => {
  if (/TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() == "z") {
    e.preventDefault();
    e.shiftKey ? step(fut, hist) : step(hist, fut);
  } else if ((e.key == "Delete" || e.key == "Backspace") && !$("del").disabled && tool == "shape") {
    e.preventDefault();
    $("del").click();
  }
});
const say = (t) => {
    $("msg").textContent = t;
  },
  clip = (t, m) =>
    navigator.clipboard.writeText(t).then(
      () => say(m),
      () => say("The browser refused the copy."),
    );
$("csvg").onclick = () => clip(svgOut(scene(), 800, 800), "SVG copied.");
$("cget").onclick = () => {
  const t = JSON.stringify(D);
  $("code").value = t;
  clip(t, "Design copied.");
};
$("cset").onclick = () => {
  try {
    const d = clean(JSON.parse($("code").value));
    push();
    load(d);
    say("Design loaded.");
  } catch {
    say("That text isn’t a design from this studio.");
  }
};
// Inside Claude, downloads go through the host; elsewhere through a link.
let host = null;
window.claude
  ?.use?.("downloads")
  .then((d) => (host = d))
  .catch(() => {});
const save = (ext, blob) => {
  if (host)
    return host.save({ filename: "tessellation." + ext, data: blob }).then(
      () => say("Saved tessellation." + ext + "."),
      () => say("Not saved."),
    );
  const l = document.createElement("a");
  l.href = URL.createObjectURL(blob);
  l.download = "tessellation." + ext;
  l.click();
  setTimeout(() => URL.revokeObjectURL(l.href), 1000);
  say("Saved tessellation." + ext + ".");
};
$("xpdf").onclick = () => save("pdf", new Blob([pdfOut(scene(), 600, 600)], { type: "application/pdf" }));
$("xsvg").onclick = () => save("svg", new Blob([svgOut(scene(), 1000, 1000)], { type: "image/svg+xml" }));
$("xpng").onclick = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 2400;
  const x = c.getContext("2d");
  x.scale(2.4, 2.4);
  paint(cv(x), scene(), 1000, 1000, 1);
  c.toBlob((b) => save("png", b), "image/png");
};
$("xstl").onclick = () => save("stl", new Blob([stlOut(scene())], { type: "model/stl" }));
let spin = false;
const turn = () => {
  if (!spin || G.K >= 0) {
    spin = false;
    return ui();
  }
  V = norm(comp(tr([0.004, 0], -1), V, -1), -1);
  drawView();
  requestAnimationFrame(turn);
};
$("spin").onclick = () => {
  spin = !spin;
  ui();
  if (spin) turn();
};
try {
  D = clean(JSON.parse(localStorage.getItem(KEY)));
} catch {}
rebuild();
ui();
const ro = new ResizeObserver(() => queue());
ro.observe(vc);
ro.observe(ec);
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", () => queue());
addEventListener("themechange", () => queue());
