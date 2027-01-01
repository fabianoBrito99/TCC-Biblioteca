const J = require("./jornada");
const router = require("express").Router();
const catalogo = require("./catalogo");
const pool = require("../config/mysql.config").promise();
const { auth } = require("../middlewares/auth");
const { normalizarNivel } = require("../controllers/comunidade.controllers");
const {
  modos,
  exigir,
  inteiro,
  texto,
  data,
  hoje,
  fase,
  ciclo,
  premio,
  configurar,
} = require("./regras");

router.use(auth, (_, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function executar(fn) {
  return async (req, res) => {
    let db;
    try {
      const usuario = inteiro(Number(req.user.id), 2147483647);
      db = await pool.getConnection();
      await db.beginTransaction();
      const query = async (sql, ...params) =>
        (await db.execute(sql, params))[0];
      const id = req.params.id && inteiro(Number(req.params.id), 2147483647);
      let gestor = false,
        ilimitado = false;
      if (id) {
        // Serialize writes per community, including overlapping seasons and daily caps.
        if (req.method !== "GET")
          await query(
            "SELECT id_comunidade FROM comunidade WHERE id_comunidade=? FOR UPDATE",
            id,
          );
        const [m] = await query(
          "SELECT nivel_acesso,u.tipo_usuario FROM comunidade_usuario JOIN usuario u ON u.id_usuario=fk_id_usuario WHERE fk_id_comunidade=? AND fk_id_usuario=? AND comunidade_usuario.status='aceito'",
          id,
          usuario,
        );
        exigir(m, "Apenas membros aprovados.", 403);
        ilimitado = require("./acesso")(m);
        gestor = ["admin", "auxiliar"].includes(
          normalizarNivel(m.nivel_acesso),
        );
      }
      const result = await fn({
        query,
        id,
        usuario,
        gestor,
        ilimitado,
        file: req.file,
        b: req.body || {},
        agora: hoje(),
      });
      await db.commit();
      if (result.aviso) {
        require("./conversas").atualizar(result.aviso, id);
        delete result.aviso;
      }
      res.json(result);
    } catch (e) {
      if (db) await db.rollback().catch(() => {});
      if (!e.publico) console.error("Temporadas", e.code);
      res.status(e.publico || 500).json({
        error: e.publico ? e.message : "Falha ao acessar a comunidade.",
      });
    } finally {
      db?.release();
    }
  };
}
async function temporada(query, id, agora) {
  const [t] = await query(
    `SELECT id,CAST(inicio AS CHAR) inicio,CAST(fim AS CHAR) fim,config
    FROM temporada WHERE comunidade=? AND fim>=? ORDER BY inicio LIMIT 1`,
    id,
    agora,
  );
  if (!t) return null;
  if (typeof t.config === "string") t.config = JSON.parse(t.config);
  return { ...t, ...fase(t, agora) };
}
const metasSQL =
  "SELECT id,titulo,unidade,alvo,coletiva,periodo,CAST(inicio AS CHAR) inicio,CAST(fim AS CHAR) fim FROM meta_temporada WHERE temporada=? AND id IN (SELECT id_objetivo FROM objetivo WHERE encerrado_em IS NULL)";
async function saldo(query, t, usuario, agora) {
  const [s] = await query(
    `SELECT COALESCE(SUM(IF(r.dia=?,r.acoes,0)),0) acoes,COALESCE(SUM(r.xp),0) xp
    FROM registro_temporada r JOIN meta_temporada m ON m.id=r.meta WHERE m.temporada=? AND r.usuario=?`,
    agora,
    t.id,
    usuario,
  );
  return { acoes: Number(s.acoes), xp: Number(s.xp) };
}
router.get(
  "/:id",
  executar(async ({ query, id, usuario, gestor, ilimitado, agora }) => {
    const t = await temporada(query, id, agora);
    const [perfil] = await query(
      "SELECT capa,avatar,nome,descricao,tipo FROM comunidade WHERE id_comunidade=?",
      id,
    );
    const historico = await query(
      `SELECT m.titulo,m.unidade,CAST(r.dia AS CHAR) dia,r.quantidade,r.acoes,r.xp
    FROM registro_temporada r JOIN meta_temporada m ON m.id=r.meta JOIN temporada t ON m.temporada=t.id
    WHERE t.comunidade=? AND r.usuario=? ORDER BY r.id DESC LIMIT 30`,
      id,
      usuario,
    );
    const leitores = await query(
      `SELECT u.id_usuario id,u.nome_login nome,
    EXISTS(SELECT 1 FROM vinculo_social v WHERE v.origem=? AND v.destino=u.id_usuario AND tipo='amigo') enviado,
    EXISTS(SELECT 1 FROM vinculo_social v WHERE v.destino=? AND v.origem=u.id_usuario AND tipo='amigo') recebido,
    EXISTS(SELECT 1 FROM vinculo_social v WHERE v.origem=? AND v.destino=u.id_usuario AND tipo='bloqueio') bloqueado
    FROM comunidade_usuario m JOIN usuario u ON u.id_usuario=m.fk_id_usuario WHERE m.fk_id_comunidade=? AND m.status='aceito' AND u.id_usuario<>?`,
      usuario,
      usuario,
      usuario,
      id,
      usuario,
    );
    const partidas = await query(
      `SELECT id,CAST(inicio AS CHAR) inicio,CAST(fim AS CHAR) fim,
    JSON_UNQUOTE(JSON_EXTRACT(config,'$.modo')) modo,JSON_UNQUOTE(JSON_EXTRACT(partida,'$.fim')) resultado
    FROM temporada WHERE comunidade=? AND fim<? ORDER BY fim DESC LIMIT 15`,
      id,
      agora,
    );
    // No primeiro acesso ao histórico, apure o último dia completo, mesmo sem jogadores online.
    for (const partida of partidas) {
      if (partida.resultado || partida.modo !== "Terra da Promessa") continue;
      const [row] = await query(
        "SELECT partida,config FROM temporada WHERE id=? AND fim<? AND partida IS NOT NULL FOR UPDATE",
        partida.id,
        agora,
      );
      if (!row) continue;
      const w =
        typeof row.partida === "string" ? JSON.parse(row.partida) : row.partida;
      if (!w?.regras || w.treino) continue;
      if (!w.fim) {
        const config =
          typeof row.config === "string" ? JSON.parse(row.config) : row.config;
        require("./mundo").classificar(w, { config }, true);
        w.fim ||= "Encerrada sem vencedor";
        await query(
          "UPDATE temporada SET partida=JSON_SET(partida,'$.fim',?) WHERE id=?",
          w.fim,
          partida.id,
        );
      }
      partida.resultado = w.fim;
    }
    const plano = await require("./planos")(query, id, gestor);
    const atividades = await query(
      `SELECT u.nome_login nome,m.titulo,m.coletiva,m.unidade,CAST(r.dia AS CHAR) dia
      FROM registro_temporada r JOIN meta_temporada m ON r.meta=m.id JOIN temporada t ON t.id=m.temporada JOIN usuario u ON u.id_usuario=r.usuario
      WHERE t.comunidade=? AND r.xp>0 AND NOT EXISTS (SELECT 1 FROM vinculo_social v WHERE v.tipo='bloqueio' AND ((v.origem=? AND v.destino=r.usuario) OR (v.destino=? AND v.origem=r.usuario))) ORDER BY r.id DESC LIMIT 8`,
      id,
      usuario,
      usuario,
    );
    const estado = {
      hoje: await query(
        "SELECT m.titulo,m.unidade,SUM(r.quantidade) quantidade,SUM(r.acoes) acoes,SUM(r.xp) xp FROM registro_temporada r JOIN meta_temporada m ON r.meta=m.id JOIN temporada t ON m.temporada=t.id WHERE t.comunidade=? AND r.usuario=? AND r.dia=? GROUP BY m.id,m.titulo,m.unidade",
        id,
        usuario,
        agora,
      ),
      usuario,
      atividades,
      personagens: catalogo.iniciais,
      cartas: catalogo.cartas,
      gestor,
      ilimitado,
      agora,
      modos,
      t,
      perfil,
      historico,
      leitores,
      partidas,
      plano,
    };
    if (!t) return estado;
    const [row] = await query("SELECT partida FROM temporada WHERE id=?", t.id);
    const w =
      typeof row.partida === "string" ? JSON.parse(row.partida) : row.partida;
    const eu = w?.jogadores[usuario];
    if (w?.jornada) estado.cerimonia = w.cerimonia;
    if (eu && !w.jornada) {
      const { jogadores, desafios } = require("./mundo").visao(w, eu);
      estado.jogo = {
        jogadores,
        desafios,
        gastas: eu.dia === agora ? eu.gastas : 0,
        mochila: eu.mochila,
        cartas: eu.cartas.map((i) => catalogo.cartas[i]),
        pacotes: eu.pacotes,
        heroi: eu.heroi,
        habilidade: require("./mundo").herois[eu.heroi],
        missoes: eu.missoes,
      };
    }
    const [creditos] = await query(
      `SELECT COALESCE(SUM(r.xp>0),0) n FROM registro_temporada r JOIN meta_temporada m ON m.id=r.meta WHERE m.temporada=? AND r.usuario=?`,
      t.id,
      usuario,
    );
    estado.pacotes =
      (eu?.pacotes || 0) +
      Math.max(0, Number(creditos.n) - (eu?.creditos || 0));
    const metas = await query(
      metasSQL + " AND fim>=? ORDER BY id",
      t.id,
      agora,
    );
    const totais = await query(
      `SELECT r.meta,CAST(r.ciclo AS CHAR) ciclo,SUM(r.quantidade) total
    FROM credito_leitura r JOIN meta_temporada m ON m.id=r.meta WHERE m.temporada=? AND (m.coletiva=1 OR r.usuario=?)
    GROUP BY r.meta,r.ciclo`,
      t.id,
      usuario,
    );
    const valores = new Map(
      totais.map((r) => [r.meta + "-" + r.ciclo, Number(r.total)]),
    );
    for (const m of metas)
      m.total = valores.get(m.id + "-" + ciclo(m, agora)) || 0;
    return { ...estado, metas, ...(await saldo(query, t, usuario, agora)) };
  }),
);

router.post(
  "/:id/temporada",
  executar(async ({ query, id, gestor, b, agora }) => {
    exigir(gestor, "Apenas gestores.", 403);
    exigir(
      data(b.inicio) >= agora && data(b.fim) >= b.inicio,
      "Confira o período da temporada.",
    );
    const config = { ...configurar(b), ...catalogo.opcoes(b) };
    exigir(
      !(await temporada(query, id, agora)),
      "Já existe uma temporada ativa ou agendada.",
      409,
    );
    if (config.modo === require("./regras").modos[2]) {
      config.jornada = J.configurar(
        b,
        1 + (Date.parse(b.fim) - Date.parse(b.inicio)) / 86400000,
        require("crypto").randomInt(1, 100000),
      );
      config.desafios = false;
      config.infiltrados = false;
    }
    const temporadaNova = await query(
      "INSERT INTO temporada(comunidade,inicio,fim,config) VALUES(?,?,?,?)",
      id,
      b.inicio,
      b.fim,
      JSON.stringify(config),
    );
    if (config.jornada) {
      const c = config.jornada;
      await query(
        "INSERT INTO objetivo(fk_id_comunidade,status_desafio,temporada,titulo,unidade,total_paginas,coletiva,periodo,data_inicio,data_fim) VALUES(?,'temporada',?,?,?,?,0,'personalizado',?,?)",
        id,
        temporadaNova.insertId,
        c.nome,
        c.unidade,
        Math.max(c.total, c.ciclos * c.meta),
        b.inicio,
        b.fim,
      );
    }
    return { ok: true };
  }),
);

router.post(
  "/:id/meta",
  executar(async ({ query, id, gestor, b, agora }) => {
    exigir(gestor, "Apenas gestores.", 403);
    const t = await temporada(query, id, agora);
    exigir(
      t &&
        t.id === b.temporada &&
        data(b.inicio) >= t.inicio &&
        data(b.fim) <= t.fim &&
        b.inicio <= b.fim &&
        b.fim >= agora,
      "Confira as datas da meta.",
    );
    exigir(
      ["diário", "semanal", "mensal", "personalizado"].includes(b.periodo),
    );
    await query(
      `INSERT INTO objetivo(fk_id_comunidade,status_desafio,temporada,titulo,unidade,total_paginas,coletiva,periodo,data_inicio,data_fim)
    VALUES(?,"temporada",?,?,?,?,?,?,?,?)`,
      id,
      t.id,
      texto(b.titulo, 100),
      texto(b.unidade, 40),
      inteiro(b.alvo),
      b.coletiva === true,
      b.periodo,
      b.inicio,
      b.fim,
    );
    return { ok: true };
  }),
);

router.post(
  "/:id/progresso",
  executar(async ({ query, id, usuario, b, agora }) => {
    const quantidade = inteiro(b.quantidade);
    exigir(typeof b.chave === "string" && /^[a-f0-9-]{36}$/.test(b.chave));
    const t = await temporada(query, id, agora);
    exigir(t && t.dia > 0, "Temporada inativa.");
    const [m] = await query(metasSQL + " AND id=?", t.id, inteiro(b.meta));
    exigir(m && m.inicio <= agora && m.fim >= agora, "Meta inativa.");
    const [anterior] = await query(
      "SELECT meta,quantidade,acoes,xp FROM registro_temporada WHERE usuario=? AND chave=?",
      usuario,
      b.chave,
    );
    if (anterior) {
      exigir(
        anterior.meta === m.id && anterior.quantidade === quantidade,
        "Registro diferente com a mesma chave.",
        409,
      );
      return anterior;
    }
    const inicio = ciclo(m, agora);
    const [r] = await query(
      "SELECT COALESCE(SUM(quantidade),0) total FROM credito_leitura WHERE meta=? AND ciclo=? AND (?=1 OR usuario=?)",
      m.id,
      inicio,
      m.coletiva,
      usuario,
    );
    const total = Number(r.total);
    exigir(total < m.alvo, "Meta já concluída.", 409);
    exigir(
      total + quantidade <= m.alvo,
      "O registro ultrapassa a meta restante.",
    );
    const s = await saldo(query, t, usuario, agora);
    const p = premio(total, quantidade, m.alvo, t.config, s.acoes);
    const gravado = await query(
      "INSERT INTO registro_temporada(meta,usuario,chave,dia,ciclo,quantidade,acoes,xp,registrado_em) VALUES(?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP(3))",
      m.id,
      usuario,
      b.chave,
      agora,
      inicio,
      quantidade,
      p.acoes,
      p.xp,
    );
    // Uma atividade gera um prêmio. Outras metas recebem projeções sem duplicar páginas ou XP.
    const destinos = await query(
      metasSQL + " AND id<>? AND unidade=? AND inicio<=? AND fim>=?",
      t.id,
      m.id,
      m.unidade,
      agora,
      agora,
    );
    for (const meta of destinos) {
      const inicio = ciclo(meta, agora);
      const [r] = await query(
        "SELECT COALESCE(SUM(quantidade),0) total FROM credito_leitura WHERE meta=? AND ciclo=? AND (?=1 OR usuario=?)",
        meta.id,
        inicio,
        meta.coletiva,
        usuario,
      );
      const q = Math.min(quantidade, meta.alvo - Number(r.total));
      if (q > 0)
        await query(
          "INSERT INTO contribuicao_leitura VALUES(?,?,?,?)",
          gravado.insertId,
          meta.id,
          inicio,
          q,
        );
    }
    if (["páginas", "capítulos"].includes(m.unidade))
      await query(
        "INSERT INTO contribuicao_leitura SELECT ?,id_objetivo,?,? FROM objetivo WHERE fk_id_comunidade=? AND status_desafio='ativo' AND tipo_meta=?",
        gravado.insertId,
        agora,
        quantidade,
        id,
        m.unidade === "páginas" ? "paginas" : "capitulos",
      );
    return p;
  }),
);
router.post(
  "/:id/cerimonia",
  executar(async ({ query, id, b }) => {
    const [row] = await query(
      "SELECT JSON_EXTRACT(partida,'$.cerimonia') resumo FROM temporada WHERE comunidade=? AND id=?",
      id,
      inteiro(b.temporada),
    );
    exigir(row?.resumo, "A jornada ainda não terminou.");
    return typeof row.resumo === "string" ? JSON.parse(row.resumo) : row.resumo;
  }),
);
router.post("/:id/social", executar(require("./social")));
router.post(
  "/:id/simular",
  executar(async ({ gestor, query, id, agora, b }) => {
    exigir(gestor, "Apenas gestores.", 403);
    const t = await temporada(query, id, agora);
    exigir(t, "Crie uma temporada.");
    const dias = inteiro(b.dias, 3650),
      dia = inteiro(b.dia, dias);
    const data = (n) =>
      new Date(Date.parse(t.inicio) + (n - 1) * 86400000)
        .toISOString()
        .slice(0, 10);
    const sim = { ...t, fim: data(dias), dias, dia };
    const jogo = require("./mundo");
    const w = jogo.povoar(sim);
    const p = jogo.entrar(
      w,
      1,
      "Teste",
      sim,
      { acoes: sim.config.limite, conclusoes: 1, avanco: 100 },
      data(dia),
    );
    const inicio = w.ultimo;
    for (let i = 1; i <= Math.min(100, dia); i++)
      jogo.atualizar(w, sim, inicio + 5000 * i, new Set([1]));
    return {
      ...fase(sim, data(dia)),
      vida: p.vida,
      estoque: w.estoque,
      alvo: w.alvo,
      bots: w.bots.length,
    };
  }),
);
require("./complementos")(router, executar);
module.exports = router;
