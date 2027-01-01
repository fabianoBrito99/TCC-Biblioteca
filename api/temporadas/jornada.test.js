const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  J = require("./jornada"),
  G = require("../../src/lib/travessia");
const criar = (dias = 1, n = 2, extra = {}) =>
  J.configurar(
    { jogadores: n, minutos: 30, dificuldade: "Normal", ...extra },
    dias,
    358,
  );
function sala(d = 1, n = 2) {
  const c = criar(d, n),
    w = J.novo(c, n);
  const grupo = Array.from({ length: n }, (_, k) =>
    J.entrar(w, k + 1, "P" + k, 1, { 1: 5 }),
  );
  return { w, a: grupo[0], b: grupo[1], grupo };
}
function agir(w, p, tipo, dados = {}) {
  J.agir(w, p, { tipo, seq: p.sequencia + 1, ...dados }, Date.now());
}
function abrir(w, p, yaw) {
  const q = G.alvo(w, p, yaw);
  assert.ok(q);
  const item =
    p.trilhas || p.etapa
      ? q.ferramenta
      : q.tipo === "Capim"
        ? "Foice"
        : "Facão";
  agir(w, p, "equipar", { item });
  for (let i = 0; i < q.total; i++) agir(w, p, "cortar", { yaw, id: q.id });
  assert.ok(w.trilhas[q.id]);
}
function ate(w, p, x, z) {
  for (let k = 0; k < 220 && G.dist(p, { x, z }) > 0.001; k++) {
    const a = Math.atan2(p.x - x, p.z - z),
      d = Math.min(0.89, G.dist(p, { x, z }));
    if (!J.mover(w, p, p.x - d * Math.sin(a), p.z - d * Math.cos(a), 0.8))
      abrir(w, p, a);
  }
  assert.ok(G.dist(p, { x, z }) < 0.01);
}
test("Dimensionamento e rotas de 10, 30 e 50 dias, com ciclos semanais e diários", () => {
  for (const d of [10, 30, 50])
    for (const n of [2, 5, 8, 15, 40])
      for (const periodicidade of ["semanal", "diária"]) {
        const c = criar(d, n, { periodicidade }),
          w = J.novo(c, n);
        assert.equal(w.mapa.capaz, n * c.ciclos);
        assert.equal(
          w.mapa.verba,
          w.pontes.reduce((a, o) => a + o.total, 0),
        );
        assert.ok(w.mapa.verba <= w.mapa.capaz);
        const origens = new Set();
        for (let id = 1; id <= n; id++) {
          const p = J.entrar(w, id, "P" + id, 1, {});
          origens.add([p.rota, p.x, p.z].join("/"));
          assert.ok(G.livre(w, p, p.x, p.z));
        }
        assert.equal(origens.size, n);
      }
  assert.equal(J.novo(criar(30, 5), 5).mapa.capaz, 150);
});
test("Frações, recuperação, teto, prazo e reconexão sem prêmios em dobro", () => {
  const c = criar(10);
  assert.equal(J.saldo(c, { 1: 2 }, 1).fracao, 2);
  assert.equal(J.saldo(c, { 1: 2, 2: 3 }, 2).ganhos, 1);
  assert.equal(J.saldo(c, { 2: 5, 3: 10 }, 3).ganhos, 3);
  assert.equal(
    J.saldo({ ...c, recuperar: false }, { 2: 5, 3: 10 }, 3).ganhos,
    2,
  );
  assert.equal(J.saldo({ ...c, janela: 1 }, { 2: 5, 3: 10 }, 3).ganhos, 2);
  assert.equal(J.saldo(c, { 8: 50 }, 8).ganhos, 3);
  const { a, w } = sala();
  const antes = JSON.stringify(a.mochila);
  J.entrar(w, 1, "P", 1, { 1: 5 });
  assert.equal(JSON.stringify(a.mochila), antes);
});
test("Do início ao santuário com madeira real, bloqueio dos canais e chegadas assíncronas", () => {
  const { a, b, w } = sala();
  assert.ok(!J.visao(w, a).jogadores[1].x);
  assert.equal(J.mover(w, a, 0, -46, 1), false);
  assert.equal(J.mover(w, a, 0, 12, 1), false);
  agir(w, b, "aviso", { item: "Preciso de ajuda" });
  ate(w, b, 0, 0);
  ate(w, a, 0, 0);
  assert.ok(a.trilhas && b.trilhas);
  agir(w, a, "ajudar", { alvo: 2, item: "água" });
  assert.ok(a.ajudas.includes(2));
  ate(w, a, -3, -40);
  ate(w, a, 9, -30);
  agir(w, a, "equipar", { item: "Machado" });
  for (let k = 0; k < 3; k++) {
    agir(w, a, "madeira");
    assert.equal(a.usos, k === 2 ? 1 : 0);
  }
  assert.throws(() => agir(w, a, "madeira"), /crédito/);
  assert.equal(a.mochila.tronco, undefined);
  const pilha = w.pilhas[0].id;
  agir(w, a, "pegar", { pilha });
  assert.equal(a.carga, "tronco");
  assert.throws(() => agir(w, a, "madeira"), /carga/);
  assert.throws(() => agir(w, a, "pegar", { pilha }), /carga/);
  assert.equal(J.mover(w, a, 8, -30, 0.25), false);
  ate(w, a, -3, -40);
  agir(w, a, "soltar");
  agir(w, a, "equipar", { item: "Serrote" });
  agir(w, a, "serrar", { pilha: w.pilhas[0].id });
  agir(w, a, "equipar", { item: "Martelo" });
  assert.throws(
    () => agir(w, a, "instalar", { encaixe: 0, pilha: w.pilhas[0].id }),
    /ponte/,
  );
  agir(w, a, "pegar", { pilha: w.pilhas[0].id });
  ate(w, a, 0, -46);
  agir(w, a, "soltar");
  agir(w, a, "reunir");
  assert.equal(J.mover(w, a, 0, -50, 1), false);
  agir(w, a, "equipar", { item: "Martelo" });
  agir(w, a, "instalar", { encaixe: 0, pilha: w.pilhas[0].id });
  assert.equal(a.usos, 1);
  assert.equal(w.pontes[0].liberada, false);
  assert.equal(J.mover(w, a, 0, -50, 1), false);
  assert.equal(J.mover(w, a, 3, -51, 1), false);
  ate(w, b, 0, -46);
  agir(w, b, "reunir");
  assert.equal(w.pontes[0].liberada, true);
  const salvo = JSON.parse(JSON.stringify(w)),
    p = J.entrar(salvo, 1, "A", 1, { 1: 5 }),
    q = salvo.jogadores[2];
  assert.equal(p.z, -46);
  assert.deepEqual(w.trilhas, salvo.trilhas);
  ate(salvo, p, 0, -108);
  ate(salvo, p, 0, -46);
  ate(salvo, p, 0, -123);
  agir(salvo, p, "reunir");
  assert.ok(!salvo.fim);
  ate(salvo, q, 0, -123);
  agir(salvo, q, "reunir");
  assert.equal(salvo.cerimonia.grupo.length, 2);
  const final = salvo.cerimonia;
  J.atualizar(salvo, {}, Date.now(), new Set());
  assert.equal(salvo.cerimonia, final);
  assert.throws(() => agir(salvo, q, "reunir"));
});
test("Acampamento compartilhado, proteção offline e fim do tempo", () => {
  const { w, a, b } = sala();
  ate(w, a, -1, -43);
  ate(w, b, -1, -43);
  agir(w, a, "construir", { item: "bau" });
  agir(w, a, "guardar", { item: "fruta" });
  agir(w, b, "retirar", { item: "fruta" });
  assert.throws(() => agir(w, b, "retirar", { item: "fruta" }));
  J.atualizar(w, {}, Date.now(), new Set([1]));
  assert.equal(b.fome, 0);
  assert.ok(a.fome > 0);
  a.tempo = 1800;
  assert.equal(J.mover(w, a, 0, -43, 1), false);
  assert.throws(() => agir(w, a, "descansar"));
});
test("Não há ataques, teleporte, comando de treino nem cartas na jornada", () => {
  const { w, a, b } = sala(10, 3);
  for (const tipo of [
    "atacar",
    "apoiar",
    "usar",
    "embarcar",
    "ensaio",
    "sair",
    "planta",
    "saidaFormal",
  ])
    assert.throws(() => agir(w, a, tipo, { alvo: b.id }));
  J.desistir(w, b.id, a.id, "Deixou a comunidade");
  assert.equal(w.vagas, 2);
  assert.equal(w.retirados.length, 1);
  assert.throws(() => J.entrar(w, 2, "B", 1, {}));
  assert.throws(() => J.desistir(w, a.id, 3, "sair"));
});
test("O banco usa somente leituras realizadas, preserva frações e libera no ciclo correto", () => {
  const c = criar(10, 2, { bancoJ: 2 });
  assert.deepEqual(J.saldo(c, { 1: 51 }, 1), {
    total: 51,
    ganhos: 1,
    regulares: 1,
    fracao: 1,
    guardados: 2,
  });
  assert.equal(J.saldo(c, { 1: 51 }, 6).ganhos, 3);
  assert.equal(J.saldo(c, { 1: 11, 2: 4 }, 3).ganhos, 3);
  const semana = criar(30, 2, { periodicidade: "semanal" });
  assert.equal(J.saldo(semana, { 1: 10 }, 7).ganhos, 1);
  assert.equal(J.saldo(semana, { 1: 10 }, 8).ganhos, 2);
  assert.equal(J.saldo(semana, { 8: 3, 10: 7 }, 10).ganhos, 2);
  assert.equal(J.saldo(semana, {}, 30).ganhos, 0);
});
test("Rotas se encontram no monte sem revelar posições de outras ilhas", () => {
  const { w, a, b } = sala(10, 10),
    m = w.mapa;
  assert.equal(a.rota, b.rota);
  m.rotas = 2;
  b.rota = 1; // Mapa legado
  assert.notEqual(a.rota, b.rota);
  assert.equal(G.projetar(m, a, b), null);
  assert.equal(J.visao(w, a).jogadores[1].x, undefined);
  const c = G.destino(m, m.etapas);
  Object.assign(a, c);
  Object.assign(b, c);
  b.z += 2;
  const vista = J.visao(w, a).jogadores[1];
  assert.ok(Math.abs(vista.x) < 0.001);
  assert.equal(vista.z, c.z - 2);
  assert.equal(G.altura(m, vista.x, vista.z), G.altura(m, b.x, b.z));
});
test("As vagas máximas usam clareiras distintas e acessíveis", () => {
  const { w, grupo } = sala(50, 500);
  assert.equal(
    new Set(grupo.map((p) => [p.rota, p.x, p.z].join("/"))).size,
    500,
  );
  for (const p of grupo) assert.ok(G.livre(w, p, p.x, p.z));
});
test("Expedições completas de 10, 30 e 50 dias sem atalhos de posição ou estoque", () => {
  for (const dias of [10, 30, 50]) {
    const { w, grupo } = sala(dias, 10),
      m = w.mapa;
    for (const p of grupo) {
      const diario = {};
      for (let dia = 1; dia <= dias; dia++) {
        diario[dia] = 5;
        J.entrar(w, p.id, p.nome, dia, diario);
      }
    }
    for (let i = 0; i < m.etapas; i++) {
      const z = -G.passo(m) * i;
      for (const p of grupo) {
        ate(w, p, 0, z);
        ate(w, p, 0, z - 46);
        agir(w, p, "reunir");
      }
      for (let rota = 0; rota < m.rotas; rota++) {
        const equipe = grupo.filter((p) => p.rota === rota);
        const o = w.pontes[G.lote(m, i, rota)];
        assert.ok(!o.liberada);
        while (o.feitas < o.total) {
          const p = equipe.slice().sort((a, b) => a.usos - b.usos)[0];
          if (p.energia < 12) agir(w, p, "descansar");
          ate(w, p, -3, z - 40);
          ate(w, p, 9, z - 30);
          if (p.energia < 5) agir(w, p, "descansar");
          agir(w, p, "equipar", { item: "Machado" });
          for (let k = 0; k < 3; k++) agir(w, p, "madeira");
          agir(w, p, "pegar", { pilha: w.pilhas[0].id });
          ate(w, p, -3, z - 40);
          agir(w, p, "soltar");
          agir(w, p, "equipar", { item: "Serrote" });
          agir(w, p, "serrar", { pilha: w.pilhas[0].id });
          agir(w, p, "pegar", { pilha: w.pilhas[0].id });
          ate(w, p, 0, z - 46);
          agir(w, p, "soltar");
          agir(w, p, "equipar", { item: "Martelo" });
          agir(w, p, "instalar", { encaixe: o.feitas, pilha: w.pilhas[0].id });
        }
      }
      for (const p of grupo) {
        if (p.energia < 24) agir(w, p, "descansar");
        ate(w, p, 0, z - 78);
      }
    }
    for (const p of grupo) {
      assert.equal(w.fim, "");
      ate(w, p, 0, G.destino(m, m.etapas).z);
      agir(w, p, "reunir");
    }
    assert.equal(w.cerimonia.grupo.length, grupo.length);
    assert.equal(
      grupo.reduce((n, p) => n + p.usos, 0),
      m.verba,
    );
  }
});
test("Pilha pública mantém as peças no chão entre sessões e só entrega uma vez", () => {
  const { w, a, b } = sala(10, 3);
  ate(w, a, 0, 0);
  ate(w, b, 0, 0);
  ate(w, a, 9, -30);
  ate(w, b, 9, -30);
  agir(w, a, "equipar", { item: "Machado" });
  for (let i = 0; i < 3; i++) agir(w, a, "madeira");
  const pilha = J.visao(w, b).pilhas[0].id;
  agir(w, b, "pegar", { pilha });
  assert.equal(
    J.visao(w, a).jogadores.find((q) => q.id === b.id).carga,
    "tronco",
  );
  assert.throws(() => agir(w, a, "pegar", { pilha }), /pilha/);
  assert.throws(() => agir(w, b, "cortar", { yaw: 0 }), /carga/);
  const salvo = JSON.parse(JSON.stringify(w)),
    comp = J.entrar(salvo, b.id, b.nome, 1, { 1: 5 });
  assert.equal(comp.carga, "tronco");
  agir(salvo, comp, "soltar");
  assert.equal(salvo.pilhas.length, 1);
  assert.equal(salvo.pilhas[0].n, 1);
  assert.equal(comp.usos, 0);
  assert.equal(a.usos, 1);
  assert.throws(() =>
    agir(salvo, comp, "ajudar", { alvo: a.id, item: "tronco" }),
  );
});
test("Partidas antigas preservam posições, saldos e convertem tora e tábua em pilhas uma vez", () => {
  const { w, a } = sala();
  delete w.mapa.raio;
  delete w.pilhas;
  a.z = 15;
  a.mochila.tronco = 2;
  w.postos[0] = { bau: { tábua: 3 }, historico: [] };
  for (let i = 0; i < 2; i++) J.entrar(w, 1, "A", 1, { 1: 5 });
  assert.equal(G.marco(w.mapa, 0).z, -19);
  assert.equal(a.z, 15);
  assert.equal(a.mochila.tronco, undefined);
  assert.deepEqual(
    w.pilhas.map((a) => a.n),
    [2, 3],
  );
  assert.equal(w.postos[0].bau.tábua, undefined);
});
