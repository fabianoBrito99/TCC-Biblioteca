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
      ((i === 0 ? 3 : i === 1 ? 1 : 0) +
        3.6 * Math.cos(3 * t + 1.67 * i) +
        1.7 * Math.sin(t * 7 + i) -
        1.1) +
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
  const desfiladeiro =
    i === 7
      ? Math.min(1, Math.max(0, d / 6)) *
        Math.min(1, Math.max(0, (caminho - 3) / 5)) *
        (4 + 4 * Math.cos(u * 0.35) ** 2 + 0.8 * n)
      : 0;
  // Dunas de areia entre as cristas e afloramentos no planalto da Rocha.
  const interior = Math.min(1, Math.max(0, (d - 2) / 6));
  const dunas =
    i === 6
      ? interior *
        (0.54 +
          0.48 * Math.cos(u * 0.46 + 1.2 * Math.sin(v * 0.22) + v * 0.21)) **
          2 *
        2.2
      : 0;
  const crista =
    i === 3 || i === 7
      ? interior *
        Math.min(1, Math.max(0, (caminho - 4) / 6)) *
        Math.max(0, 1 - Math.abs(v - 10 + 2 * Math.sin(u * 0.42)) / 8) *
        (2.8 + 1.25 * n)
      : 0;
  const y =
    desfiladeiro +
    dunas +
    crista +
    Math.min(0.16, d * (d < 0 ? 0.42 : 0.32)) +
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
// Mesma diagonal da PlaneGeometry, sem amostrar uma superfície curva
// entre vértices do terreno visível. O cache também é usado pela sala.
const divisoes = 72;
const grades = ilhas.map(() => new Float32Array((divisoes + 1) ** 2).fill(NaN));
function superficie(x, z, i = regiao(x, z)) {
  const [, cx, cz, r] = ilhas[i],
    passo = (2 * r + 12) / divisoes;
  const a = (x - cx + r + 6) / passo,
    b = (z - cz + r + 6) / passo;
  if (a < 0 || b < 0 || a >= divisoes || b >= divisoes)
    return terreno(x, z, i).y;
  const j = Math.floor(a),
    k = Math.floor(b),
    u = a - j,
    v = b - k;
  const h = (l, m) => {
    const indice = l + (divisoes + 1) * m;
    const grade = grades[i];
    if (Number.isNaN(grade[indice]))
      grade[indice] = terreno(
        cx - r - 6 + passo * l,
        cz - r - 6 + passo * m,
        i,
      ).y;
    return grade[indice];
  };
  const esq = h(j, k + 1),
    dir = h(j + 1, k);
  return u + v <= 1
    ? (1 - u - v) * h(j, k) + u * dir + v * esq
    : (u + v - 1) * h(j + 1, k + 1) + (1 - v) * dir + (1 - u) * esq;
}
function inclinacao(x, z, dx, dz) {
  const d = Math.hypot(dx, dz);
  if (d < 0.00001) return 0;
  const a = (dx * 0.32) / d,
    b = (dz * 0.32) / d;
  return (superficie(x + a, z + b) - superficie(x - a, z - b)) / 0.64;
}
function transitavel(p, q) {
  const dx = q.x - p.x,
    dz = q.z - p.z,
    d = Math.hypot(dx, dz);
  if (!d) return true;
  const passos = Math.ceil(d / 0.35);
  for (let j = 0; j < passos; j++) {
    const x = p.x + (dx * j) / passos,
      z = p.z + (dz * j) / passos;
    if (superficie(x, z) > 0.6 && inclinacao(x, z, dx, dz) > 1.22) return false;
  }
  return true;
}
function nivelAgua(agua = 0) {
  return -0.045 + Math.min(0.095, Math.max(0, agua) * 0.3);
}
function profundidade(x, z, agua = 0) {
  return nivelAgua(agua) - terreno(x, z, regiao(x, z)).y;
}
// Histerese na altura do peito evita alternar de postura a cada onda.
function nadavel(x, z, agua = 0, nadando = false) {
  return profundidade(x, z, agua) >= (nadando ? 0.89 : 1.14);
}
function cascoLivre(tipo, x, z, rumo = 0) {
  const canoa = tipo === "Canoa",
    plano = tipo === "Jangada";
  const largura = canoa ? 0.62 : plano ? 1.2 : 1.02,
    meio = canoa ? 2.14 : plano ? 1.54 : 2.5;
  const sin = Math.sin(rumo),
    cos = Math.cos(rumo);
  const i = regiao(x, z);
  for (let j = -5; j <= 5; j++) {
    const k = j / 5,
      borda = largura * (plano ? 1 : 1 - 0.98 * Math.abs(k) ** 2.35);
    for (const l of [-1, 0, 1]) {
      const a = x + sin * meio * k + cos * l * borda,
        b = z + cos * meio * k - sin * l * borda;
      if (
        terreno(a, b, i).d > -0.57 ||
        (Math.abs(j) === 5 && profundidade(a, b) < 0.18)
      )
        return false;
    }
  }
  return true;
}
function encosta(x, z) {
  const y = (a, b) => terreno(a, b, regiao(a, b)).y;
  // Plota o caminho de trás para frente, partindo do ponto de impacto.
  const pontos = [{ x, z }],
    h = y(x, z);
  let melhor = 0,
    inicio = 0;
  for (let j = 0; j < 32; j++) {
    let anterior = h;
    const amostras = [];
    for (let d = 1; d <= 17; d++) {
      const u = x + Math.cos((j * Math.PI) / 16) * d,
        v = z + Math.sin((j * Math.PI) / 16) * d;
      const alt = y(u, v);
      if (alt < anterior - 0.28 || alt < 0) break;
      amostras.push({ x: u, z: v });
      anterior = alt;
      const ganho = alt - h - d * 0.105;
      if (ganho > melhor) {
        melhor = ganho;
        inicio = alt - h;
        pontos.splice(1, pontos.length, ...amostras);
      }
    }
  }
  return inicio > 1.1 ? pontos.reverse() : [];
}
module.exports = {
  divisoes,
  superficie,
  inclinacao,
  transitavel,
  nivelAgua,
  profundidade,
  nadavel,
  cascoLivre,
  encosta,
  costa,
  rio,
  terreno,
  regiao,
};
