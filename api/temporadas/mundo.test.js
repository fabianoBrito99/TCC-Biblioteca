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
  assert.throws(
    () => agir(a, "planta", { obra: "Casa", x: 2.8, z: 4 }),
    /território/,
  );
  w.bandeiras[0].dono = a.id;
  agir(a, "planta", { obra: "Casa", x: 2.8, z: 4 });
  assert.throws(() => agir(b, "construir", { indice: 0 }), /dono/);
  w.bandeiras[0].dono = b.id;
  const estoque = a.mochila.tábua;
  assert.throws(() => agir(a, "construir", { indice: 0 }), /terreno/);
  assert.equal(a.mochila.tábua, estoque);
  w.bandeiras[0].dono = a.id;
  for (let i = 0; i < 4; i++) agir(a, "construir", { indice: 0 });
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
  a.pontos = 7; // A primeira bandeira já rende 2 pontos de domínio.
  passo();
  assert.ok(!w.fim);
  const f = w.bandeiras[1];
  Object.assign(a, { barco: 0, x: f.x, z: f.z, nadando: false });
  agir(a, "conquistar");
  for (let ms = 4000; ms <= 60000; ms += 4000) passo(ms + 50);
  assert.equal(f.dono, a.id);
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
  agir(a, "planta", { obra: "Barco", x: 32, z: 0 });
  for (const p of [a, b, a]) agir(p, "construir", { indice: 0 });
  for (const p of [a, b]) agir(p, "embarcar", { indice: 0 });
  agir(b, "guardar", { item: "água" });
  agir(a, "ancorar");
  assert.equal(g.mover(w, a, 32, 0, 1, Date.now()), false);
  agir(a, "ancorar");
  for (let x = 32; x <= 45.75; x += 0.25)
    assert.ok(g.mover(w, a, x, 0, 1, Date.now()), "barco em " + x);
  assert.equal(b.x, 45.75);
  assert.equal(g.mover(w, a, 48, 0, 1, Date.now()), false);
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
  assert.equal(a.mochila.alimento, 8);
  require("./dominio").local(w, { x: 29, z: 2 }).dono = a.id;
  agir(a, "planta", { obra: "Fogueira", x: 29, z: 2 });
  agir(a, "construir", { indice: 0 });
  agir(a, "preparar");
  a.vitais.energia = 0;
  agir(a, "comer");
  agir(a, "descansar");
  assert.equal(a.vitais.energia, 85);
});
test("Admin pode construir sem leitura e após o limite, sem gerar créditos ou anular o exílio", () => {
  const { a, b, t, agir, w } = montar(0);
  for (const p of [a, b]) Object.assign(p, { tempo: 1e5, acoes: 0, gastas: 0 });
  a.ilimitado = true;
  assert.equal(g.permitido(a, t), true);
  assert.equal(g.permitido(b, t), false);
  assert.throws(
    () => agir(a, "planta", { obra: "Casa", x: 2.8, z: 4 }),
    /território/,
  );
  w.bandeiras[0].dono = a.id;
  agir(a, "planta", { obra: "Casa", x: 2.8, z: 4 });
  assert.equal(a.gastas, 0);
  assert.equal(a.acoes, 0);
  a.exilado = true;
  assert.equal(g.permitido(a, t), false);
});
test("Canoas prontas só para administrador e sem duplicação", () => {
  const { w, a, b, agir } = montar(0);
  g.prepararCanoas(w, b);
  assert.equal(w.obras.length, 0);
  a.ilimitado = true;
  g.prepararCanoas(w, a);
  g.prepararCanoas(w, a);
  assert.equal(w.obras.length, 9);
  for (const p of [a, b]) Object.assign(p, { x: 29, z: 5 });
  assert.throws(() => agir(b, "embarcar", { indice: 0 }), /administrador/);
  agir(a, "embarcar", { indice: 0 });
  assert.ok(g.mover(w, a, 34, 5, 1, Date.now()));
  a.ilimitado = false;
  g.prepararCanoas(w, a);
  assert.equal(a.barco, 0);
  assert.equal(w.obras[0].piloto, undefined);
});
test("Nado gasta energia e permite alcançar a margem oposta sem teletransporte", () => {
  const { w, a, agir } = montar(0);
  Object.assign(a, { heroi: "Neemias", x: 29, z: 0 });
  a.vitais.energia = 12;
  assert.ok(g.mover(w, a, 31, 0, 1, Date.now()));
  assert.equal(a.nadando, false);
  assert.equal(a.vitais.energia, 12);
  assert.ok(g.mover(w, a, 33, 0, 1, Date.now()));
  assert.ok(a.nadando && a.vitais.energia < 12);
  assert.throws(() => agir(a, "descansar"));
  assert.equal(g.mover(w, a, 36, 0, 1, Date.now()), false);
  assert.equal(a.x, 33);
  for (let x = 33.5; x <= 50; x += 0.5) {
    assert.ok(g.mover(w, a, x, 0, 0.6, Date.now()));
    assert.equal(a.x, x);
  }
  assert.equal(a.vitais.energia, 0);
  assert.equal(a.nadando, false);
});
test("Vara montada, guardada e reequipada", () => {
  const { a, agir } = montar(0);
  Object.assign(a, { x: 29, z: 0 });
  Object.assign(a.mochila, { fibra: 1, tronco: 1 });
  agir(a, "fabricar", { item: "vara" });
  assert.equal(a.equipado, "vara");
  agir(a, "desequipar");
  assert.throws(() => agir(a, "lançar"));
  agir(a, "equipar", { item: "vara" });
  agir(a, "lançar");
  assert.ok(a.pesca);
});
test("Corte em cunha, face persistente e queda no quarto golpe", () => {
  const { w, a, agir } = montar(0);
  a.heroi = "Neemias";
  const r = w.recursos[0];
  assert.equal(r.golpes, 0);
  assert.equal(r.face, undefined);
  for (const dano of [1, 2, 2.5, 3]) {
    agir(a, "coletar", { indice: 0 });
    assert.equal(r.golpes, dano);
    assert.equal(r.face, 0);
    a.x = 0.5;
  }
});
test("Poça rasa com energia zerada, recuperação e nado em mar aberto", () => {
  const { w, a, passo } = montar(0);
  a.heroi = "Neemias";
  a.vitais.energia = 0;
  Object.assign(a, { x: -6, z: 2.9 });
  for (let z = 3; z <= 7; z += 0.25) {
    assert.ok(g.mover(w, a, -6, z, 1, Date.now()));
    assert.equal(a.nadando, false);
  }
  Object.assign(a, { x: 29, z: 0 });
  passo(5500);
  assert.ok(a.vitais.energia > 0);
  assert.ok(g.mover(w, a, 30.25, 0, 1, Date.now()));
  assert.equal(a.nadando, false);
  assert.ok(g.mover(w, a, 33, 0, 1, Date.now()));
  assert.ok(a.nadando);
});
test("Diversidade mantida ao revisitar a sala", () => {
  const { w, t } = montar(0);
  const antes = w.fauna.length;
  require("./terra").iniciar(w, t);
  assert.equal(w.fauna.length, antes);
  for (const tipo of ["Lhama", "Onça-pintada", "Cabra"])
    assert.ok(w.fauna.some((a) => a.tipo === tipo && a.ilha === 0));
});

test("Cabana · quatro encaixes, sono só à noite, acordar e interrupção por dano", () => {
  const { w, a, b, t, agir } = montar(0);
  w.bots = [];
  a.mochila.tábua = 4;
  assert.throws(
    () => agir(a, "planta", { obra: "Casa", x: 2.8, z: 4 }),
    /território/,
  );
  w.bandeiras[0].dono = a.id;
  agir(a, "planta", { obra: "Casa", x: 2.8, z: 4 });
  const casa = w.obras[0],
    online = new Set([1, 2]);
  const noite = Math.PI * 47000;
  const acao = (p, tipo, agora, dados = {}) =>
    g.agir(
      w,
      p,
      t,
      { seq: p.sequencia + 1, tipo, indice: 0, ...dados },
      agora,
      online,
    );
  assert.throws(() => acao(a, "dormir", noite));
  for (let i = 1; i <= 4; i++) {
    agir(a, "construir", { indice: 0 });
    assert.equal(casa.etapa, i);
    assert.equal(a.mochila.tábua, 4 - i);
    assert.equal(casa.vida, i === 4 ? 10 : 0);
  }
  assert.throws(() => acao(a, "dormir", noite));
  Object.assign(a, { x: 2.8, vida: 5, escudo: 0 });
  Object.assign(b, { x: 2.8, z: 4.4 });
  assert.throws(() => acao(b, "dormir", noite));
  assert.throws(() => acao(a, "dormir", 0));
  a.vitais.energia = 14;
  acao(a, "dormir", noite);
  assert.equal(g.mover(w, a, 2.8, 4.1, 1, noite), false);
  acao(b, "atacar", noite + 200, { alvo: a.id, arma: "cajado" });
  assert.equal(a.sono, undefined);
  assert.equal(a.vida, 3);
  acao(a, "dormir", noite + 500);
  acao(a, "acordar", noite + 600);
  assert.equal(a.vitais.energia, 14);
  acao(a, "dormir", noite + 1000);
  g.atualizar(w, t, noite + 8999, online);
  assert.ok(a.sono);
  g.atualizar(w, t, noite + 9001, online);
  assert.equal(a.sono, undefined);
  assert.equal(a.vitais.energia, 100);
  assert.equal(a.vida, 5);
});
test("Muro bloqueia marcha e golpes até cair. Portão libera só o dono", () => {
  const { w, a, b, agir, passo } = montar(0);
  Object.assign(a, { x: 0, z: 4, ilimitado: true });
  Object.assign(b, { x: 0, z: 6, ilimitado: true });
  const muro = {
    tipo: "Muralha",
    x: 0,
    z: 5,
    dono: a.id,
    vida: 10,
    etapa: 2,
    total: 2,
  };
  w.obras.push(muro);
  assert.ok(!g.mover(w, b, 0, 4, 1, Date.now()));
  assert.throws(() => agir(b, "atacar", { arma: "cajado", alvo: a.id }));
  muro.tipo = "Portão";
  assert.ok(g.mover(w, a, 0, 6, 1, Date.now()));
  assert.ok(!g.mover(w, b, 0, 4, 1, Date.now()));
  a.z = 4;
  b.z = 15;
  muro.tipo = "Muralha";
  const invasor = w.bots[2];
  w.bots = [invasor];
  Object.assign(invasor, { x: 0, z: 6 });
  const vida = a.vida;
  passo(5000);
  assert.equal(muro.vida, 9);
  assert.equal(a.vida, vida);
  b.z = 6;
  for (let i = 0; i < 5; i++) agir(b, "atacar", { arma: "cajado", indice: 0 });
  assert.equal(muro.vida, 0);
  assert.ok(g.mover(w, b, 0, 4, 1, Date.now()));
});
test("Dano acumulado derruba NPC e casa. Derrota do jogador reposiciona e encerra o nado", () => {
  const { w, a, b, agir } = montar(0);
  a.ilimitado = true;
  const npc = w.bots[2];
  Object.assign(npc, { x: 0, z: 5 });
  for (let i = 0; i < 3; i++)
    agir(a, "atacar", { alvo: npc.id, arma: "cajado" });
  assert.equal(npc.vida, 0);
  w.obras.push({
    tipo: "Casa",
    dono: b.id,
    x: 0,
    z: 6,
    vida: 10,
    total: 4,
    etapa: 4,
  });
  for (let i = 0; i < 5; i++) agir(a, "atacar", { indice: 0, arma: "cajado" });
  assert.equal(w.obras[0].vida, 0);
  Object.assign(b, { vida: 1, escudo: 0, x: 0, z: 5, nadando: true });
  agir(a, "atacar", { alvo: b.id, arma: "cajado" });
  assert.equal(b.retorno, 1);
  assert.equal(b.z, 4);
  assert.equal(b.nadando, false);
});

test("Nadar até Cedros, colher em terra rival e disputar a bandeira", () => {
  const { a, b, w, t, agir } = montar(0);
  const { selecionarRecurso } = require("../../src/lib/expedicao");
  const terra = require("./terra");
  const f = w.bandeiras[1],
    online = new Set([1, 2]);
  const tick = (ms) => g.atualizar(w, t, Date.now() + ms, online);
  f.dono = 2;
  a.x = 29;
  a.z = 0;
  a.heroi = "Neemias";
  for (let x = 29.5; x <= 50; x += 0.5)
    assert.ok(
      g.mover(w, a, x, 0, 0.3, Date.now(), online),
      "Travessia em " + x,
    );
  assert.equal(a.nadando, false);
  assert.equal(terra.ilha(a.x, a.z), 1);
  assert.ok(a.vitais.energia < 70 && a.vitais.energia > 50);
  assert.throws(() => agir(a, "conquistar"), /bandeira/);
  const indice = w.recursos.findIndex(
    (r) => r.tipo === "tronco" && terra.ilha(r.x, r.z) === 1,
  );
  const arvore = w.recursos[indice];
  a.x = arvore.x;
  a.z = arvore.z + 1;
  assert.equal(selecionarRecurso(w.recursos, a.x, a.z, 0, "machado"), indice);
  for (let j = 0; j < 5; j++) agir(a, "coletar", { indice });
  assert.ok(a.mochila.tronco > 0);
  assert.equal(f.dono, 2);
  Object.assign(a, { x: f.x, z: f.z });
  agir(a, "invadir");
  agir(a, "conquistar");
  assert.ok(g.mover(w, b, 0, 3, 0.3, Date.now(), online));
  Object.assign(b, { x: f.x + 1, z: f.z });
  tick(1000);
  assert.ok(f.tomada && !f.tomada.pausada);
  agir(b, "conquistar");
  tick(1200);
  assert.ok(f.tomada.pausada);
  g.interromper(w, a.id);
  b.x += 6;
  agir(a, "conquistar");
  a.vida--;
  tick(1500);
  assert.ok(!f.tomada);
  agir(a, "conquistar");
  online.delete(2);
  tick(1700);
  assert.ok(!f.tomada && f.protegida);
  online.add(2);
  w.pactos = [
    [1, 2],
    [2, 1],
  ];
  assert.throws(() => agir(a, "conquistar"), /aliado/);
  w.pactos = [];
  w.obras.push({ x: f.x + 3, z: f.z, tipo: "Torre", dono: 2, vida: 8 });
  assert.throws(() => agir(a, "conquistar"), /Neutralize/);
  w.obras[0].vida = 0;
  agir(a, "conquistar");
  assert.equal(f.tomada.ate - f.tomada.inicio, 60000);
  for (const n of [4100, 8200, 12100]) tick(n);
  assert.equal(f.dono, 2);
  for (let ms = 16000; ms <= 60000; ms += 4000) tick(ms + 50);
  assert.equal(f.dono, 1);
  assert.equal(b.dominios, 0);
  assert.equal(a.dominios, 1);
  assert.equal(w.territorios.Cedros, a.nome);
});
test("Fauna separada após convergência e reaparecimento", () => {
  const { w, a } = montar(0),
    terra = require("./terra"),
    { raioAnimal } = require("../../src/lib/expedicao");
  const grupo = w.fauna.filter((v) => v.ilha === 1);
  a.x = 78;
  a.z = 0;
  for (const v of grupo) Object.assign(v, { x: 78, z: 0 });
  grupo[2].volta = 9000;
  for (let i = 1; i <= 55; i++) {
    w.passo = i;
    terra.atualizar(w, i * 4000, new Set([1]));
    for (const [j, v] of grupo.entries()) {
      if (v.volta > i * 4000) continue;
      assert.ok(!terra.agua(v.x, v.z));
      assert.ok(Math.hypot(a.x - v.x, a.z - v.z) > raioAnimal(v.tipo) + 0.4);
      for (const u of grupo.slice(0, j))
        if (!(u.volta > i * 4000))
          assert.ok(
            Math.hypot(u.x - v.x, u.z - v.z) >
              raioAnimal(u.tipo) + raioAnimal(v.tipo),
          );
    }
  }
});
test("Partida legada repõe recursos ausentes preservando os índices", () => {
  const { w, t } = montar(0),
    terra = require("./terra");
  delete w.expedicao;
  w.recursos = w.recursos.filter((r) => terra.ilha(r.x, r.z) === 0);
  const antes = structuredClone(w.recursos);
  terra.iniciar(w, t);
  const total = w.recursos.length;
  terra.iniciar(w, t);
  assert.equal(w.recursos.length, total);
  assert.deepEqual(w.recursos.slice(0, antes.length), antes);
  for (const i of w.ilhas.keys())
    assert.ok(
      w.recursos.some((r) => r.tipo === "tronco" && terra.ilha(r.x, r.z) === i),
    );
});

test("Sair da área de captura, desconectar ou ser atingido cancela a tomada", () => {
  const { a, b, w, agir, passo } = montar(0);
  const f = w.bandeiras[0];
  a.x = f.x;
  a.z = f.z;
  Object.assign(a.mochila, { tronco: 9, pedra: 6 });
  const online = new Set([1, 2]);
  agir(a, "conquistar");
  assert.ok(g.mover(w, a, f.x - 3.7, f.z, 1, Date.now(), online));
  assert.ok(!f.tomada);
  a.x = f.x;
  agir(a, "conquistar");
  g.interromper(w, a.id);
  assert.ok(!f.tomada);
  agir(a, "conquistar");
  b.x = f.x + 4;
  b.z = f.z;
  agir(b, "atacar", { alvo: a.id, arma: "funda" });
  assert.ok(!f.tomada);
  passo(14000);
  assert.equal(f.dono, null);
});
test("Colisão contínua nas paredes da casa, entrada livre e portão em ângulo", () => {
  const { w, a, b } = montar(0);
  w.recursos = [];
  const andar = (p, x, z) =>
    g.mover(w, p, x, z, 1, Date.now(), new Set([1, 2]));
  const casa = {
    tipo: "Casa",
    dono: a.id,
    x: 0,
    z: 0,
    vida: 10,
    etapa: 4,
    total: 4,
    rumo: 0,
  };
  w.obras = [casa];
  Object.assign(a, { x: 0, z: 2 });
  assert.ok(andar(a, 0, 0));
  assert.ok(!andar(a, 0, -2));
  assert.ok(!andar(a, 2, 0));
  assert.ok(andar(a, 0, 2));
  Object.assign(a, { x: 2, z: 0 });
  assert.ok(!andar(a, -2, 0));
  casa.rumo = Math.PI / 2;
  assert.ok(andar(a, 0, 0));
  assert.ok(!andar(a, -2, 0));
  Object.assign(casa, { tipo: "Portão", rumo: Math.PI / 4 });
  Object.assign(a, { x: 2, z: 2 });
  Object.assign(b, { x: 2, z: 2 });
  assert.ok(andar(a, -2, -2));
  assert.ok(!andar(b, -2, -2));
});
test("Rochas minerais, penedos renderizados, alvenaria e escombros barram o trajeto sem prender o jogador", () => {
  const { w, a } = montar(0);
  const { passagem, penedos } = require("../../src/lib/fisica");
  w.recursos = [{ tipo: "pedra", x: 0, z: 0 }];
  Object.assign(a, { x: -2, z: 0 });
  assert.equal(g.mover(w, a, 2, 0, 1, Date.now()), false);
  a.x = 0.05;
  assert.ok(g.mover(w, a, 2, 0, 1, Date.now()));
  assert.ok(passagem(w, { x: 0, z: 6 }, { x: 0, z: 8 }) === 1);
  assert.ok(passagem(w, { x: 0, z: 8 }, { x: 0, z: 11 }) < 1);
  for (const i of [3, 6, 7]) {
    assert.ok(penedos[i].length);
    for (const { x, z, h } of penedos[i])
      assert.ok(passagem(w, { x: x - h - 1, z }, { x: x + h + 1, z }) < 1);
  }
  w.escombros = { x: 4, z: 3, ate: 100 };
  assert.ok(passagem(w, { x: 1, z: 3 }, { x: 7, z: 3 }, 0.24, 99) < 1);
  assert.equal(passagem(w, { x: 1, z: 3 }, { x: 7, z: 3 }, 0.24, 100), 1);
});
test("O pátio em Ararate preserva a passagem entre as colunas", () => {
  const { a, w, agir } = montar(0);
  w.recursos = [];
  Object.assign(a, { x: 0, z: 4 });
  assert.throws(() => agir(a, "planta", { obra: "Casa", x: 0, z: 7 }), /pátio/);
  assert.equal(w.obras.length, 0);
});
