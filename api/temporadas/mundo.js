const modulos = require("../../src/lib/oficina");
const { transitavel } = require("../../src/lib/relevo");
const { passagem, penedos } = require("../../src/lib/fisica");
const economia = require("./economia");
const { bens, peso, avancadas } = require("../../src/lib/estrategia");
const dominio = require("./dominio");
const terra = require("./terra");
const { barco, agua } = terra;
const { randomInt } = require("node:crypto");
const { modos, exigir } = require("./regras");
const herois = {
  Neemias: "Uma tábua extra ao serrar",
  Jonas: "Navega sem barco",
  Saulo: "Transforma-se em Paulo ao ajudar um vizinho",
  Davi: "Dano dobrado com a funda",
  José: "Colheita em dobro",
  Ester: "Inicia com escudo",
  Sansão: "Derruba árvores em dois golpes",
  Calebe: "Vida adicional",
  Paulo: "Ganha uma carta ao ajudar",
};
const cartas = [
  ["Sobre a Rocha", "Repara uma estrutura sua", 0, 2],
  ["Escudo da Fé", "Absorve 3 danos", 0, 3],
  ["Lâmpada para os Pés", "Revela uma pista", 1, 1],
  ["Multiplicação", "Duplica até 3 tábuas", 1, 0],
  ["Trombetas de Jericó", "Causa 3 danos no alvo", 3, 0],
  ["Bom Samaritano", "Cura um aliado", 0, 3],
  ["Sabedoria de Salomão", "Compra duas cartas", 1, 1],
  ["Maná", "Concede 3 alimentos", 0, 2],
  ["Travessia de Jonas", "Nadar sem fadiga por 90s", 2, 0],
  ["Unidade", "Adiciona 4 tábuas ao estoque", 1, 2],
  ["Reconstrução", "Restaura todas as obras aliadas", 0, 3],
  ["Fortaleza", "Concede 5 de escudo", 0, 4],
  ["Descanso", "Recupera vida e ferramentas", 0, 3],
  [
    "Vale da Sombra da Morte",
    "Recupere energia e perceba desmoronamentos por 120 s",
    2,
    3,
  ],
  ["Muralhas de Neemias", "Reduz o dano em defesas por 90 s", 1, 4],
  ["Casa sobre a Rocha", "Melhora a fundação de uma casa", 1, 3],
  ["Provisão de José", "Amplia a mochila em 30 kg", 1, 2],
  ["Coragem de Davi", "Mais um ponto de ataque por 60 s", 3, 2],
  ["Aliança de Abraão", "Recupera a energia dos aliados próximos", 1, 3],
  ["Colheita Abundante", "Antecipa a próxima colheita", 1, 1],
  ["Vigília", "Guardas reforçados por 90 s", 1, 3],
  ["Arca de Noé", "Reforça o casco de um barco", 2, 4],
  ["Mercador de Tiro", "10% de desconto no frete por 120 s", 2, 1],
  ["Fonte de Água Viva", "Elimina a sede", 1, 1],
  ["Semeador", "Concede três sementes", 1, 1],
];
const obras = {
  ...modulos.pecas,
  Abrigo: 3,
  Bancada: 2,
  Cerca: 2,
  Portão: 3,
  Píer: 3,
  Mercado: 5,
  Biblioteca: 6,
  Templo: 7,
  Posto: 3,
  Jangada: 2,
  Canoa: 3,
  Veleiro: 6,
  Fogueira: 1,
  Poço: 2,
  Reservatório: 3,
  Cama: 2,
  Casa: 4,
  Tenda: 3,
  Loja: 6,
  Barco: 3,
  Muralha: 2,
  Ponte: 3,
  Armazém: 4,
  Torre: 4,
  Baú: 2,
  Carrinho: 3,
  Pesqueiro: 4,
  Fortaleza: 8,
};
const setores = [
  "Vale do Cedro",
  "Costa do Sol",
  "Colinas do Norte",
  "Campos do Sul",
];
const setor = ({ x, z }) => setores[(x >= 0 ? 1 : 0) + (z >= 0 ? 2 : 0)];
const itens = ["tronco", "tábua", "pedra", "minério", "fibra", "alimento"];
const receitas = {
  ...terra.receitas,
  picareta: { pedra: 1, fibra: 1 },
  machado: { pedra: 1, tronco: 1 },
  escudo: { tábua: 1, minério: 1 },
  flechas: { fibra: 1, pedra: 1 },
  corda: { fibra: 2 },
};
const armas = {
  machado: [2.65, 4],
  funda: [12, 1],
  arco: [18, 2],
  cajado: [3, 2],
  rede: [6, 1],
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function povoar(t) {
  const recursos = [];
  for (let i = 0; i < 130; i++) {
    const a = i * 2.4,
      r = 5 + (24 * ((i * 43) % 131)) / 131;
    const x = i === 0 ? 0 : Math.cos(a) * r,
      z = i === 0 ? 1 : Math.sin(a) * r;
    if (agua(x, z) || (i && Math.hypot(x, z - 4) < 4)) continue;
    recursos.push({
      x,
      z,
      tipo: i % 3 ? itens[2 + (i % 4)] : "tronco",
      golpes: 0,
    });
  }
  const bots = Array.from({ length: t.config.npcs }, (_, i) => ({
    id: "b" + i,
    nome: "Viajante " + (i + 1),
    x: Math.cos(i) * 2,
    z: 7 + Math.sin(i) * 2,
    vida: 5,
    hostil: i % 3 === 2,
    acao: "Explorando",
  }));
  const mundo = {
    modo: modos.indexOf(t.config.modo),
    jogadores: {},
    bots,
    recursos,
    obras: [],
    estoque: 0,
    eventos: [],
    passo: 0,
    clima: "Sol",
    agua: 0,
    alvo: t.config.alvo || Math.max(2, Math.ceil(t.dias / 7)),
    marco: 0,
    missoes: 0,
    votos: {},
    duelos: [],
    desafios: [],
    fim: "",
    ultimo: Date.now(),
  };
  terra.iniciar(mundo, t);
  dominio.iniciar(mundo, t);
  economia.iniciar(mundo);
  dominio.suprimentos(mundo);
  return mundo;
}
function log(w, msg) {
  w.eventos.unshift(msg);
  w.eventos.length = Math.min(w.eventos.length, 16);
}
function entrar(w, id, nome, t, s, agora) {
  let p = w.jogadores[id];
  if (!p) {
    exigir(!w.fim, "Partida finalizada.");
    exigir(Object.keys(w.jogadores).length < t.config.jogadores, "Sala cheia.");
    const lista = t.config.personagens || Object.keys(herois).slice(0, 8);
    const h = lista[randomInt(lista.length)];
    p = w.jogadores[id] = {
      id,
      baralho: t.config.baralho,
      nome,
      x: 0,
      z: 4,
      heroi: h,
      vida: h === "Calebe" ? 13 : 10,
      escudo: h === "Ester" ? 3 : 0,
      mochila: Object.fromEntries(itens.map((k) => [k, 0])),
      durabilidade: 20,
      cartas: [],
      pacotes: 0,
      creditos: 0,
      pontos: 0,
      papel: "Guardião",
      vitorias: 0,
      deck: [],
      missoes: 0,
      sequencia: 0,
      tempo: 0,
    };
    log(w, nome + " desembarcou.");
  }
  terra.iniciar(w, t);
  dominio.iniciar(w, t);
  terra.preparar(p);
  economia.preparar(w, p);
  dominio.suprimentos(w);
  // Libera a entrada do pátio nos mapas novos e antigos, preservando os índices e quantidades.
  if (w.ilhas && !w.patio) {
    w.patio = true;
    for (const r of w.recursos) {
      if (Math.abs(r.x) > 3.4 || r.z < 4.8 || r.z > 10) continue;
      for (let i = 0; i < 96; i++) {
        const q = {
          x: (i % 2 ? -1 : 1) * (4.4 + Math.floor(i / 16) * 1.5),
          z: 5 + ((i >> 1) % 8) * 1.25,
        };
        if (
          !agua(q.x, q.z) &&
          !w.recursos.some((a) => dist(q, a) < 1.35) &&
          !w.obras.some((o) => dist(q, o) < 2.3)
        ) {
          Object.assign(r, q);
          break;
        }
      }
    }
  }
  p.equipado ??= "machado";
  p.ferramentas ??= {
    machado: p.durabilidade,
    picareta: 0,
    flechas: 3,
    corda: 1,
  };
  if (p.dia !== agora) {
    p.dia = agora;
    p.tempo = 0;
    p.gastas = 0;
  }
  p.acoes = s.acoes;
  p.avanco = s.avanco;
  const novas = s.conclusoes - p.creditos;
  if (novas > 0) {
    p.pacotes += novas;
    p.creditos = s.conclusoes;
  }
  if (
    (w.modo === 4 || (w.modo === 0 && t.config.infiltrados)) &&
    !w.segredo &&
    Object.keys(w.jogadores).length >= 2
  ) {
    const lista = Object.values(w.jogadores);
    lista[randomInt(lista.length)].papel = "Infiltrado";
    w.segredo = true;
  }
  if (
    w.segredo &&
    Object.keys(w.jogadores).length >= 4 &&
    !Object.values(w.jogadores).some((a) => a.papel === "Independente") &&
    p.papel === "Guardião"
  )
    p.papel = "Independente";
  return p;
}
function permitido(p, t) {
  return (
    !p.exilado &&
    (p.ilimitado === true || (p.tempo < t.config.minutos * 60 && p.acoes > 0))
  );
}
const defesa = (tipo) => ["Muralha", "Cerca", "Portão"].includes(tipo);
const noite = (w, agora) =>
  Math.cos((agora * (w.velocidade || 1)) / 47000) < -0.25;
function abrigo(w, p) {
  const casa = w.obras[p.sono?.casa];
  return (
    modulos.coberto(w, p, casa) &&
    casa.vida > 0 &&
    !casa.desmontada &&
    casa.dono === p.id &&
    dist(p, casa) < 1
  );
}
// Interseção do trajeto com cada segmento no sistema de coordenadas local do muro.
function barreira(w, p, destino) {
  let primeira,
    menor = Infinity;
  for (const o of w.obras) {
    if (!defesa(o.tipo) || !o.vida || o.desmontada || o === destino) continue;
    const a = o.rumo || 0,
      c = Math.cos(a),
      s = Math.sin(a);
    const u = (p.x - o.x) * c - (p.z - o.z) * s,
      v = (p.x - o.x) * s + (p.z - o.z) * c;
    const dx = destino.x - p.x,
      dz = destino.z - p.z;
    const du = dx * c - dz * s,
      dv = dx * s + dz * c;
    let inicio = 0,
      fim = 1;
    for (const [x, d, r] of [
      [u, du, 1.34],
      [v, dv, 0.32],
    ]) {
      if (Math.abs(d) < 1e-7) {
        if (Math.abs(x) > r) fim = -1;
        continue;
      }
      const t1 = (-r - x) / d,
        t2 = (r - x) / d;
      inicio = Math.max(inicio, Math.min(t1, t2));
      fim = Math.min(fim, Math.max(t1, t2));
    }
    if (inicio > fim || inicio >= menor) continue;
    if (
      o.tipo === "Portão" &&
      (p.id === o.dono || o.aberto) &&
      Math.abs(u + inicio * du) < 0.49
    )
      continue;
    if (
      inicio === 0 &&
      (Math.abs(v + dv) > Math.abs(v) || Math.abs(u + du) > 1.34)
    )
      continue;
    primeira = o;
    menor = inicio;
  }
  return primeira;
}
function mover(w, p, x, z, dt, now, online) {
  if (p.sono || w.fim) return false;
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(z) ||
    terra.margem(x, z) > 50 ||
    dist(p, { x, z }) > Math.min(1, dt) * 8 + 0.08
  )
    return false;
  if (
    !p.barco &&
    (passagem(w, p, { x, z }, 0.24, now) < 1 || !transitavel(p, { x, z }))
  )
    return false;
  const nadando =
    terra.profunda(x, z, w.agua, p.nadando) &&
    !p.barco &&
    !w.obras.some(
      (o) => o.tipo === "Ponte" && o.vida && dist(o, { x, z }) < 2.6,
    );
  const navio = w.obras[p.barco - 1];
  if (navio) {
    if (
      (navio.teste && !p.ilimitado) ||
      !navio.vida ||
      navio.ancora ||
      navio.piloto !== p.id ||
      !agua(x, z) ||
      w.obras.some(
        (o) =>
          o !== navio &&
          (!o.teste || p.ilimitado) &&
          barco(o) &&
          dist(o, { x, z }) < 1.7,
      )
    )
      return false;
    if (dist(p, { x, z }) > terra.frota[navio.tipo][2] * dt + 0.1) return false;
    if (x !== p.x || z !== p.z) {
      const novo = Math.atan2(x - p.x, z - p.z);
      if (terra.cascoLivre(navio.tipo, x, z, novo)) navio.rumo = novo;
      else if (!terra.cascoLivre(navio.tipo, x, z, navio.rumo || 0))
        return false;
    }
    for (const a of Object.values(w.jogadores))
      if (a.barco === p.barco) Object.assign(a, { x, z });
  } else if (p.vitais && nadando) {
    const distancia = dist(p, { x, z });
    const especial = p.heroi === "Jonas" || p.travessia > now;
    // Sem fôlego ainda é possível alcançar a costa. Não avançar para alto-mar indefinidamente.
    if (
      !especial &&
      p.nadando &&
      distancia > dt * (p.vitais.energia > 0 ? 2.5 : 1.35) + 0.36
    )
      return false;
    if (
      !especial &&
      // O limite de alto-mar só vale para fora do arquipélago.
      (x < -5 || x > 157 || z < 0 || z > 159) &&
      terra.margem(x, z) > 19 &&
      terra.margem(x, z) > terra.margem(p.x, p.z)
    )
      return false;
    p.vitais.energia = Math.max(
      0,
      p.vitais.energia - (especial ? 0 : distancia * 2.65),
    );
    p.vitais.resistencia = Math.min(p.vitais.resistencia, p.vitais.energia);
  } else if (p.vitais) {
    p.vitais.resistencia = Math.max(
      0,
      p.vitais.resistencia - dist(p, { x, z }) * 0.08,
    );
  }
  p.nadando = nadando;
  p.x = x;
  p.z = z;
  if (p.carro) {
    const carro = w.obras[p.carro - 1];
    if (!carro?.vida || p.barco || nadando || dist(carro, p) > 5) p.carro = 0;
    else if (dist(carro, p) > 1.45) {
      const q = 1 - 1.35 / dist(carro, p);
      carro.x += (p.x - carro.x) * q;
      carro.z += (p.z - carro.z) * q;
    }
  }
  dominio.movimento(w, p, online);
  if (p.barco) Object.assign(w.obras[p.barco - 1], { x, z });
  return true;
}
function ferir(v, n) {
  delete v.sono;
  const absorvido = Math.min(v.escudo || 0, n);
  v.escudo = (v.escudo || 0) - absorvido;
  v.vida = Math.max(0, v.vida - n + absorvido);
  if (!v.vida && v.mochila) {
    v.x = 0;
    v.z = 4;
    v.vida = 8;
    if (v.vitais)
      Object.assign(v.vitais, {
        fome: 35,
        sede: 35,
        energia: 65,
        resistencia: 65,
      });
    delete v.desgaste;
    v.nadando = false;
    v.retorno = (v.retorno || 0) + 1;
    v.barco = 0;
    v.pontos = Math.max(0, v.pontos - 1);
  }
}
function gastar(p) {
  if (p.ilimitado === true) return;
  exigir(p.acoes > p.gastas, "Leia para liberar mais ações.");
  p.gastas++;
}
function sortear(p, n = 1) {
  for (let i = 0; i < n; i++)
    p.cartas.push(
      p.baralho
        ? p.baralho[randomInt(p.baralho.length)]
        : randomInt(cartas.length),
    );
}
function missao(w, p, bit, msg) {
  if (!(p.missoes & bit)) {
    p.missoes |= bit;
    p.pacotes++;
    p.pontos++;
    if (w.modo === 0) {
      p.den += 5;
      dominio.registrar(p, Date.now(), msg + " · +5 D");
    }
    log(w, p.nome + " · " + msg);
  }
}
function classificar(w, t, final) {
  const todos = Object.values(w.jogadores);
  for (const j of todos) economia.placar(w, j);
  const objetivo = w.regras.objetivo;
  const placar = (p) =>
    objetivo === "Dominação total"
      ? p.dominios
      : objetivo === "Dominação pontuada"
        ? p.nota
        : objetivo === "Sobrevivência"
          ? p.vida + p.vitais.energia + p.nota
          : objetivo === "Domínio econômico"
            ? p.vendas || 0
            : p.pontos + 2 * p.dominios;
  for (const p of todos) p.placar = Math.round(placar(p));
  const lider = todos
    .filter(
      (p) =>
        !p.exilado &&
        (objetivo === "Dominação total"
          ? p.dominios >= Math.min(120, t.config.alvo || 120)
          : objetivo === "Dominação pontuada"
            ? final && p.dominios
            : objetivo === "Sobrevivência"
              ? final &&
                p.vida &&
                w.obras.some(
                  (o) => o.vida && o.dono === p.id && o.tipo === "Casa",
                )
              : objetivo === "Domínio econômico"
                ? p.vendas >= w.alvo * 20 && p.produzido
                : p.dominios && placar(p) >= w.alvo * 5),
    )
    .sort((a, b) => placar(b) - placar(a))[0];
  if (lider) {
    const resultado = objetivo + " · " + lider.nome;
    if (w.treino) w.resultadoTeste = resultado;
    else w.fim = resultado;
  }
}
function atualizar(w, t, now, online) {
  if (w.fim) return;
  const todos = Object.values(w.jogadores);
  if (w.modo === 0) {
    dominio.atualizar(w, t, now, online, log);
    for (const j of todos) economia.preparar(w, j);
  }
  for (const d of w.duelos)
    if (!d.fim && now > d.prazo) {
      d.fim = true;
      log(w, "Duelo encerrado por inatividade.");
    }

  for (const d of w.desafios) {
    if (
      d.estado === "aceito" &&
      (d.validado ?? w.jogadores[d.para].avanco) >= d.meta
    ) {
      d.estado = "cumprido";
      const vencedor = w.jogadores[d.para];
      vencedor.pacotes++;
      vencedor.pontos += 2 * d.aposta;
    } else if (now > d.ate && ["aceito", "pendente"].includes(d.estado)) {
      if (d.estado === "aceito") w.jogadores[d.de].pontos += 2 * d.aposta;
      d.estado = "expirado";
    }
  }
  if (
    w.modo === 5 &&
    todos.length >= Math.min(2, t.config.jogadores) &&
    todos.some((p) => p.avanco >= 100 * t.dias)
  )
    w.fim = "Chegada · " + todos.sort((a, b) => b.avanco - a.avanco)[0].nome;
  if (
    w.modo === 1 &&
    w.obras.filter((o) => o.vida && o.tipo === "Casa").length >= w.alvo
  )
    w.fim = "A aldeia foi reconstruída!";
  if (w.modo === 0) classificar(w, t, w.treino && t.dia >= t.dias);
  if (w.modo === 2 && todos.length >= Math.min(2, t.config.jogadores)) {
    w.marco = Math.floor(
      Math.min(...todos.map((p) => p.avanco + (p.apoio || 0))) / 100,
    );
    if (w.marco >= t.dias) w.fim = "Todos chegaram juntos!";
  }
  if (w.segredo && !w.fim) {
    const livre = todos.find(
      (a) => a.papel === "Independente" && a.avanco >= 300 && a.relato,
    );
    if (livre) w.fim = "Missão independente · " + livre.nome;
  }
  if ((w.modo === 4 || w.modo === 0) && w.segredo && !w.fim) {
    if (w.missoes >= w.alvo) w.fim = "Guardiões venceram";
    if (w.missoes <= -w.alvo) w.fim = "Infiltrado venceu";
  }
  for (const p of todos) {
    if (!p.sono) continue;
    if (!abrigo(w, p) || !online.has(p.id)) {
      delete p.sono;
      continue;
    }
    if (now >= p.sono.ate) {
      p.vitais.energia = p.vitais.resistencia = 100;
      p.vida = Math.min(p.heroi === "Calebe" ? 13 : 10, p.vida + 2);
      log(w, p.nome + " acordou com energia renovada.");
      delete p.sono;
    }
  }
  if (now - w.ultimo < 4000) return;
  w.ultimo = now;
  w.passo++;
  terra.atualizar(w, now, online);
  if (w.modo === 0)
    for (const p of todos) {
      if (!online.has(p.id)) continue;
      if (Math.max(p.vitais.fome, p.vitais.sede) < 95) {
        delete p.desgaste;
        continue;
      }
      if (now < (p.desgaste || 0)) continue;
      p.desgaste = now + 20000;
      const retorno = p.retorno || 0,
        navio = w.obras[p.barco - 1];
      // Fome e sede não são mitigadas por armadura.
      const escudo = p.escudo;
      p.escudo = 0;
      ferir(p, 1);
      p.escudo = escudo;
      if ((p.retorno || 0) !== retorno) {
        if (navio?.piloto === p.id) navio.piloto = 0;
        dominio.cancelar(w, p.id);
        log(w, p.nome + " sucumbiu à fome ou à sede e voltou ao acampamento.");
      }
    }
  economia.atualizar(w, now, online, ferir, log);
  const intervalo = Math.max(
    2,
    Math.round((t.config.evento || 12) * (1 - (0.5 * t.dia) / t.dias)),
  );
  if (w.passo % intervalo === 0) {
    const climas = ["Sol", "Chuva", "Neblina", "Tempestade"];
    w.clima = climas[(climas.indexOf(w.clima) + 1) % 4];
    w.agua =
      (w.clima === "Chuva" ? 0.13 : w.clima === "Tempestade" ? 0.29 : 0) +
      0.12 * (1 - t.dia / t.dias);
    log(
      w,
      w.clima === "Sol"
        ? "O céu abriu. As águas recuaram."
        : w.clima + " · condições de navegação alteradas.",
    );
  }
  if (w.fase !== t.fase) {
    w.fase = t.fase;
    if (t.fase) log(w, "A jornada avança · " + t.fase);
  }
  for (const r of w.recursos)
    if (r.volta && now >= r.volta) {
      r.golpes = 0;
      delete r.face;
      r.volta = 0;
    }
  for (const torre of w.obras)
    if (torre.vida && torre.tipo === "Torre") {
      const ameaca = w.bots.find(
        (b) => b.hostil && b.vida && dist(b, torre) < 9,
      );
      if (ameaca) ferir(ameaca, 1);
    }
  for (const bot of w.bots) {
    if (!bot.vida || bot.feira || bot.profissao) continue;
    if (w.ilhas && !bot.hostil && bot.cesta >= 3) {
      const deposito = w.obras.find((o) => o.tipo === "Armazém" && o.vida);
      if (deposito && dist(bot, deposito) < 3) {
        deposito.carga ??= {};
        deposito.carga.alimento = (deposito.carga.alimento || 0) + bot.cesta;
        bot.cesta = 0;
        bot.acao = "Entregando provisões";
        continue;
      }
      if (
        deposito &&
        terra.ilha(bot.x, bot.z) === terra.ilha(deposito.x, deposito.z)
      ) {
        const d = dist(bot, deposito);
        bot.x += (deposito.x - bot.x) / d;
        bot.z += (deposito.z - bot.z) / d;
        bot.acao = "Transportando";
        continue;
      }
    }
    bot.cesta ??= 0;
    if (!bot.hostil && bot.cesta && w.passo % 7 === 0) {
      bot.cesta--;
      bot.vida = Math.min(5, bot.vida + 1);
      bot.acao = "Comendo";
      continue;
    }
    if (
      !bot.hostil &&
      Math.abs(bot.x - 12) < 3 &&
      bot.z < 4 &&
      w.passo % 3 === 0
    ) {
      bot.cesta++;
      bot.acao = "Pescando";
      continue;
    }
    const perto = todos.find((p) => online.has(p.id) && dist(bot, p) < 4);
    const obra = w.obras.find(
      (o) =>
        o.vida &&
        !barco(o) &&
        (!bot.hostil || !t.config.offline || online.has(o.dono)),
    );
    const ameaca = w.bots.find((a) => a.hostil && a.vida && dist(a, bot) < 5);
    const canteiro =
      w.modo === 1 &&
      w.estoque > 1 &&
      w.obras.find((a) => a.etapa > 0 && a.etapa < a.total);
    let destino = bot.hostil
      ? perto || obra
      : ameaca || canteiro || w.recursos[(w.passo >> 3) % w.recursos.length];
    bot.acao = bot.hostil ? "Patrulhando" : "Coletando";
    if (!destino) continue;
    const muro = barreira(w, bot, destino);
    if (muro) {
      if (!bot.hostil || (t.config.offline && !online.has(muro.dono))) continue;
      destino = muro;
    }
    const d = dist(bot, destino);
    if (d > 2) {
      const passo = Math.min(d - 1.35, 1.5 + t.dia / t.dias);
      const x = bot.x + ((destino.x - bot.x) * passo) / d,
        z = bot.z + ((destino.z - bot.z) * passo) / d;
      if (passagem(w, bot, { x, z }, 0.22, now) < 1) continue;
      bot.navegando = agua(x, z);
      if (bot.navegando) bot.acao = "Navegando";
      bot.x = x;
      bot.z = z;
    } else if (bot.hostil) {
      bot.acao = "Atacando";
      ferir(destino, t.config.dificuldade === "Difícil" ? 2 : 1);
      if (destino.mochila) dominio.cancelar(w, destino.id);
      log(
        w,
        bot.nome +
          (destino.vida ? " atacou " : " destruiu ") +
          (destino.tipo || destino.nome),
      );
    } else if (ameaca) {
      bot.acao = "Defendendo";
      ferir(ameaca, 1);
    } else if (canteiro) {
      bot.acao = "Construindo";
      w.estoque--;
      if (++canteiro.etapa === canteiro.total) canteiro.vida = 10;
    } else if (w.estoque < 50 && !destino.volta) {
      w.estoque++;
      bot.cesta++;
      bot.acao = "Abastecendo";
    }
  }
}
function agir(w, p, t, b, now, online) {
  exigir(
    !w.fim && permitido(p, t),
    "Partida encerrada, tempo esgotado ou leitura insuficiente.",
  );
  exigir(b.seq === p.sequencia + 1, "Comando repetido. Atualize a sala.");
  if (b.indice !== undefined)
    exigir(
      Number.isSafeInteger(b.indice) && b.indice >= 0,
      "Aproxime-se de um alvo e mire nele.",
    );
  if (w.modo >= 3)
    exigir(
      ![
        "fabricar",
        "equipar",
        "coletar",
        "serrar",
        "afiar",
        "depositar",
        "retirar",
        "entregar",
        "trocar",
        "planta",
        "pintar",
        "construir",
        "reparar",
        "embarcar",
        "sair",
        "atacar",
      ].includes(b.tipo),
      "Ação exclusiva do mundo aberto.",
    );
  exigir(!p.sono || b.tipo === "acordar", "Acorde antes de agir.");
  const m = p.mochila,
    o = w.obras[b.indice],
    r = w.recursos[b.indice];
  if (
    [
      "embarcar",
      "atacar",
      "reparar",
      "desmontar",
      "construir",
      "assumir",
    ].includes(b.tipo)
  )
    exigir(!o?.teste || p.ilimitado, "Canoa reservada ao administrador.");
  const outro = Object.values(w.jogadores).find(
    (a) => a.id === b.alvo && a !== p,
  );
  const bot = w.bots.find((a) => a.id === b.alvo && a.vida);
  const alvo = outro || bot;
  const aliado = () =>
    exigir(outro && dist(p, outro) < 6, "Aproxime-se de um aliado.");
  const perto = () =>
    exigir(o && !o.desmontada && dist(p, o) < 5, "Aproxime-se da obra.");
  const ataque = (alcance, dano) => {
    exigir(
      alvo &&
        dist(p, alvo) <= alcance &&
        !barreira(w, p, alvo) &&
        passagem(w, p, alvo, 0.04, now, true) === 1 &&
        (bot?.hostil ||
          (bot && w.modo === 0) ||
          (outro &&
            w.modo === 0 &&
            online.has(outro.id) &&
            !(
              w.pactos?.some(([x, y]) => x === p.id && y === outro.id) &&
              w.pactos?.some(([x, y]) => y === p.id && x === outro.id)
            ))),
      "Alvo protegido ou distante.",
    );
    exigir(
      !bot?.feira &&
        (!bot?.senhor ||
          (bot.senhor !== p.id && !dominio.aliados(w, p.id, bot.senhor))),
      "NPC protegido.",
    );
    if (bot?.profissao) {
      const base = w.bandeiras[bot.base];
      exigir(
        base?.invasao?.id === p.id && base.invasao.ate > now,
        "Inicie a invasão primeiro.",
      );
      const trava = dominio.protecao(w, base, online, now, t);
      exigir(!trava, trava);
    }
    ferir(alvo, dano + (p.coragemDavi > now ? 1 : 0));
    if (outro) dominio.cancelar(w, outro.id);
    log(w, p.nome + " enfrentou " + alvo.nome);
    if (!alvo.vida && bot?.hostil) missao(w, p, 8, "Defesa da aldeia");
  };
  switch (b.tipo) {
    case "abrirCaixa":
    case "destacarReforco":
    case "estocar":
    case "buscarEstoque":
      dominio.suprir(w, p, b, now);
      break;
    case "portao":
      perto();
      exigir(
        w.modo === 0 &&
          o.tipo === "Portão" &&
          o.dono === p.id &&
          o.vida &&
          typeof b.aberto === "boolean",
        "Escolha seu portão.",
      );
      o.aberto = b.aberto;
      break;
    case "ofertarTerra":
    case "comprarTerra":
    case "retirarTerra":
      dominio.negociar(w, p, b, now, log);
      break;
    case "invadir":
    case "conquistar":
      dominio.iniciarTomada(w, p, t, now, online, log, gastar, b.tipo);
      break;
    case "dormir": {
      exigir(w.modo < 3 && noite(w, now), "Você pode dormir à noite.");
      exigir(
        !p.barco &&
          !p.nadando &&
          modulos.coberto(w, p, o) &&
          o.dono === p.id &&
          o.vida > 0 &&
          !o.desmontada &&
          dist(p, o) < 1,
        "Entre na sua casa pronta.",
      );
      p.sono = { casa: b.indice, ate: now + 8000 };
      break;
    }
    case "acordar":
      delete p.sono;
      break;
    case "fabricar": {
      exigir(
        typeof b.item === "string" && Object.hasOwn(receitas, b.item),
        "Receita desconhecida.",
      );
      const materiais = Object.entries(receitas[b.item]);
      exigir(
        materiais.every(([k, v]) => m[k] >= v),
        "Faltam materiais.",
      );
      for (const [k, v] of materiais) m[k] -= v;
      if (b.item === "vara") p.equipado = "vara";
      if (Object.hasOwn(terra.receitas, b.item)) m[b.item]++;
      else if (b.item === "escudo") p.escudo += 4;
      else if (b.item === "flechas") p.ferramentas.flechas += 5;
      else if (b.item === "corda") p.ferramentas.corda += 2;
      else {
        p.ferramentas[b.item] = 20;
        if (b.item === "machado") p.durabilidade = 20;
      }
      break;
    }
    case "equipar":
      if (b.item === "machado" && !p.durabilidade && m.machado > 0) {
        m.machado--;
        p.durabilidade = p.ferramentas.machado = 20;
      }
      exigir(
        (b.item === "vara" && m.vara) ||
          (["machado", "picareta"].includes(b.item) &&
            p.ferramentas[b.item] > 0),
        "Fabrique a ferramenta primeiro.",
      );
      p.equipado = b.item;
      break;
    case "coletar":
      exigir(r && !r.volta && dist(p, r) < 4, "Aproxime-se do recurso.");
      exigir(
        !barreira(w, p, r) && passagem(w, p, r, 0.04, now, true) === 1,
        "Há uma barreira entre você e o recurso.",
      );
      if (r.tipo === "tronco" && r.golpes < 3) {
        if (w.modo === 0) dominio.coleta(w, p, r, now, 0);
        exigir(p.equipado === "machado", "Equipe o machado.");
        exigir(p.durabilidade > 0, "Refaça a ferramenta com uma pedra.");
        p.ferramentas.machado = --p.durabilidade;
        r.face ??= Math.atan2(p.x - r.x, p.z - r.z);
        // O valor 3 continua indicando queda nas partidas anteriores.
        const danos = [0, 1, 2, 2.5, 3];
        r.golpes =
          danos[
            Math.min(
              4,
              danos.indexOf(r.golpes) + (p.heroi === "Sansão" ? 2 : 1),
            )
          ];
        break;
      }
      const k = r.bem || r.tipo;
      if (w.modo === 0) {
        exigir(!(p.coletando > now), "Aguarde o fim da coleta.");
        const n =
          r.tipo === "tronco"
            ? t.config.troncos || 3
            : p.heroi === "José"
              ? 2
              : 1;
        const bonus =
          ["minério", "pedra"].includes(r.tipo) &&
          p.equipado === "picareta" &&
          p.ferramentas.picareta > 0
            ? 2
            : 0;
        exigir(
          peso({ ...m, [k]: (m[k] || 0) + n + bonus }) <= p.maxKg,
          "Mochila cheia. Guarde materiais junto à sua bandeira.",
        );
        dominio.coleta(w, p, r, now, n + bonus);
        if (r.bem) {
          if (
            [
              "ferro",
              "granito",
              "prata",
              "ouro",
              "cristal",
              "cobre",
              "obsidiana",
            ].includes(k)
          ) {
            exigir(
              p.equipado === "picareta" && p.ferramentas.picareta > 0,
              "Equipe uma picareta para extrair " + k,
            );
            if (--p.ferramentas.picareta === 0) p.equipado = "machado";
          }
          p.coletando = now + Math.min(6000, 450 + 100 * bens[k][0]);
        }
        dominio.registrar(p, now, "Coleta · " + (n + bonus) + " " + k);
      }
      m[k] +=
        r.tipo === "tronco"
          ? t.config.troncos || 3
          : p.heroi === "José"
            ? 2
            : 1;
      if (
        ["minério", "pedra"].includes(r.tipo) &&
        p.equipado === "picareta" &&
        p.ferramentas.picareta > 0
      ) {
        m[k] += 2;
        if (--p.ferramentas.picareta === 0) p.equipado = "machado";
      }
      r.volta =
        now +
        (r.bem
          ? 60000 + bens[k][0] * 7000
          : Math.max(15000, 65000 - 1000 * t.dia));
      missao(w, p, 1, "Primeira colheita");
      break;
    case "serrar":
      exigir(m.tronco, "Faltam troncos.");
      m.tronco--;
      m.tábua += (t.config.tabuas || 3) + (p.heroi === "Neemias" ? 1 : 0);
      break;
    case "afiar":
      exigir(m.pedra, "Falta pedra.");
      m.pedra--;
      p.ferramentas.machado = p.durabilidade = 20;
      break;
    case "depositar":
      exigir(m.tábua, "Falta madeira.");
      m.tábua--;
      w.estoque++;
      break;
    case "retirar":
      exigir(w.estoque > 0, "Estoque vazio.");
      w.estoque--;
      m.tábua++;
      break;
    case "entregar":
      aliado();
      exigir(
        typeof b.item === "string" && Object.hasOwn(m, b.item) && m[b.item] > 0,
        "Recurso ausente.",
      );
      m[b.item]--;
      terra.preparar(outro);
      outro.mochila[b.item]++;
      if (p.heroi === "Saulo") {
        p.heroi = "Paulo";
        sortear(p);
        log(w, p.nome + " acolheu um viajante e tornou-se Paulo.");
      }
      missao(w, p, 2, "Mãos amigas");
      break;
    case "trocar":
      exigir(
        bot && !bot.hostil && dist(p, bot) < 5 && m.alimento,
        "Leve alimento até um viajante aliado.",
      );
      m.alimento--;
      m.tábua += 2;
      break;
    case "pintar": {
      perto();
      exigir(
        o.vida && o.dono === p.id && modulos.pintavel(o.tipo),
        "Pinte uma parede ou fachada sua já concluída.",
      );
      exigir(
        modulos.arteValida(b.cor, b.tracos),
        "Desenho inválido ou muito grande.",
      );
      o.pintura = { cor: b.cor, tracos: b.tracos.map((a) => a.slice()) };
      break;
    }
    case "planta": {
      exigir(
        typeof b.obra === "string" &&
          Object.hasOwn(obras, b.obra) &&
          Number.isFinite(b.x) &&
          Number.isFinite(b.z) &&
          (modulos.modular(b.obra)
            ? dist(p, b) <= 4.85 &&
              (!modulos.painel(b.obra) || dist(p, b) > 0.55)
            : dist(p, b) <= 4 && dist(p, b) > 1.5),
        "Local inválido.",
      );
      const bloqueio = modulos.restricao(w, p, b.obra, b, b.rumo);
      exigir(!bloqueio, bloqueio);
      exigir(
        !w.bandeiras?.some((f) => dist(f, b) < 2.1),
        "Deixe livre o acesso à bandeira.",
      );
      exigir(
        w.obras.every(
          (a) =>
            a.desmontada ||
            (a.teste && !p.ilimitado) ||
            !modulos.ocupado(a, b.obra, b),
        ) && w.recursos.every((a) => a.tipo !== "tronco" || dist(a, b) > 1.5),
        "Local ocupado.",
      );
      exigir(
        (barco({ tipo: b.obra }) || ["Ponte", "Píer"].includes(b.obra)) ===
          agua(b.x, b.z),
        "Barcos e pontes precisam de água. As demais obras precisam de terra.",
      );
      if (barco({ tipo: b.obra }))
        exigir(
          terra.cascoLivre(b.obra, b.x, b.z, b.rumo || 0),
          "O casco precisa de água em toda a volta. Afaste a planta da praia ou gire o barco.",
        );
      if (w.ilhas && !barco({ tipo: b.obra })) {
        const margem = defesa(b.obra)
          ? 0.4
          : modulos.modular(b.obra)
            ? 1.45
            : 1.2;
        exigir(
          Math.abs(b.x) > 2.97 + margem ||
            b.z < 6.7 - margem ||
            b.z > 9.65 + margem,
          "Deixe o pátio de acolhida livre.",
        );
        const rochas = penedos[terra.ilha(b.x, b.z)] || [];
        exigir(
          !rochas.some((r) => dist(r, b) < r.h * 0.87 + margem),
          "Há uma rocha na área da construção.",
        );
      }
      exigir(
        modulos.terrenoProprio(w, p, b.obra, b, b.rumo),
        "Conquiste o território antes de construir. A planta deve caber na sua área.",
      );
      exigir(
        !w.suprimentos?.some((a) => dist(a, b) < (b.obra === "Loja" ? 3.5 : 2)),
        "Mantenha livre o acesso ao baú de suprimentos.",
      );
      if (b.obra === "Loja") economia.espacoLoja(w, p, b);
      if (b.obra === "Tenda")
        exigir(
          w.modo === 0 && dominio.local(w, b)?.dono === p.id,
          "Monte sua tenda em um território seu.",
        );
      if (w.modo === 0 && Object.hasOwn(avancadas, b.obra))
        economia.consumir(m, avancadas[b.obra]);
      w.obras.push({
        x: b.x,
        z: b.z,
        tipo: b.obra,
        maxVida:
          {
            Cerca: 12,
            Muralha: 30,
            Portão: 20,
            Torre: 24,
            Fortaleza: 90,
            Barco: 18,
            Pesqueiro: 16,
            Veleiro: 25,
            Jangada: 8,
          }[b.obra] || 10,
        rumo: Number.isFinite(b.rumo) ? b.rumo : 0,
        solo:
          terra.margem(b.x, b.z) > -4 || terra.ilha(b.x, b.z) === 6
            ? "Areia"
            : terra.ilha(b.x, b.z) === 3
              ? "Rocha"
              : terra.margem(b.x, b.z) < -12
                ? "Pedra"
                : "Solo",
        dono: p.id,
        etapa: 0,
        total: obras[b.obra],
        vida: 0,
      });
      break;
    }
    case "construir":
      perto();
      if (
        w.modo === 0 &&
        w.ilhas &&
        !barco(o) &&
        !["Píer", "Ponte"].includes(o.tipo)
      )
        exigir(
          o.dono === p.id && modulos.terrenoProprio(w, p, o.tipo, o, o.rumo),
          "Você precisa ser dono da obra e do terreno.",
        );
      exigir(
        (m.tábua ||
          m.viga ||
          (barco(o) && m.remo) ||
          (o.tipo === "Veleiro" && o.etapa === 5 && m.tecido)) &&
          o.etapa < o.total,
        "Precisa de uma tábua e obra incompleta.",
      );
      if (o.tipo === "Teto") {
        const aviso = modulos.restricao(w, p, o.tipo, o, o.rumo);
        exigir(!aviso, aviso);
      }
      if (o.tipo === "Veleiro" && o.etapa === 5) {
        exigir(m.tecido, "Fabrique tecido para içar a vela.");
        m.tecido--;
      } else if (barco(o) && m.remo) m.remo--;
      else if (m.viga) m.viga--;
      else m.tábua--;
      o.etapa++;
      if (o.etapa === o.total) {
        o.vida = o.maxVida || 10;
        p.pontos += 2;
        missao(w, p, 4, "Construtor");
        log(w, p.nome + " terminou " + o.tipo);
      }
      break;
    case "desmontar":
      perto();
      exigir(
        w.modo < 3 &&
          o.dono === p.id &&
          !Object.values(w.jogadores).some((j) => j.barco === b.indice + 1) &&
          !Object.values(o.carga || {}).some(Boolean),
        "Esvazie sua construção antes de desmontar.",
      );
      m.tábua += Math.floor(o.etapa / 2);
      o.vida = 0;
      o.desmontada = true;
      o.etapa = 0;
      break;
    case "reparar":
      perto();
      exigir(
        m.tábua &&
          o.etapa === o.total &&
          o.vida < (o.maxVida || 10) &&
          o.dono === p.id &&
          !o.desmontada,
        "Faltam materiais ou a obra não precisa de reparo.",
      );
      m.tábua--;
      o.vida = Math.min(o.maxVida || 10, o.vida + 4);
      break;
    case "embarcar": {
      perto();
      exigir(!p.barco && barco(o) && o.vida, "Barco indisponível.");
      const tripulantes = Object.values(w.jogadores).filter(
        (a) => a.barco === b.indice + 1,
      );
      exigir(tripulantes.length < terra.frota[o.tipo][0], "Sem vagas.");
      if (!o.piloto || !online.has(o.piloto)) o.piloto = p.id;
      Object.assign(p, { nadando: false, barco: b.indice + 1, x: o.x, z: o.z });
      break;
    }
    case "assumir": {
      const n = w.obras[p.barco - 1];
      exigir(n && !online.has(n.piloto), "O piloto ainda está online.");
      n.piloto = p.id;
      break;
    }
    case "sair": {
      const n = w.obras[p.barco - 1];
      exigir(n, "Entre em uma embarcação.");
      let praia;
      for (let r = 0.4; r <= 3.8 && !praia; r += 0.4)
        for (let i = 0; i < 24; i++) {
          const x = n.x + r * Math.cos(i * 0.262),
            z = n.z + r * Math.sin(i * 0.262);
          if (
            !agua(x, z) &&
            passagem(
              w,
              { ...p, x, z, barco: 0 },
              { x: x + (n.x - x) * 0.025, z: z + (n.z - z) * 0.025 },
              0.24,
              now,
            ) === 1
          ) {
            praia = { x, z };
            break;
          }
        }
      exigir(praia, "Aproxime-se da praia.");
      Object.assign(p, praia, { barco: 0 });
      if (n.piloto === p.id)
        n.piloto =
          Object.values(w.jogadores).find(
            (a) => w.obras[a.barco - 1] === n && online.has(a.id),
          )?.id || 0;
      break;
    }
    case "atacar":
      exigir(
        typeof b.arma === "string" && Object.hasOwn(armas, b.arma),
        "Escolha a arma.",
      );
      if (b.arma === "machado")
        exigir(
          !alvo && o && p.equipado === "machado" && p.durabilidade > 0,
          "Equipe um machado em boas condições e mire na estrutura.",
        );
      if (b.arma === "arco") {
        exigir(p.ferramentas.flechas > 0, "Fabrique mais flechas.");
        p.ferramentas.flechas--;
      }
      if (b.arma === "rede") {
        exigir(p.ferramentas.corda > 0, "Fabrique corda.");
        p.ferramentas.corda--;
      }
      if (!alvo) {
        perto();
        exigir(
          w.modo === 0 &&
            o.vida &&
            !o.teste &&
            !barreira(w, p, o) &&
            passagem(w, p, o, 0.04, now, true) === 1 &&
            dist(p, o) <= armas[b.arma][0] &&
            o.dono !== p.id &&
            !dominio.aliados(w, p.id, o.dono) &&
            (t.config.offline === false || online.has(o.dono)),
          "Obra protegida.",
        );
        const zona = dominio.local(w, o);
        exigir(
          !(zona?.protecao > now && zona.dono === o.dono),
          "Proteção de conquista ativa.",
        );
        const dano = Math.max(
          1,
          armas[b.arma][1] +
            (o.solo === "Areia" ? 1 : 0) -
            (o.fundacao ? 1 : 0) -
            (w.jogadores[o.dono]?.muralhas > now ? 1 : 0),
        );
        if (!online.has(o.dono) && t.config.offline === false) {
          o.ataqueOffline ??= o.vida;
          exigir(
            o.vida - dano >= o.ataqueOffline * (1 - w.regras.danoOffline / 100),
            "Limite de danos offline.",
          );
        } else delete o.ataqueOffline;
        if (b.arma === "machado") p.ferramentas.machado = --p.durabilidade;
        ferir(o, dano);
        dominio.registrar(
          w.jogadores[o.dono],
          now,
          "Ataque a " + o.tipo + " · −" + dano,
        );
        log(
          w,
          p.nome +
            (o.vida ? " atacou " : " destruiu ") +
            o.tipo +
            " em " +
            (terra.ilhas[terra.ilha(o.x, o.z)]?.[0] || setor(o)),
        );
        break;
      }
      ataque(
        armas[b.arma][0],
        armas[b.arma][1] * (p.heroi === "Davi" && b.arma === "funda" ? 2 : 1),
      );
      break;
    case "abrir":
      exigir(p.pacotes, "Conclua uma meta ou missão.");
      p.pacotes--;
      sortear(p, 3);
      break;
    case "deck":
      exigir(w.modo === 3, "Deck exclusivo da arena.");
      exigir(p.cartas.includes(b.carta) && p.deck.length < 5, "Deck cheio.");
      p.deck.push(b.carta);
      p.cartas.splice(p.cartas.indexOf(b.carta), 1);
      break;
    case "usar": {
      exigir(p.cartas.includes(b.carta), "Carta indisponível.");
      const proprias = w.obras.filter(
        (a) => a.dono === p.id && a.etapa === a.total,
      );
      if (b.carta >= 13) {
        exigir(w.modo < 3, "Carta de exploração.");
        gastar(p);
      }
      switch (b.carta) {
        case 13:
          p.coragem = now + 120000;
          p.vitais.energia = Math.min(100, p.vitais.energia + 35);
          break;
        case 14:
          p.muralhas = now + 90000;
          break;
        case 15: {
          const casa = proprias.find((o) => o.tipo === "Casa" && !o.fundacao);
          exigir(casa, "Construa uma casa.");
          casa.solo = "Rocha";
          casa.fundacao = true;
          break;
        }
        case 16:
          exigir(!p.ampliada, "Mochila já ampliada.");
          p.ampliada = true;
          break;
        case 17:
          p.coragemDavi = now + 60000;
          break;
        case 18:
          for (const a of Object.values(w.jogadores))
            if (dominio.aliados(w, p.id, a.id) && dist(a, p) < 10)
              a.vitais.energia = 100;
          break;
        case 19: {
          const h = w.hortas.find((h) => h.dono === p.id);
          exigir(h, "Plante primeiro.");
          h.pronta = now;
          break;
        }
        case 20:
          p.vigilia = now + 90000;
          break;
        case 21: {
          const nav = proprias.find((o) => barco(o) && !o.reforcado);
          exigir(nav, "Construa um barco.");
          nav.reforcado = true;
          nav.maxVida = (nav.maxVida || 10) + 10;
          nav.vida += 10;
          break;
        }
        case 22:
          p.sabedoria = now + 120000;
          break;
        case 23:
          p.vitais.sede = 0;
          break;
        case 24:
          m.semente += 3;
          break;
        case 0:
          exigir(proprias.length, "Construa primeiro.");
          proprias[0].vida = proprias[0].maxVida || 10;
          break;
        case 1:
          p.escudo += 3;
          break;
        case 2:
          p.pista =
            Object.values(w.jogadores).find((a) => a.papel === "Infiltrado")
              ?.nome[0] || "Sem suspeitos";
          break;
        case 3:
          exigir(m.tábua, "Serre um tronco.");
          m.tábua += Math.min(3, m.tábua);
          break;
        case 4:
          ataque(14, 3);
          break;
        case 5:
          aliado();
          outro.vida = 10;
          break;
        case 6:
          sortear(p, 2);
          break;
        case 7:
          m.alimento += 3;
          break;
        case 8:
          p.travessia = now + 90000;
          break;
        case 9:
          w.estoque += 4;
          break;
        case 10:
          for (const a of w.obras)
            if (a.etapa === a.total && (w.modo !== 0 || a.dono === p.id))
              a.vida = a.maxVida || 10;
          break;
        case 11:
          p.escudo += 5;
          break;
        case 12:
          p.vida = 10;
          p.ferramentas.machado = p.durabilidade = 20;
          break;
      }
      p.cartas.splice(p.cartas.indexOf(b.carta), 1);
      break;
    }
    case "apoiar":
      exigir(
        w.modo === 2 &&
          outro &&
          p.avanco > outro.avanco &&
          (outro.apoio || 0) < 100 * t.dias * 0.2,
        "Apoio indisponível.",
      );
      gastar(p);
      outro.apoio = (outro.apoio || 0) + 10;
      break;
    case "missao":
    case "sabotar":
      exigir(
        (w.modo === 4 || w.modo === 0) && w.segredo && !w.reuniao,
        "Aguarde outro jogador ou o fim do conselho.",
      );
      exigir(
        b.tipo === "missao" || p.papel === "Infiltrado",
        "Apenas infiltrados.",
      );
      gastar(p);
      w.missoes += b.tipo === "missao" ? 1 : -1;
      log(w, "A cidade registrou uma alteração de suprimentos.");
      break;
    case "investigar":
      exigir(
        w.segredo && outro && !w.reuniao,
        "Selecione outro leitor fora do conselho.",
      );
      gastar(p);
      p.relato =
        outro.nome +
        (outro.papel === "Infiltrado"
          ? " foi visto próximo dos suprimentos."
          : " passou pela praça.");
      break;
    case "conselho":
      exigir(
        (w.modo === 4 || w.modo === 0) && w.segredo && !w.reuniao,
        "Conselho indisponível.",
      );
      gastar(p);
      w.reuniao = true;
      w.votos = {};
      break;
    case "votar": {
      exigir(w.reuniao && outro && !w.votos[p.id], "Voto inválido.");
      w.votos[p.id] = outro.id;
      const votos = Object.values(w.votos);
      if (
        votos.filter((v) => v === outro.id).length >
        Object.keys(w.jogadores).length / 2
      ) {
        outro.exilado = true;
        w.fim =
          outro.papel === "Infiltrado"
            ? "Guardiões venceram"
            : "Infiltrado venceu";
      } else if (votos.length === Object.keys(w.jogadores).length)
        w.reuniao = false;
      break;
    }
    case "duelo":
      exigir(
        w.modo === 3 &&
          alvo &&
          (bot || online.has(outro.id)) &&
          !w.duelos.some(
            (d) => !d.fim && d.ids.some((i) => i === p.id || i === alvo.id),
          ),
        "Duelo indisponível.",
      );
      gastar(p);
      w.duelos.push({
        prazo: now + 120000,
        ids: [p.id, alvo.id],
        vida: [6, 6],
        vez: 0,
        rodada: 0,
      });
      break;
    case "jogar": {
      const d = w.duelos.find((a) => !a.fim && a.ids[a.vez] === p.id);
      exigir(d && now <= d.prazo, "Aguarde seu turno.");
      d.prazo = now + 120000;
      const golpe = (c) => {
        const i = d.vez;
        d.vida[i] = Math.min(8, d.vida[i] + c[3]);
        d.vida[1 - i] -= Math.max(1, c[2]);
        d.vez = 1 - i;
        d.rodada++;
        if (d.vida[d.vez] <= 0 || d.rodada >= 18) {
          d.fim = true;
          const ganhador = w.jogadores[d.ids[d.vida[0] >= d.vida[1] ? 0 : 1]];
          if (ganhador) {
            ganhador.vitorias++;
            ganhador.pacotes++;
            if (ganhador.vitorias >= w.alvo)
              w.fim = ganhador.nome + " venceu a liga";
          }
        }
      };
      if (b.carta === -1) golpe(["", "", 1, 0]);
      else {
        exigir(p.deck.includes(b.carta), "Escolha uma carta do deck.");
        p.deck.splice(p.deck.indexOf(b.carta), 1);
        golpe(cartas[b.carta]);
      }
      if (!d.fim && typeof d.ids[1] === "string")
        golpe(cartas[randomInt(cartas.length)]);
      break;
    }
    case "desafiar": {
      exigir(
        t.config.desafios &&
          outro &&
          w.desafios.filter((d) => d.de === p.id && d.dia === p.dia).length < 3,
        "Limite ou destinatário inválido.",
      );
      const aposta = b.aposta === 1 ? 1 : 0;
      exigir(p.pontos >= aposta, "Sem pontos suficientes.");
      w.desafios.push({
        de: p.id,
        para: outro.id,
        dia: p.dia,
        estado: "pendente",
        ate: now + 86400000,
        aposta,
      });
      break;
    }
    case "aceitar":
    case "recusar":
    case "propor": {
      const d = w.desafios[b.indice];
      exigir(
        d && d.para === p.id && d.estado === "pendente" && now < d.ate,
        "Desafio expirado.",
      );
      if (b.tipo === "propor") {
        exigir(d.aposta, "Já é amistoso.");
        d.aposta = 0;
        [d.de, d.para] = [d.para, d.de];
      } else if (b.tipo === "recusar") d.estado = "recusado";
      else {
        const rival = w.jogadores[d.de];
        exigir(
          p.pontos >= d.aposta && rival.pontos >= d.aposta,
          "Pontos insuficientes.",
        );
        d.estado = "aceito";
        d.meta = p.avanco + 100;
        d.aceitoEm = now;
        p.pontos -= d.aposta;
        rival.pontos -= d.aposta;
      }
      break;
    }
    default:
      if (w.modo !== 0 || !economia.executar(w, p, b, now, online))
        terra.executar(w, p, b, now, online);
  }
  if (w.modo < 3 && (!w.treino || w.modo === 0)) {
    const dentro = (a) =>
      w.modo === 0
        ? peso(a.mochila) <= a.maxKg
        : Object.values(a.mochila).reduce((s, q) => s + q, 0) <= 160;
    exigir(
      dentro(p) ||
        [
          "estocar",
          "descartar",
          "guardar",
          "guardarLote",
          "anunciar",
          "entregar",
          "depositar",
          "feiraVender",
          "ampliar",
          "comer",
          "beber",
          "desequipar",
          "sair",
        ].includes(b.tipo),
      "Mochila cheia. Guarde materiais.",
    );
    if (b.tipo === "entregar")
      exigir(dentro(outro), "Mochila do aliado cheia.");
  }
  p.sequencia++;
}
function ancoradouro(w, centro, tipo, rumo) {
  for (let j = 0; j < 300; j++) {
    const t = j * 2.4,
      d = 0.38 * Math.sqrt(j),
      x = centro.x + Math.cos(t) * d,
      z = centro.z + Math.sin(t) * d;
    if (
      !agua(x, z) ||
      w.obras.some(
        (o) => o !== centro && !o.desmontada && dist(o, { x, z }) < 3,
      )
    )
      continue;
    for (const rot of [rumo, rumo + Math.PI / 2, rumo + 0.785, rumo - 0.785])
      if (terra.cascoLivre(tipo, x, z, rot)) return { x, z, rumo: rot };
  }
}
function prepararCanoas(w, p) {
  if (!p.ilimitado && w.obras[p.barco - 1]?.teste) {
    delete w.obras[p.barco - 1].piloto;
    Object.assign(p, { barco: 0, x: 0, z: 4 });
  }
  if (!w.ilhas) return;
  if (!w.cascosAjustados) {
    w.obras.forEach((o, i) => {
      if (
        !barco(o) ||
        o.desmontada ||
        terra.cascoLivre(o.tipo, o.x, o.z, o.rumo || 0)
      )
        return;
      const q = ancoradouro(w, o, o.tipo, o.rumo || 0);
      if (!q) return;
      Object.assign(o, q);
      for (const j of Object.values(w.jogadores))
        if (j.barco === i + 1) Object.assign(j, { x: o.x, z: o.z });
    });
    w.cascosAjustados = true;
  }
  if (!p.ilimitado) return;
  w.ilhas.forEach(([, x, z, r], i) => {
    if (w.obras.some((o) => o.teste && o.porto === i && o.vida)) return;
    const lado = i === 0 ? 1 : -1;
    const ponto = ancoradouro(
      w,
      { x: x + lado * (r + 2.6), z: z + 5 },
      "Canoa",
      0,
    );
    if (!ponto) return;
    w.obras.push({
      ...ponto,
      tipo: "Canoa",
      teste: true,
      porto: i,
      dono: 0,
      vida: 10,
      etapa: obras.Canoa,
      total: obras.Canoa,
      carga: {},
    });
  });
}
function visao(w, p, agora = Date.now()) {
  const { jogadores, votos, desafios, ...publico } = w;
  return {
    ...publico,
    ...(w.modo === 0
      ? {
          bandeiras: dominio.mercado(w),
          remessas: w.remessas?.filter((r) => r.dono === p.id),
          ofertas: w.ofertas?.map((o) => ({
            ...o,
            aberta: !!o.troca || !!economia.vendedor(w, o.tenda),
          })),
          obras: w.obras.map((o) =>
            o.dono === p.id || o.teste
              ? o
              : {
                  ...o,
                  carga: undefined,
                  solo: undefined,
                  maxVida: undefined,
                  ataqueOffline: undefined,
                  vida: o.vida ? 1 : 0,
                },
          ),
        }
      : {}),
    agora,
    noite: noite(w, agora),
    eu: p,
    jogadores: Object.values(jogadores).map(
      ({
        id,
        nome,
        vida,
        x,
        z,
        pontos,
        avanco,
        vitorias,
        barco,
        nadando,
        placar,
        nota,
        dominios,
        papel,
        apoio,
        visual,
      }) => ({
        visual,
        id,
        nome,
        vida,
        x,
        z,
        pontos,
        barco,
        nadando,
        placar,
        nota,
        dominios,
        avanco,
        vitorias,
        apoio,
        papel: w.fim ? papel : undefined,
      }),
    ),
    desafios: desafios
      .map((d, indice) => ({ ...d, indice }))
      .filter((d) => d.de === p.id || d.para === p.id),
  };
}
module.exports = {
  classificar,
  interromper: dominio.cancelar,
  prepararCanoas,
  receitas,
  povoar,
  entrar,
  atualizar,
  agir,
  mover,
  visao,
  permitido,
  herois,
  cartas,
  obras,
  armas,
  agua,
};
