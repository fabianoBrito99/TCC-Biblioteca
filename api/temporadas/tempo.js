const G = require("../../src/lib/travessia");
const { Server } = require("socket.io");
const { auth } = require("../middlewares/auth");
const pool = require("../config/mysql.config").promise();
const { hoje, fase } = require("./regras");
const J = require("./jornada");
const game = require("./mundo");

module.exports = function tempo(server) {
  const io = new Server(server, {
    path: "/api/sala",
    addTrailingSlash: false,
    transports: ["polling"],
    httpCompression: false,
    maxHttpBufferSize: 4096,
  });
  const salas = new Map();
  io.use((socket, next) => {
    const req = socket.request;
    auth(
      req,
      { status: () => ({ json: () => next(new Error("Sessão inválida")) }) },
      () => {
        socket.data.usuario = Number(req.user.id);
        socket.data.exp = req.user.exp;
        next();
      },
    );
  });
  io.on("connection", (socket) => {
    if (socket.handshake.auth?.conversas === true)
      return require("./conversas").conectar(socket, socket.data.usuario);
    const id = Number(socket.handshake.auth?.temporada),
      u = socket.data.usuario;
    if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(u))
      return socket.disconnect();
    if (socket.handshake.auth?.treino)
      return require("./laboratorio")(
        socket,
        pool,
        id,
        u,
        socket.handshake.auth.treino,
      ).catch(() => {
        socket.emit("aviso", "Treino restrito à gestão.");
        socket.disconnect();
      });
    if (!salas.has(id))
      salas.set(id, {
        fila: Promise.resolve(),
        clientes: new Map(),
        conexoes: 0,
      });
    const sala = salas.get(id);
    sala.conexoes++;
    function enviar() {
      for (const [uid, c] of sala.clientes) {
        const p = sala.w.jogadores[uid];
        if (p?.saiu) {
          c.socket.emit("aviso", "Saída formal registrada.");
          c.socket.disconnect();
          continue;
        }
        if (p) {
          if (c.retorno !== (p.retorno || 0)) {
            c.retorno = p.retorno || 0;
            c.socket.emit("corrigir", { x: p.x, z: p.z });
          }
          c.socket.emit(
            "estado",
            sala.w.jornada ? J.visao(sala.w, p) : game.visao(sala.w, p),
          );
        }
      }
    }
    function agendar(fn) {
      sala.fila = sala.fila.then(fn).catch((e) => {
        if (!e.publico) console.error("Sala", e.code || e.name);
        socket.emit("aviso", e.publico ? e.message : "Falha ao sincronizar.");
      });
    }
    let confirmacao;
    async function transacao(acao, entrada = false) {
      if (!entrada && sala.clientes.get(u)?.socket !== socket) return;
      const db = await pool.getConnection();
      try {
        await db.beginTransaction();
        const agora = hoje(),
          now = Date.now();
        const [[row]] = await db.execute(
          `SELECT comunidade,CAST(inicio AS CHAR) inicio,CAST(fim AS CHAR) fim,config,partida
     FROM temporada WHERE id=? AND inicio<=? AND fim>=? FOR UPDATE`,
          [id, agora, agora],
        );
        if (!row) {
          await db.rollback();
          socket.emit("aviso", "Temporada encerrada ou ainda não iniciada.");
          socket.disconnect();
          return;
        }
        const t = {
          ...row,
          config:
            typeof row.config === "string"
              ? JSON.parse(row.config)
              : row.config,
        };
        Object.assign(t, fase(t, agora));
        const [[m]] = await db.execute(
          `SELECT nome_login,a.visual,usuario.tipo_usuario,comunidade_usuario.nivel_acesso FROM usuario LEFT JOIN avatar_usuario a ON a.usuario=usuario.id_usuario JOIN comunidade_usuario ON id_usuario=fk_id_usuario
     WHERE fk_id_usuario=? AND fk_id_comunidade=? AND comunidade_usuario.status='aceito'`,
          [u, t.comunidade],
        );
        if (!m || socket.data.exp * 1000 < now) {
          await db.rollback();
          socket.disconnect();
          return;
        }
        const [[s]] = await db.execute(
          `SELECT COALESCE(SUM(IF(dia=?,acoes,0)),0) acoes,COUNT(IF(xp>0,1,NULL)) conclusoes,
     COALESCE(ROUND(SUM(quantidade*1.0000000000/alvo)*100,6),0) avanco FROM registro_temporada r JOIN meta_temporada m ON m.id=r.meta
     WHERE m.temporada=? AND r.usuario=?`,
          [agora, id, u],
        );
        // A linha bloqueada prevalece se outra instância já confirmou uma jogada.
        const salvo =
          typeof row.partida === "string"
            ? JSON.parse(row.partida)
            : row.partida;
        const w =
          sala.w && (sala.w.revisao || 0) >= (salvo?.revisao || 0)
            ? structuredClone(sala.w)
            : salvo ||
              (t.config.jornada
                ? J.novo(t.config.jornada, t.config.jogadores)
                : game.povoar(t));
        w.revisao = (w.revisao || 0) + 1;
        let leituras;
        if (w.jornada) {
          const [linhas] = await db.execute(
            "SELECT DATEDIFF(r.dia,?)+1 d,SUM(r.quantidade) q FROM registro_temporada r JOIN meta_temporada m ON r.meta=m.id WHERE m.temporada=? AND m.unidade=? AND r.usuario=? GROUP BY r.dia",
            [t.inicio, id, w.jornada.unidade, u],
          );
          leituras = Object.fromEntries(linhas.map((a) => [a.d, Number(a.q)]));
        }
        const p = w.jornada
          ? J.entrar(w, u, m.nome_login, t.dia, leituras)
          : game.entrar(
              w,
              u,
              m.nome_login,
              t,
              {
                acoes: +s.acoes,
                conclusoes: +s.conclusoes,
                avanco: Math.floor(+s.avanco),
              },
              agora,
            );
        p.ilimitado = require("./acesso")(m);
        const embarcado = p.barco;
        if (!w.jornada) game.prepararCanoas(w, p);
        if (embarcado && !p.barco) socket.emit("corrigir", { x: p.x, z: p.z });
        p.visual =
          typeof m.visual === "string" ? JSON.parse(m.visual) : m.visual;
        const cli = sala.clientes.get(u);
        if ((w.jornada || !p.ilimitado) && cli && cli.dia === agora && !w.fim)
          p.tempo += (now - cli.conta) / 1000;
        const online = new Set(sala.clientes.keys());
        if (socket.connected) online.add(u);
        else online.delete(u);
        if (
          !w.jornada &&
          !game.permitido(p, t) &&
          !w.fim &&
          (w.modo >= 3 || p.exilado || p.tempo >= t.config.minutos * 60)
        ) {
          socket.emit(
            "aviso",
            !p.acoes
              ? "Registre leitura até ganhar uma ação hoje."
              : "Limite diário atingido.",
          );
          if (!entrada)
            await db.execute("UPDATE temporada SET partida=? WHERE id=?", [
              JSON.stringify(w),
              id,
            ]);
          await db.commit();
          if (!entrada) sala.w = w;
          socket.disconnect();
          return;
        }
        if (acao) {
          if (w.jornada) {
            if (acao.tipo === "saidaFormal") {
              require("./regras").exigir(
                p.ilimitado &&
                  acao.seq === p.sequencia + 1 &&
                  Number.isSafeInteger(acao.alvo) &&
                  acao.alvo >= 0,
                "Administração restrita.",
              );
              J.desistir(w, acao.alvo, u, acao.motivo);
              p.sequencia++;
            } else J.agir(w, p, acao, now);
          } else game.agir(w, p, t, acao, now, online);
          if (acao.tipo === "desafiar")
            await db.execute(
              "INSERT INTO notificacoes(fk_id_usuario,tipo,mensagem) VALUES(?, 'desafio',?)",
              [acao.alvo, p.nome + " enviou um desafio em " + t.config.modo],
            );
        }
        // Validate the deadline against saved reading, even when both players went offline.
        for (const d of w.desafios) {
          if (d.estado !== "aceito" || (now <= d.ate && d.para !== u)) continue;
          if (now <= d.ate) d.validado = p.avanco;
          else {
            const [[ate]] = await db.execute(
              `SELECT COALESCE(ROUND(SUM(quantidade*1.0000000000/alvo)*100,6),0) pontos
              FROM registro_temporada r JOIN meta_temporada m ON m.id=r.meta
              WHERE m.temporada=? AND r.usuario=? AND registrado_em<=FROM_UNIXTIME(?/1000)`,
              [id, d.para, d.ate],
            );
            d.validado = Number(ate.pontos);
          }
        }
        if (w.jornada) J.atualizar(w, t, now, online);
        else game.atualizar(w, t, now, online);
        await db.execute("UPDATE temporada SET partida=? WHERE id=?", [
          JSON.stringify(w),
          id,
        ]);
        await db.commit();
        sala.w = w;
        // Confirmar no prazo da bandeira sem esperar o próximo ciclo de quatro segundos.
        if (!w.jornada && acao?.tipo === "conquistar") {
          clearTimeout(confirmacao);
          const ate = w.bandeiras.find((f) => f.tomada?.id === u)?.tomada.ate;
          if (ate)
            confirmacao = setTimeout(
              () =>
                agendar(() => {
                  if (
                    sala.w.bandeiras.some(
                      (f) => f.tomada?.id === u && f.tomada.ate === ate,
                    )
                  )
                    return transacao();
                }),
              Math.max(0, ate - Date.now() + 5),
            );
        }
        if (entrada) {
          if (cli) cli.socket.disconnect();
          socket.emit("catalogo", {
            herois: game.herois,
            cartas: game.cartas,
            obras: game.obras,
            armas: game.armas,
            receitas: game.receitas,
            config: t.config,
            dias: t.dias,
          });
          sala.clientes.set(u, { socket, move: now, conta: now, dia: agora });
        } else {
          cli.conta = now;
          cli.dia = agora;
        }
        if (acao && ["embarcar", "sair"].includes(acao.tipo)) {
          socket.emit("corrigir", { x: p.x, z: p.z });
          socket.emit("folego", !!p.nadando, p.vitais.energia);
        }
        enviar();
      } catch (e) {
        await db.rollback();
        throw e;
      } finally {
        db.release();
      }
    }
    agendar(async () => {
      try {
        await transacao(null, true);
      } catch (e) {
        socket.emit(
          "aviso",
          e.publico ? e.message : "Não foi possível entrar.",
        );
        socket.disconnect();
        if (!e.publico) throw e;
      }
    });
    let proxima = 0;
    socket.on("acao", (b) => {
      if (!b || Date.now() < proxima) return;
      proxima = Date.now() + 160;
      agendar(() => transacao(b));
    });
    socket.on("posicao", (b) => {
      const cli = sala.clientes.get(u);
      if (!b || cli?.socket !== socket || Date.now() - cli.move < 85) return;
      agendar(() => {
        if (sala.clientes.get(u) !== cli || sala.w.fim) return;
        const p = sala.w.jogadores[u],
          now = Date.now();
        const antes = p.nadando;
        if (
          sala.w.jornada
            ? p.tempo + (now - cli.conta) / 1000 <
                p.tempo + J.segundos(sala.w, p) &&
              J.mover(sala.w, p, b.x, b.z, (now - cli.move) / 1000)
            : game.mover(
                sala.w,
                p,
                b.x,
                b.z,
                (now - cli.move) / 1000,
                now,
                sala.clientes,
              )
        ) {
          cli.move = now;
          if (p.barco)
            for (const [id, c] of sala.clientes)
              if (id !== u && sala.w.jogadores[id].barco === p.barco)
                c.socket.emit("corrigir", { x: p.x, z: p.z });
          for (const [uid, c] of sala.clientes)
            if (
              uid !== u &&
              (!sala.w.jornada || J.visivel(sala.w, sala.w.jogadores[uid], p))
            )
              c.socket.volatile.emit("movimento", {
                id: u,
                ...(sala.w.jornada
                  ? G.projetar(sala.w.mapa, sala.w.jogadores[uid], p)
                  : { x: p.x, z: p.z }),
                nadando: !!p.nadando,
              });
        } else socket.emit("corrigir", { x: p.x, z: p.z });
        if (antes !== p.nadando || p.nadando)
          socket.emit("folego", !!p.nadando, p.vitais.energia);
      });
    });
    const timer = setInterval(() => agendar(() => transacao()), 4000);
    socket.on("disconnect", () => {
      clearInterval(timer);
      clearTimeout(confirmacao);
      agendar(async () => {
        try {
          if (sala.clientes.get(u)?.socket === socket) {
            if (!sala.w.jornada) game.interromper(sala.w, u);
            await transacao();
          }
        } finally {
          if (sala.clientes.get(u)?.socket === socket) sala.clientes.delete(u);
          if (--sala.conexoes === 0 && salas.get(id) === sala) salas.delete(id);
        }
      });
    });
  });
  return io;
};
