// Orientation-preserving and -reversing isometries, one formula for all three geometries.
// An isometry is [ar, ai, br, bi, flip] and acts by z -> (a z + b) / (K conj(b) z + conj(a)),
// applied to conj(z) when flip is 1. K = 1: Poincare disk. K = 0: Euclidean plane.
// K = -1: the sphere in stereographic coordinates.
const { cos, sin, sqrt } = Math;
export const comp = (X, Y, K) => {
  const s = X[4] ? -1 : 1,
    [a, b, c, d] = X,
    e = Y[0],
    f = s * Y[1],
    g = Y[2],
    h = s * Y[3];
  return [
    a * e - b * f + K * (c * g + d * h),
    a * f + b * e + K * (d * g - c * h),
    a * g - b * h + c * e + d * f,
    a * h + b * g + d * e - c * f,
    X[4] ^ Y[4],
  ];
};
export const inv = (X) => (X[4] ? [X[0], X[1], -X[2], X[3], 1] : [X[0], -X[1], -X[2], -X[3], 0]);
export const app = (X, z, K) => {
  const x = z[0],
    y = X[4] ? -z[1] : z[1],
    [a, b, c, d] = X,
    nr = a * x - b * y + c,
    ni = a * y + b * x + d,
    dr = K * (c * x + d * y) + a,
    di = K * (c * y - d * x) - b,
    q = dr * dr + di * di;
  return [(nr * dr + ni * di) / q, (ni * dr - nr * di) / q];
};
// The image as a point to draw or compare: on the unit sphere (z = 0 maps to [0, 0, 1]), else in the plane.
export const at = (X, z, K) => {
  if (K >= 0) return app(X, z, K);
  const x = z[0],
    y = X[4] ? -z[1] : z[1],
    [a, b, c, d] = X,
    ur = a * x - b * y + c,
    ui = a * y + b * x + d,
    vr = a - c * x - d * y,
    vi = d * x - c * y - b,
    u = ur * ur + ui * ui,
    v = vr * vr + vi * vi,
    q = u + v;
  return [(2 * (ur * vr + ui * vi)) / q, (2 * (ui * vr - ur * vi)) / q, (v - u) / q];
};
export const tr = (c, K) => {
    const s = 1 / sqrt(1 - K * (c[0] ** 2 + c[1] ** 2));
    return [s, 0, c[0] * s, c[1] * s, 0];
  },
  rot = (t) => [cos(t / 2), sin(t / 2), 0, 0, 0],
  ID = [1, 0, 0, 0, 0];
export const about = (c, t, K) => comp(comp(tr(c, K), rot(t), K), tr([-c[0], -c[1]], K), K);
export const norm = (X, K) => {
  const s = 1 / sqrt(X[0] ** 2 + X[1] ** 2 - K * (X[2] ** 2 + X[3] ** 2));
  return [X[0] * s, X[1] * s, X[2] * s, X[3] * s, X[4]];
};
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div = (a, b) => {
    const q = b[0] ** 2 + b[1] ** 2;
    return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q];
  };
