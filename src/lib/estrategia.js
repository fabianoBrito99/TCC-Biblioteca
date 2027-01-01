// Cada entrada descreve a procedência, o valor de referência e a massa em kg.
const origens = [
  "pinheiro fibra pedra",
  "cedro resina carvalho",
  "água trigo cevada frutas semente",
  "ferro granito prata minério",
  "argila vegetais ervas",
  "conchas peixe",
  "sal cobre arenito",
  "cristal ouro obsidiana artefato",
  "relíquia ferramenta pergaminho",
].map((s) => s.split(" "));
const bens = {
  tronco: [2, 1.5],
  fibra: [1, 0.1],
  pedra: [2, 0.85],
  alimento: [3, 0.3],
  minério: [5, 1],
  cedro: [5, 1.4],
  carvalho: [4, 1.5],
  pinheiro: [3, 1.2],
  resina: [6, 0.2],
  endurecida: [12, 1.2],
  granito: [4, 2],
  ferro: [8, 1],
  cobre: [6, 0.8],
  prata: [16, 0.6],
  ouro: [30, 0.45],
  cristal: [40, 0.35],
  obsidiana: [25, 1],
  artefato: [80, 1],
  relíquia: [60, 0.8],
  pergaminho: [42, 0.1],
  sal: [3, 0.2],
  arenito: [4, 1],
  argila: [3, 0.8],
  trigo: [2, 0.3],
  cevada: [2, 0.3],
  frutas: [3, 0.2],
  vegetais: [2, 0.3],
  ervas: [5, 0.1],
  semente: [1, 0.05],
  água: [2, 0.5],
  leite: [3, 0.5],
  ovo: [2, 0.1],
  lã: [5, 0.2],
  peixe: [3, 0.5],
  carne: [4, 0.7],
  couro: [6, 0.5],
  conchas: [4, 0.1],
  tábua: [2, 0.42],
  corda: [3, 0.4],
  tijolo: [5, 0.7],
  ferramenta: [18, 1],
  prego: [3, 0.05],
  barra: [14, 1],
  tecido: [4, 0.3],
  cerâmica: [8, 0.7],
  refeição: [6, 0.4],
  remo: [4, 1],
  vara: [5, 1],
  machado: [8, 1.4],
  rede: [5, 0.5],
  viga: [5, 1],
};
const oficina = {
  endurecida: { cedro: 1, resina: 1 },
  barra: { ferro: 2 },
  prego: { barra: 1 },
  tijolo: { argila: 2 },
  cerâmica: { argila: 1, arenito: 1 },
  ferramenta: { barra: 1, tronco: 1 },
  refeição: { trigo: 1, vegetais: 1 },
  alimento: { frutas: 2 },
  tecido: { lã: 1 },
  corda: { fibra: 2 },
};
const avancadas = {
  Reforço: { cedro: 3, granito: 2, argila: 2, ferro: 1, fibra: 2 },
  Fortaleza: { granito: 4, tijolo: 2, barra: 1, endurecida: 1 },
  Muralha: { pedra: 2 },
  Pesqueiro: { rede: 1, corda: 1 },
  Veleiro: { cedro: 2, prego: 2, corda: 1 },
  Carrinho: { prego: 1 },
  Baú: { fibra: 1 },
};
const profissoes =
  "Lenhador Minerador Agricultor Pescador Construtor Carpinteiro Ferreiro Guerreiro Guarda Comerciante Navegador Explorador Pastor Curandeiro Administrador".split(
    " ",
  );
const politicas = [
  "Livre",
  "Aliados",
  "Taxa",
  "Autorização",
  "Proibida",
  "Comércio",
];
const capacidades = {
  Baú: 80,
  Armazém: 800,
  Carrinho: 200,
  Canoa: 100,
  Jangada: 250,
  Barco: 600,
  Pesqueiro: 180,
  Veleiro: 2000,
};
function peso(m) {
  return (
    Math.round(
      Object.entries(m || {}).reduce(
        (s, [k, v]) => s + v * (bens[k]?.[1] ?? 0.5),
        0,
      ) * 100,
    ) / 100
  );
}
function indiceLocal(lista, ilha, x, z) {
  let indice = -1,
    d = Infinity;
  lista?.forEach((f, i) => {
    if (f.ilha !== ilha) return;
    const q = (f.x - x) ** 2 + (f.z - z) ** 2;
    if (q < d) {
      indice = i;
      d = q;
    }
  });
  return indice;
}
const vitorias = [
  "Expansão",
  "Dominação total",
  "Dominação pontuada",
  "Domínio econômico",
  "Sobrevivência",
];
const ajustes = {
  denarios: [100, 1, 10000],
  provisoes: [5, 1, 10],
  kit: [3, 1, 5],
  limiteTerras: [2, 1, 120],
  madeiraMarco: [3, 1, 15],
  pedraMarco: [2, 1, 10],
  captura: [60, 10, 300],
  protecao: [30, 0, 1440],
  intervalo: [2, 0, 1440],
  inicioAtaque: [0, 0, 23],
  fimAtaque: [24, 1, 24],
  teto: [5, 1, 20],
  mochilaKg: [40, 30, 200],
  cargaPct: [100, 25, 300],
  danoOffline: [25, 0, 100],
  perda: [10, 0, 50],
};
const pesos = {
  territorial: 25,
  obras: 15,
  vendas: 20,
  populacao: 15,
  producao: 10,
  missoes: 10,
  defesa: 5,
};
function parametros(b) {
  const c = {
    objetivo: vitorias.includes(b.objetivo) ? b.objetivo : vitorias[0],
    pesos: {},
  };
  for (const [k, [v, min, max]] of Object.entries(ajustes))
    c[k] = Number.isInteger(b[k]) && b[k] >= min && b[k] <= max ? b[k] : v;
  for (const [k, v] of Object.entries(pesos)) {
    const n = b["peso_" + k];
    c.pesos[k] = Number.isInteger(n) && n >= 0 && n <= 100 ? n : v;
  }
  if (!Object.values(c.pesos).some(Boolean)) c.pesos = pesos;
  return c;
}
module.exports = {
  origens,
  bens,
  oficina,
  avancadas,
  profissoes,
  politicas,
  capacidades,
  peso,
  indiceLocal,
  vitorias,
  ajustes,
  pesos,
  parametros,
};
