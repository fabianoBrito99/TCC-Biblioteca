/* eslint-disable @typescript-eslint/no-require-imports */
const { indiceLocal } = require("./estrategia");

const { superficie, terreno, regiao } = require("./relevo");
const pecas = { Piso: 2, Parede: 2, Porta: 3, Portal: 2, Estante: 3, Teto: 2 };
const modular = (tipo) => Object.hasOwn(pecas, tipo);
const painel = (tipo) =>
  ["Parede", "Portal", "Porta", "Estante"].includes(tipo);
const pintavel = (tipo) =>
  painel(tipo) ||
  ["Muralha", "Casa", "Biblioteca", "Loja", "Portão"].includes(tipo);
const paleta = [
  "#c29865",
  "#f5e5c0",
  "#9c4833",
  "#264c62",
  "#336450",
  "#edb642",
  "#503449",
  "#302922",
  "#f8f5e4",
  "#7899a7",
];
const lado = 2.6,
  meio = lado / 2;
function encaixar(tipo, x, z, rumo = 0) {
  if (!modular(tipo)) return { x, z };
  const v = Math.round(rumo / (Math.PI / 2)) % 2 !== 0;
  const alinhar = (a, borda) =>
    Math.round((a - (borda ? meio : 0)) / lado) * lado + (borda ? meio : 0);
  return {
    x: alinhar(x, painel(tipo) && v),
    z: alinhar(z, painel(tipo) && !v),
  };
}
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
function ocupado(a, tipo, p) {
  const d = dist(a, p);
  if (modular(tipo) && modular(a.tipo)) {
    if (d > 0.01) return false;
    return a.tipo === tipo || painel(tipo) || painel(a.tipo);
  }
  const muro = (t) => ["Muralha", "Cerca", "Portão"].includes(t);
  return (
    d <=
    (tipo === "Loja" && a.tipo === "Loja"
      ? 5.5
      : tipo === "Loja" || a.tipo === "Loja"
        ? 4.15
        : muro(tipo) && muro(a.tipo)
          ? 1.62
          : 2.6)
  );
}
function basePeca(tipo, x, z, rumo = 0) {
  const v = Math.abs(Math.sin(rumo)) > 0.5;
  const l = painel(tipo) && v ? 0 : meio,
    h = painel(tipo) && !v ? 0 : meio;
  let min = Infinity,
    max = -Infinity;
  for (const a of [-l, 0, l])
    for (const b of [-h, 0, h]) {
      const y = superficie(x + a, z + b);
      min = Math.min(min, y);
      max = Math.max(max, y);
    }
  return { y: max + 0.07, desnivel: max - min };
}
function restricao(w, p, tipo, q, rumo = 0) {
  if (!modular(tipo)) return "";
  if (
    !Number.isFinite(rumo) ||
    Math.abs(rumo) > Math.PI * 3 ||
    Math.abs(Math.sin(2 * rumo)) > 0.001 ||
    dist(encaixar(tipo, q.x, q.z, rumo), q) > 0.001
  )
    return "Alinhe a peça à grade.";
  const base = basePeca(tipo, q.x, q.z, rumo);
  if (base.desnivel > 0.52) return "Procure um terreno mais plano.";
  if (terreno(q.x, q.z, regiao(q.x, q.z)).d < (painel(tipo) ? 0.4 : 1.4))
    return "Afaste a peça da margem.";
  if (tipo === "Teto") {
    const apoios = w.obras.filter(
      (a) =>
        !a.desmontada &&
        a.vida &&
        a.dono === p.id &&
        painel(a.tipo) &&
        dist(a, q) < 1.31,
    );
    if (
      apoios.length < 2 &&
      !w.obras.some(
        (o) =>
          o.vida &&
          !o.desmontada &&
          o.tipo === "Teto" &&
          o.dono === p.id &&
          dist(q, o) < 2.61,
      )
    )
      return "Termine duas paredes ao redor do módulo ou estenda um teto vizinho.";
  }
  return "";
}
function coberto(w, p, o) {
  return (
    o?.tipo === "Casa" ||
    (o?.tipo === "Piso" &&
      w.obras.some(
        (a) =>
          a.tipo === "Teto" &&
          a.vida &&
          !a.desmontada &&
          a.dono === p.id &&
          dist(o, a) < 0.01,
      ))
  );
}
// Traços, nunca imagens ou URLs recebidas do cliente. Coordenadas em centésimos.
function arteValida(cor, linhas) {
  const tom = (n) => Number.isInteger(n) && n >= 0 && n < paleta.length;
  if (!tom(cor) || !Array.isArray(linhas) || linhas.length > 40) return false;
  let pontos = 0;
  for (const a of linhas) {
    if (
      !Array.isArray(a) ||
      a.length < 4 ||
      a.length % 2 ||
      !tom(a[0]) ||
      ![2, 5, 10].includes(a[1])
    )
      return false;
    pontos += a.length / 2 - 1;
    if (
      pontos > 400 ||
      !a.every((n) => Number.isInteger(n) && n >= 0 && n <= 100)
    )
      return false;
  }
  return true;
}
// Em terra, a planta inteira deve caber em áreas conquistadas.
// Embarcações e travessias continuam disponíveis para alcançar a primeira bandeira.
function terrenoProprio(w, p, tipo, q, rumo = 0) {
  if (
    w.modo !== 0 ||
    !w.ilhas ||
    [
      "Canoa",
      "Jangada",
      "Veleiro",
      "Barco",
      "Pesqueiro",
      "Ponte",
      "Píer",
    ].includes(tipo)
  )
    return true;
  const pertence = (x, z) =>
    w.bandeiras?.[indiceLocal(w.bandeiras, regiao(x, z), x, z)]?.dono === p.id;
  if (!pertence(q.x, q.z)) return false;
  const muro = painel(tipo) || ["Portão", "Cerca", "Muralha"].includes(tipo);
  const l =
    tipo === "Loja"
      ? 2.42
      : muro || modular(tipo)
        ? 1.3
        : [
              "Casa",
              "Tenda",
              "Biblioteca",
              "Templo",
              "Armazém",
              "Mercado",
              "Fortaleza",
            ].includes(tipo)
          ? 1.2
          : 0.35;
  const h = tipo === "Loja" ? 1.85 : muro ? 0.14 : l;
  const c = Math.cos(rumo),
    s = Math.sin(rumo);
  for (const u of [-l, l])
    for (const v of [-h, h])
      if (!pertence(q.x + c * u + s * v, q.z - s * u + c * v)) return false;
  return true;
}
module.exports = {
  terrenoProprio,
  lado,
  pecas,
  modular,
  painel,
  pintavel,
  encaixar,
  ocupado,
  basePeca,
  restricao,
  coberto,
  arteValida,
  paleta,
};
