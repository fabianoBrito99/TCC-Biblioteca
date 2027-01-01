const jogo = require("./mundo");
const { modos, fase, exigir } = require("./regras");
const { normalizarNivel } = require("../controllers/comunidade.controllers");

// Deliberately separate from the persistent rooms. Only membership and configuration are read.
module.exports = async function laboratorio(socket, pool, id, usuario, modo) {
  const livre = modo === "livre";
  if (livre) modo = modos[0];
  const ler = async () => {
    const [[row]] = await pool.execute(
      `SELECT a.visual,u.tipo_usuario,m.nivel_acesso,t.config,CAST(inicio AS CHAR) inicio,CAST(fim AS CHAR) fim
    FROM temporada t JOIN comunidade_usuario m ON m.fk_id_comunidade=t.comunidade JOIN usuario u ON u.id_usuario=m.fk_id_usuario LEFT JOIN avatar_usuario a ON a.usuario=m.fk_id_usuario
    WHERE t.id=? AND m.fk_id_usuario=? AND m.status='aceito'`,
      [id, usuario],
    );
    exigir(
      row &&
        (livre ||
          ["admin", "auxiliar"].includes(normalizarNivel(row.nivel_acesso))) &&
        socket.data.exp * 1000 > Date.now(),
      "Acesso restrito à gestão.",
    );
    return row;
  };
  const row = await ler();
  if (!socket.connected) return;
  const config =
    typeof row.config === "string" ? JSON.parse(row.config) : row.config;
  exigir(modos.includes(modo), "Modo inválido.");
  const t = {
    ...row,
    config: {
      ...config,
      modo,
      jogadores: Math.max(2, config.jogadores),
      desafios: true,
    },
  };
  Object.assign(t, fase(t, t.inicio));
  if (modo === modos[2])
    return require("./ensaioJornada")(socket, pool, id, usuario, row, ler, t);
  const online = new Set([usuario, -1]);
  let w,
    agora,
    dia,
    anterior = Date.now();
  const data = () =>
    new Date(Date.parse(t.inicio) + (dia - 1) * 86400000)
      .toISOString()
      .slice(0, 10);
  function carregar() {
    online.add(-1);
    dia = 1;
    agora = Date.now();
    Object.assign(t, fase(t, t.inicio));

    w = jogo.povoar(t);
    w.treino = true;
    for (const uid of online) {
      const p = jogo.entrar(
        w,
        uid,
        uid === usuario
          ? livre
            ? "Aprendiz"
            : "Gestor"
          : "Parceiro de treino",
        t,
        { acoes: config.limite, avanco: 0, conclusoes: 0 },
        data(),
      );
      p.ilimitado = uid === usuario && require("./acesso")(row);
      jogo.prepararCanoas(w, p);
      if (uid === usuario)
        p.visual =
          typeof row.visual === "string" ? JSON.parse(row.visual) : row.visual;
      p.cartas = jogo.cartas.map((_, i) => i);
      if (uid === -1) p.x = -1.35;
      p.pontos = 3;
      if (livre) {
        p.mochila.fibra = 4;
        p.mochila.tábua = 8;
      }
    }
    socket.emit("corrigir", { x: 0, z: 4 });
  }
  let retorno = 0;
  function enviar() {
    jogo.atualizar(w, t, agora, online);
    const jogador = w.jogadores[usuario];
    if ((jogador.retorno || 0) !== retorno) {
      retorno = jogador.retorno || 0;
      socket.emit("corrigir", { x: jogador.x, z: jogador.z });
    }
    socket.emit("estado", {
      ...jogo.visao(w, w.jogadores[usuario], agora),
      agora,
      diaTreino: dia,
      parceiroOnline: online.has(-1),
    });
  }
  carregar();
  socket.emit("catalogo", {
    herois: jogo.herois,
    cartas: jogo.cartas,
    obras: jogo.obras,
    armas: jogo.armas,
    receitas: jogo.receitas,
    config: t.config,
    dias: t.dias,
  });
  enviar();
  socket.on("posicao", (b) => {
    if (!b || Date.now() - anterior < 90) return;
    const p = w.jogadores[usuario],
      now = Date.now();
    if (!jogo.mover(w, p, b.x, b.z, (now - anterior) / 1000, agora, online))
      socket.emit("corrigir", { x: p.x, z: p.z });
    socket.emit("folego", !!p.nadando, p.vitais.energia);
    anterior = now;
  });
  let proxima = 0;
  socket.on("acao", (b) => {
    if (!b || Date.now() < proxima) return;
    proxima = Date.now() + 120;
    try {
      const p = w.jogadores[usuario],
        par = w.jogadores[-1];
      exigir(
        !livre ||
          ![
            "simularReino",
            "dia",
            "reiniciar",
            "ataque",
            "personagem",
            "material",
            "recompensa",
            "desconectar",
            "ajustes",
            "chuva",
          ].includes(b.tipo),
        "Restrito à gestão.",
      );
      switch (b.tipo) {
        case "simularReino": {
          const { bens, vitorias } = require("../../src/lib/estrategia");
          const { local } = require("./dominio");
          exigir(
            !livre &&
              w.modo === 0 &&
              Number.isSafeInteger(b.qtd) &&
              b.qtd >= 1 &&
              b.qtd <= 1000 &&
              typeof b.item === "string" &&
              Object.hasOwn(bens, b.item),
          );
          const teste = structuredClone(w),
            a = teste.jogadores[usuario],
            r = teste.jogadores[-1],
            f = local(teste, a);
          let tempo = agora;
          const acao = (q, tipo, params = {}) =>
            jogo.agir(
              teste,
              q,
              t,
              { tipo, ...params, seq: q.sequencia + 1 },
              tempo,
              online,
            );
          const rodar = (n) => {
            for (let j = 0; j < n; j++) {
              tempo += 4000;
              jogo.atualizar(teste, t, tempo, online);
            }
          };
          switch (b.op) {
            case "Temporada":
              exigir(b.qtd >= dia);
              t.fim = new Date(Date.parse(t.inicio) + (b.qtd - 1) * 86400000)
                .toISOString()
                .slice(0, 10);
              Object.assign(t, fase(t, data()));
              teste.dias = t.dias;
              break;
            case "Recursos":
              a.den += b.qtd;
              exigir(
                require("../../src/lib/estrategia").peso({
                  ...a.mochila,
                  [b.item]: a.mochila[b.item] + b.qtd,
                }) <= a.maxKg,
                "Mochila cheia.",
              );
              a.mochila[b.item] += b.qtd;
              break;
            case "Objetivo":
              exigir(
                vitorias.includes(b.objetivo) &&
                  Number.isInteger(b.preco) &&
                  b.preco > 0 &&
                  b.preco <= 20,
              );
              teste.regras.objetivo = b.objetivo;
              teste.regras.teto = b.preco;
              delete teste.resultadoTeste;
              break;
            case "Cartas":
              a.cartas = jogo.cartas.map((_, i) => i);
              break;
            case "Desmoronamento": {
              const trilha = require("../../src/lib/relevo").encosta(a.x, a.z);
              exigir(
                trilha.length,
                "Aproxime-se de uma encosta para simular a queda de rochas.",
              );
              teste.perigo = {
                trilha,
                id: ++teste.contador,
                x: a.x,
                z: a.z,
                ate: tempo + 8000,
                tipo: "Desmoronamento",
              };
              break;
            }
            case "Tempestade":
              teste.clima = "Tempestade";
              teste.agua = 0.35;
              break;
            case "Comércio": {
              exigir(f, "Vá a terra firme.");
              Object.assign(r, {
                x: a.x + 1,
                z: a.z,
                den: 1000,
                acoes: 100,
                gastas: 0,
                tempo: 0,
              });
              const base = teste.bandeiras.find(
                (o) => o !== f && !o.dono && o.estado === "Neutro",
              );
              exigir(base, "Sem setor livre para o parceiro.");
              base.dono = r.id;
              r.x = base.x;
              r.z = base.z;
              const tenda =
                teste.obras.push({
                  x: r.x,
                  z: r.z,
                  dono: r.id,
                  tipo: "Tenda",
                  vida: 10,
                  total: 3,
                  etapa: 3,
                }) - 1;
              acao(r, "recrutar", { cargo: "Comerciante", tenda });
              r.mochila[b.item] += b.qtd;
              a.den += b.qtd;
              acao(r, "anunciar", {
                tenda,
                item: b.item,
                qtd: b.qtd,
                preco: 1,
                minutos: 30,
              });
              acao(a, "comprar", { id: teste.contador, qtd: b.qtd, preco: 1 });
              break;
            }
            case "Produção":
              rodar(Math.min(b.qtd, 150));
              break;
            case "Conquista":
              exigir(f, "Vá a terra firme.");
              Object.assign(a, {
                x: f.x,
                z: f.z,
                nadando: false,
                barco: 0,
                acoes: 100,
                gastas: 0,
              });
              a.mochila.tronco += teste.regras.madeiraMarco;
              a.mochila.pedra += teste.regras.pedraMarco;
              acao(a, "conquistar");
              rodar(Math.ceil(teste.regras.captura / 4));
              break;
            case "Invasão":
            case "Ataque offline":
              exigir(f, "Vá a terra firme.");
              Object.assign(r, {
                x: f.x,
                z: f.z,
                acoes: 100,
                gastas: 0,
                tempo: 0,
              });
              f.dono = a.id;
              f.estado = "Jogador";
              delete f.protecao;
              delete f.invasao;
              delete f.tomada;
              online.add(-1);
              if (b.op === "Ataque offline") online.delete(usuario);
              try {
                if (!online.has(usuario) && t.config.offline !== false)
                  require("./dominio").registrar(
                    a,
                    tempo,
                    "Ataque offline bloqueado pela proteção.",
                  );
                else {
                  acao(r, "invadir");
                  rodar(2);
                }
              } finally {
                online.add(usuario);
              }
              break;
            default:
              exigir(false);
          }
          agora = tempo;
          w = teste;
          socket.emit("corrigir", { x: a.x, z: a.z });
          socket.emit("folego", !!a.nadando, a.vitais.energia);
          socket.emit("aviso", "Simulação · " + b.op + " concluída");
          break;
        }
        case "reiniciar":
          carregar();
          break;
        case "chuva":
          w.clima = w.clima === "Sol" ? "Chuva" : "Sol";
          w.agua = w.clima === "Sol" ? 0 : 0.18;
          break;
        case "ajustes": {
          const limite = (k, max) => {
            exigir(Number.isFinite(b[k]) && b[k] >= 0 && b[k] <= max);
            return b[k];
          };
          if (["Sol", "Chuva", "Tempestade", "Neblina"].includes(b.clima))
            w.clima = b.clima;
          if (["Fácil", "Normal", "Difícil"].includes(b.dificuldade))
            t.config.dificuldade = b.dificuldade;
          t.config.minutos = limite("minutos", 1440) || 1440;
          p.acoes = limite("acoes", 1000);
          p.gastas = 0;
          p.vitais.fome = limite("fome", 100);
          p.vitais.sede = limite("sede", 100);
          w.agua = limite("agua", 1);
          w.velocidade = limite("velocidade", 60);
          socket.emit("catalogo", {
            herois: jogo.herois,
            cartas: jogo.cartas,
            obras: jogo.obras,
            armas: jogo.armas,
            receitas: jogo.receitas,
            config: t.config,
            dias: t.dias,
          });
          w.xpTeste = limite("xp", 1000000);
          if (["Guardião", "Infiltrado"].includes(b.papel)) p.papel = b.papel;
          w.bots = jogo
            .povoar({
              ...t,
              config: { ...t.config, npcs: limite("npcs", 100) },
            })
            .bots.filter((b) => !b.feira && !b.profissao)
            .concat(w.bots.filter((b) => b.feira || b.profissao));
          if (w.ilhas && w.ilhas[b.local]) {
            const [, x, z] = w.ilhas[b.local];
            jogo.interromper(w, p.id);
            Object.assign(p, {
              x,
              z,
              barco: 0,
              nadando: false,
              origem: { x, z },
            });
            socket.emit("folego", false, p.vitais.energia);
            socket.emit("corrigir", { x, z });
          }
          break;
        }
        case "dia":
          exigir(dia < t.dias, "Último dia da temporada.");
          const dias = Math.min(
            t.dias - dia,
            Math.max(1, Math.min(3650, Math.floor(Number(b.dias) || 1))),
          );
          for (let n = 0; n < dias; n++) {
            dia++;
            agora += 86400000;
            Object.assign(t, fase(t, data()));
            jogo.atualizar(w, t, agora, online);
            const jogador = w.jogadores[usuario];
            if ((jogador.retorno || 0) !== retorno) {
              retorno = jogador.retorno || 0;
              socket.emit("corrigir", { x: jogador.x, z: jogador.z });
            }
          }
          Object.assign(t, fase(t, data()));
          for (const a of [p, par]) {
            a.dia = data();
            a.gastas = 0;
          }
          break;
        case "recompensa":
          for (const a of [p, par]) {
            a.avanco += 100;
            a.pacotes++;
            a.gastas = 0;
          }
          break;
        case "material":
          if (w.modo === 0) {
            const { peso } = require("../../src/lib/estrategia");
            for (let i = 0; i < 10; i++)
              for (const k of [
                "tábua",
                "pedra",
                "tronco",
                "alimento",
                "água",
              ]) {
                if (peso({ ...p.mochila, [k]: p.mochila[k] + 1 }) <= p.maxKg)
                  p.mochila[k]++;
              }
            p.batalhas = (p.batalhas || 0) + 1;
            p.reforcos = (p.reforcos || 0) + 1;
          } else for (const k of Object.keys(p.mochila)) p.mochila[k] += 10;
          break;
        case "personagem":
          exigir(
            Object.hasOwn(jogo.herois, b.nome) && typeof b.nome === "string",
          );
          p.heroi = b.nome;
          break;
        case "ataque":
          exigir(w.bots.length, "A temporada está sem NPCs.");
          Object.assign(w.bots[0], {
            hostil: true,
            x: p.x + 1,
            z: p.z,
            vida: 5,
          });
          agora += 5000;
          break;
        case "desconectar":
          online.has(-1) ? online.delete(-1) : online.add(-1);
          break;
        default: {
          const copia = structuredClone(w);
          jogo.agir(copia, copia.jogadores[usuario], t, b, agora, online);
          const bot = copia.jogadores[-1];
          if (b.tipo === "desafiar")
            jogo.agir(
              copia,
              bot,
              t,
              {
                tipo: "aceitar",
                seq: bot.sequencia + 1,
                indice: copia.desafios.length - 1,
              },
              agora,
              online,
            );
          if (copia.duelos.some((d) => !d.fim && d.ids[d.vez] === -1))
            jogo.agir(
              copia,
              bot,
              t,
              { tipo: "jogar", carta: -1, seq: bot.sequencia + 1 },
              agora,
              online,
            );
          w = copia;
        }
      }
      if (["embarcar", "sair"].includes(b.tipo))
        socket.emit("corrigir", {
          x: w.jogadores[usuario].x,
          z: w.jogadores[usuario].z,
        });
      if (
        [
          "dia",
          "simularReino",
          "reiniciar",
          "ajustes",
          "ataque",
          "material",
          "chuva",
          "personagem",
        ].includes(b.tipo)
      )
        pool
          .execute(
            "INSERT INTO auditoria_treino(temporada,usuario,operacao) VALUES(?,?,?)",
            [id, usuario, b.tipo === "simularReino" ? b.op : b.tipo],
          )
          .catch(() => socket.emit("aviso", "Auditoria indisponível."));
      enviar();
    } catch (e) {
      socket.emit("aviso", e.publico ? e.message : "Ação inválida.");
    }
  });
  const tick = setInterval(() => {
    agora += 4000;
    enviar();
  }, 4000);
  const verifica = setInterval(
    () =>
      ler()
        .then((m) => {
          Object.assign(row, m);
          const p = w.jogadores[usuario],
            embarcado = p.barco;
          p.ilimitado = require("./acesso")(m);
          jogo.prepararCanoas(w, p);
          if (embarcado && !p.barco)
            socket.emit("corrigir", { x: p.x, z: p.z });
        })
        .catch(() => socket.disconnect()),
    15000,
  );
  socket.once("disconnect", () => {
    clearInterval(tick);
    clearInterval(verifica);
  });
};
