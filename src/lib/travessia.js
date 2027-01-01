// Geometria determinística compartilhada. Cada braço tem seu próprio norte local.
// A coordenada z diminui em direção ao santuário. As pontes têm 22 m de vão.
const nomes = [
  "Clareira da União",
  "Travessia da Perseverança",
  "Acampamento da Esperança",
  "Vale da Cooperação",
  "Ponte da Fé",
  "Monte da Promessa",
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ruido = (a, b, c = 0) => {
  const t = Math.sin(a * 57.271 + b * 153.37 + c * 92.19) * 43758.543;
  return t - Math.floor(t);
};
const ferramentas = [
  "Foice",
  "Facão",
  "Machado",
  "Pá",
  "Serrote",
  "Martelo",
  "Vara",
];
const materiais = ["fruta", "água", "peixe", "refeição", "lenha"];
const trabalhos = [
  "Fundação",
  "Pilar",
  "Viga",
  "Tábua",
  "Corda",
  "Corrimão",
  "Reforço",
];
function plano(c, n) {
  const rotas = 1,
    capaz = n * c.ciclos;
  const etapas = Math.max(
    1,
    Math.min(5, Math.floor(capaz / rotas), 1 + Math.floor(c.dias / 10)),
  );
  const verba = Math.max(
    etapas * rotas,
    Math.floor(
      capaz * { Fácil: 0.64, Normal: 0.79, Difícil: 0.9 }[c.dificuldade],
    ),
  );
  const cotas = Array.from(
    { length: rotas * etapas },
    (_, i) =>
      Math.floor(((i + 1) * verba) / (rotas * etapas)) -
      Math.floor((i * verba) / (rotas * etapas)),
  );
  return {
    rotas,
    etapas,
    capaz,
    verba,
    cotas,
    raio: 49,
    centro: 52,
    intensidade: c.intensidade,
    semente: c.semente,
  };
}
const raio = (m) => m.raio || 22,
  passo = (m) => raio(m) * 2 + 22;
function trecho(m, z) {
  return Math.max(0, Math.min(m.etapas, Math.round(-z / passo(m))));
}
function marco(m, i) {
  return { x: 0, z: -passo(m) * i - raio(m) + 3 };
}
function lote(m, i, r) {
  return i * m.rotas + r;
}
function inicio(m, n) {
  const k = Math.floor(n / m.rotas);
  if (m.raio) {
    const spots = [
      [0, 13],
      [-11, 7],
      [11, 7],
      [-13, 0],
      [13, 0],
    ];
    if (k >= 5)
      for (let x = -13; x <= 13; x++)
        for (let z = -12; z <= 13; z++)
          if (
            x * x + z * z <= 169 &&
            !spots.some(([a, b]) => a === x && b === z)
          )
            spots.push([x, z]);
    const [x, z] = spots[k];
    return { x: x * 3, z: z * 3, rota: 0 };
  }
  // As primeiras clareiras ficam distantes. Lotes maiores ocupam anéis internos distintos.
  const pontos = [
    [0, 5],
    [-4, 3],
    [4, 3],
    [-5, 0],
    [5, 0],
  ];
  if (k >= 5) {
    for (let u = -5; u <= 5; u++)
      for (let v = -4; v <= 5; v++) {
        if (u * u + v * v > 25 || pontos.some(([x, z]) => x === u && z === v))
          continue;
        pontos.push([u, v]);
      }
  }
  const [x, z] = pontos[k];
  return { x: x * 3, z: z * 3, rota: n % m.rotas };
}
// Os eixos de cada rota convergem no mesmo monte. Gire pelo centro, não pela praia.
function projetar(m, p, a) {
  if (p.rota === a.rota) return { x: a.x, z: a.z };
  const centro = destino(m, m.etapas).z;
  if (
    Math.hypot(p.x, p.z - centro) > m.centro ||
    Math.hypot(a.x, a.z - centro) > m.centro
  )
    return null;
  const ang = ((a.rota - p.rota) * Math.PI * 2) / m.rotas,
    dz = a.z - centro;
  return {
    x: a.x * Math.cos(ang) + dz * Math.sin(ang),
    z: centro + dz * Math.cos(ang) - a.x * Math.sin(ang),
  };
}
function relevo(m, x, z) {
  const i = trecho(m, z),
    v = z + passo(m) * i,
    final = i === m.etapas;
  const base = m.raio || 22,
    raio = final ? m.centro : base;
  const d = Math.hypot(x, final ? v + raio - base : v);
  const a = Math.atan2(x, final ? v + raio - base : v);
  const borda =
    raio -
    d +
    (final ? 0 : Math.min(1, Math.abs(x) * 0.16)) *
      (1.9 * Math.sin(5 * a + i) +
        1.42 * Math.cos(7 * a) +
        0.86 * Math.sin(13 * a + i));
  const morro = final
    ? 11 * Math.max(0, 1 - d / raio) ** 1.28
    : Math.pow(Math.max(0, Math.abs(x) / (base - 2)), 2) *
      (4 + 2.5 * Math.sin(0.35 * v + i));
  // Córrego sinuoso, lagoa a oeste e brejo nas margens. O fundo é raso e transitável.
  const margem = final
    ? 10
    : Math.min(
        Math.max(
          Math.abs(v - 6 - 2 * Math.sin(x * 0.4)) - 1.12,
          3 - Math.abs(x),
        ),
        Math.hypot((x + 9) * 0.79, v - 6) - 3.15,
      );
  const riacho = margem < 0.1;
  const y =
    0.76 +
    Math.min(0, borda) * 0.86 +
    Math.min(1, Math.max(0, borda / 5)) *
      (morro +
        (final
          ? 0
          : 0.4 * Math.sin(0.32 * x + 0.07 * v) * Math.cos(v * 0.4) +
            0.15 * Math.sin(v * 0.71 + x * 0.31)));
  const fundo = Math.min(1, Math.max(0, (1.8 - margem) / 2.1));
  return { i, borda, y: y * (1 - fundo) - 0.28 * fundo, riacho };
}
function destino(m, i) {
  return i === m.etapas
    ? { x: 0, z: -passo(m) * i - m.centro + raio(m) }
    : marco(m, i);
}
function ponte(m, z) {
  const i = Math.floor(-z / passo(m));
  return { i, d: -z - i * passo(m) - raio(m) };
}
function altura(m, x, z) {
  const { i, d } = ponte(m, z);
  return i >= 0 && i < m.etapas && Math.abs(x) < 1.45 && d >= -1 && d <= 23
    ? 0.82 + 0.42 * Math.sin((Math.PI * d) / 22)
    : relevo(m, x, z).y;
}
function celula(m, r, x, z) {
  const i = trecho(m, z),
    u = Math.round(x / 3),
    v = Math.round((z + passo(m) * i) / 3);
  const q = { x: u * 3, z: v * 3 - passo(m) * i },
    id = [i === m.etapas ? 0 : r, i, u, v].join("/");
  const t = relevo(m, q.x, q.z);
  if (
    t.borda < 1.2 ||
    i === m.etapas ||
    (Math.abs(u) <= 1 && Math.abs(v) >= (raio(m) - 7) / 3) ||
    (m.raio
      ? (Math.abs(u) <= 2 && v <= -13) || (u === 3 && v === -10)
      : Math.abs(u) === 1 && v === -4)
  )
    return;
  const s = m.semente + r * 301 + i * 199,
    value = ruido(u, v, s);
  const tipo =
    value < 0.09
      ? "Rocha"
      : value < 0.22
        ? "Tronco caído"
        : value < 0.56
          ? "Galhos"
          : "Capim";
  const ferramenta = {
    Rocha: "Pá",
    "Tronco caído": "Machado",
    Galhos: "Facão",
    Capim: "Foice",
  }[tipo];
  return {
    ...q,
    id,
    tipo,
    ferramenta,
    total: (tipo === "Capim" ? 1 : 2) + (m.intensidade >= 3 ? 1 : 0),
    i,
  };
}
function livre(w, p, x, z) {
  const m = w.mapa,
    { i, d } = ponte(m, z);
  if (i >= 0 && i < m.etapas && d >= 0 && d <= 22 && Math.abs(x) < 1.25)
    return !!w.pontes[lote(m, i, p.rota)]?.liberada;
  const t = relevo(m, x, z);
  if (t.i > p.etapa + 1 || t.borda < 0) return false;
  if (t.i > 0 && !w.pontes[lote(m, t.i - 1, p.rota)]?.liberada) return false;
  // As cristas laterais só permitem passagem na abertura rochosa.
  if (
    t.i !== m.etapas &&
    Math.abs(x) > raio(m) - 5 &&
    Math.abs(z + t.i * passo(m)) < 14 &&
    !(x > 0 && Math.abs(z + t.i * passo(m)) < 1.3)
  )
    return false;
  const q = celula(m, p.rota, x, z);
  return !q || !!w.trilhas[q.id];
}
function caminho(w, p, x, z) {
  const n = Math.ceil(Math.hypot(p.x - x, p.z - z) / 0.15);
  for (let i = 1; i <= n; i++)
    if (!livre(w, p, p.x + ((x - p.x) * i) / n, p.z + ((z - p.z) * i) / n))
      return false;
  return true;
}
function alvo(w, p, yaw) {
  let ultimo;
  for (let i = 0.4; i <= 4.45; i += 0.18) {
    const q = celula(
      w.mapa,
      p.rota,
      p.x - Math.sin(yaw) * i,
      p.z - Math.cos(yaw) * i,
    );
    if (!q || w.trilhas[q.id] || ultimo === q.id) continue;
    ultimo = q.id;
    if (dist(p, q) < 4.55) return q;
  }
}
function ponto(m, i, k) {
  const coords = {
    bancada: [-3, -13],
    bosque: [3, -13],
    fogo: [-3, -17],
    abrigo: [3, -17],
    bau: [-1.6, -16],
  };
  const [x, z] = coords[k];
  if (m.raio && k === "bosque") return { x: 9, z: -30 - i * passo(m) };
  return { x, z: z - i * passo(m) - (raio(m) - 22) };
}
module.exports = {
  plano,
  raio,
  passo,
  projetar,
  nomes,
  dist,
  ruido,
  ferramentas,
  materiais,
  trabalhos,
  trecho,
  marco,
  lote,
  inicio,
  relevo,
  destino,
  ponte,
  altura,
  celula,
  livre,
  caminho,
  alvo,
  ponto,
};
