const { passagem, penedos } = require("../../src/lib/fisica");
const { inclinacao, terreno } = require("../../src/lib/relevo");
const { peso, bens } = require("../../src/lib/estrategia");
const { exigir } = require("./regras");
const terra = require("./terra");
const {
  indiceLocal,
  parametros,
  politicas,
} = require("../../src/lib/estrategia");
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aliados = (w, a, b) =>
  w.pactos?.some(([x, y]) => x === a && y === b) &&
  w.pactos.some(([x, y]) => x === b && y === a);
const presente = (p, f) =>
  p &&
  p.vida > 0 &&
  !p.exilado &&
  !p.nadando &&
  !p.sono &&
  !p.barco &&
  dist(p, f) <= f.raio &&
  !terra.agua(p.x, p.z);
const local = (w, p) =>
  w.bandeiras?.[indiceLocal(w.bandeiras, terra.ilha(p.x, p.z), p.x, p.z)];
function registrar(p, now, msg) {
  if (!p) return;
  const h = (p.diario ??= []);
  h.unshift({ hora: now, msg });
  h.length = Math.min(80, h.length);
}
// Três pontos de suprimento por ilha, persistidos junto da partida.
function suprimentos(w) {
  if (w.suprimentos || w.modo !== 0 || !w.ilhas) return;
  w.suprimentos = [];
  for (const [i, [, cx, cz, r]] of w.ilhas.entries()) {
    for (let j = 0; j < 3; j++) {
      for (let n = 0; n < 120; n++) {
        const ang = 2.4 * n + j * 2.08 + i * 0.73,
          d = (0.23 + 0.24 * j + 0.035 * (n % 5)) * r;
        const x = cx + d * Math.cos(ang),
          z = cz + d * Math.sin(ang),
          q = { x, z };
        if (
          terreno(x, z, i).d < 2 ||
          Math.hypot(inclinacao(x, z, 1, 0), inclinacao(x, z, 0, 1)) > 0.42 ||
          (Math.abs(x) < 4 && z > 6 && z < 11) ||
          penedos[i].some((o) => dist(o, q) < o.h + 1) ||
          w.obras.some((o) => !o.desmontada && dist(o, q) < 3) ||
          w.bandeiras.some((o) => dist(o, q) < 3) ||
          w.recursos.some((o) => dist(o, q) < 1.2) ||
          w.suprimentos.some((o) => dist(o, q) < 4)
        )
          continue;
        w.suprimentos.push({
          x,
          z,
          ilha: i,
          carta: (i + j) % 2 ? "Batalha" : "Reforço",
          item: j === 1 ? "vara" : "machado",
          volta: 0,
        });
        break;
      }
    }
  }
}
function suprir(w, p, b, now) {
  exigir(
    w.modo === 0 && w.ilhas && !p.barco && !p.nadando,
    "Volte à terra firme.",
  );
  if (b.tipo === "abrirCaixa") {
    const caixa = w.suprimentos?.[b.indice];
    exigir(
      caixa &&
        dist(caixa, p) < 2.6 &&
        passagem(w, p, caixa, 0.05, now, true) === 1,
      "Chegue perto do baú de suprimentos.",
    );
    exigir(caixa.volta <= now, "Baú vazio. Explore outra região.");
    const m = p.mochila;
    exigir(
      peso(m) + bens[caixa.item][1] <= p.maxKg,
      "Mochila cheia. Guarde materiais na bandeira.",
    );
    m[caixa.item] = (m[caixa.item] || 0) + 1;
    const k = caixa.carta === "Reforço" ? "reforcos" : "batalhas";
    p[k] = (p[k] || 0) + 1;
    registrar(p, now, "Baú · " + caixa.item + " e carta de " + caixa.carta);
    caixa.volta = now + 480000;
    return;
  }
  const f = local(w, p);
  exigir(
    f &&
      f.id === b.base &&
      f.dono === p.id &&
      presente(p, f) &&
      passagem(w, p, f, 0.05, now, true) === 1,
    "Aproxime-se da sua bandeira.",
  );
  if (b.tipo === "destacarReforco") {
    exigir(
      !f.reforco && !f.invasao && !f.tomada && !f.venda,
      "Bandeira reforçada, em disputa ou à venda.",
    );
    exigir(p.reforcos > 0, "Encontre uma carta de Reforço em um baú.");
    p.reforcos--;
    f.reforco = true;
    registrar(p, now, "Reforço aplicado em " + f.nome);
    return;
  }
  exigir(
    !f.venda && !f.tomada && !f.invasao,
    "Território em disputa ou à venda.",
  );
  const reserva = ((p.depositos ??= {})[f.id] ??= {}),
    guardar = b.tipo === "estocar";
  const de = guardar ? p.mochila : reserva,
    para = guardar ? reserva : p.mochila;
  const k = b.item,
    n = b.qtd;
  exigir(
    typeof k === "string" &&
      Object.hasOwn(bens, k) &&
      Number.isSafeInteger(n) &&
      n > 0 &&
      de[k] >= n,
    "Quantidade indisponível.",
  );
  exigir(
    peso(para) + bens[k][1] * n <= (guardar ? 120 : p.maxKg) + 1e-6,
    guardar ? "Depósito cheio." : "Mochila cheia.",
  );
  exigir(
    !(guardar && k === "vara" && p.equipado === "vara" && de[k] === n),
    "Desequipe a vara primeiro.",
  );
  de[k] -= n;
  para[k] = (para[k] || 0) + n;
}
function iniciar(w, t) {
  if (w.modo !== 0 || !w.ilhas) return;
  w.regras ??= parametros(t?.config || {});
  if (w.bandeiras?.length === 120) {
    for (const f of w.bandeiras) delete f.muro;
    return;
  }
  const antigos = w.bandeiras || [],
    lista = [];
  function criar(i, n, x, z) {
    const nome = w.ilhas[i][0],
      velha = n === 0 && antigos.find((f) => f.nome === nome);
    const donos = Object.values(w.jogadores).filter(
      (p) => p.nome === w.territorios?.[nome] && p.nome !== "Disputado",
    );
    const dono = n
      ? null
      : velha
        ? velha.dono
        : donos.length === 1
          ? donos[0].id
          : null;
    lista.push({
      id: lista.length,
      ilha: i,
      x: velha?.x ?? x,
      z: velha?.z ?? z,
      nome: n ? nome + " · " + (n + 1) : nome,
      raio: 3.5,
      dono,
      estado:
        dono != null
          ? "Jogador"
          : n === 4 && i > 0
            ? "NPC"
            : i === 8
              ? "Abandonado"
              : "Neutro",
      politica: politicas.includes(velha?.politica) ? velha.politica : "Livre",
      protecao: velha?.protecao,
      recuperacao: velha?.recuperacao,
      historico: velha?.historico,
      taxa: velha?.taxa || 3,
    });
  }
  w.ilhas.forEach(([, x, z], i) => criar(i, 0, x, z - 3));
  // Amostragem por máxima distância em terra firme. O cliente usa as mesmas células de proximidade.
  w.ilhas.forEach(([, x, z, r], i) => {
    const candidatos = [];
    for (let k = 1; k < 260; k++) {
      const d = (r - 2) * Math.sqrt(k / 260),
        q = {
          x: +(x + d * Math.sin(k * 2.4)).toFixed(2),
          z: +(z + d * Math.cos(k * 2.4)).toFixed(2),
        };
      if (
        terra.agua(q.x, q.z) ||
        w.obras.some((o) => !o.desmontada && dist(q, o) < 2) ||
        w.recursos.some((a) => a.tipo === "tronco" && dist(a, q) < 1.3)
      )
        continue;
      candidatos.push(q);
    }
    for (let j = 1; j < [14, 18, 16, 12, 20, 10, 12, 8, 10][i]; j++) {
      const locais = lista.filter((f) => f.ilha === i);
      let melhor = -1,
        ponto;
      for (const q of candidatos) {
        const d = Math.min(...locais.map((f) => dist(q, f)));
        if (d > melhor) {
          ponto = q;
          melhor = d;
        }
      }
      criar(i, j, ponto.x, ponto.z);
    }
  });
  w.bandeiras = lista;
}
function cancelar(w, id) {
  for (const f of w.bandeiras || []) {
    if (f.tomada?.id === id) delete f.tomada;
    if (f.tomada?.rival === id) delete f.tomada.rival;
  }
}
function movimento(w, p) {
  if (!w.bandeiras) return;
  const f = local(w, p);
  if (f) (p.vistos ??= {})[f.id] = true;
  for (const a of w.bandeiras) {
    if (a.tomada?.id === p.id && !presente(p, a)) delete a.tomada;
    if (a.tomada?.rival === p.id && !presente(p, a)) delete a.tomada.rival;
  }
}
function limite(w, p) {
  return w.regras.objetivo === "Dominação total"
    ? 120
    : Math.min(
        120,
        w.regras.limiteTerras +
          Math.floor(p.avanco / 100) +
          Math.floor((p.missoes || 0).toString(2).split("1").length / 3),
      );
}
function protecao(w, f, online, now, t) {
  if (f.protecao > now) return "Proteção de conquista ativa.";
  if (f.recuperacao > now) return "Território em recuperação.";
  if (f.dono != null && t.config.offline !== false && !online.has(f.dono))
    return "Defensor ausente. Ilha protegida.";
}
function defesas(w, f) {
  return w.obras.filter(
    (o) =>
      o.vida &&
      f.dono === o.dono &&
      ["Torre", "Muralha", "Fortaleza", "Portão"].includes(o.tipo) &&
      local(w, o) === f,
  );
}
function defesaAtiva(w, f, p) {
  const estruturas = defesas(w, f);
  if (!estruturas.length) return false;
  if (estruturas.some((o) => o.tipo === "Torre" || o.tipo === "Fortaleza"))
    return true;
  const brecha =
    estruturas.some((o) => o.tipo === "Portão" && o.aberto) ||
    w.obras.some(
      (o) =>
        !o.desmontada &&
        !o.vida &&
        o.etapa === o.total &&
        ["Muralha", "Portão"].includes(o.tipo) &&
        o.dono === f.dono &&
        local(w, o) === f,
    );
  return !brecha || dist(p, f) > 1.65 || passagem(w, p, f, 0.05, 0, true) < 1;
}
function guarda(w, f) {
  return w.bots.find(
    (b) =>
      b.vida &&
      b.base === f.id &&
      (b.senhor === f.dono || b.nativo) &&
      ["Guarda", "Guerreiro"].includes(b.profissao),
  );
}

function materiais(p, c) {
  exigir(
    p.mochila.tronco >= c.madeiraMarco && p.mochila.pedra >= c.pedraMarco,
    "O marco exige " +
      c.madeiraMarco +
      " troncos e " +
      c.pedraMarco +
      " pedras.",
  );
}
// O raio serve só para interagir com a bandeira. A propriedade se estende até a divisa com o marco vizinho.
const benfeitorias = {
  Piso: 9,
  Parede: 12,
  Porta: 18,
  Portal: 12,
  Estante: 20,
  Teto: 14,
  Casa: 90,
  Tenda: 55,
  Loja: 130,
  Muralha: 18,
  Portão: 30,
  Cerca: 8,
  Torre: 45,
  Abrigo: 25,
  Armazém: 60,
  Mercado: 75,
  Templo: 80,
  Biblioteca: 80,
  Fortaleza: 120,
};
function avaliar(w) {
  const lotes = w.bandeiras.map(() => ({ valor: 20, indices: [], estado: [] }));
  w.obras.forEach((o, i) => {
    if (
      !o.vida ||
      o.desmontada ||
      o.teste ||
      !Object.hasOwn(benfeitorias, o.tipo)
    )
      return;
    const f = local(w, o);
    if (!f?.dono || f.dono !== o.dono) return;
    const l = lotes[f.id];
    l.valor += Math.ceil(
      (benfeitorias[o.tipo] * o.vida) / Math.max(o.vida, o.maxVida || 10),
    );
    l.indices.push(i);
    l.valor += 10 * (o.prateleiras || 0);
    l.estado.push([i, o.vida, o.tipo, o.prateleiras || 0]);
  });
  return lotes;
}
function mercado(w) {
  if (!w.bandeiras) return;
  const lotes = avaliar(w);
  return w.bandeiras.map((f, i) => {
    const { valor, indices, estado } = lotes[i];
    const venda =
      f.venda?.estado === JSON.stringify(estado)
        ? { id: f.venda.id, preco: f.venda.preco }
        : undefined;
    return { ...f, valor, melhorias: indices.length, venda };
  });
}
function negociar(w, p, b, now, log) {
  const f = local(w, p);
  exigir(
    w.modo === 0 && f?.dono && f.id === b.base && presente(p, f),
    "Aproxime-se da bandeira desse terreno a pé.",
  );
  const vendedor = w.jogadores[f.dono];
  if (b.tipo !== "retirarTerra")
    exigir(
      !peso(vendedor?.depositos?.[f.id]),
      "Retire o estoque da bandeira antes de vender.",
    );
  if (b.tipo === "retirarTerra") {
    exigir(p === vendedor && f.venda, "Anúncio indisponível.");
    delete f.venda;
    return;
  }
  exigir(vendedor && !f.tomada && !f.invasao, "Território em disputa.");
  const { valor, indices, estado } = avaliar(w)[f.id];
  const lote = JSON.stringify(estado);
  exigir(
    !indices.some(
      (i) =>
        Object.values(w.obras[i].carga || {}).some(Boolean) ||
        Object.values(w.jogadores).some((j) => j.sono?.casa === i) ||
        w.ofertas.some((o) => o.tenda === i),
    ),
    "Esvazie depósitos, encerre ofertas e aguarde a casa ficar livre.",
  );
  if (b.tipo === "ofertarTerra") {
    exigir(
      p === vendedor &&
        Number.isSafeInteger(b.preco) &&
        b.preco >= 1 &&
        b.preco <= valor * w.regras.teto,
      "Escolha um preço válido para seu terreno.",
    );
    f.venda = { id: ++w.contador, preco: b.preco, estado: lote };
    return;
  }
  const v = f.venda;
  exigir(
    p !== vendedor &&
      v &&
      v.id === b.id &&
      v.preco === b.preco &&
      v.estado === lote,
    "Anúncio alterado ou encerrado.",
  );
  exigir(
    w.bandeiras.filter((a) => a.dono === p.id).length < limite(w, p),
    "Limite de territórios atingido.",
  );
  exigir(p.den >= v.preco, "Denários insuficientes.");
  p.den -= v.preco;
  vendedor.den += v.preco;
  for (const i of indices) w.obras[i].dono = p.id;
  for (const a of w.bots)
    if (a.senhor === vendedor.id && a.base === f.id) {
      a.pausa = true;
      delete a.tenda;
    }
  f.dono = p.id;
  f.estado = "Jogador";
  f.politica = "Livre";
  delete f.equipe;
  delete f.venda;
  f.historico = [{ id: p.id, hora: now }, ...(f.historico || [])].slice(0, 12);
  w.territorios[f.nome] = p.nome;
  for (const j of [p, vendedor])
    j.dominios = w.bandeiras.filter((a) => a.dono === j.id).length;
  registrar(p, now, "Compra de " + f.nome + " · −" + v.preco + " D");
  registrar(vendedor, now, "Venda de " + f.nome + " · +" + v.preco + " D");
  log(w, p.nome + " adquiriu " + f.nome + ".");
}
function iniciarTomada(w, p, t, now, online, log, gastar, acao) {
  exigir(w.modo === 0 && w.ilhas, "Conquista exclusiva de Terra da Promessa.");
  const f = local(w, p),
    c = w.regras;
  exigir(
    f && presente(p, f) && online.has(p.id),
    "Aproxime-se da bandeira em terra.",
  );
  (p.vistos ??= {})[f.id] = true;
  const dono = w.jogadores[f.dono];
  if (f.tomada) {
    exigir(
      f.tomada.id !== p.id && !aliados(w, p.id, f.tomada.id),
      "Já existe uma tomada em curso.",
    );
    exigir(!f.tomada.rival, "Área disputada.");
    if (f.dono !== p.id && !aliados(w, p.id, f.dono)) gastar(p);
    f.tomada.rival = p.id;
    f.tomada.pausa = now;
    log(w, p.nome + " contesta " + f.nome);
    return;
  }
  exigir(f.dono !== p.id, "Você já controla este marco.");
  exigir(!dono || !aliados(w, p.id, f.dono), "Território aliado.");
  const trava = protecao(w, f, online, now, t);
  exigir(!trava, trava);
  exigir(
    w.bandeiras.filter((a) => a.dono === p.id).length < limite(w, p),
    "Conclua uma meta para expandir seu domínio.",
  );
  exigir(
    !f.reforco || p.batalhas > 0,
    "Este marco exige uma carta de Batalha. Procure nos baús.",
  );
  if (dono || f.estado === "NPC") {
    if (acao === "invadir") {
      const hora = new Date(now - 3 * 3600000).getUTCHours();
      exigir(
        hora >= c.inicioAtaque && hora < c.fimAtaque,
        "Fora do horário de invasão.",
      );
      exigir(!(f.invasao?.ate > now), "Invasão já iniciada.");
      gastar(p);
      f.invasao = { id: p.id, ate: now + 300000 };
      registrar(dono, now, "Invasão iniciada em " + f.nome);
      registrar(p, now, "Invasão de " + f.nome + " · 5 min");
      log(w, "Invasão em " + f.nome);
      return;
    }
    exigir(
      f.invasao?.id === p.id && f.invasao.ate > now,
      "Inicie uma invasão.",
    );

    exigir(
      !guarda(w, f) && !defesaAtiva(w, f, p),
      "Neutralize os guardas, torres, portões e muralhas.",
    );
  } else {
    exigir(acao !== "invadir", "Área livre para reivindicação.");
  }
  exigir(
    passagem(w, p, f, 0.05, now, true) === 1,
    "Entre pelo portão ou quebre a barreira.",
  );
  materiais(p, c);
  if (!dono && f.estado !== "NPC") gastar(p);
  f.tomada = {
    id: p.id,
    inicio: now,
    ate: now + c.captura * 1000,
    checado: now,
    vida: p.vida,
    retorno: p.retorno || 0,
  };
  registrar(p, now, "Marco instalado em " + f.nome);
  log(w, p.nome + " iniciou a tomada de " + f.nome);
}
function atualizar(w, t, now, online, log) {
  iniciar(w, t);
  if (!w.bandeiras) return;
  w.territorios = {};
  for (const p of Object.values(w.jogadores)) p.dominios = 0;
  for (const f of w.bandeiras) {
    const c = f.tomada,
      dono = w.jogadores[f.dono];
    f.protegida = !!protecao(w, f, online, now, t);
    if (c) {
      const p = w.jogadores[c.id];
      if (
        !presente(p, f) ||
        !online.has(c.id) ||
        p.vida < c.vida ||
        now - c.checado > 10000 ||
        c.retorno !== (p.retorno || 0) ||
        f.protegida ||
        aliados(w, c.id, f.dono)
      ) {
        delete f.tomada;
        log(w, "Captura interrompida em " + f.nome);
      } else {
        const disputada =
          (c.rival &&
            online.has(c.rival) &&
            presente(w.jogadores[c.rival], f)) ||
          passagem(w, p, f, 0.05, now, true) < 1 ||
          guarda(w, f) ||
          defesaAtiva(w, f, p);
        if (disputada || c.pausada) c.ate += Math.max(0, now - c.checado);
        c.checado = now;
        c.pausada = !!disputada;
        if (!disputada && now >= c.ate) {
          if (
            p.mochila.tronco < w.regras.madeiraMarco ||
            p.mochila.pedra < w.regras.pedraMarco
          ) {
            delete f.tomada;
            registrar(
              p,
              now,
              "Captura cancelada por falta de materiais para o marco.",
            );
            if (dono) dono.dominios++;
            w.territorios[f.nome] = dono?.nome || f.estado;
            continue;
          }
          if (f.reforco) {
            if (!(p.batalhas > 0)) {
              delete f.tomada;
              continue;
            }
            p.batalhas--;
            delete f.reforco;
          }
          p.mochila.tronco -= w.regras.madeiraMarco;
          p.mochila.pedra -= w.regras.pedraMarco;
          registrar(dono, now, "Perda de " + f.nome);
          registrar(
            p,
            now,
            "Conquista de " +
              f.nome +
              ". Construa muralhas e deixe um portão para sair.",
          );
          f.dono = c.id;
          delete f.venda;
          f.estado = "Jogador";
          f.politica = "Livre";
          delete f.equipe;
          f.protecao = now + w.regras.protecao * 60000;
          f.protegida = f.protecao > now;
          f.historico = [{ id: c.id, hora: now }, ...(f.historico || [])].slice(
            0,
            12,
          );
          delete f.tomada;
          delete f.invasao;
          log(w, p.nome + " conquistou " + f.nome + ".");
        }
      }
    }
    if (f.invasao && now >= f.invasao.ate && !f.tomada) {
      delete f.invasao;
      f.recuperacao = now + w.regras.intervalo * 60000;
    }
    const atual = w.jogadores[f.dono];
    if (atual) atual.dominios++;
    w.territorios[f.nome] = atual?.nome || f.estado;
  }
}
function coleta(w, p, r, now, n) {
  const f = local(w, r);
  if (!f || !f.dono || f.dono === p.id || f.politica === "Livre") return;
  if (f.politica === "Aliados" && aliados(w, p.id, f.dono)) return;
  const l = p.licencas?.[f.id];
  exigir(
    ["Autorização", "Taxa"].includes(f.politica) &&
      l?.dono === f.dono &&
      l.ate > now &&
      l.saldo >= n,
    "Coleta restrita. Consulte a política e a licença na mochila.",
  );
  l.saldo -= n;
}
module.exports = {
  suprimentos,
  suprir,
  iniciar,
  iniciarTomada,
  negociar,
  mercado,
  protecao,
  atualizar,
  movimento,
  cancelar,
  aliados,
  presente,
  local,
  limite,
  registrar,
  coleta,
  politicas,
};
