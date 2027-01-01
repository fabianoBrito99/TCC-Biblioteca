const { test } = require("node:test");
const assert = require("node:assert/strict");
const g = require("./mundo"),
  { local } = require("./dominio"),
  terra = require("./terra");
const { origens, peso } = require("../../src/lib/estrategia");
function partida() {
  const t = {
    id: 23,
    dias: 50,
    dia: 1,
    config: {
      modo: "Terra da Promessa",
      captura: 12,
      jogadores: 4,
      npcs: 0,
      minutos: 60,
      offline: true,
      personagens: ["Neemias"],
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
      { acoes: 10, conclusoes: 1, avanco: 100 },
      "2027-01-01",
    );
  const a = criar(1),
    b = criar(2);
  let now = Date.now();
  function agir(p, tipo, b = {}) {
    g.agir(w, p, t, { tipo, seq: p.sequencia + 1, ...b }, now, online);
  }
  function ciclo(n = 1) {
    for (let i = 0; i < n; i++) {
      now += 4100;
      g.atualizar(w, t, now, online);
    }
  }
  function ir(p, f) {
    Object.assign(p, { x: f.x, z: f.z });
  }
  return { a, b, w, t, agir, ciclo, online, ir };
}
test("120 células independentes, bandeiras em terra e bens exclusivos", () => {
  const { w, a } = partida();
  assert.equal(w.bandeiras.length, 120);
  for (const f of w.bandeiras) {
    assert.equal(terra.ilha(f.x, f.z), f.ilha);
    assert.equal(local(w, f), f);
    assert.equal(f.dono, null);
  }
  for (const [i, lista] of origens.entries())
    for (const k of lista) {
      const registros = w.recursos.filter((r) => r.bem === k);
      assert.ok(registros.length, k);
      assert.ok(
        registros.every((r) => terra.ilha(r.x, r.z) === i),
        k,
      );
    }
  assert.equal(a.den, 100);
  assert.ok(peso(a.mochila) < 40);
});
test("Expansão, marco concorrente, construção por etapas e reconexão", () => {
  const { w, t, a, b, ir, agir, ciclo } = partida();
  const [f, h] = w.bandeiras;
  ir(a, f);
  ir(b, f);
  agir(a, "conquistar");
  agir(b, "conquistar");
  ciclo(4);
  assert.equal(f.dono, null);
  assert.ok(f.tomada.pausada);
  g.interromper(w, b.id);
  ciclo(4);
  assert.equal(f.dono, a.id);
  assert.equal(f.historico.length, 1);
  assert.equal(a.gastas, 1);
  Object.assign(a, { x: 0, z: 4 });
  a.mochila.tábua = 4;
  agir(a, "planta", { obra: "Casa", x: 2.8, z: 4 });
  for (let i = 0; i < 4; i++) agir(a, "construir", { indice: 0 });
  assert.equal(a.gastas, 1);
  assert.equal(a.mochila.tábua, 0);
  ir(a, h);
  Object.assign(a.mochila, { tronco: 3, pedra: 2 });
  agir(a, "conquistar");
  ciclo(3);
  assert.equal(a.dominios, 2);
  const copia = JSON.parse(JSON.stringify(w));
  const p = g.entrar(
    copia,
    1,
    a.nome,
    t,
    { acoes: 10, conclusoes: 1, avanco: 100 },
    a.dia,
  );
  assert.equal(p.gastas, 2);
  assert.equal(p.mochila.tronco, 0);
  assert.equal(copia.obras[0].vida, 10);
  assert.equal(copia.bandeiras.filter((f) => f.dono === 1).length, 2);
});
test("Transporte real, tempestade, reserva, retirada parcial e limite do lote", () => {
  const { w, a, b, agir, ciclo, ir } = partida();
  w.bandeiras[0].dono = a.id;
  w.obras.push({ x: 0, z: 4, tipo: "Tenda", dono: a.id, vida: 10 });
  agir(a, "recrutar", { cargo: "Comerciante", tenda: 0 });
  agir(a, "anunciar", {
    tenda: 0,
    item: "tronco",
    qtd: 3,
    preco: 4,
    entrega: true,
    minutos: 10,
  });
  const id = w.ofertas[0].id;
  ir(b, w.bandeiras[1]);
  agir(b, "comprar", { id, qtd: 2, preco: 4, frete: true });
  assert.equal(w.ofertas[0].qtd, 1);
  assert.equal(a.den, 93);
  assert.equal(a.mochila.tronco, 0);
  assert.equal(b.mochila.tronco, 3);
  assert.throws(() => agir(b, "comprar", { id, qtd: 2 }));
  const r = w.remessas[0];
  assert.equal(r.x, 0);
  assert.throws(() => agir(b, "retirarCompra", { id: r.id, qtd: 1 }));
  w.clima = "Tempestade";
  ciclo();
  assert.equal(r.x, 0);
  w.clima = "Sol";
  ciclo();
  assert.ok(r.x > 0 && r.x < b.x);
  ciclo(15);
  assert.equal(r.frete, false);
  agir(b, "retirarCompra", { id: r.id, qtd: 1 });
  agir(b, "retirarCompra", { id: r.id, qtd: 1 });
  assert.equal(b.mochila.tronco, 5);
  assert.throws(() => agir(b, "retirarCompra", { id: r.id, qtd: 1 }));
  agir(a, "cancelarOferta", { id });
  assert.equal(w.remessas.length, 1);
});
test("Troca presencial exige ambos os estoques e o mesmo local", () => {
  const { a, b, w, agir } = partida();
  agir(a, "anunciar", {
    item: "tronco",
    qtd: 2,
    troca: "ferro",
    preco: 1,
    minutos: 5,
  });
  const id = w.ofertas[0].id;
  assert.throws(() => agir(b, "comprar", { id, qtd: 2 }));
  b.mochila.ferro = 1;
  b.x = 20;
  assert.throws(() => agir(b, "comprar", { id, qtd: 2 }));
  b.x = 0;
  agir(b, "comprar", { id, qtd: 2 });
  assert.equal(a.mochila.ferro, 1);
  assert.equal(b.mochila.ferro, 0);
  assert.equal(b.den, 100);
  assert.equal(w.ofertas.length, 0);
});
test("Minério da Rocha e cedro de Cedros entram no veleiro", () => {
  const { a, w, agir, ir, ciclo } = partida();
  const colher = (bem, n) => {
    const alvos = w.recursos.filter((q) => q.bem === bem);
    for (const q of alvos) {
      ciclo();
      ir(a, q);
      const indice = w.recursos.indexOf(q);
      for (let i = 0; i < 6 && !q.volta; i++) agir(a, "coletar", { indice });
      if (a.mochila[bem] >= n) break;
    }
    assert.ok(a.mochila[bem] >= n);
  };
  a.ferramentas.picareta = 25;
  a.equipado = "picareta";
  colher("ferro", 2);
  agir(a, "processar", { item: "barra" });
  agir(a, "processar", { item: "prego" });
  a.equipado = "machado";
  colher("cedro", 2);
  const antes = a.mochila.cedro;
  Object.assign(a, { x: 29, z: 0 });
  a.mochila.tecido = 1;
  a.mochila.corda = 1;
  a.mochila.tábua = 5;
  agir(a, "planta", { obra: "Veleiro", x: 32, z: 0 });
  assert.equal(a.mochila.prego, 4);
  for (let i = 0; i < 6; i++) agir(a, "construir", { indice: 0 });
  assert.ok(w.obras[0].vida > 0);
  assert.equal(a.mochila.cedro, antes - 2);
});
test("Política, licença de coleta e esgotamento da cota", () => {
  const { a, b, w, ir, agir } = partida();
  const r = w.recursos.find((r) => r.tipo === "pedra");
  ir(b, r);
  const f = local(w, r);
  f.dono = a.id;
  ir(a, f);
  agir(a, "politica", { valor: "Taxa", preco: 10 });
  const indice = w.recursos.indexOf(r);
  assert.throws(() => agir(b, "coletar", { indice }));
  agir(b, "licenca");
  assert.equal(a.den, 110);
  assert.equal(b.den, 90);
  agir(b, "coletar", { indice });
  assert.equal(b.licencas[f.id].saldo, 19);
  r.volta = 0;
  b.licencas[f.id].saldo = 0;
  assert.throws(() => agir(b, "coletar", { indice }));
});
test("Produção limitada no armazém, guarda offline, ataque e proteção", () => {
  const { w, a, b, t, agir, ciclo, ir, online } = partida();
  const f = w.bandeiras[0];
  f.dono = 1;
  ir(a, f);
  w.obras.push({
    x: f.x,
    z: f.z,
    tipo: "Armazém",
    vida: 10,
    dono: a.id,
    carga: { tronco: 3 },
  });
  agir(a, "recrutar", { cargo: "Carpinteiro" });
  agir(a, "recrutar", { cargo: "Guarda" });
  ciclo(3);
  assert.equal(w.obras[0].carga.tábua, 1);
  assert.equal(w.obras[0].carga.tronco, 2);
  ir(b, f);
  online.delete(a.id);
  assert.throws(() => agir(b, "invadir"), /ausente/);
  t.config.offline = false;
  agir(b, "invadir");
  assert.throws(() => agir(b, "conquistar"), /Neutralize/);
  ciclo(2);
  assert.ok(b.vida < 10);
  assert.ok(a.diario.some((h) => h.msg.includes("Defesa")));
  assert.ok(!g.visao(w, b).obras[0].carga);
});
test("Aviso ambiental, desvio, impacto único e baú individual", () => {
  const { w, a, b, agir, ciclo, ir } = partida();
  ir(a, w.bandeiras[7]);
  ir(b, a);
  ciclo();
  assert.ok(w.perigo);
  a.x += 5;
  ciclo(2);
  assert.equal(a.vida, 10);
  assert.equal(b.vida, 7);
  ciclo();
  assert.equal(b.vida, 7);
  ir(a, w.santuario);
  agir(a, "santuario");
  assert.throws(() => agir(a, "santuario"));
  assert.equal(a.mochila.cristal, 1);
});
test("Todos os canais centrais em ambas as direções, sem reiniciar as coordenadas", () => {
  const { w, a } = partida();
  for (const energia of [100, 2, 0])
    for (const sentido of [1, -1]) {
      Object.assign(a, { x: sentido > 0 ? 29 : 50, z: 0, nadando: false });
      a.vitais.energia = energia;
      for (let j = 0; j < 84; j++) {
        const x = a.x + sentido * 0.25;
        assert.ok(g.mover(w, a, x, 0, 0.25, Date.now()));
        assert.equal(a.x, x);
      }
      assert.equal(a.nadando, false);
    }
});

test("Nado nos 12 canais vizinhos, ida e volta sem energia e sem reposicionamento", () => {
  const { w, a } = partida();
  const rotas = [
    [0, 1],
    [0, 3],
    [1, 2],
    [1, 4],
    [2, 5],
    [3, 4],
    [3, 7],
    [4, 5],
    [4, 6],
    [5, 8],
    [6, 7],
    [6, 8],
  ];
  for (const [i, j] of rotas)
    for (const [de, para] of [
      [i, j],
      [j, i],
    ]) {
      const [, x, z] = w.ilhas[de],
        [, u, v] = w.ilhas[para];
      const n = Math.ceil(Math.hypot(u - x, v - z) * 5);
      const pontos = Array.from({ length: n }, (_, i) => ({
        x: x + ((u - x) * i) / n,
        z: z + ((v - z) * i) / n,
      }));
      const inicio = pontos.findIndex((q) => terra.ilha(q.x, q.z) === -1);
      const fim = pontos.findIndex(
        (q, i) => i > inicio && terra.ilha(q.x, q.z) === para,
      );
      assert.ok(inicio > 0 && fim > inicio);
      Object.assign(a, pontos[inicio - 1], { nadando: false });
      a.vitais.energia = 0;
      let profundo = false,
        saiu = false;
      for (let i = inicio; i <= fim; i++) {
        const q = pontos[i];
        assert.ok(
          g.mover(w, a, q.x, q.z, 0.24, Date.now()),
          de + " -> " + para + " passo " + i,
        );
        assert.equal(a.x, q.x);
        assert.equal(a.z, q.z);
        const h = require("../../src/lib/relevo").profundidade(q.x, q.z);
        if (h < 0.89) assert.equal(a.nadando, false);
        if (h >= 1.14) assert.equal(a.nadando, true);
        if (a.nadando) profundo = true;
        else if (profundo && i < fim) saiu = true;
      }
      assert.ok(profundo && saiu);
      assert.equal(a.vitais.energia, 0);
      assert.equal(a.dominios || 0, 0);
    }
});
test("Marcação e reforço da casa usam o estado salvo e os materiais regionais", () => {
  const { a, w, agir } = partida();
  agir(a, "marcar", { x: 78, z: 0 });
  assert.equal(g.visao(w, a).eu.destino.x, 78);
  agir(a, "limparDestino");
  assert.equal(a.destino, undefined);
  w.obras.push({ tipo: "Casa", dono: a.id, vida: 10, x: a.x + 1, z: a.z });
  assert.throws(() => agir(a, "reforcar", { indice: 0 }), /cedro/);
  const materiais = require("../../src/lib/estrategia").avancadas.Reforço;
  Object.assign(a.mochila, materiais);
  agir(a, "reforcar", { indice: 0 });
  for (const k in materiais) assert.equal(a.mochila[k], 0);
  assert.equal(w.obras[0].vida, 18);
  assert.throws(() => agir(a, "reforcar", { indice: 0 }));
});
test("Apuração após o último dia e objetivos independentes", () => {
  const { a, b, t, w, ciclo } = partida();
  w.regras.objetivo = "Dominação pontuada";
  t.dia = t.dias;
  w.bandeiras[0].dono = a.id;
  ciclo();
  assert.equal(w.fim, "");
  g.classificar(w, t, true);
  assert.match(w.fim, /Leitor 1/);
  assert.equal(a.placar, a.nota);
  w.fim = "";
  w.regras.objetivo = "Sobrevivência";
  g.classificar(w, t, true);
  assert.equal(w.fim, "");
  w.obras.push({ dono: b.id, tipo: "Casa", vida: 10 });
  g.classificar(w, t, true);
  assert.match(w.fim, /Leitor 2/);
  w.fim = "";
  w.regras.objetivo = "Domínio econômico";
  b.vendas = 20 * w.alvo;
  g.classificar(w, t, false);
  assert.equal(w.fim, "");
  b.produzido = 1;
  g.classificar(w, t, false);
  assert.match(w.fim, /Leitor 2/);
  w.fim = "";
  w.regras.objetivo = "Dominação total";
  g.classificar(w, t, false);
  assert.equal(w.fim, "");
  a.dominios = 120;
  g.classificar(w, t, false);
  assert.match(w.fim, /Leitor 1/);
});

test("A proteção volta a valer para o guarda se o defensor desconecta durante a invasão", () => {
  const { a, b, w, agir, online, ir } = partida();
  const f = w.bandeiras[0];
  f.dono = a.id;
  ir(a, f);
  ir(b, f);
  agir(a, "recrutar", { cargo: "Guarda" });
  const guarda = w.bots.find((g) => g.senhor === a.id);
  agir(b, "invadir");
  online.delete(a.id);
  assert.throws(
    () => agir(b, "atacar", { alvo: guarda.id, arma: "cajado" }),
    /ausente/,
  );
  assert.equal(guarda.vida, 8);
  online.add(a.id);
  agir(b, "atacar", { alvo: guarda.id, arma: "cajado" });
  assert.ok(guarda.vida < 8);
});

test("Tenda física, estoque real, atendente, alteração de preço e fechamento", () => {
  const { a, b, w, agir } = partida();
  assert.ok(!w.feiras && !w.bots.some((j) => j.feira));
  const lote = { item: "cristal", qtd: 2, preco: 90, minutos: 30, tenda: 0 };
  const projeto = { obra: "Tenda", x: 2.8, z: 4 };
  assert.throws(() => agir(a, "planta", projeto), /território/);
  w.bandeiras[0].dono = a.id;
  a.mochila.tábua = 3;
  agir(a, "planta", projeto);
  assert.throws(() => agir(a, "anunciar", lote), /tenda/);
  for (let j = 0; j < 3; j++) agir(a, "construir", { indice: 0 });
  assert.equal(a.mochila.tábua, 0);
  assert.throws(() => agir(a, "anunciar", lote), /tenda/);
  agir(a, "recrutar", { cargo: "Comerciante", tenda: 0 });
  const vendedor = w.bots.find((a) => a.tenda === 0);
  assert.equal(vendedor.profissao, "Comerciante");
  assert.throws(() => agir(a, "anunciar", lote), /Falta cristal/);
  a.mochila.cristal = 2;
  agir(a, "anunciar", lote);
  assert.equal(a.mochila.cristal, 0);
  const id = w.ofertas[0].id;
  agir(a, "reprecificar", { id, preco: 65 });
  assert.throws(() => agir(b, "comprar", { id, preco: 90, qtd: 1 }), /Preço/);
  const saldo = a.den;
  agir(b, "comprar", { id, preco: 65, qtd: 1 });
  assert.equal(a.den, saldo + 65);
  assert.equal(b.den, 35);
  agir(b, "retirarCompra", { id: w.remessas[0].id, qtd: 1 });
  assert.equal(b.mochila.cristal, 1);
  agir(a, "tarefa", {
    cargo: "Comerciante",
    id: vendedor.id,
    base: 0,
    pausa: true,
  });
  assert.throws(() => agir(b, "comprar", { id, qtd: 1, preco: 65 }), /fechada/);
  assert.equal(w.ofertas[0].qtd, 1);
  agir(a, "cancelarOferta", { id });
  assert.equal(w.remessas[0].n, 1);
});
test("Marco sem cerca automática e recaptura após derrubar a defesa construída", () => {
  const { a, b, w, agir, ciclo, ir } = partida(),
    f = w.bandeiras[0];
  w.regras.protecao = 0;
  ir(a, f);
  agir(a, "conquistar");
  ciclo(3);
  assert.equal(f.dono, a.id);
  assert.equal(f.muro, undefined);
  assert.equal(a.mochila.tronco, 0);
  ir(b, f);
  b.x += 2.4;
  assert.ok(g.mover(w, b, f.x, f.z, 1, Date.now()));
  a.mochila.tábua = 2;
  a.mochila.pedra = 2;
  agir(a, "planta", { obra: "Muralha", x: f.x + 2.6, z: f.z });
  for (let i = 0; i < 2; i++) agir(a, "construir", { indice: 0 });
  agir(b, "invadir");
  assert.throws(() => agir(b, "conquistar"), /muralhas/);
  const usos = b.durabilidade;
  b.equipado = "mãos";
  assert.throws(
    () => agir(b, "atacar", { arma: "machado", indice: 0 }),
    /Equipe/,
  );
  b.equipado = "machado";
  for (let i = 0; i < 16 && w.obras[0].vida; i++)
    agir(b, "atacar", { arma: "machado", indice: 0 });
  assert.ok(b.durabilidade < usos);
  assert.equal(w.obras[0].vida, 0);
  b.mochila.pedra = 0;
  assert.throws(() => agir(b, "conquistar"), /pedras/);
  b.mochila.pedra = 2;
  agir(b, "conquistar");
  ciclo(3);
  assert.equal(f.dono, b.id);
  assert.equal(f.muro, undefined);
});
test("Venda respeita melhorias, alteração de preço, saldo, lotação e transferência única", () => {
  const { a, b, w, agir, ir, ciclo } = partida(),
    f = w.bandeiras[0];
  ir(a, f);
  ir(b, f);
  agir(a, "conquistar");
  ciclo(3);
  const vista = () => g.visao(w, a).bandeiras[0];
  const base = f.id,
    bruto = vista().valor;
  a.mochila.tábua = 4;
  agir(a, "planta", { obra: "Casa", x: f.x + 2.8, z: f.z });
  for (let i = 0; i < 4; i++) agir(a, "construir", { indice: 0 });
  assert.ok(vista().valor > bruto);
  assert.throws(() => agir(b, "ofertarTerra", { base, preco: 1 }));
  agir(a, "ofertarTerra", { base, preco: 110 });
  const antigo = { base, ...vista().venda };
  w.obras[0].vida--;
  assert.throws(() => agir(b, "comprarTerra", antigo));
  agir(a, "ofertarTerra", { base, preco: 103 });
  assert.throws(() => agir(b, "comprarTerra", antigo));
  const oferta = { base, ...vista().venda };
  b.den = 102;
  assert.throws(() => agir(b, "comprarTerra", oferta), /insuficientes/);
  b.den = 110;
  w.obras[0].carga = { pedra: 2 };
  assert.throws(() => agir(b, "comprarTerra", oferta), /Esvazie/);
  delete w.obras[0].carga;
  const saldo = a.den;
  agir(b, "comprarTerra", oferta);
  assert.equal(f.dono, b.id);
  assert.equal(w.obras[0].dono, b.id);
  assert.equal(b.den, 7);
  assert.equal(a.den, saldo + 103);
  assert.throws(() => agir(b, "comprarTerra", oferta));
});
test("Remoção das feiras antigas devolve cada reserva uma única vez", () => {
  const { w, a, t } = partida();
  delete w.comercioLocal;
  w.feiras = [{}];
  w.bots.push({ feira: true });
  w.ofertas.push({ item: "cristal", qtd: 2, vendedor: a.id, x: a.x, z: a.z });
  for (let i = 0; i < 2; i++)
    g.entrar(
      w,
      a.id,
      a.nome,
      t,
      { acoes: 1, avanco: 100, conclusoes: 1 },
      a.dia,
    );
  assert.equal(w.remessas.length, 1);
  assert.equal(w.remessas[0].n, 2);
  assert.ok(!w.bots.some((b) => b.feira));
  assert.equal(w.ofertas.length, 0);
});
test("Cascos completos na água em nove portos, incluindo canoa antiga na areia", () => {
  const { a, w } = partida();
  w.obras.push({
    tipo: "Canoa",
    porto: 0,
    x: 29.8,
    z: 5,
    rumo: 0,
    vida: 10,
    teste: true,
  });
  a.ilimitado = true;
  g.prepararCanoas(w, a);
  assert.equal(w.obras.length, 9);
  for (const o of w.obras)
    assert.ok(terra.cascoLivre(o.tipo, o.x, o.z, o.rumo));
});
test("Desmoronamento nasce na encosta e percorre o terreno até o aviso", () => {
  const { w, a, ir, ciclo } = partida();
  ir(a, w.bandeiras[7]);
  ciclo();
  const { trilha } = w.perigo;
  const { regiao, terreno } = require("../../src/lib/relevo");
  const alturas = trilha.map(({ x, z }) => terreno(x, z, regiao(x, z)).y);
  assert.ok(alturas[0] - alturas.at(-1) > 1);
  for (let i = 1; i < alturas.length; i++)
    assert.ok(alturas[i] <= alturas[i - 1] + 0.28);
  assert.deepEqual(trilha.at(-1), { x: a.x, z: a.z });
});

test("Ampliação mantém vendedor, define limite das prateleiras e entrega a compra no balcão", () => {
  const { a, b, w, agir } = partida();
  w.recursos = [];
  w.bandeiras = [w.bandeiras[0]];
  Object.assign(w.bandeiras[0], { dono: a.id, x: 0, z: -3 });
  Object.assign(a, { x: 3, z: -3 });
  Object.assign(b, { x: 3, z: -3 });
  const banca = {
    x: 4,
    z: -3,
    vida: 10,
    dono: a.id,
    tipo: "Tenda",
    etapa: 3,
    total: 3,
  };
  w.obras.push(banca);
  a.mochila.tábua = 3;
  a.mochila.cristal = 5;
  agir(a, "recrutar", { cargo: "Comerciante", tenda: 0 });
  const expor = () =>
    agir(a, "anunciar", {
      qtd: 1,
      preco: 5,
      minutos: 60,
      item: "cristal",
      tenda: 0,
    });
  expor();
  expor();
  assert.throws(expor, /Tenda cheia/);
  assert.throws(() => agir(b, "ampliarTenda", { indice: 0 }));
  agir(a, "ampliarTenda", { indice: 0 });
  assert.equal(banca.tipo, "Loja");
  assert.equal(a.mochila.tábua, 0);
  expor();
  assert.throws(expor, /Balcão cheio/);
  const saldo = a.den;
  agir(a, "prateleira", { indice: 0 });
  assert.equal(a.den, saldo - 12);
  expor();
  assert.equal(w.ofertas.length, 4);
  const compra = () =>
    agir(b, "comprar", { balcao: true, id: w.ofertas[0].id, qtd: 1, preco: 5 });
  b.x = 12;
  assert.throws(compra, /balcão/);
  b.x = 3;
  b.den = 1;
  assert.throws(compra, /Saldo/);
  b.den = 100;
  compra();
  assert.equal(b.den, 95);
  assert.equal(b.mochila.cristal, 1);
  assert.equal(w.ofertas.length, 3);
  assert.equal(w.remessas.length, 0);
});

test("Muralha aceita portão lateral, cobra materiais e deixa passagem ao proprietário", () => {
  const { a, w, agir } = partida();
  w.recursos = [];
  w.bandeiras[0].dono = a.id;
  a.mochila.tábua = 5;
  a.mochila.pedra = 2;
  const x = a.x,
    z = a.z - 2.85;
  agir(a, "planta", { obra: "Muralha", x, z, rumo: 0 });
  assert.equal(a.mochila.pedra, 0);
  for (let i = 0; i < 2; i++) agir(a, "construir", { indice: 0 });
  agir(a, "planta", { obra: "Portão", x: x + 2.58, z, rumo: 0 });
  for (let i = 0; i < 3; i++) agir(a, "construir", { indice: 1 });
  assert.equal(a.mochila.tábua, 0);
  const { passagem } = require("../../src/lib/fisica");
  function cruzar(dx, id) {
    return passagem(
      w,
      { id, x: x + dx, z: z + 0.65 },
      { x: x + dx, z: z - 0.65 },
      0.24,
      Date.now(),
      true,
    );
  }
  assert.ok(cruzar(0, a.id) < 1);
  assert.ok(cruzar(2.58, 2) < 1);
  assert.equal(cruzar(2.58, a.id), 1);
});

test("Oficina modular, passagem, teto apoiado e símbolo exclusivo do proprietário", () => {
  const { a, b, w, agir } = partida();
  const { coberto } = require("../../src/lib/oficina");
  const { passagem } = require("../../src/lib/fisica");
  w.recursos = [];
  w.bandeiras = [w.bandeiras[0]];
  Object.assign(a, { x: 0, z: 3, ilimitado: true });
  Object.assign(b, { x: 0, z: 3 });
  a.mochila.tábua = 30;
  function montar(obra, x, z, rumo = 0) {
    agir(a, "planta", { obra, x, z, rumo });
    const indice = w.obras.length - 1;
    for (let j = 0; j < w.obras[indice].total; j++)
      agir(a, "construir", { indice });
    return indice;
  }
  assert.throws(() => montar("Piso", 0, 2.6), /território/);
  w.bandeiras[0].dono = a.id;
  const piso = montar("Piso", 0, 2.6);
  assert.throws(() => montar("Teto", 0, 2.6), /paredes/);
  assert.throws(() => montar("Piso", 0, 2.6), /ocupado/);
  const indice = montar("Parede", 0, 1.3);
  montar("Porta", 1.3, 2.6, Math.PI / 2);
  montar("Teto", 0, 2.6);
  assert.ok(coberto(w, a, w.obras[piso]));
  assert.ok(passagem(w, a, { x: 0, z: 0.4 }) < 1);
  assert.equal(passagem(w, { x: 0, z: 2.6 }, { x: 2.6, z: 2.6 }), 1);
  const arte = { indice, cor: 3, tracos: [[2, 5, 15, 20, 60, 60]] };
  assert.throws(() => agir(b, "pintar", arte));
  assert.throws(() => agir(a, "pintar", { ...arte, tracos: [[2, 5, 110, 0]] }));
  agir(a, "pintar", arte);
  assert.deepEqual(w.obras[indice].pintura, { cor: 3, tracos: arte.tracos });
  assert.equal(a.mochila.tábua, 21);
});

test("Baús compartilhados, ferramentas e disputa com cartas até o fim da tomada", () => {
  const { w, a, b, ir, agir, ciclo } = partida(),
    f = w.bandeiras[0];
  w.treino = true;
  a.ilimitado = true;
  assert.equal(w.suprimentos.length, 3 * w.ilhas.length);
  const [bau, outro] = w.suprimentos;
  ir(a, bau);
  a.mochila.pedra = 80;
  assert.throws(() => agir(a, "abrirCaixa", { indice: 0 }), /cheia/);
  assert.equal(bau.volta, 0);
  a.mochila.pedra = 3;
  agir(a, "abrirCaixa", { indice: 0 });
  assert.equal(a.reforcos, 1);
  assert.equal(a.mochila.machado, 1);
  a.durabilidade = a.ferramentas.machado = 0;
  agir(a, "equipar", { item: "machado" });
  assert.equal(a.durabilidade, 20);
  assert.equal(a.mochila.machado, 0);
  ir(b, bau);
  assert.throws(() => agir(b, "abrirCaixa", { indice: 0 }), /vazio/);
  f.dono = a.id;
  ir(a, f);
  agir(a, "destacarReforco", { base: 0 });
  assert.equal(a.reforcos, 0);
  assert.ok(f.reforco);
  ir(b, f);
  assert.throws(() => agir(b, "invadir"), /Batalha/);
  ir(b, outro);
  agir(b, "abrirCaixa", { indice: 1 });
  assert.equal(b.mochila.vara, 1);
  ir(b, f);
  agir(b, "invadir");
  agir(b, "conquistar");
  b.vida--;
  ciclo();
  assert.ok(!f.tomada && f.reforco);
  assert.equal(b.batalhas, 1);
  agir(b, "conquistar");
  ciclo(3);
  assert.equal(b.batalhas, 0);
  assert.equal(f.dono, b.id);
  assert.ok(!f.reforco);
});

test("Depósito individual exige domínio, proximidade e espaço nos dois sentidos", () => {
  const { a, b, w, agir, ir } = partida(),
    f = w.bandeiras[0];
  f.dono = a.id;
  const q = { base: 0, item: "pedra", qtd: 2 };
  ir(a, f);
  ir(b, f);
  assert.throws(() => agir(b, "estocar", q), /bandeira/);
  assert.throws(() => agir(a, "estocar", { ...q, qtd: -2 }), /indisponível/);
  a.mochila.pedra = 3;
  agir(a, "estocar", q);
  assert.equal(a.mochila.pedra, 1);
  assert.equal(a.depositos[0].pedra, 2);
  assert.throws(
    () => agir(a, "ofertarTerra", { base: 0, preco: 20 }),
    /estoque/,
  );
  assert.ok(!g.visao(w, b).jogadores.find((p) => p.id === a.id).depositos);
  a.mochila.pedra = 46;
  assert.throws(() => agir(a, "buscarEstoque", q), /cheia/);
  a.mochila.pedra = 1;
  ir(a, w.bandeiras[5]);
  assert.throws(() => agir(a, "buscarEstoque", q), /bandeira/);
  ir(a, f);
  f.dono = b.id;
  assert.throws(() => agir(a, "buscarEstoque", q), /bandeira/);
  assert.throws(() => agir(b, "buscarEstoque", q), /indisponível/);
  f.dono = a.id;
  agir(a, "buscarEstoque", q);
  assert.equal(a.mochila.pedra, 3);
  a.depositos[0].pedra = 141;
  assert.throws(() => agir(a, "estocar", q), /Depósito cheio/);
});
test("Administrador sente fome, retorna ao acampamento e pode consumir frutas", () => {
  const { a, w, ciclo, agir } = partida();
  w.treino = true;
  w.bots = [];
  w.fauna = [];
  a.ilimitado = true;
  a.vida = 2;
  a.escudo = 3;
  a.vitais.fome = 95;
  ciclo();
  assert.equal(a.vida, 1);
  assert.equal(a.escudo, 3);
  ciclo(5);
  assert.equal(a.retorno, 1);
  assert.equal(a.vida, 8);
  assert.equal(a.vitais.fome, 35);
  a.mochila.alimento = 0;
  a.mochila.frutas = 1;
  a.vitais.fome = 99;
  agir(a, "comer");
  assert.equal(a.vitais.fome, 74);
  assert.equal(a.mochila.frutas, 0);
});
test("Nadador não atravessa nem por um passo longo ou com a canoa girada", () => {
  const { w, a } = partida();
  w.recursos = [];
  Object.assign(a, { x: 38, z: 0, heroi: "Jonas", nadando: true });
  const o = { tipo: "Canoa", x: 40, z: 0, vida: 10, rumo: 0, dono: a.id };
  w.obras = [o];
  const tentar = () => g.mover(w, a, 42, 0, 1, Date.now());
  assert.ok(!tentar());
  assert.equal(a.x, 38);
  o.rumo = Math.PI / 2;
  assert.ok(!tentar());
  o.teste = true;
  a.ilimitado = true;
  assert.ok(!tentar());
  a.ilimitado = false;
  assert.ok(tentar());
});
test("O portão aberto deixa o invasor passar e capturar sem carta quando não há reforço", () => {
  const { w, a, b, ir, agir, ciclo } = partida(),
    f = w.bandeiras[0];
  w.recursos = [];
  f.dono = a.id;
  ir(a, f);
  ir(b, f);
  const x = f.x,
    z = f.z + 2.6;
  w.obras = [
    { tipo: "Portão", dono: a.id, x, z, rumo: 0, vida: 10, etapa: 3, total: 3 },
  ];
  const { passagem } = require("../../src/lib/fisica");
  const cruzar = () =>
    passagem(
      w,
      { id: b.id, x, z: z + 1 },
      { x, z: z - 1 },
      0.24,
      Date.now(),
      true,
    );
  assert.ok(cruzar() < 1);
  agir(b, "invadir");
  assert.throws(() => agir(b, "conquistar"), /muralhas/);
  assert.throws(
    () => agir(b, "portao", { indice: 0, aberto: true }),
    /seu portão/,
  );
  agir(a, "portao", { indice: 0, aberto: true });
  assert.equal(cruzar(), 1);
  agir(b, "conquistar");
  ciclo(3);
  assert.equal(f.dono, b.id);
});
