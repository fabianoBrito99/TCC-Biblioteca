const { exigir } = require("./regras");
const cores = [
  "Castanho-escuro",
  "Castanho-claro",
  "Platinado",
  "Grisalho",
  "Preto",
  "Castanho",
  "Loiro",
  "Ruivo",
  "Branco",
  "Azul",
  "Roxo",
];
const opcoes = {
  modelo: ["Masculino", "Feminino"],
  corpo: ["Regular", "Forte", "Esguio"],
  rosto: [
    "Oval",
    "Redondo",
    "Quadrado",
    "Estreito",
    "Coração",
    "Diamante",
    "Retangular",
  ],
  pele: ["Mel", "Marfim", "Âmbar", "Canela", "Ébano"],
  olhos: ["Amendoados", "Redondos", "Estreitos"],
  iris: ["Castanho", "Azul", "Verde", "Preto"],
  nariz: ["Pequeno", "Largo", "Longo"],
  boca: ["Sorriso", "Neutra", "Aberta"],
  sobrancelha: ["Suave", "Espessa", "Arqueada"],
  comprimento: ["Curto", "Médio", "Longo"],
  corCabelo: cores,
  corBarba: cores,
};
const xpPorNivel = 100;
function sequencia(dias, agora) {
  const datas = new Set(dias);
  const dia = 86400000;
  let atual = 0,
    melhor = 0;
  for (const d of datas) {
    const ontem = new Date(Date.parse(d) - dia).toISOString().slice(0, 10);
    if (datas.has(ontem)) continue;
    let n = 1;
    while (
      datas.has(new Date(Date.parse(d) + n * dia).toISOString().slice(0, 10))
    )
      n++;
    melhor = Math.max(melhor, n);
    if (Date.parse(d) + n * dia >= Date.parse(agora)) atual = n;
  }
  return { atual, melhor };
}
async function avatar({ query, usuario, agora, b }, salvar = false) {
  await query(
    "SELECT id_usuario FROM usuario WHERE id_usuario=? FOR UPDATE",
    usuario,
  );
  const dias = await query(
    "SELECT CAST(dia AS CHAR) dia,SUM(xp) xp,SUM(xp>0) metas FROM registro_temporada WHERE usuario=? GROUP BY dia",
    usuario,
  );
  const xp = dias.reduce((s, d) => s + Number(d.xp), 0);
  const seq = sequencia(
    dias.map((d) => d.dia),
    agora,
  );
  const [{ n }] = await query(
    "SELECT COUNT(DISTINCT t.id) n FROM temporada t JOIN meta_temporada m ON m.temporada=t.id JOIN registro_temporada r ON r.meta=m.id WHERE r.usuario=? AND t.fim<?",
    usuario,
    agora,
  );
  const progresso = {
    nivel: 1 + Math.floor(xp / xpPorNivel),
    xp,
    metas: dias.reduce((s, d) => s + Number(d.metas), 0),
    sequencia: seq.melhor,
    temporada: n,
  };
  const itens = await query(
    "SELECT c.*,m.mes,a.recebido,a.origem FROM cosmetico c LEFT JOIN cosmetico_mensal m ON c.item=m.item LEFT JOIN armario a ON a.item=c.item AND a.usuario=? ORDER BY requisito,item",
    usuario,
  );
  const mes = agora.slice(0, 7);
  const [premium] = await query(
    "SELECT 1 FROM acesso_cosmetico WHERE usuario=? AND mes=?",
    usuario,
    mes,
  );
  const novos = itens.filter(
    (i) =>
      !i.recebido &&
      (i.regra === "inicial" ||
        (i.regra === "mensal"
          ? premium && i.mes === mes
          : progresso[i.regra] >= i.requisito)),
  );
  if (novos.length) {
    await query(
      "INSERT IGNORE INTO armario(usuario,item,origem) VALUES " +
        novos.map(() => "(?,?,?)").join(","),
      ...novos.flatMap((i) => [usuario, i.item, i.mes || i.regra]),
    );
    for (const i of novos) {
      i.recebido = agora;
      i.origem = i.mes || i.regra;
    }
  }
  const [r] = await query(
    "SELECT visual FROM avatar_usuario WHERE usuario=?",
    usuario,
  );
  let visual = typeof r?.visual === "string" ? JSON.parse(r.visual) : r?.visual;
  if (salvar) {
    const v = b.visual;
    exigir(v && typeof v === "object" && !Array.isArray(v));
    visual = {};
    for (const [k, lista] of Object.entries(opcoes)) {
      exigir(lista.includes(v[k]), "Opção inválida: " + k);
      visual[k] = v[k];
    }
    for (const k of new Set(itens.map((i) => i.categoria))) {
      exigir(
        itens.some((i) => i.categoria === k && i.item === v[k] && i.recebido),
        "Este item ainda não foi desbloqueado.",
        403,
      );
      visual[k] = v[k];
    }
    await query(
      "INSERT INTO avatar_usuario(usuario,visual) VALUES(?,?) ON DUPLICATE KEY UPDATE visual=VALUES(visual)",
      usuario,
      JSON.stringify(visual),
    );
  }
  return { visual, opcoes, itens, progresso, sequencia: seq.atual, xpPorNivel };
}
module.exports = avatar;
module.exports.opcoes = opcoes;
