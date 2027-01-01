// O cliente prevê o mesmo trajeto contínuo que a sala valida entre pacotes.
/* eslint-disable @typescript-eslint/no-require-imports */
const ilhas = require("./ilhas.json");
const { terreno } = require("./relevo");
const penedos = ilhas.map(([, x, z, r], id) => {
  const lista = [];
  if ([3, 6, 7].includes(id))
    for (let j = 0; j < 720 && lista.length < 120; j++) {
      const a = r * 0.92 * Math.sin(j * 4.74),
        b = r * 0.9 * Math.cos(j * 0.961),
        t = terreno(x + a, z + b, id);
      if (t.y < (id === 6 ? 3.1 : 4) || t.caminho < 4) continue;
      const h = 0.45 + 1.34 * Math.sin(j * 11) ** 2;
      lista.push({ x: x + a, z: z + b, y: t.y, h, j });
    }
  return lista;
});
// Pátio de Ararate, aberto para o caminho. Os pilares e o banco são sólidos.
const patio = [
  [-2.7, 7, 0.14, 0.14],
  [2.7, 7, 0.14, 0.14],
  [-2.7, 9.4, 0.14, 0.14],
  [2.7, 9.4, 0.14, 0.14],
  [0, 9.4, 2.72, 0.24],
  [-2.7, 8.2, 0.21, 1.2],
  [2.7, 8.2, 0.21, 1.2],
  [-1.35, 8.82, 0.76, 0.32],
];
const casas = new Set([
  "Casa",
  "Abrigo",
  "Biblioteca",
  "Templo",
  "Mercado",
  "Armazém",
  "Posto",
  "Fortaleza",
]);
const livres = new Set(["Piso", "Teto", "Ponte", "Píer", "Torre", "Carrinho"]);
const cascos = new Set(["Jangada", "Barco", "Pesqueiro", "Veleiro", "Canoa"]);
const minerios = new Set([
  "pedra",
  "minério",
  "granito",
  "obsidiana",
  "ferro",
  "cristal",
  "ouro",
  "prata",
  "cobre",
]);
// Interseção segmento/caixa. Em saves antigos já dentro da geometria, permitir sair pelo lado mais próximo.
function caixa(x, z, dx, dz, a, b) {
  if (Math.abs(x) < a && Math.abs(z) < b) {
    const fora = a - Math.abs(x) < b - Math.abs(z) ? x * dx >= 0 : z * dz >= 0;
    return fora ? 1 : 0;
  }
  let min = 0,
    max = 1;
  for (const [p, v, r] of [
    [x, dx, a],
    [z, dz, b],
  ]) {
    if (Math.abs(v) < 1e-8) {
      if (Math.abs(p) >= r) return 1;
      continue;
    }
    const l = (-r - p) / v,
      h = (r - p) / v;
    min = Math.max(min, Math.min(l, h));
    max = Math.min(max, Math.max(l, h));
    if (min >= max) return 1;
  }
  return min;
}
function passagem(w, p, q, raio = 0.24, agora = Date.now(), soObras = false) {
  const dx = q.x - p.x,
    dz = q.z - p.z,
    l2 = dx * dx + dz * dz;
  let t = 1;
  if (!l2) return t;
  const perto = (o, r) =>
    Math.abs(p.x - o.x) <= Math.abs(dx) + r &&
    Math.abs(p.z - o.z) <= Math.abs(dz) + r;
  function disco(o, r) {
    r += raio;
    if (!perto(o, r)) return;
    const x = o.x - p.x,
      z = o.z - p.z,
      k = x * dx + z * dz;
    if (k <= 0) return;
    const sobra = k * k - l2 * (x * x + z * z - r * r);
    if (sobra > 0) t = Math.min(t, Math.max(0, (k - Math.sqrt(sobra)) / l2));
  }
  for (const o of w.obras || []) {
    if (
      o === q ||
      o.desmontada ||
      !perto(o, o.tipo === "Loja" ? 3.7 : 2.6) ||
      livres.has(o.tipo)
    )
      continue;
    if (!o.vida && !(o.tipo === "Casa" && o.etapa >= 2 && o.etapa < o.total))
      continue;
    const c = Math.cos(o.rumo || 0),
      s = Math.sin(o.rumo || 0),
      u = (p.x - o.x) * c - (p.z - o.z) * s,
      v = (p.x - o.x) * s + (p.z - o.z) * c;
    const parede = (a, b, l, h) => {
      t = Math.min(
        t,
        caixa(
          u - a,
          v - b,
          dx * c - dz * s,
          dx * s + dz * c,
          l + raio,
          h + raio,
        ),
      );
    };
    if (cascos.has(o.tipo)) {
      if (soObras || p.barco || (o.teste && !p.ilimitado)) continue;
      const l = o.tipo === "Canoa" ? 0.62 : o.tipo === "Jangada" ? 1.2 : 1.02,
        h = o.tipo === "Canoa" ? 2.12 : o.tipo === "Jangada" ? 1.55 : 2.5;
      // Seções cada vez mais estreitas em direção à proa e à popa.
      const largura = (z) =>
        l * (o.tipo === "Jangada" ? 1 : 1 - 0.95 * Math.abs(z / h) ** 2.35);
      if (
        Math.abs(v) < h + raio &&
        Math.abs(u) < largura(Math.max(0, Math.abs(v) - raio)) + raio
      ) {
        if (u * (dx * c - dz * s) + v * (dx * s + dz * c) < 0) t = 0;
        continue;
      }
      for (let k = 0; k < 6; k++)
        parede(0, 0, largura((k * h) / 6), (h * (k + 1)) / 6);
    } else if (o.tipo === "Parede" || o.tipo === "Estante")
      parede(0, 0, 1.3, o.tipo === "Estante" ? 0.28 : 0.12);
    else if (o.tipo === "Porta" || o.tipo === "Portal") {
      for (const lado of [-1, 1]) parede(lado * 0.97, 0, 0.33, 0.13);
    } else if (o.tipo === "Loja") {
      parede(0, -1.73, 2.4, 0.12);
      parede(0, 0.62, 1.22, 0.31);
      for (const l of [-1, 1]) {
        parede(l * 2.3, 0, 0.12, 1.8);
        parede(l * 2.04, 1.69, 0.35, 0.12);
        if ((o.prateleiras || 0) >= (l === -1 ? 1 : 2))
          parede(l * 1.98, -0.43, 0.24, 0.99);
      }
      if (o.prateleiras === 3) parede(0, -1.43, 0.94, 0.23);
    } else if (casas.has(o.tipo)) {
      parede(0, -1.1, 1.2, 0.086);
      for (const lado of [-1, 1]) {
        parede(1.1 * lado, 0, 0.086, 1.18);
        parede(0.81 * lado, 1.1, 0.37, 0.086);
      }
    } else if (o.tipo === "Portão" && (o.dono === p.id || o.aberto)) {
      for (const lado of [-1, 1]) parede(0.92 * lado, 0, 0.39, 0.13);
    } else if (["Muralha", "Cerca", "Portão"].includes(o.tipo))
      parede(0, 0, 1.3, 0.13);
    else if (o.tipo === "Tenda") {
      parede(0, 0.62, 1.2, 0.3);
      for (const lado of [-1, 1]) parede(1.15 * lado, 0, 0.08, 0.08);
    } else disco(o, 0.52);
  }
  if (soObras) return t;
  if (w.ilhas) {
    if (perto({ x: 0, z: 8 }, 4))
      for (const [x, z, l, h] of patio)
        t = Math.min(t, caixa(p.x - x, p.z - z, dx, dz, l + raio, h + raio));
    for (const i of [3, 6, 7]) {
      const [, x, z, r] = ilhas[i];
      if (perto({ x, z }, r + 4))
        for (const o of penedos[i]) disco(o, o.h * 0.87);
    }
  }
  if (w.escombros?.ate > agora) disco(w.escombros, 2.43);
  for (const r of w.recursos || []) {
    if (r === q || r.volta || !perto(r, 1.7)) continue;
    if (r.tipo === "tronco" && r.golpes < 3) disco(r, 0.44);
    else if (minerios.has(r.tipo)) disco(r, 0.48);
  }
  return t;
}
module.exports = { passagem, penedos, patio };
