const test = require("node:test");
const assert = require("node:assert/strict");
const g = require("./mundo");
const { modos } = require("./regras");
function montar(modo, dias = 10) {
  const t = {
    dia: 1,
    dias,
    config: {
      modo: modos[modo],
      jogadores: 4,
      npcs: 3,
      minutos: 30,
      offline: true,
      desafios: true,
    },
  };
  const w = g.povoar(t),
    online = new Set([1, 2]);
  const criar = (id) =>
    g.entrar(
      w,
      id,
      "Leitor " + id,
      t,
      { avanco: 100, conclusoes: 1, acoes: 10 },
      "2027-01-01",
    );
  const a = criar(1),
    b = criar(2);
  const agir = (p, tipo, params = {}) =>
    g.agir(
      w,
      p,
      t,
      { tipo, seq: p.sequencia + 1, ...params },
      Date.now(),
      online,
    );
  const passo = (ms = 0) => g.atualizar(w, t, Date.now() + ms, online);
  return { a, b, t, w, agir, passo };
}
test("Terra · coleta, colaboração, reparo, ataque e barco", () => {
  const { a, b, t, w, agir, passo } = montar(0);
  assert.equal(g.mover(w, a, 22, 22, 1, Date.now()), false);
  while (w.recursos[0].golpes < 3) agir(a, "coletar", { indice: 0 });
  agir(a, "coletar", { indice: 0 });
  assert.throws(() => agir(a, "coletar", { indice: 0 }));
  for (let i = 0; i < 3; i++) agir(a, "serrar");
  agir(a, "entregar", { alvo: b.id, item: "tábua" });
  agir(a, "planta", { obra: "Casa", x: 2.8, z: 4 });
  agir(b, "construir", { indice: 0 });
  for (let i = 0; i < 3; i++) agir(a, "construir", { indice: 0 });
  assert.equal(w.obras[0].vida, 10);
  w.bots[2].x = 3;
  w.bots[2].z = 4;
  a.z = b.z = 10;
  passo(6000);
  assert.equal(w.obras[0].vida, 9);
  a.z = 4;
  agir(a, "reparar", { indice: 0 });
  assert.equal(w.obras[0].vida, 10);
  a.x = 9;
  a.z = 0;
  agir(a, "planta", { obra: "Barco", x: 11, z: 0 });
  for (let i = 0; i < 3; i++) agir(a, "construir", { indice: 1 });
  agir(a, "embarcar", { indice: 1 });
  assert.ok(g.mover(w, a, 12, 0, 1, Date.now()));
  assert.equal(w.obras[1].x, 12);
  a.cartas = [1];
  agir(a, "usar", { carta: 1 });
  assert.ok(a.escudo >= 3);
  assert.throws(() => agir(a, "usar", { carta: 1 }));
  a.tempo = 1800;
  assert.equal(g.permitido(a, t), false);
  a.tempo = 0;
  a.pontos = 10;
  passo();
  assert.ok(w.fim);
});
test("Reconstrução · materiais compartilhados e vitória", () => {
  const { a, b, w, agir, passo } = montar(1);
  a.mochila.tábua = 8;
  for (const x of [-2.9, 2.9]) {
    agir(a, "planta", { obra: "Casa", x, z: 4 });
    for (let i = 0; i < 4; i++) {
      agir(a, "depositar");
      agir(b, "retirar");
      agir(b, "construir", { indice: w.obras.length - 1 });
    }
  }
  passo();
  assert.ok(w.fim);
});
test("Ninguém fica para trás · espera, recuperação e chegada", () => {
  const { a, b, w, agir, passo } = montar(2);
  a.avanco = 1000;
  b.avanco = 990;
  passo();
  assert.equal(w.marco, 9);
  assert.ok(!w.fim);
  agir(a, "apoiar", { alvo: 2 });
  passo();
  assert.ok(w.fim);
});
test("Confronto · turnos PvP e NPC", () => {
  const { a, b, w, agir } = montar(3);
  agir(a, "duelo", { alvo: 2 });
  assert.throws(() => agir(b, "jogar", { carta: -1 }));
  a.cartas = [4, 4];
  for (let i = 0; i < 2; i++) {
    agir(a, "deck", { carta: 4 });
    agir(a, "jogar", { carta: 4 });
    if (i === 0) agir(b, "jogar", { carta: -1 });
  }
  assert.equal(a.vitorias, 1);
  agir(a, "duelo", { alvo: "b0" });
  for (let i = 0; i < 10 && !w.duelos[1].fim; i++)
    agir(a, "jogar", { carta: -1 });
  assert.ok(w.duelos[1].fim);
});
test("Dedução · sigilo, sabotagem, votação e revelação", () => {
  const { a, b, w, agir } = montar(4);
  const espiao = [a, b].find((p) => p.papel === "Infiltrado");
  assert.ok(g.visao(w, a).jogadores.every((p) => !p.papel));
  agir(espiao, "sabotar");
  assert.equal(w.missoes, -1);
  agir(a, "conselho");
  agir(a, "votar", { alvo: 2 });
  agir(b, "votar", { alvo: 1 });
  assert.ok(!w.reuniao);
  agir(espiao, "sabotar");
  g.atualizar(w, { dia: 1, dias: 10 }, Date.now(), new Set());
  assert.ok(w.fim);
  assert.ok(g.visao(w, b).jogadores.every((p) => p.papel));
});
test("Jornada · ultrapassagem e chegada", () => {
  const { a, b, w, passo } = montar(5);
  a.avanco = 950;
  b.avanco = 900;
  passo();
  assert.equal(w.fim, "");
  b.avanco = 1000;
  passo();
  assert.match(w.fim, /Leitor 2/);
});
test("Desafios · recusa, contraproposta, liquidação única e prazo", () => {
  const { a, b, w, agir, passo } = montar(0);
  a.pontos = b.pontos = 2;
  agir(a, "desafiar", { alvo: 2, aposta: 1 });
  agir(b, "recusar", { indice: 0 });
  agir(a, "desafiar", { alvo: 2, aposta: 1 });
  agir(b, "propor", { indice: 1 });
  agir(a, "aceitar", { indice: 1 });
  a.avanco += 100;
  passo();
  passo();
  assert.equal(a.pacotes, 2);
  agir(a, "desafiar", { alvo: 2, aposta: 1 });
  agir(b, "aceitar", { indice: 2 });
  passo(86401000);
  assert.equal(a.pontos, 3);
  assert.equal(b.pontos, 1);
});
test("Jornada de um dia aguarda o segundo competidor, exceto no modo solo", () => {
  for (const jogadores of [1, 2]) {
    const t = {
      dia: 1,
      dias: 1,
      config: { modo: modos[5], jogadores, npcs: 0 },
    };
    const w = g.povoar(t);
    g.entrar(
      w,
      1,
      "Ana",
      t,
      { avanco: 100, conclusoes: 1, acoes: 5 },
      "2027-01-01",
    );
    g.atualizar(w, t, Date.now(), new Set([1]));
    assert.equal(Boolean(w.fim), jogadores === 1);
  }
});
test("Receitas consomem materiais e cada modo valida o equipamento", () => {
  const { w, a, agir } = montar(0);
  assert.throws(() => agir(a, "fabricar", { item: "picareta" }));
  a.mochila.pedra = 1;
  a.mochila.fibra = 1;
  agir(a, "fabricar", { item: "picareta" });
  agir(a, "equipar", { item: "picareta" });
  assert.equal(a.mochila.fibra, 0);
  assert.equal(a.mochila.pedra, 0);
  const indice = w.recursos.findIndex((r) => r.tipo === "pedra");
  Object.assign(a, { x: w.recursos[indice].x, z: w.recursos[indice].z });
  agir(a, "coletar", { indice });
  assert.equal(a.ferramentas.picareta, 19);
  assert.ok(a.mochila.pedra >= 3);
  const arena = montar(3);
  assert.throws(() => arena.agir(arena.a, "coletar", { indice: 0 }));
});
test("Travessia Ararate–Cedros com passageiro, carga, âncora e salvamento", () => {
  const { w, a, b, agir } = montar(0);
  for (const p of [a, b]) Object.assign(p, { x: 29, z: 0 });
  a.mochila.tábua = 2;
  b.mochila.tábua = 1;
  agir(a, "planta", { obra: "Barco", x: 31, z: 0 });
  for (const p of [a, b, a]) agir(p, "construir", { indice: 0 });
  for (const p of [a, b]) agir(p, "embarcar", { indice: 0 });
  agir(b, "guardar", { item: "água" });
  agir(a, "ancorar");
  assert.equal(g.mover(w, a, 32, 0, 1, Date.now()), false);
  agir(a, "ancorar");
  for (let x = 32; x <= 48; x++) assert.ok(g.mover(w, a, x, 0, 1, Date.now()));
  assert.equal(b.x, 48);
  assert.equal(JSON.parse(JSON.stringify(w)).obras[0].carga.água, 1);
  agir(b, "buscar", { item: "água" });
  assert.throws(() => agir(b, "buscar", { item: "água" }));
  for (const p of [a, b]) {
    agir(p, "sair");
    assert.ok(p.x >= 49);
  }
});
test("Pesca com janela de fisgada, cultivo, fogueira e descanso", () => {
  const { a, w, agir } = montar(0);
  a.x = 29;
  a.z = 0;
  Object.assign(a.mochila, { tronco: 1, fibra: 1, tábua: 2 });
  agir(a, "fabricar", { item: "vara" });
  agir(a, "lançar");
  assert.throws(() => agir(a, "puxar"));
  a.pesca = Date.now() - 500;
  agir(a, "puxar");
  assert.equal(a.mochila.peixe, 1);
  agir(a, "plantar");
  w.hortas[0].pronta = 0;
  agir(a, "colher");
  assert.equal(a.mochila.alimento, 3);
  agir(a, "planta", { obra: "Fogueira", x: 29, z: 2 });
  agir(a, "construir", { indice: 0 });
  agir(a, "preparar");
  a.vitais.energia = 0;
  agir(a, "comer");
  agir(a, "descansar");
  assert.equal(a.vitais.energia, 85);
});
