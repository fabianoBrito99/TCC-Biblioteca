const { exigir, inteiro, texto } = require("./regras");
const G = require("../../src/lib/travessia");
const unidades = ["páginas", "capítulos", "livros", "minutos", "horas"];
const dia = 86400000;
function configurar(b, dias, semente = 1) {
  const semanal = b.periodicidade === "semanal",
    ciclos = Math.ceil(dias / (semanal ? 7 : 1)),
    meta = inteiro(b.metaJ ?? 5);
  exigir(b.jogadores >= 2, "A jornada precisa de pelo menos duas pessoas.");
  const unidade = b.unidadeJ || "páginas";
  exigir(unidades.includes(unidade), "Unidade inválida.");
  const c = {
    nome: texto(b.nomeJ || "Não Deixe Ninguém Para Trás", 80),
    premio: texto(b.premioJ || "Ninguém Ficou Para Trás", 80),
    unidade,
    meta,
    dias,
    ciclos,
    semanal,
    total: inteiro(b.totalJ || meta * ciclos, 100000000),
    semente,
    minutos: inteiro(b.minutos, 1440),
    dificuldade: b.dificuldade,
    intensidade: inteiro(b.intensidade ?? 2, 3),
    recuperar: b.recuperar !== false,
    extra: inteiro(b.extraJ ?? 2, 100),
    janela: inteiro(b.janelaJ ?? 7, 3650),
    banco: inteiro(b.bancoJ ?? 3, 3650),
    limite: inteiro(b.limiteJ ?? 3, 1000),
    provisao: inteiro(b.provisaoJ ?? 1, 10),
    partilhar: b.partilhar === true,
  };
  exigir(
    c.total <= ciclos * meta * c.limite,
    "A meta total excede a capacidade dos ciclos.",
  );
  return c;
}
// Reconstrói o saldo de registros únicos por dia, sem acumular uma segunda vez na reconexão.
function saldo(c, dias, hoje) {
  const prazo = c.semanal ? 7 : 1;
  let total = 0,
    reserva = 0,
    ganhos = 0,
    usados = 0,
    atual = -1,
    regulares = 0;
  const faltas = [];
  for (let dia = 1; dia <= Math.min(hoje, c.dias); dia++) {
    const q = dias[dia] || 0;
    const ciclo = Math.floor((dia - 1) / prazo);
    if (atual !== ciclo) {
      if (c.recuperar)
        for (
          let k = Math.max(
            0,
            atual + (usados || atual < 0 ? 1 : 0),
            ciclo - c.janela,
          );
          k < ciclo;
          k++
        )
          faltas.push(k);
      usados = 0;
      atual = ciclo;
    }
    while (faltas.length && faltas[0] < ciclo - c.janela) faltas.shift();
    total += q;
    reserva += q;
    let n = Math.min(
      Math.floor(reserva / c.meta),
      c.limite - usados,
      c.ciclos - ganhos,
    );
    if (n > 0 && !usados) {
      n--;
      ganhos++;
      regulares++;
      usados++;
      reserva -= c.meta;
    }
    if (n && q && c.recuperar) {
      n = Math.min(n, c.extra, faltas.length);
      faltas.splice(0, n);
      ganhos += n;
      usados += n;
      reserva -= n * c.meta;
    }
    reserva =
      Math.min(Math.floor(reserva / c.meta), c.banco) * c.meta +
      (reserva % c.meta);
  }
  return {
    total,
    ganhos,
    regulares,
    fracao: reserva % c.meta,
    guardados: Math.floor(reserva / c.meta),
  };
}
function novo(c, n) {
  const mapa = G.plano(c, n);
  return {
    modo: 2,
    jornada: c,
    mapa,
    vagas: n,
    jogadores: {},
    retirados: [],
    pontes: mapa.cotas.map((total) => ({
      total,
      feitas: 0,
      liberada: false,
      autores: {},
    })),
    trilhas: {},
    golpes: {},
    postos: {},
    eventos: [],
    placas: [],
    fim: "",
    desafios: [],
    clima: "Sol",
    ultimo: 0,
  };
}
const ativos = (w) => Object.values(w.jogadores).filter((p) => !p.saiu);
const pos = (w, p) => G.trecho(w.mapa, p.z);
const camp = (w, p, i = pos(w, p)) =>
  (w.postos[G.lote(w.mapa, i, p.rota)] ??= { bau: {}, historico: [] });
function contar(m, k, q = 1) {
  m[k] = (m[k] || 0) + q;
}
function tirar(m, k) {
  exigir(m[k] > 0, "Falta " + k + ".");
  m[k]--;
}
function log(w, p, s) {
  w.eventos.unshift(p.nome + " · " + s);
  w.eventos.length = Math.min(20, w.eventos.length);
}
function revelar(w, p) {
  const i = pos(w, p),
    u = Math.round(p.x / 3),
    v = Math.round(p.z / 3);
  for (let x = u - 2; x <= u + 2; x++)
    for (let z = v - 2; z <= v + 2; z++)
      if (Math.hypot(x - u, z - v) <= 2.3) p.vistos[x + "/" + z] = 1;
  if (i === w.mapa.etapas || G.dist(p, G.marco(w.mapa, i)) <= 2.8) {
    if (i > p.etapa && p.chegou[i - 1]) p.etapa = i;
  }
}
// Uma pilha pertence ao chão da rota, mesmo se o jogador sair.
function empilhar(w, p, item, n = 1) {
  const pilhas = (w.pilhas ??= []);
  const perto = pilhas.find(
    (a) => a.rota === p.rota && a.item === item && G.dist(p, a) < 0.85,
  );
  if (perto) perto.n += n;
  else {
    w.serial = (w.serial || 0) + 1;
    pilhas.push({ id: w.serial, rota: p.rota, x: p.x, z: p.z, item, n });
  }
}
function migrar(w) {
  if (w.pilhas) return;
  w.pilhas = [];
  for (const a of Object.values(w.jogadores))
    for (const k of ["tronco", "tábua"]) {
      if (a.mochila[k]) empilhar(w, a, k, a.mochila[k]);
      delete a.mochila[k];
    }
  for (const [j, c] of Object.entries(w.postos))
    for (const k of ["tronco", "tábua"]) {
      if (c.bau[k])
        empilhar(
          w,
          {
            ...G.ponto(w.mapa, Math.floor(j / w.mapa.rotas), "bau"),
            rota: j % w.mapa.rotas,
          },
          k,
          c.bau[k],
        );
      delete c.bau[k];
    }
}
function entrar(w, id, nome, d, dados) {
  migrar(w);
  let p = w.jogadores[id];
  if (!p) {
    exigir(
      !w.fim && ativos(w).length < w.vagas,
      "Todas as vagas da expedição estão ocupadas.",
    );
    const n = Object.keys(w.jogadores).length;
    p = w.jogadores[id] = {
      id,
      nome,
      ...G.inicio(w.mapa, n),
      etapa: 0,
      chegou: {},
      vistos: {},
      vida: 100,
      fome: 0,
      sede: 0,
      energia: 100,
      tempo: 0,
      sequencia: 0,
      usos: 0,
      total: 0,
      ganhos: 0,
      fracao: 0,
      regulares: 0,
      guardados: 0,
      bonus: 0,
      mochila: { fruta: 2, água: 2 },
      ferramenta: "Facão",
      trilhas: 0,
      coletas: 0,
      instaladas: 0,
      partilhas: 0,
      ajudas: [],
      passos: 0,
      registro: 0,
      acao: "",
      diario: {},
      cartas: [],
      gastas: 0,
      pacotes: 0,
      missoes: 0,
    };
    const q = G.celula(w.mapa, p.rota, p.x, p.z);
    if (q) w.trilhas[q.id] = "início";
    revelar(w, p);
  }
  exigir(!p.saiu, "Saída formal registrada.");
  if (p.dia !== d) {
    p.dia = d;
    p.tempo = 0;
  }
  if (dados && !w.fim) {
    const s = saldo(w.jornada, dados, d);
    const nova = Math.max(0, s.ganhos - p.ganhos) * w.jornada.provisao;
    contar(p.mochila, "fruta", nova);
    contar(p.mochila, "água", nova);
    Object.assign(p, s);
    p.diario = dados;
  }
  return p;
}
const disponivel = (p) => Math.max(0, p.ganhos + p.bonus - p.usos);
function segundos(w, p) {
  const c = w.jornada;
  const ciclo = Math.floor((p.dia - 1) / (c.semanal ? 7 : 1));
  const l = Object.entries(p.diario).some(
    ([d, q]) => q && Math.floor((d - 1) / (c.semanal ? 7 : 1)) === ciclo,
  );
  return Math.max(
    0,
    (l || p.bonus || p.ganhos >= c.ciclos
      ? c.minutos
      : Math.min(5, c.minutos)) *
      60 -
      p.tempo,
  );
}
function mover(w, p, x, z, dt) {
  if (
    w.fim ||
    p.saiu ||
    !segundos(w, p) ||
    !Number.isFinite(x) ||
    !Number.isFinite(z)
  )
    return false;
  const d = G.dist(p, { x, z });
  if (
    d > Math.min(1, dt) * (p.carga ? 1.9 : p.energia < 10 ? 2.5 : 5.6) + 0.08 ||
    !G.caminho(w, p, x, z)
  )
    return false;
  const i = G.trecho(w.mapa, z);
  if (i > p.etapa + 1 || (i > p.etapa && !p.chegou[i - 1])) return false;
  p.x = x;
  p.z = z;
  p.etapa = Math.max(p.etapa, i);
  p.passos += d;
  p.energia = Math.max(0, p.energia - d * 0.25);
  revelar(w, p);
  return true;
}
function avaliar(w) {
  if (w.fim) return;
  const grupo = ativos(w),
    m = w.mapa;
  if (grupo.length !== w.vagas || grupo.length < 2) return;
  for (let i = 0; i < m.etapas; i++) {
    const pontes = w.pontes.slice(i * m.rotas, (i + 1) * m.rotas);
    if (
      !grupo.every((p) => p.chegou[i]) ||
      !pontes.every((o) => o.feitas === o.total)
    )
      return;
    pontes.forEach((o) => (o.liberada = true));
  }
  if (
    !grupo.every(
      (p) =>
        p.chegou[m.etapas] &&
        p.total >= w.jornada.total &&
        p.ganhos > 0 &&
        (p.trilhas || p.instaladas || p.usos || p.partilhas || p.ajudas.length),
    )
  )
    return;
  w.fim = "Ninguém ficou para trás";
  w.cerimonia = {
    nome: w.jornada.nome,
    premio: w.jornada.premio,
    unidade: w.jornada.unidade,
    quando: Date.now(),
    pontes: w.pontes.length,
    nomes: [...G.nomes.slice(0, m.etapas), G.nomes[5]],
    grupo: grupo.map((p) => ({
      id: p.id,
      nome: p.nome,
      visual: p.visual,
      total: p.total,
      trilhas: p.trilhas,
      instaladas: p.instaladas,
      partilhas: p.partilhas,
      ajudas: p.ajudas.length,
      metros: Math.round(p.passos),
      titulos: [
        w.jornada.premio,
        "Juntos Até o Fim",
        p.ajudas.length && "Bom Samaritano",
        p.instaladas && "Construtor de Pontes",
        p.trilhas && "Aquele que Abre Caminhos",
        p.partilhas && "Mãos que Servem",
        p.regulares === w.jornada.ciclos && "Perseverança",
      ].filter(Boolean),
    })),
  };
}
function atualizar(w, t, now, online) {
  if (!w.fim && now - w.ultimo >= 4000) {
    w.ultimo = now;
    const tempestade = Math.floor(now / 60000) % 7;
    w.clima =
      w.simClima ||
      (tempestade === 1 ? "Chuva" : tempestade === 2 ? "Tempestade" : "Sol");
    for (const p of ativos(w)) {
      if (!online.has(p.id) || !segundos(w, p)) continue;
      p.fome = Math.min(100, p.fome + 0.5);
      p.sede = Math.min(100, p.sede + 0.72);
      if (Math.max(p.fome, p.sede) >= 95) p.vida = Math.max(10, p.vida - 2);
      if (p.energia < 10) p.energia += 1;
    }
  }
  avaliar(w);
}
function agir(w, p, b, now) {
  exigir(!w.fim && !p.saiu && segundos(w, p) > 0, "Tempo diário encerrado.");
  exigir(b.seq === p.sequencia + 1, "Ação repetida.");
  const m = w.mapa,
    i = pos(w, p),
    j = G.lote(m, i, p.rota),
    o = w.pontes[j],
    c = camp(w, p),
    bag = p.mochila;
  const perto = (k, d = 4) => G.dist(p, G.ponto(m, i, k)) < d;
  const item = b.item;
  const alvo = w.jogadores[b.alvo];
  const frente = G.dist(p, G.marco(w.mapa, i)) <= 2.5;
  const ferramenta = (tipo) =>
    exigir(p.ferramenta === tipo, "Equipe " + tipo + ".");
  const preciso = (k) => exigir(perto(k), "Aproxime-se de " + k + ".");
  const golpe = (k, n) => {
    const a = (w.golpes[k] || 0) + 1;
    if (a < n) {
      w.golpes[k] = a;
      return false;
    }
    delete w.golpes[k];
    return true;
  };
  if (p.carga)
    exigir(
      ["soltar", "aviso", "reunir", "comer", "beber", "descansar"].includes(
        b.tipo,
      ),
      "Deixe a carga no chão primeiro.",
    );
  const retirar = (tipo, local) => {
    const pilha = w.pilhas.find(
      (a) =>
        a.id === b.pilha &&
        a.rota === p.rota &&
        G.dist(a, p) <= 2.6 &&
        (!tipo || a.item === tipo) &&
        (!local || G.dist(a, local) <= 2.5),
    );
    exigir(pilha, "Aproxime-se da pilha disponível.");
    if (!--pilha.n) w.pilhas.splice(w.pilhas.indexOf(pilha), 1);
    return pilha.item;
  };
  switch (b.tipo) {
    case "pegar":
      p.carga = retirar();
      break;
    case "soltar":
      exigir(p.carga, "Sem carga.");
      empilhar(w, p, p.carga);
      p.carga = null;
      break;
    case "equipar":
      exigir(
        G.ferramentas.includes(item) &&
          (["Facão", "Foice"].includes(item) ||
            p.trilhas ||
            p.chegou[0] ||
            p.etapa ||
            p.emprestada === item),
        "Abra sua primeira trilha para obter o kit de trabalho.",
      );
      p.ferramenta = item;
      break;
    case "cortar": {
      exigir(Number.isFinite(b.yaw), "Mire na vegetação.");
      const q = G.alvo(w, p, b.yaw);
      exigir(q && q.id === b.id, "Aproxime-se e mire no próximo trecho.");
      const tipo =
        p.trilhas || p.etapa
          ? q.ferramenta
          : q.tipo === "Capim"
            ? "Foice"
            : "Facão";
      ferramenta(tipo);
      if (golpe(q.id, q.total)) {
        w.trilhas[q.id] = p.id;
        p.trilhas++;
        p.coletas++;
        contar(bag, "lenha");
        if (p.trilhas % 2) contar(bag, "fruta");
        log(
          w,
          p,
          p.trilhas === 1
            ? "abriu a primeira trilha e recebeu o kit de trabalho"
            : "removeu " + q.tipo,
        );
        for (const a of ativos(w))
          if (
            a.id !== p.id &&
            a.rota === p.rota &&
            a.pedido &&
            G.dist(a, q) < 7 &&
            !p.ajudas.includes(a.id)
          )
            p.ajudas.push(a.id);
      }
      break;
    }
    case "madeira":
      exigir(
        o && perto("bosque") && p.energia >= 4,
        "Vá à madeira junto à clareira ou descanse.",
      );
      ferramenta("Machado");
      exigir(
        disponivel(p) > 0,
        "Complete a meta de leitura para obter um crédito.",
      );
      exigir(
        o.feitas < o.total ||
          w.pontes.some(
            (a, k) => Math.floor(k / m.rotas) === i && a.feitas < a.total,
          ),
        "Esta etapa já está construída.",
      );
      if (golpe("madeira" + j, 3)) {
        p.usos++;
        empilhar(w, p, "tronco");
        p.coletas++;
        log(w, p, "separou madeira estrutural");
      }
      break;
    case "serrar":
      preciso("bancada");
      ferramenta("Serrote");
      exigir(o && perto("bancada", 2.5));
      retirar("tronco", G.ponto(m, i, "bancada"));
      empilhar(w, p, "tábua");
      break;
    case "instalar": {
      ferramenta("Martelo");
      const k = Number.isInteger(b.ponte) ? b.ponte : j,
        a = w.pontes[k];
      exigir(
        o && frente && a && Math.floor(k / m.rotas) === i && k === j,
        "Vá ao início da ponte.",
      );
      exigir(
        a.feitas < a.total && a.feitas === b.encaixe,
        "Encaixe já preenchido.",
      );
      retirar("tábua", G.marco(m, i));
      a.feitas = Math.min(a.total, a.feitas + (w.mutirao || 1));
      p.instaladas++;
      contar(a.autores, p.id);
      log(
        w,
        p,
        "encaixou " +
          G.trabalhos[(a.feitas - 1) % 7] +
          " · " +
          a.feitas +
          "/" +
          a.total,
      );
      break;
    }
    case "reunir": {
      exigir(
        G.dist(p, G.destino(m, i)) < 3 &&
          i <= p.etapa &&
          !p.chegou[i] &&
          (!i || p.chegou[i - 1]),
        "Chegue ao ponto de encontro atual.",
      );
      if (i === m.etapas)
        exigir(
          p.ganhos &&
            p.total >= w.jornada.total &&
            (p.trilhas ||
              p.instaladas ||
              p.usos ||
              p.partilhas ||
              p.ajudas.length),
          "Conclua sua leitura e contribua na trilha ou na ponte.",
        );
      p.chegou[i] = now;
      p.pedido = false;
      log(w, p, "chegou a " + G.nomes[i === m.etapas ? 5 : i]);
      for (const a of ativos(w))
        if (
          a.id !== p.id &&
          a.rota === p.rota &&
          G.dist(a, p) < 5 &&
          !a.ajudas.includes(p.id)
        )
          a.ajudas.push(p.id);
      break;
    }
    case "construir":
      exigir(
        ["fogo", "abrigo", "bau"].includes(item) &&
          !c[item === "bau" ? "bauPronto" : item] &&
          perto(item),
        "Escolha um apoio próximo ainda não construído.",
      );
      tirar(bag, "lenha");
      c[item === "bau" ? "bauPronto" : item] = true;
      log(w, p, "construiu " + item);
      break;
    case "guardar":
    case "retirar": {
      exigir(
        c.bauPronto && G.materiais.includes(item),
        "Construa o baú primeiro.",
      );
      preciso("bau");
      const deposito = b.tipo === "guardar";
      tirar(deposito ? bag : c.bau, item);
      contar(deposito ? c.bau : bag, item);
      if (deposito) p.partilhas++;
      c.historico.unshift(p.nome + " · " + b.tipo + " " + item);
      c.historico.length = Math.min(32, c.historico.length);
      break;
    }
    case "ajudar": {
      exigir(
        alvo &&
          alvo !== p &&
          !alvo.saiu &&
          visivel(w, p, alvo) &&
          G.dist(p, G.projetar(m, p, alvo)) < 4,
        "Chegue perto do companheiro.",
      );
      if (G.materiais.includes(item)) {
        tirar(bag, item);
        contar(alvo.mochila, item);
      } else {
        exigir(G.ferramentas.includes(item) && item === p.ferramenta);
        alvo.emprestada = item;
      }
      if (!p.ajudas.includes(alvo.id)) p.ajudas.push(alvo.id);
      p.partilhas++;
      log(w, p, "compartilhou " + item + " com " + alvo.nome);
      break;
    }
    case "coordenadas":
      log(
        w,
        p,
        "Estou em " +
          Math.round(p.x) +
          " / " +
          Math.round(-p.z) +
          " · rota " +
          (p.rota + 1),
      );
      break;
    case "aviso":
      exigir(
        [
          "Preciso de ajuda",
          "Estou a caminho",
          "Obstáculo à frente",
          "Vamos juntos",
          "Trilha aberta",
        ].includes(item),
      );
      p.pedido = item === "Preciso de ajuda";
      log(w, p, item);
      w.placas.unshift({ x: p.x, z: p.z, rota: p.rota, nome: p.nome, item });
      w.placas.length = Math.min(40, w.placas.length);
      break;
    case "pescar":
    case "encher": {
      const t = G.relevo(m, p.x, p.z);
      exigir(t.riacho || t.borda <= 4, "Aproxime-se da água.");
      exigir((p.proxima || 0) <= now, "Aguarde alguns segundos.");
      if (b.tipo === "pescar") ferramenta("Vara");
      contar(bag, b.tipo === "pescar" ? "peixe" : "água");
      p.proxima = now + 4000;
      break;
    }
    case "cozinhar":
      exigir(c.fogo && perto("fogo"), "Aproxime-se da fogueira.");
      tirar(bag, "peixe");
      contar(bag, "refeição");
      break;
    case "comer":
      exigir(["fruta", "refeição"].includes(item));
      tirar(bag, item);
      p.fome = Math.max(0, p.fome - (item === "fruta" ? 30 : 65));
      p.vida = Math.min(100, p.vida + 15);
      break;
    case "beber":
      tirar(bag, "água");
      p.sede = Math.max(0, p.sede - 50);
      break;
    case "descansar":
      p.energia = Math.min(
        100,
        p.energia + (c.abrigo && perto("abrigo") ? 90 : 25),
      );
      break;
    default:
      exigir(false, "Ação indisponível nesta jornada.");
  }
  p.sequencia++;
  p.acao = b.tipo;
  p.hora = now;
  avaliar(w);
}

function visivel(w, p, a) {
  const q = G.projetar(w.mapa, p, a);
  return !!q && !a.saiu && G.dist(p, q) < 12;
}
function visao(w, p, agora = Date.now()) {
  const grupo = ativos(w),
    m = w.mapa;
  const vistos = { ...p.vistos };
  if (w.jornada.partilhar)
    for (const a of grupo)
      if (p.rota === a.rota) Object.assign(vistos, a.vistos);
  const visto = (x, z) => vistos[Math.round(x / 3) + "/" + Math.round(z / 3)];
  const filtrar = (a) =>
    Object.fromEntries(
      Object.entries(a).filter(([id]) => {
        const [r, i, u, v] = id.split("/").map(Number);
        return p.rota === r && visto(u * 3, v * 3 - i * G.passo(m));
      }),
    );
  const j = G.lote(m, pos(w, p), p.rota);
  return {
    modo: 2,
    jornada: w.jornada,
    mapa: m,
    treino: w.treino,
    agora,
    clima: w.clima,
    eu: { ...p, vistos, creditos: disponivel(p), restante: segundos(w, p) },
    jogadores: grupo.map((a) => ({
      id: a.id,
      nome: a.nome,
      etapa: a.etapa,
      chegou: a.chegou,
      pedido: a.pedido,
      total: a.total,
      usos: a.usos,
      trilhas: a.trilhas,
      instaladas: a.instaladas,
      partilhas: a.partilhas,
      ajudas: a.ajudas.length,
      rota: a.rota,
      ...(visivel(w, p, a)
        ? {
            ...G.projetar(m, p, a),
            visual: a.visual,
            acao: a.acao,
            hora: a.hora,
            ferramenta: a.ferramenta,
            carga: a.carga,
          }
        : a.pedido && a.rota === p.rota
          ? {
              direcao: Math.round(
                (Math.atan2(a.x - p.x, p.z - a.z) * 4) / Math.PI,
              ),
            }
          : {}),
    })),
    pontes: w.pontes,
    pilhas: (w.pilhas || []).filter(
      (a) => a.rota === p.rota && G.dist(a, p) < 18 && visto(a.x, a.z),
    ),
    posto: w.postos[j],
    madeira: w.golpes["madeira" + j] || 0,
    trilhas: filtrar(w.trilhas),
    golpes: filtrar(w.golpes),
    eventos: w.eventos,
    placas: w.placas.filter((a) => a.rota === p.rota && visto(a.x, a.z)),
    vagas: w.vagas,
    fim: w.fim,
    cerimonia: w.cerimonia,
  };
}
function desistir(w, id, autor, motivo) {
  exigir(
    !w.fim && w.vagas > 2,
    "Uma jornada exige pelo menos dois participantes.",
  );
  const p = w.jogadores[id];
  exigir(
    p ? !p.saiu : id === 0 && ativos(w).length < w.vagas,
    "Vaga indisponível.",
  );
  w.retirados.push({
    id,
    autor,
    motivo: texto(motivo, 150),
    quando: Date.now(),
  });
  if (p) {
    if (p.carga) {
      empilhar(w, p, p.carga);
      p.carga = null;
    }
    p.saiu = true;
    const c = camp(w, p, Math.min(w.mapa.etapas - 1, pos(w, p)));
    c.bauPronto = true;
    for (const [k, n] of Object.entries(p.mochila)) contar(c.bau, k, n);
    p.mochila = {};
  }
  w.vagas--;
  // O traçado permanece fixo. Quando faltam braços, o mutirão cobre vários encaixes por peça.
  const faltam = w.pontes.reduce((s, o) => s + o.total - o.feitas, 0);
  const capacidade =
    w.vagas * w.jornada.ciclos - ativos(w).reduce((s, a) => s + a.usos, 0);
  w.mutirao = Math.max(1, Math.ceil(faltam / Math.max(1, capacidade)));
  log(w, p || { nome: "Vaga" }, "saída formal autorizada");
  avaliar(w);
}
module.exports = {
  configurar,
  revelar,
  novo,
  entrar,
  saldo,
  agir,
  mover,
  atualizar,
  visao,
  visivel,
  segundos,
  desistir,
};
