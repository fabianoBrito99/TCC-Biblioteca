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
  ["Travessia", "Permite cruzar água por 90s", 2, 0],
  ["Unidade", "Adiciona 4 tábuas ao estoque", 1, 2],
  ["Reconstrução", "Restaura todas as obras aliadas", 0, 3],
  ["Fortaleza", "Concede 5 de escudo", 0, 4],
  ["Descanso", "Recupera vida e ferramentas", 0, 3],
];
const obras = {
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
  Barco: 3,
  Muralha: 2,
  Ponte: 3,
  Armazém: 4,
  Torre: 4,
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
const armas = { funda: [12, 1], arco: [18, 2], cajado: [3, 2], rede: [6, 1] };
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
  terra.preparar(p);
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
  return p.tempo < t.config.minutos * 60 && p.acoes > 0 && !p.exilado;
}
function mover(w, p, x, z, dt, now) {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(z) ||
    terra.margem(x, z) > 50 ||
    dist(p, { x, z }) > Math.min(1, dt) * 8 + 0.08
  )
    return false;
  if (
    agua(x, z) &&
    (terra.margem(x, z) > 3 || terra.margem(x, z) < 0) &&
    !p.barco &&
    p.heroi !== "Jonas" &&
    !(p.travessia > now) &&
    !w.obras.some(
      (o) => o.tipo === "Ponte" && o.vida && dist(o, { x, z }) < 2.6,
    )
  )
    return false;
  if (
    w.recursos.some(
      (r) => r.tipo === "tronco" && r.golpes < 3 && dist(r, { x, z }) < 0.68,
    )
  )
    return false;
  if (
    w.obras.some((o) => {
      if (!o.vida || ["Ponte", "Píer", "Torre"].includes(o.tipo) || barco(o))
        return false;
      const a = o.rumo || 0,
        u = (x - o.x) * Math.cos(a) - (z - o.z) * Math.sin(a),
        v = (x - o.x) * Math.sin(a) + (z - o.z) * Math.cos(a);
      if (
        [
          "Casa",
          "Abrigo",
          "Biblioteca",
          "Templo",
          "Mercado",
          "Armazém",
          "Posto",
        ].includes(o.tipo)
      )
        return (
          Math.abs(u) <= 1.29 &&
          Math.abs(v) <= 1.29 &&
          (Math.abs(u) > 1 || v < -1 || (v > 1 && Math.abs(u) > 0.49))
        );
      if (["Portão", "Cerca", "Muralha"].includes(o.tipo))
        return (
          Math.abs(v) < 0.35 &&
          Math.abs(u) < 1.3 &&
          (o.tipo !== "Portão" || Math.abs(u) > 0.48)
        );
      return dist(o, { x, z }) < 0.7;
    })
  )
    return false;
  const navio = w.obras[p.barco - 1];
  if (navio) {
    if (
      !navio.vida ||
      navio.ancora ||
      navio.piloto !== p.id ||
      !agua(x, z) ||
      w.obras.some((o) => o !== navio && barco(o) && dist(o, { x, z }) < 1.7)
    )
      return false;
    if (dist(p, { x, z }) > terra.frota[navio.tipo][2] * dt + 0.1) return false;
    if (dist(p, { x, z }) > 0.02) navio.rumo = Math.atan2(x - p.x, z - p.z);
    for (const a of Object.values(w.jogadores))
      if (a.barco === p.barco) Object.assign(a, { x, z });
  } else if (p.vitais) {
    p.vitais.resistencia = Math.max(
      0,
      p.vitais.resistencia - dist(p, { x, z }) * 0.08,
    );
  }
  p.x = x;
  p.z = z;
  if (p.barco) Object.assign(w.obras[p.barco - 1], { x, z });
  return true;
}
function ferir(v, n) {
  const absorvido = Math.min(v.escudo || 0, n);
  v.escudo = (v.escudo || 0) - absorvido;
  v.vida = Math.max(0, v.vida - n + absorvido);
  if (!v.vida && v.mochila) {
    v.x = 0;
    v.z = 4;
    v.vida = 8;
    v.barco = 0;
    v.pontos = Math.max(0, v.pontos - 1);
  }
}
function gastar(p) {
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
    log(w, p.nome + " · " + msg);
  }
}
function atualizar(w, t, now, online) {
  if (w.fim) return;
  const todos = Object.values(w.jogadores);
  if (w.modo === 0) {
    w.territorios = {};
    const influencia = {};
    for (const o of w.obras)
      if (o.vida && !barco(o)) {
        const local = terra.ilhas[terra.ilha(o.x, o.z)]?.[0] || setor(o);
        const forcas = (influencia[local] ??= {});
        forcas[o.dono] =
          (forcas[o.dono] || 0) + o.vida * (o.tipo === "Torre" ? 2 : 1);
      }
    for (const [local, forcas] of Object.entries(influencia)) {
      const ordem = Object.entries(forcas).sort((a, b) => b[1] - a[1]);
      w.territorios[local] =
        ordem[0][1] === ordem[1]?.[1]
          ? "Disputado"
          : w.jogadores[ordem[0][0]].nome;
    }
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
  if (w.modo === 0 && todos.some((p) => p.pontos >= w.alvo * 5))
    w.fim =
      "Território conquistado · " +
      todos.sort((a, b) => b.pontos - a.pontos)[0].nome;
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
  if (now - w.ultimo < 4000) return;
  w.ultimo = now;
  w.passo++;
  terra.atualizar(w, now, online);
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
    if (!bot.vida) continue;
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
    const destino = bot.hostil
      ? perto || obra
      : ameaca || canteiro || w.recursos[(w.passo >> 3) % w.recursos.length];
    bot.acao = bot.hostil ? "Patrulhando" : "Coletando";
    if (!destino) continue;
    const d = dist(bot, destino);
    if (d > 2) {
      const passo = Math.min(d, 1.5 + t.dia / t.dias);
      const x = bot.x + ((destino.x - bot.x) * passo) / d,
        z = bot.z + ((destino.z - bot.z) * passo) / d;
      bot.navegando = agua(x, z);
      if (bot.navegando) bot.acao = "Navegando";
      bot.x = x;
      bot.z = z;
    } else if (bot.hostil) {
      bot.acao = "Atacando";
      ferir(destino, t.config.dificuldade === "Difícil" ? 2 : 1);
      log(w, bot.nome + " atacou " + (destino.tipo || destino.nome));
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
        "construir",
        "reparar",
        "embarcar",
        "sair",
        "atacar",
      ].includes(b.tipo),
      "Ação exclusiva do mundo aberto.",
    );
  const m = p.mochila,
    o = w.obras[b.indice],
    r = w.recursos[b.indice];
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
        (bot?.hostil ||
          (outro &&
            w.modo === 0 &&
            online.has(outro.id) &&
            !(
              w.pactos?.some(([x, y]) => x === p.id && y === outro.id) &&
              w.pactos?.some(([x, y]) => y === p.id && x === outro.id)
            ))),
      "Alvo protegido ou distante.",
    );
    ferir(alvo, dano);
    log(w, p.nome + " enfrentou " + alvo.nome);
    if (!alvo.vida) missao(w, p, 8, "Defesa da aldeia");
  };
  switch (b.tipo) {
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
      exigir(
        ["machado", "picareta"].includes(b.item) && p.ferramentas[b.item] > 0,
        "Fabrique a ferramenta primeiro.",
      );
      p.equipado = b.item;
      break;
    case "coletar":
      exigir(r && !r.volta && dist(p, r) < 4, "Aproxime-se do recurso.");
      if (r.tipo === "tronco" && r.golpes < 3) {
        exigir(p.equipado === "machado", "Equipe o machado.");
        exigir(p.durabilidade > 0, "Refaça a ferramenta com uma pedra.");
        p.ferramentas.machado = --p.durabilidade;
        r.golpes = Math.min(3, r.golpes + (p.heroi === "Sansão" ? 2 : 1));
        break;
      }
      m[r.tipo] +=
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
        m[r.tipo] += 2;
        if (--p.ferramentas.picareta === 0) p.equipado = "machado";
      }
      r.volta = now + Math.max(15000, 65000 - 1000 * t.dia);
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
    case "planta": {
      exigir(
        Object.hasOwn(obras, b.obra) &&
          Number.isFinite(b.x) &&
          Number.isFinite(b.z) &&
          dist(p, b) <= 4 &&
          dist(p, b) > 1.5,
        "Local inválido.",
      );
      exigir(
        w.obras.every((a) => a.desmontada || dist(a, b) > 2.6) &&
          w.recursos.every((a) => a.tipo !== "tronco" || dist(a, b) > 1.5),
        "Local ocupado.",
      );
      exigir(
        (barco({ tipo: b.obra }) || ["Ponte", "Píer"].includes(b.obra)) ===
          agua(b.x, b.z),
        "Barcos e pontes precisam de água. As demais obras precisam de terra.",
      );
      gastar(p);
      w.obras.push({
        x: b.x,
        z: b.z,
        tipo: b.obra,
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
      exigir(
        (m.tábua ||
          m.viga ||
          (barco(o) && m.remo) ||
          (o.tipo === "Veleiro" && o.etapa === 5 && m.tecido)) &&
          o.etapa < o.total,
        "Precisa de uma tábua e obra incompleta.",
      );
      if (o.tipo === "Veleiro" && o.etapa === 5) {
        exigir(m.tecido, "Fabrique tecido para içar a vela.");
        m.tecido--;
      } else if (barco(o) && m.remo) m.remo--;
      else if (m.viga) m.viga--;
      else m.tábua--;
      o.etapa++;
      if (o.etapa === o.total) {
        o.vida = 10;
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
        m.tábua && o.etapa === o.total && o.vida < 10,
        "Faltam materiais ou a obra não precisa de reparo.",
      );
      m.tábua--;
      o.vida = Math.min(10, o.vida + 4);
      break;
    case "embarcar": {
      perto();
      exigir(!p.barco && barco(o) && o.vida, "Barco indisponível.");
      const tripulantes = Object.values(w.jogadores).filter(
        (a) => a.barco === b.indice + 1,
      );
      exigir(tripulantes.length < terra.frota[o.tipo][0], "Sem vagas.");
      if (!o.piloto || !online.has(o.piloto)) o.piloto = p.id;
      Object.assign(p, { barco: b.indice + 1, x: o.x, z: o.z });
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
          if (!agua(x, z)) {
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
            o.dono !== p.id &&
            (!t.config.offline || online.has(o.dono)),
          "Obra protegida.",
        );
        gastar(p);
        ferir(o, armas[b.arma][1] + (o.solo === "Areia" ? 1 : 0));
        log(w, p.nome + " atacou " + o.tipo + " em " + setor(o));
        break;
      }
      gastar(p);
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
      switch (b.carta) {
        case 0:
          exigir(proprias.length, "Construa primeiro.");
          proprias[0].vida = 10;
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
              a.vida = 10;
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
      terra.executar(w, p, b, now, online);
  }
  if (w.modo < 3 && !w.treino) {
    const peso = (a) => Object.values(a.mochila).reduce((s, q) => s + q, 0);
    exigir(
      peso(p) <= 160 ||
        ["descartar", "guardar", "entregar", "depositar"].includes(b.tipo),
      "Mochila cheia. Guarde materiais.",
    );
    if (b.tipo === "entregar")
      exigir(peso(outro) <= 160, "Mochila do aliado cheia.");
  }
  p.sequencia++;
}
function visao(w, p) {
  const { jogadores, votos, desafios, ...publico } = w;
  return {
    ...publico,
    agora: Date.now(),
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
