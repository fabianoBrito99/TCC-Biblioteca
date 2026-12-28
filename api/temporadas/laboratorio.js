const jogo = require("./mundo");
const { modos, fase, exigir } = require("./regras");
const { normalizarNivel } = require("../controllers/comunidade.controllers");

// Deliberately separate from the persistent rooms. Only membership and configuration are read.
module.exports = async function laboratorio(socket, pool, id, usuario, modo) {
  const livre = modo === "livre";
  if (livre) modo = modos[0];
  const ler = async () => {
    const [[row]] = await pool.execute(
      `SELECT a.visual,m.nivel_acesso,t.config,CAST(inicio AS CHAR) inicio,CAST(fim AS CHAR) fim
    FROM temporada t JOIN comunidade_usuario m ON m.fk_id_comunidade=t.comunidade LEFT JOIN avatar_usuario a ON a.usuario=m.fk_id_usuario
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
      if (uid === usuario)
        p.visual =
          typeof row.visual === "string" ? JSON.parse(row.visual) : row.visual;
      p.cartas = jogo.cartas.map((_, i) => i);
      p.pontos = 3;
      if (livre) {
        p.mochila.fibra = 4;
        p.mochila.tábua = 8;
      }
    }
    socket.emit("corrigir", { x: 0, z: 4 });
  }
  function enviar() {
    jogo.atualizar(w, t, agora, online);
    socket.emit("estado", {
      ...jogo.visao(w, w.jogadores[usuario]),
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
    if (!jogo.mover(w, p, b.x, b.z, (now - anterior) / 1000, agora))
      socket.emit("corrigir", { x: p.x, z: p.z });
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
          w.bots = jogo.povoar({
            ...t,
            config: { ...t.config, npcs: limite("npcs", 100) },
          }).bots;
          if (w.ilhas && w.ilhas[b.local]) {
            const [, x, z] = w.ilhas[b.local];
            Object.assign(p, { x, z, barco: 0 });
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
          for (const k of Object.keys(p.mochila)) p.mochila[k] += 10;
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
            [id, usuario, b.tipo],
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
    () => ler().catch(() => socket.disconnect()),
    15000,
  );
  socket.once("disconnect", () => {
    clearInterval(tick);
    clearInterval(verifica);
  });
};
