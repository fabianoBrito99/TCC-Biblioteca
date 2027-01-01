const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { hoje, ciclo, fase, premio, modos } = require("./regras");
const config = {
  fases: [15, 25, 30, 20, 10],
  modo: modos[0],
  acoes: 5,
  limite: 5,
  xp: 50,
  minutos: 30,
  jogadores: 20,
  npcs: 4,
  dificuldade: "Normal",
  regras: "Teste",
  vitoria: "Ler",
};

test("fases proporcionais e ciclos", () => {
  const inicio = "2026-01-01";
  for (const [fim, meio, dias] of [
    ["2026-01-10", "2026-01-06", 10],
    ["2026-02-19", "2026-01-26", 50],
  ]) {
    const t = { inicio, fim, config };
    assert.deepEqual(fase(t, meio), {
      dia: dias / 2 + 1,
      dias,
      fase: "Expansão e missões",
    });
    assert.equal(fase(t, fim).fase, "Encerramento e resultados");
  }
  assert.equal(
    ciclo({ inicio, periodo: "semanal" }, "2026-01-11"),
    "2026-01-05",
  );
  assert.equal(
    ciclo({ inicio, periodo: "mensal" }, "2026-02-10"),
    "2026-02-01",
  );
});
test("metas equivalentes e teto diário", () => {
  for (const alvo of [3, 10, 30])
    assert.deepEqual(premio(0, alvo, alvo, config, 0), { acoes: 5, xp: 50 });
  assert.deepEqual(premio(0, 10, 10, config, 4), { acoes: 1, xp: 50 });
});

const socketPath = process.env.TEMPORADAS_TEST_SOCKET;
test(
  "API integrada em schema temporário",
  { skip: !socketPath },
  async (ctx) => {
    const mysql = require("mysql2");
    const schema = "temporada_test_" + Date.now();
    const opts = { socketPath, user: "root", multipleStatements: true };
    const root = mysql.createConnection(opts).promise();
    await root.query("CREATE DATABASE " + schema);
    const pool = mysql.createPool({ ...opts, database: schema });
    const db = pool.promise();
    ctx.after(async () => {
      await db.end();
      await root.query("DROP DATABASE " + schema);
      await root.end();
    });
    require.cache[require.resolve("../config/mysql.config")] = {
      exports: pool,
      loaded: true,
    };
    process.env.JWT_SECRET = randomUUID();
    const migration = (dir) =>
      db.query(
        require("fs").readFileSync(
          __dirname + "/../../bancoDeDados/temporadas." + dir + ".sql",
          "utf8",
        ),
      );
    await db.query(`CREATE TABLE comunidade(id_comunidade INT AUTO_INCREMENT PRIMARY KEY,nome TEXT,descricao TEXT,tipo TEXT,id_adm INT,slug VARCHAR(150) UNIQUE);
    CREATE TABLE Comunidade_usuario(id INT AUTO_INCREMENT PRIMARY KEY,fk_id_usuario INT,fk_id_comunidade INT,status TEXT,nivel_acesso TEXT,UNIQUE(fk_id_usuario,fk_id_comunidade));
    CREATE TABLE usuario(id_usuario INT PRIMARY KEY,nome_login TEXT,tipo_usuario TEXT);
    CREATE VIEW Comunidade AS SELECT * FROM comunidade;
    CREATE VIEW Usuario AS SELECT * FROM usuario; CREATE TABLE comentarios(id_comentario INT PRIMARY KEY);
    CREATE TABLE notificacoes(fk_id_usuario INT,tipo TEXT,mensagem TEXT);
    CREATE TABLE comentarios_comunidade(fk_id_comunidade INT,fk_id_comentario INT);
    CREATE TABLE curtida_comentario(fk_id_usuario INT,fk_id_comentario INT,qtdCurtida INT);
    INSERT INTO comentarios VALUES (1);
    INSERT INTO comentarios_comunidade VALUES (2,1);
    CREATE VIEW comunidade_usuario AS SELECT * FROM Comunidade_usuario;
    CREATE TABLE objetivo(id_objetivo INT AUTO_INCREMENT PRIMARY KEY,fk_id_comunidade INT,titulo TEXT,total_paginas INT,status_desafio TEXT,tipo_meta TEXT,data_inicio DATE,data_fim DATE);
    CREATE TABLE progressoobjetivo(id_progresso INT AUTO_INCREMENT PRIMARY KEY,fk_id_objetivo INT,fk_id_usuario INT,paginas_lidas INT,data_progresso DATE);
    INSERT INTO Usuario VALUES(1,'Ana','leitor'),(2,'Leo','leitor');`);
    await migration("up");
    await db.query(
      require("fs").readFileSync(
        __dirname + "/../../bancoDeDados/comunidade_interface.up.sql",
        "utf8",
      ),
    );
    await db.query(
      require("fs").readFileSync(
        __dirname + "/../../bancoDeDados/terra.up.sql",
        "utf8",
      ),
    );
    const express = require("express");
    const app = express();
    app.use(express.json(), require("../routes/comunidade.routes"));
    app.use("/temporadas", require("./router"));
    const server = app.listen(0, "127.0.0.1");
    await require("events").once(server, "listening");
    const io = require("./tempo")(server);
    ctx.after(() => io.close());
    async function call(
      id,
      path,
      body,
      status = 200,
      method = body ? "POST" : "GET",
    ) {
      const token = require("jsonwebtoken").sign(
        { id },
        process.env.JWT_SECRET,
      );
      const res = await fetch(
        "http://127.0.0.1:" + server.address().port + path,
        {
          method,
          headers: {
            "Content-Type": "application/json",
            Authorization: id ? "Bearer " + token : "",
          },
          body: JSON.stringify(body),
        },
      );
      const value = await res.json();
      assert.equal(res.status, status, path + JSON.stringify(value));
      return value;
    }
    await call(0, "/temporadas", undefined, 401);
    for (const tipo of ["publica", "privada"]) {
      const { id } = await call(1, "/comunidade", { nome: tipo, tipo }, 201);
      const r = await call(2, "/comunidade/" + id + "/entrar", {});
      assert.equal(r.status, tipo === "publica" ? "aceito" : "pendente");
    }
    await call(2, "/temporadas/2", undefined, 403);
    await call(
      1,
      "/comunidade/2/usuarios/2",
      { status: "aceito" },
      200,
      "PATCH",
    );
    const datas = { inicio: hoje(), fim: "2099-01-01" };
    await call(2, "/temporadas/2/temporada", { ...config, ...datas }, 403);
    await call(1, "/temporadas/2/temporada", { ...config, ...datas });
    await call(1, "/temporadas/2/temporada", { ...config, ...datas }, 409);
    await call(0, "/comunidade?painel=1", undefined, 401);
    assert.equal((await call(1, "/comunidade?painel=1")).grupos.length, 2);
    await call(2, "/temporadas/2/simular", { dias: 50, dia: 30 }, 403);
    const sim = await call(1, "/temporadas/2/simular", { dias: 50, dia: 30 });
    assert.equal(sim.dia, 30);
    assert.equal(
      (await db.query("SELECT partida FROM temporada"))[0][0].partida,
      null,
    );
    const social = (id, b, status) =>
      call(id, "/temporadas/2/social", b, status);
    await social(1, { tipo: "convite", login: "Leo" });
    await social(2, { tipo: "perfil", capa: "" }, 403);
    await social(1, { tipo: "perfil", capa: "https://example.com/a" }, 400);
    await social(1, {
      tipo: "perfil",
      capa: "https://img.helenaramazzotte.online/a.jpg",
    });
    await social(1, { tipo: "amigo", usuario: 2 });
    await social(2, { tipo: "amigo", usuario: 1 });
    assert.equal((await call(1, "/temporadas/2")).leitores[0].recebido, 1);
    await social(1, { tipo: "bloqueio", usuario: 2 });
    await social(2, { tipo: "amigo", usuario: 1 }, 400);
    await social(1, { tipo: "desbloquear", usuario: 2 });
    await social(2, { tipo: "curtir", comentario: 1 });
    await social(2, { tipo: "denunciar", comentario: 1 });
    await social(2, { tipo: "ocultar", comentario: 1 }, 403);
    await social(1, { tipo: "ocultar", comentario: 1 });
    const meta = {
      ...datas,
      temporada: 1,
      titulo: "Livro",
      unidade: "páginas",
      alvo: 10,
      periodo: "diário",
    };
    await call(1, "/temporadas/2/meta", meta);
    await call(
      2,
      "/temporadas/2/informacoes",
      { nome: "Mudança", tipo: "publica" },
      403,
    );
    await call(2, "/temporadas/2/gerir-meta", { meta: 1, encerrar: true }, 403);
    await call(1, "/temporadas/2/gerir-meta", {
      meta: 1,
      titulo: "Leitura",
      alvo: 10,
    });
    const enviar = (b) => call(2, "/temporadas/2/progresso", b);
    const parcial = { meta: 1, chave: randomUUID(), quantidade: 4 };
    await Promise.all([enviar(parcial), enviar(parcial)]);
    assert.equal((await call(2, "/temporadas/2")).metas[0].total, 4);
    await call(1, "/temporadas/2/gerir-meta", {
      meta: 1,
      titulo: "Livro",
      alvo: 5,
    });
    assert.equal((await call(2, "/temporadas/2")).metas[0].alvo, 10);
    const fim = { meta: 1, chave: randomUUID(), quantidade: 6 };
    await Promise.all([enviar(fim), enviar(fim)]);
    const e = await call(2, "/temporadas/2");
    assert.deepEqual([e.acoes, e.xp, e.metas[0].total], [5, 50, 10]);
    assert.equal((await call(1, "/temporadas/2")).metas[0].total, 0);
    await call(1, "/temporadas/2/meta", { ...meta, coletiva: true });
    await enviar({ ...parcial, meta: 2, chave: randomUUID() });
    assert.equal((await call(1, "/temporadas/2")).metas[1].total, 4);
    await call(1, "/temporadas/2/progresso", {
      meta: 1,
      chave: randomUUID(),
      quantidade: 10,
    });
    const combinado = await call(1, "/temporadas/2");
    assert.equal(combinado.metas[1].total, 10);
    assert.equal(combinado.historico.length, 1);
    assert.equal(combinado.xp, 50);
    function cliente(id, temporada = 1, treino) {
      const token = require("jsonwebtoken").sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: "1h" },
      );
      const c = require("socket.io-client").io(
        "http://127.0.0.1:" + server.address().port,
        {
          path: "/api/sala",
          addTrailingSlash: false,
          transports: ["polling"],
          auth: treino === "chat" ? { conversas: true } : { temporada, treino },
          forceNew: true,
          extraHeaders: { Authorization: "Bearer " + token },
        },
      );
      ctx.after(() => c.close());
      return c;
    }
    const evento = (c, tipo, aceitar = () => true) =>
      new Promise((resolve, reject) => {
        function limpar() {
          clearTimeout(timer);
          c.off(tipo, receber);
          c.off("aviso", erro);
        }
        function erro(msg) {
          limpar();
          reject(Error(msg));
        }
        function receber(d) {
          if (!aceitar(d)) return;
          limpar();
          resolve(d);
        }
        const timer = setTimeout(() => erro("Timeout " + tipo), 5000);
        c.on(tipo, receber);
        c.once("aviso", erro);
      });
    const negado = cliente(2, 1, modos[0]);
    assert.match(
      await new Promise((resolve) => negado.once("aviso", resolve)),
      /restrito/,
    );
    negado.close();
    const livre = cliente(2, 1, "livre");
    assert.equal((await evento(livre, "estado")).ilhas.length, 9);
    const recusado = new Promise((resolve) => livre.once("aviso", resolve));
    livre.emit("acao", { tipo: "ajustes" });
    assert.match(await recusado, /Restrito/);
    await new Promise((r) => setTimeout(r, 180));
    const prohibido = new Promise((r) => livre.once("aviso", r));
    livre.emit("acao", {
      tipo: "simularReino",
      op: "Recursos",
      qtd: 99,
      item: "ouro",
    });
    assert.match(await prohibido, /Restrito/);
    livre.close();
    const treino = cliente(1, 1, modos[0]);
    assert.equal((await evento(treino, "estado")).diaTreino, 1);
    const depois = evento(treino, "estado");
    treino.emit("acao", { tipo: "dia" });
    assert.equal((await depois).diaTreino, 2);
    await new Promise((r) => setTimeout(r, 200));
    const semana = evento(treino, "estado");
    treino.emit("acao", { tipo: "dia", dias: 7 });
    assert.equal((await semana).diaTreino, 9);
    await new Promise((r) => setTimeout(r, 200));
    const ajuste = evento(treino, "estado");
    treino.emit("acao", {
      tipo: "ajustes",
      fome: 30,
      sede: 20,
      acoes: 50,
      npcs: 7,
      velocidade: 3,
      xp: 120,
      minutos: 120,
      agua: 0.4,
      clima: "Neblina",
      local: 2,
    });
    const laboratorio = await ajuste;
    assert.equal(
      laboratorio.bots.filter((b) => !b.feira && !b.profissao).length,
      7,
    );
    assert.equal(laboratorio.clima, "Neblina");
    assert.equal(laboratorio.eu.x, 153);
    async function simular(op, qtd) {
      await new Promise((r) => setTimeout(r, 190));
      const result = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error(op)), 4000);
        treino.once("estado", (w) => {
          clearTimeout(timer);
          resolve(w);
        });
      });
      treino.emit("acao", {
        tipo: "simularReino",
        op,
        qtd,
        item: "ferro",
        objetivo: "Dominação total",
        preco: 5,
      });
      return result;
    }
    assert.equal((await simular("Temporada", 50)).dias, 50);
    assert.ok((await simular("Recursos", 8)).eu.mochila.ferro >= 8);
    assert.equal((await simular("Comércio", 1)).remessas.length, 1);
    assert.equal(
      (await simular("Objetivo", 1)).regras.objetivo,
      "Dominação total",
    );
    const simulacao = await simular("Conquista", 1);
    assert.ok(simulacao.bandeiras.some((f) => f.dono === 1));
    assert.ok((await simular("Produção", 3)).passo > simulacao.passo);
    assert.ok(
      (await simular("Invasão", 1)).bandeiras.some((f) => f.invasao?.id === -1),
    );
    assert.ok(
      (await simular("Ataque offline", 1)).eu.diario.some((h) =>
        /offline|Invasão/.test(h.msg),
      ),
    );
    assert.ok((await simular("Desmoronamento", 1)).perigo.trilha.length > 1);
    assert.equal((await simular("Tempestade", 1)).clima, "Tempestade");
    await new Promise((r) => setTimeout(r, 190));
    const insumos = evento(treino, "estado", (w) => w.eu.reforcos === 1);
    treino.emit("acao", { tipo: "material" });
    const { eu } = await insumos;
    assert.equal(eu.batalhas, 1);
    assert.ok(require("../../src/lib/estrategia").peso(eu.mochila) <= eu.maxKg);

    await new Promise((r) => setTimeout(r, 190));
    // O estado periódico do laboratório pode chegar antes da resposta ao avanço.
    const ultimoDia = evento(treino, "estado", (w) => w.diaTreino !== 9);
    treino.emit("acao", { tipo: "dia", dias: 41 });
    assert.equal((await ultimoDia).diaTreino, 50);
    treino.close();
    assert.equal(
      (await db.query("SELECT partida FROM temporada"))[0][0].partida,
      null,
    );
    const av = "/temporadas/2/avatar";
    const modelo = await call(1, av);
    const visual = Object.fromEntries(
      Object.entries(modelo.opcoes).map(([k, v]) => [k, v[0]]),
    );
    for (const i of modelo.itens) if (i.recebido) visual[i.categoria] = i.item;
    await call(1, av, { visual: { ...visual, camisa: "coral" } }, 403);
    await call(1, av, { visual: { ...visual, especial: "estrelas" } }, 403);
    await call(1, av, { visual: { ...visual, corCabelo: "Roxo" } });
    assert.equal((await call(1, av)).visual.corCabelo, "Roxo");
    for (const rosto of ["Estreito", "Coração", "Diamante", "Retangular"]) {
      const novo = {
        ...visual,
        corCabelo: "Roxo",
        modelo: "Feminino",
        corpo: "Forte",
        rosto,
        cabelo: "chanel",
        camisa: "linho",
      };
      await call(1, av, { visual: novo });
      assert.deepEqual((await call(1, av)).visual, novo);
    }
    const chat = "/temporadas/2/conversa";
    const avisos = cliente(2, 1, "chat");
    await evento(avisos, "connect");
    const recebidoSocket = evento(avisos, "conversa");
    await call(1, chat, { canal: 2, mensagem: "Privado" });
    assert.equal(await recebidoSocket, 2);
    avisos.close();
    assert.equal((await call(2, chat, { canal: 0 })).mensagens.length, 0);
    const recebido = await call(2, chat, { canal: 1 });
    assert.equal(recebido.mensagens[0].mensagem, "Privado");
    assert.equal(
      (await call(2, chat, { canal: 1, lido: recebido.mensagens[0].id }))
        .pendentes.length,
      0,
    );
    await social(2, { tipo: "bloqueio", usuario: 1 });
    await call(1, chat, { canal: 2, mensagem: "Bloqueada" }, 403);
    await social(2, { tipo: "desbloquear", usuario: 1 });
    const ana = cliente(1);
    const inicio = await evento(ana, "estado");
    assert.equal(inicio.eu.pacotes, 1);
    const leo = cliente(2);
    const sala = await evento(leo, "estado");
    assert.equal(sala.jogadores.length, 2);
    assert.equal(sala.jogadores[0].papel, undefined);
    assert.equal(sala.jogadores[0].visual.corCabelo, "Roxo");
    assert.equal(sala.jogadores[0].heroi, undefined);
    await new Promise((r) => setTimeout(r, 250));
    const mov = evento(leo, "movimento");
    ana.emit("posicao", { x: 0, z: 3 });
    assert.equal((await mov).z, 3);
    const jogo = evento(leo, "estado");
    ana.emit("acao", { tipo: "coletar", indice: 0, seq: 1 });
    assert.ok((await jogo).recursos[0].golpes > 0);
    ana.close();
    leo.close();
    await new Promise((r) => setTimeout(r, 400));
    const volta = cliente(1);
    assert.equal((await evento(volta, "estado")).eu.sequencia, 1);
    volta.close();
    await new Promise((r) => setTimeout(r, 300));
    await ctx.test("Navegação sincronizada e reconexão", async () => {
      const [[row]] = await db.query(
        "SELECT partida FROM temporada WHERE id=1",
      );
      const w = JSON.parse(row.partida);
      for (const a of Object.values(w.jogadores))
        Object.assign(a, { x: 29, z: 0 });
      const barco = w.obras.length;
      assert.equal(w.obras.filter((o) => o.teste).length, 9);
      w.obras.push({
        tipo: "Barco",
        x: 32,
        z: 0,
        dono: 1,
        vida: 10,
        etapa: 3,
        total: 3,
      });
      await db.query("UPDATE temporada SET partida=? WHERE id=1", [
        JSON.stringify(w),
      ]);
      const piloto = cliente(1);
      await evento(piloto, "estado");
      const outro = cliente(2);
      await evento(outro, "estado");
      const embarcar = async (c, seq) => {
        const estado = evento(c, "estado");
        c.emit("acao", { tipo: "embarcar", indice: barco, seq });
        assert.equal((await estado).eu.barco, barco + 1);
      };
      await embarcar(piloto, 2);
      await embarcar(outro, 1);
      await new Promise((r) => setTimeout(r, 300));
      const movimento = evento(outro, "corrigir");
      piloto.emit("posicao", { x: 33, z: 0 });
      assert.equal((await movimento).x, 33);
      outro.close();
      piloto.close();
      await new Promise((r) => setTimeout(r, 550));
      const reabrir = cliente(2);
      const salvo = await evento(reabrir, "estado");
      assert.equal(salvo.eu.x, 33);
      assert.equal(salvo.obras[barco].x, 33);
      reabrir.close();
      await new Promise((r) => setTimeout(r, 300));
    });
    for (const [indice, modo] of modos.entries()) {
      await ctx.test(modo, async () => {
        const { id } = await call(
          1,
          "/comunidade",
          { nome: modo, tipo: "publica" },
          201,
        );
        await call(2, "/comunidade/" + id + "/entrar", {});
        const url = "/temporadas/" + id;
        await call(1, url + "/temporada", {
          ...config,
          modo,
          ...(indice === 2 ? { jogadores: 2, metaJ: 10 } : {}),
          personagens: ["Neemias"],
          baralho: [indice === 3 ? 4 : 7],
          alvoFinal: 1,
          captura: 12,
          npcs: 1,
          inicio: hoje(),
          fim: hoje(),
        });
        const { t } = await call(1, url);
        if (indice === 3) {
          const adm = cliente(1, t.id);
          const semLeitura = await evento(adm, "estado");
          assert.equal(semLeitura.eu.acoes, 0);
          assert.equal(semLeitura.eu.ilimitado, true);
          adm.close();
          const comum = cliente(2, t.id);
          assert.match(
            await new Promise((resolve) => comum.once("aviso", resolve)),
            /Registre leitura/,
          );
          comum.close();
          await db.query(
            "UPDATE comunidade_usuario SET nivel_acesso='auxiliar' WHERE fk_id_usuario=2 AND fk_id_comunidade=?",
            [id],
          );
          assert.equal((await call(2, url)).ilimitado, false);
          await db.query(
            "UPDATE usuario SET tipo_usuario='admin' WHERE id_usuario=2",
          );
          assert.equal((await call(2, url)).ilimitado, true);
          const biblioteca = cliente(2, t.id);
          assert.equal((await evento(biblioteca, "estado")).eu.ilimitado, true);
          biblioteca.close();
          await db.query(
            "UPDATE usuario SET tipo_usuario='leitor' WHERE id_usuario=2",
          );
          await db.query(
            "UPDATE comunidade_usuario SET nivel_acesso='membro' WHERE fk_id_usuario=2 AND fk_id_comunidade=?",
            [id],
          );
          assert.equal((await call(2, url)).ilimitado, false);
        }
        await call(1, url + "/meta", { ...meta, fim: hoje(), temporada: t.id });
        const [m] = (await call(1, url)).metas;
        for (const id of [1, 2]) {
          const reg = {
            meta: m.id,
            chave: randomUUID(),
            quantidade: indice === 2 ? 4 : 10,
          };
          await call(id, url + "/progresso", reg);
          if (indice === 2) {
            await call(id, url + "/progresso", reg);
            await call(id, url + "/progresso", {
              ...reg,
              chave: randomUUID(),
              quantidade: 6,
            });
          }
        }
        if (indice === 2) {
          const J = require("./jornada"),
            w = J.novo(t.config.jornada, 2);
          for (const uid of [1, 2]) {
            const p = J.entrar(w, uid, "Participante " + uid, 1, { 1: 10 });
            Object.assign(p, {
              x: 0,
              z: -46,
              trilhas: 1,
              ferramenta: "Martelo",
            });
            w.pilhas = [{ id: 1, x: 0, z: -46, item: "tábua", rota: 0, n: 2 }];
            w.serial = 1;
          }
          await db.query("UPDATE temporada SET partida=? WHERE id=?", [
            JSON.stringify(w),
            t.id,
          ]);
        }
        if (indice === 0) {
          const [[registro]] = await db.query(
            "SELECT config FROM temporada WHERE id=?",
            [t.id],
          );
          const config = JSON.parse(registro.config);
          const mundo = require("./mundo").povoar({
            id: t.id,
            dias: 1,
            dia: 1,
            config,
          });
          const banca = {
            x: 0,
            z: 7,
            vida: 10,
            dono: 1,
            tipo: "Tenda",
            etapa: 3,
            total: 3,
          };
          const f = require("./dominio").local(mundo, banca);
          assert.notEqual(f.id, 0);
          f.dono = 1;
          mundo.bandeiras[1].dono = 2;
          mundo.regras.objetivo = "Dominação total";
          config.alvo = 2;
          mundo.obras.push(banca);
          await db.query("UPDATE temporada SET partida=?,config=? WHERE id=?", [
            JSON.stringify(mundo),
            JSON.stringify(config),
            t.id,
          ]);
        }
        const a = cliente(1, t.id);
        let vista = await evento(a, "estado");
        const b = cliente(2, t.id);
        let outra = await evento(b, "estado");
        assert.equal(vista.eu.ilimitado, true);
        assert.equal(outra.eu.ilimitado, false);
        const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
        async function acao(c, tipo, dados = {}) {
          await esperar(190);
          const seq = (c === a ? vista : outra).eu.sequencia + 1;
          const r = new Promise((resolve, reject) => {
            const timeout = setTimeout(
              () => reject(Error("Tempo excedido " + tipo)),
              4000,
            );
            const receber = (d) => {
              if (d.eu.sequencia !== seq) return;
              clearTimeout(timeout);
              c.off("estado", receber);
              c.off("aviso", falha);
              resolve(d);
            };
            const falha = (msg) => {
              c.off("estado", receber);
              clearTimeout(timeout);
              reject(Error(tipo + ": " + msg));
            };
            c.on("estado", receber);
            c.once("aviso", falha);
          });
          c.emit("acao", { tipo, seq, ...dados });
          if (c === a) vista = await r;
          else outra = await r;
        }
        if (indice === 0) {
          await db.query("INSERT INTO usuario VALUES(3,'Visitante','admin')");
          await db.query(
            "INSERT INTO Comunidade_usuario(fk_id_usuario,fk_id_comunidade,status,nivel_acesso) VALUES (3,?,'aceito','membro')",
            [id],
          );
          const terceiro = cliente(3, t.id);
          await evento(terceiro, "estado");
          await acao(a, "recrutar", { cargo: "Comerciante", tenda: 0 });
          await acao(a, "anunciar", {
            tenda: 0,
            qtd: 1,
            preco: 4,
            minutos: 60,
            item: "água",
          });
          const oferta = vista.ofertas[0];
          function disputar(c) {
            return new Promise((resolve, reject) => {
              const timeout = setTimeout(
                () => reject(Error("compra concorrente")),
                5000,
              );
              const fim = (resultado) => {
                clearTimeout(timeout);
                c.off("estado", estado);
                c.off("aviso", aviso);
                resolve(resultado);
              };
              const estado = (w) => {
                if (w.eu.sequencia === 1) {
                  if (c === b) outra = w;
                  fim("comprado");
                }
              };
              const aviso = (msg) => fim(msg);
              c.on("estado", estado);
              c.once("aviso", aviso);
              c.emit("acao", {
                tipo: "comprar",
                id: oferta.id,
                preco: oferta.preco,
                seq: 1,
                qtd: 1,
              });
            });
          }
          const resultados = await Promise.all([
            disputar(b),
            disputar(terceiro),
          ]);
          assert.deepEqual(resultados.sort(), [
            "Oferta indisponível.",
            "comprado",
          ]);
          const [[r]] = await db.query(
            "SELECT partida FROM temporada WHERE id=?",
            [t.id],
          );
          const v = JSON.parse(r.partida);
          assert.equal(v.remessas.length, 1);
          assert.equal(v.jogadores[1].den, 89);
          assert.equal(v.jogadores[2].den + v.jogadores[3].den, 196);
          terceiro.close();
        }
        if (indice < 2) {
          await acao(a, "abrir");
          await acao(a, "usar", { carta: 7 });
          assert.equal(vista.eu.mochila.alimento, indice === 0 ? 8 : 3);
          while (vista.recursos[0].golpes < 3)
            await acao(a, "coletar", { indice: 0 });
          await acao(a, "coletar", { indice: 0 });
          await acao(a, "serrar");
          await acao(a, "entregar", { item: "tábua", alvo: 2 });
          if (indice === 0)
            await assert.rejects(
              acao(a, "planta", { obra: "Casa", x: 2.8, z: 4 }),
              /território/,
            );
          else {
            await acao(a, "planta", { obra: "Casa", x: 2.8, z: 4 });
            const casa = vista.obras.findIndex((o) => o.tipo === "Casa");
            assert.ok(casa >= 0);
            await acao(b, "construir", { indice: casa });
            for (let i = 0; i < 3; i++)
              await acao(a, "construir", { indice: casa });
          }
        }
        if (indice === 0) {
          assert.ok(!vista.fim);
          const f = vista.bandeiras[0];
          a.emit("posicao", { x: f.x, z: f.z });
          b.emit("posicao", { x: f.x, z: f.z });
          await Promise.all([acao(a, "conquistar"), acao(b, "conquistar")]);
          const [[disputa]] = await db.query(
            "SELECT partida FROM temporada WHERE id=?",
            [t.id],
          );
          const concurso = JSON.parse(disputa.partida).bandeiras[0];
          assert.equal(concurso.dono, null);
          assert.ok(concurso.tomada.pausada);
          const vencedor = concurso.tomada.id;
          assert.equal(concurso.tomada.rival, 3 - vencedor);
          await esperar(600);
          (vencedor === 1 ? b : a).emit("posicao", { x: f.x, z: f.z + 4 });
          const fim = await new Promise((resolve, reject) => {
            const timer = setTimeout(
              () => reject(Error("Bandeira não confirmada")),
              21000,
            );
            b.on("estado", (w) => {
              if (!w.fim) return;
              clearTimeout(timer);
              resolve(w);
            });
          });
          assert.equal(fim.bandeiras[0].dono, vencedor);
          assert.equal(fim.bandeiras[0].historico.length, 1);
        }
        if (indice === 2) {
          assert.equal(vista.eu.creditos, 1);
          assert.equal(vista.eu.total, 10);
          assert.equal(outra.eu.total, 10);
          await assert.rejects(
            acao(b, "ensaio", { op: "Chegada" }),
            /indisponível/,
          );
          const disputa = await Promise.allSettled([
            acao(a, "instalar", { ponte: 0, encaixe: 0, pilha: 1 }),
            acao(b, "instalar", { ponte: 0, encaixe: 0, pilha: 1 }),
          ]);
          assert.equal(
            disputa.filter((r) => r.status === "fulfilled").length,
            1,
          );
          await acao(a, "reunir");
          assert.equal(vista.pontes[0].liberada, false);
          await acao(b, "reunir");
          assert.equal(outra.pontes[0].liberada, true);
        }
        if (indice === 3) {
          await acao(a, "abrir");
          for (let i = 0; i < 2; i++) await acao(a, "deck", { carta: 4 });
          await acao(a, "duelo", { alvo: 2 });
          await acao(a, "jogar", { carta: 4 });
          await acao(b, "jogar", { carta: -1 });
          await acao(a, "jogar", { carta: 4 });
        }
        if (indice === 4) await acao(b, "missao");
        const [[row]] = await db.query(
          "SELECT partida FROM temporada WHERE id=?",
          [t.id],
        );
        const salvo = JSON.parse(row.partida);
        if (indice === 2) {
          assert.ok(!salvo.fim);
          assert.equal(salvo.pontes[0].feitas, 1);
          assert.equal(salvo.pilhas[0].n, 1);
        } else assert.ok(salvo.fim, modo);
        assert.equal(Object.keys(salvo.jogadores).length, indice === 0 ? 3 : 2);
        a.close();
        b.close();
        await esperar(200);
      });
    }
    const nivel = await call(1, av);
    assert.ok(nivel.progresso.nivel >= 4);
    await db.query("UPDATE cosmetico SET requisito=4 WHERE item='coral'");
    await call(1, av, { visual: { ...visual, camisa: "coral" } });
    await db.query("UPDATE cosmetico_mensal SET mes=? WHERE item='estrelas'", [
      hoje().slice(0, 7),
    ]);
    await db.query("INSERT INTO acesso_cosmetico VALUES(1,?)", [
      hoje().slice(0, 7),
    ]);
    await Promise.all([call(1, av), call(1, av)]);
    assert.equal(
      (
        await db.query(
          "SELECT * FROM armario WHERE usuario=1 AND item='estrelas'",
        )
      )[0].length,
      1,
    );
    await migration("down");
    assert.equal((await call(1, "/comunidade")).length, 8);
  },
);
