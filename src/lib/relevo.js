// eslint-disable-next-line @typescript-eslint/no-require-imports -- módulo compartilhado com a API CommonJS
const ilhas = require("./ilhas.json");
function costa(x, z, i) {
  const [, a, b, r] = ilhas[i],
    u = x - a,
    v = z - b,
    t = Math.atan2(v, u);
  return (
    r -
    Math.hypot(u, v) +
    Math.sin(t) ** 2 *
      (3.6 * Math.cos(3 * t + 1.67 * i) + 1.7 * Math.sin(t * 7 + i) - 1.1) +
    Math.sin(2 * t) ** 2 *
      (1 +
        3.5 * Math.sin(5 * t + i) +
        1.3 * Math.sin(9 * t - i) +
        0.65 * Math.sin(17 * t))
  );
}
function rio(x, z, i) {
  const [, a, b] = ilhas[i],
    u = x - a,
    v = z - b;
  let d = Math.hypot(u + 6, v - 5) - 2;
  if (!i)
    d = Math.min(
      d,
      Math.hypot(x + 15, z + 7) - 5,
      Math.max(Math.abs(x - 12 - 1.6 * Math.sin(z * 0.25)) - 3.2, z - 4),
    );
  if ([1, 2, 4].includes(i))
    d = Math.min(
      d,
      Math.max(
        Math.abs(u + 11 + 2.6 * Math.sin(v * 0.25 + i) + (i === 4 ? 3 : 0)) - 3,
        -v - 6,
      ),
    );
  return d;
}
function terreno(x, z, i) {
  const [, a, b, r] = ilhas[i],
    u = x - a,
    v = z - b,
    d = Math.min(costa(x, z, i), rio(x, z, i));
  const caminho = Math.abs(
    u + 1.9 * Math.sin(v * 0.31) * Math.min(1, Math.abs(v) / 9),
  );
  const n =
    Math.sin(u * 0.42 + v * 0.25) * Math.cos(v * 0.52) +
    0.35 * Math.sin(u * 1.1 - v * 0.73) +
    0.13 * Math.cos(v * 2.6 + u);
  const montanha =
    Math.exp(-((u + 6) ** 2 + (v + r * 0.63) ** 2) / 73) +
    (i === 5 ? 0.24 : 0.72) *
      Math.exp(
        -((u - (i === 3 ? 12 : 16)) ** 2 + (v + 7 * Math.cos(i)) ** 2) / 48,
      );
  const y =
    Math.min(0.16, d * 0.32) +
    Math.min(1, Math.max(0, d / 5)) *
      Math.min(1, Math.max(0, (Math.hypot(u, v) - 5) / 7)) *
      (montanha * (i === 3 ? 19 : 10) * (1 + 0.28 * n) + 0.63 + 0.35 * n);
  return { d, y: Math.max(-4, y), caminho };
}
function regiao(x, z) {
  let best = -Infinity,
    id = 0;
  for (let i = 0; i < ilhas.length; i++) {
    const d = costa(x, z, i);
    if (d > best) {
      best = d;
      id = i;
    }
  }
  return id;
}
module.exports = { costa, rio, terreno, regiao };
