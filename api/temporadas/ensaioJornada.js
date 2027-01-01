const J = require("./jornada"),
  G = require("../../src/lib/travessia");
const { exigir, inteiro } = require("./regras");
// Cada socket privado possui um mundo efêmero. O único efeito no banco é a auditoria.
module.exports = async function (socket, pool, id, u, row, ler, t) {
  let w,
    p,
    ultima = Date.now(),
    movimento = ultima,
    acao = 0,
    ocupado = false;
  const visual =
    typeof row.visual === "string" ? JSON.parse(row.visual) : row.visual;
  const nomes = ["Rute", "Elias", "Marta", "Levi", "Ana"];
  const perfis = [
    {
      modelo: "Feminino",
      camisa: "linho",
      calca: "cargo",
      pele: "Canela",
      cabelo: "chanel",
      corCabelo: "Preto",
    },
    {
      modelo: "Masculino",
      corpo: "Forte",
      camisa: "explorador",
      calca: "areia",
      pele: "Ébano",
      cabelo: "raspado",
      barba: "curta",
      corCabelo: "Preto",
    },
    {
      modelo: "Feminino",
      camisa: "coral",
      calca: "noite",
      pele: "Marfim",
      cabelo: "franja",
      corCabelo: "Ruivo",
    },
    {
      modelo: "Masculino",
      camisa: "jaqueta",
      calca: "cargo",
      pele: "Âmbar",
      barba: "cheia",
      corBarba: "Grisalho",
      corCabelo: "Grisalho",
    },
    {
      modelo: "Feminino",
      camisa: "lilas",
      calca: "areia",
      pele: "Mel",
      cabelo: "coque",
    },
  ];
  function iniciar(dias, n) {
    const c = J.configurar(
      { jogadores: n, dificuldade: "Normal", minutos: 60 },
      dias,
      id,
    );
    w = J.novo(c, n);
    w.treino = true;
    p = J.entrar(w, u, "Você", 1, { 1: c.meta });
    p.visual = visual;
    for (let k = 1; k < n; k++)
      J.entrar(w, -k, nomes[(k - 1) % 5] + " " + k, 1, {}).visual =
        perfis[(k - 1) % 5];
  }
  function enviar(corrigir = false) {
    const agora = Date.now();
    p.tempo += (agora - ultima) / 1000;
    ultima = agora;
    J.atualizar(w, t, agora, new Set([u]));
    if (corrigir) socket.emit("corrigir", { x: p.x, z: p.z });
    socket.emit("estado", J.visao(w, p));
  }
  function simular(b) {
    const c = w.jornada,
      i = Math.min(G.trecho(w.mapa, p.z), w.mapa.etapas - 1);
    const outros = Object.values(w.jogadores).filter((a) => a !== p);
    const n = inteiro(b.qtd, 3650);
    switch (b.op) {
      case "Reiniciar":
        iniciar(inteiro(b.dias, 3650), inteiro(b.n, 40));
        break;
      case "Créditos":
        p.bonus += n;
        break;
      case "Tempo":
        p.tempo = Math.max(0, p.tempo - n * 60);
        break;
      case "Dia":
        J.entrar(w, u, p.nome, Math.min(c.dias, p.dia + n), p.diario);
        break;
      case "Leitura":
        J.entrar(w, u, p.nome, p.dia, {
          ...p.diario,
          [p.dia]: (p.diario[p.dia] || 0) + n,
        });
        break;
      case "Atraso":
        outros[0].pedido = true;
        delete outros[0].chegou[i];
        for (const o of w.pontes.slice(
          i * w.mapa.rotas,
          (i + 1) * w.mapa.rotas,
        ))
          o.liberada = false;
        break;
      case "Reunir equipe":
        for (const [idx, a] of outros.entries()) {
          const ang = idx * 2.39;
          Object.assign(a, G.marco(w.mapa, i), {
            x: Math.sin(ang) * 2,
            z: G.marco(w.mapa, i).z + 2 * Math.cos(ang),
            etapa: i,
            pedido: false,
          });
          for (let k = 0; k <= i; k++) a.chegou[k] = Date.now();
        }
        break;
      case "Bosque": {
        const local = G.ponto(w.mapa, i, "bosque");
        Object.assign(p, local, {
          z: local.z + 2,
          etapa: i,
          trilhas: Math.max(1, p.trilhas),
          ferramenta: "Machado",
        });
        for (let x = local.x - 3; x <= local.x + 3; x += 3)
          for (let z = local.z; z <= local.z + 6; z += 3) {
            const q = G.celula(w.mapa, p.rota, x, z);
            if (q) w.trilhas[q.id] = p.id;
          }
        break;
      }
      case "Ponte parcial":
      case "Ponte pronta":
      case "Clareira":
        Object.assign(p, G.marco(w.mapa, i), { etapa: i });
        p.trilhas = Math.max(1, p.trilhas);
        p.mochila.lenha = 5;
        if (b.op !== "Clareira")
          for (const o of w.pontes.slice(
            i * w.mapa.rotas,
            (i + 1) * w.mapa.rotas,
          ))
            o.feitas =
              b.op === "Ponte pronta" ? o.total : Math.min(o.total - 1, n);
        break;
      case "Tempestade":
        w.simClima = w.simClima ? null : "Tempestade";
        w.ultimo = 0;
        break;
      case "Partilha":
        Object.assign(outros[0], {
          x: p.x + 1,
          z: p.z,
          rota: p.rota,
          pedido: true,
        });
        p.mochila.fruta++;
        break;
      case "Chegada":
        for (const o of w.pontes) o.feitas = o.total;
        for (const a of Object.values(w.jogadores)) {
          Object.assign(a, G.destino(w.mapa, w.mapa.etapas), {
            trilhas: 3,
            instaladas: 1,
            total: c.total,
            ganhos: c.ciclos,
            etapa: w.mapa.etapas,
          });
          for (let k = 0; k <= w.mapa.etapas; k++) a.chegou[k] = Date.now();
        }
        break;
      default:
        exigir(false);
    }
  }
  iniciar(30, 5);
  const auditar = (op) =>
    pool.execute(
      "INSERT INTO auditoria_treino(temporada,usuario,operacao) VALUES(?,?,?)",
      [id, u, "Jornada · " + op],
    );
  await auditar("Início");
  socket.on("posicao", (b) => {
    const agora = Date.now();
    if (!b || agora - movimento < 85) return;
    if (J.mover(w, p, b.x, b.z, (agora - movimento) / 1000)) movimento = agora;
    else socket.emit("corrigir", { x: p.x, z: p.z });
  });
  socket.on("acao", async (b) => {
    if (!b || ocupado || Date.now() - acao < 135) return;
    ocupado = true;
    acao = Date.now();
    try {
      if (b.tipo === "ensaio") {
        await ler();
        exigir(typeof b.op === "string" && b.op.length <= 30);
        await auditar(b.op);
        simular(b);
        J.revelar(w, p);
      } else J.agir(w, p, b, acao);
      enviar(b.tipo === "ensaio");
    } catch (e) {
      socket.emit("aviso", e.publico ? e.message : "Não foi possível aplicar.");
    } finally {
      ocupado = false;
    }
  });
  const timer = setInterval(() => enviar(), 4000),
    auth = setInterval(() => ler().catch(() => socket.disconnect()), 15000);
  socket.once("disconnect", () => {
    clearInterval(timer);
    clearInterval(auth);
  });
  enviar(true);
};
