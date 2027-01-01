const modos = [
  "Terra da Promessa",
  "Reconstrução Cooperativa",
  "Ninguém Fica Para Trás",
  "Confronto de Cartas",
  "Dedução Social",
  "Jornada pelo Deserto",
];
const fases = [
  "Desembarque e exploração",
  "Desenvolvimento e construção",
  "Expansão e missões",
  "Eventos avançados e disputas",
  "Encerramento e resultados",
];
const dia = 86400000;
function exigir(ok, message = "Confira os dados enviados.", status = 400) {
  if (!ok) throw Object.assign(new Error(message), { publico: status });
}
function inteiro(n, max = 1000000) {
  exigir(Number.isInteger(n) && n > 0 && n <= max);
  return n;
}
function texto(s, max) {
  exigir(typeof s === "string" && s.trim() && s.length <= max);
  return s.trim();
}
function data(s) {
  exigir(
    typeof s === "string" &&
      /^[1-9]\d{3}-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      iso(Date.parse(s)) === s,
    "Data inválida.",
  );
  return s;
}
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
function hoje() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
}
function fase(t, agora) {
  const dias = 1 + (Date.parse(t.fim) - Date.parse(t.inicio)) / dia;
  const indice = (Date.parse(agora) - Date.parse(t.inicio)) / dia;
  let soma = 0;
  const i = t.config.fases.findIndex((p) => (soma += p) * dias > indice * 100);
  return {
    dias,
    dia: indice + 1,
    fase: indice < 0 ? "Agendada" : fases[i] || "Encerrada",
  };
}
function ciclo(m, agora) {
  const ms = Date.parse(agora);
  const inicio = {
    diário: agora,
    semanal: iso(ms - ((new Date(ms).getUTCDay() + 6) % 7) * dia),
    mensal: agora.slice(0, 8) + "01",
    personalizado: m.inicio,
  }[m.periodo];
  return inicio < m.inicio ? m.inicio : inicio;
}
function premio(total, quantidade, alvo, config, usadas) {
  const depois = Math.min(total + quantidade, alvo);
  const pontos = (n) => Math.floor((n * config.acoes) / alvo);
  return {
    acoes: Math.min(
      Math.max(0, config.limite - usadas),
      pontos(depois) - pontos(total),
    ),
    xp: depois === alvo && total < alvo ? config.xp : 0,
  };
}
function configurar(b) {
  exigir(
    modos.includes(b.modo) &&
      ["Fácil", "Normal", "Difícil"].includes(b.dificuldade),
  );
  exigir(
    Array.isArray(b.fases) &&
      b.fases.length === fases.length &&
      b.fases.reduce((n, p) => n + inteiro(p, 100), 0) === 100,
    "As cinco fases devem somar 100%.",
  );
  exigir(Number.isInteger(b.npcs) && b.npcs >= 0 && b.npcs <= 500);
  return {
    modo: b.modo,
    dificuldade: b.dificuldade,
    fases: b.fases,
    npcs: b.npcs,
    jogadores: inteiro(b.jogadores, 500),
    minutos: inteiro(b.minutos, 1440),
    acoes: inteiro(b.acoes, 100),
    limite: inteiro(b.limite, 1000),
    xp: inteiro(b.xp),
    regras: texto(b.regras, 1000),
    vitoria: texto(b.vitoria, 500),
    offline: b.offline !== false,
    desafios: b.desafios === true,
    infiltrados: b.infiltrados === true,
  };
}
module.exports = {
  modos,
  exigir,
  inteiro,
  texto,
  data,
  hoje,
  fase,
  ciclo,
  premio,
  configurar,
};
