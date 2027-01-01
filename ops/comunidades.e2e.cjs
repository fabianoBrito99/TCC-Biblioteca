const { createRequire } = require("module"),
  req = createRequire(process.cwd() + "/api/main.js");
const { chromium } = require("playwright"),
  mysql = req("mysql2"),
  fs = require("fs"),
  express = req("express"),
  assert = require("node:assert/strict");
const { randomUUID } = require("crypto");
const jornada = ["uniao", "celular", "ensaio"].includes(process.env.VISTA);
const socketPath = process.env.TEMPORADAS_TEST_SOCKET;
assert.ok(
  socketPath?.startsWith("/tmp/"),
  "Use uma instância descartável em /tmp",
);
const opts = {
  socketPath,
  user: "root",
  multipleStatements: true,
  dateStrings: true,
};
const root = mysql.createConnection(opts).promise();
const schema = "browser_test_" + randomUUID().replaceAll("-", "");
const pool = mysql.createPool({ ...opts, database: schema });
const db = pool.promise();
let browser,
  server,
  io,
  criado = false;
async function run() {
  await root.query("CREATE DATABASE " + schema);
  criado = true;
  for (const tabela of "comentarios comentarios_comunidade comentarios_livro comentarios_usuario comentarios_vistos comunidade comunidade_usuario objetivo progresso progressoobjetivo usuario curtida_comentario notificacoes".split(
    " ",
  )) {
    await db.query("CREATE TABLE " + tabela + " LIKE recuperacao." + tabela);
  }
  await db.query(fs.readFileSync("bancoDeDados/temporadas.up.sql", "utf8"));
  await db.query(
    fs.readFileSync("bancoDeDados/comunidade_interface.up.sql", "utf8"),
  );
  await db.query(fs.readFileSync("bancoDeDados/terra.up.sql", "utf8"));
  for (const n of "Comentarios Comentarios_Comunidade Comentarios_livro Comentarios_usuario Comentarios_vistos Comunidade Comunidade_usuario Objetivo Progresso ProgressoObjetivo Usuario".split(
    " ",
  ))
    await db.query("CREATE VIEW " + n + " AS SELECT * FROM " + n.toLowerCase());
  await db.query(
    "INSERT INTO usuario(id_usuario,nome_login) VALUES (1,'Teste')",
  );
  require.cache[req.resolve("./config/mysql.config")] = {
    exports: pool,
    loaded: true,
  };
  process.env.JWT_SECRET = randomUUID();
  const app = express();
  app.use(express.json(), req("./middlewares/security").validateRequestShape);
  app.use("/api", req("./routes/comunidade.routes"));
  app.use("/api/temporadas", req("./temporadas/router"));
  app.use("/api/notificacoes", (_, res) => res.json([]));
  app.use("/api/usuario", (_, res) =>
    res.json({ usuario: { tipo_usuario: "leitor" } }),
  );
  server = app.listen(4678, "127.0.0.1");
  if (process.env.VISTA === "reinos") {
    const game = req("./temporadas/mundo"),
      entrar = game.entrar;
    game.entrar = (w, ...args) => {
      const p = entrar(w, ...args);
      if (!w.tendaTeste) {
        w.tendaTeste = true;
        p.reforcos = 1;
        p.mochila.tábua = 4;
        w.recursos = w.recursos.filter(
          (r) => Math.hypot(r.x - 2.8, r.z + 3) > 3,
        );
        const banca = {
          x: 2.8,
          z: -3,
          dono: p.id,
          tipo: "Tenda",
          vida: 10,
          total: 3,
          etapa: 3,
        };
        const f = req("./temporadas/dominio").local(w, banca);
        f.dono = p.id;
        Object.assign(p, { x: f.x, z: f.z });
        w.obras.push(banca);
      }
      return p;
    };
  }
  if (process.env.VISTA === "nado") {
    const game = req("./temporadas/mundo"),
      entrar = game.entrar;
    game.entrar = (w, ...args) => {
      const p = entrar(w, ...args);
      if (!w.inicioCanal) {
        w.inicioCanal = true;
        Object.assign(p, { x: 46, z: 0, nadando: true, heroi: "Neemias" });
        p.vitais.energia = 0;
      }
      return p;
    };
  }
  if (["cabana", "atalhos", "oficina"].includes(process.env.VISTA)) {
    const game = req("./temporadas/mundo"),
      entrar = game.entrar;
    game.entrar = (w, ...args) => {
      const p = entrar(w, ...args);
      if (!w.canteiroTeste) {
        w.canteiroTeste = true;
        w.bandeiras[0].dono = p.id;
        w.recursos = w.recursos.filter((r) => Math.hypot(r.x, r.z - 1) > 2.5);
        w.bots = [];
        p.mochila.tronco = 2;
        if (process.env.VISTA === "oficina") {
          p.mochila.tábua = 8;
          Object.assign(w.suprimentos[0], { x: 1.55, z: 5.6 });
          w.recursos = [];
          p.x = 0;
          p.z = 4;
        }
      }
      return p;
    };
  }
  if (process.env.VISTA === "porto") {
    const game = req("./temporadas/mundo"),
      entrar = game.entrar;
    game.entrar = (w, ...args) => {
      const jogador = entrar(w, ...args);
      if (!w.posicionado) {
        // O barco fica atrás e à direita do jogador, fora da mira.
        Object.assign(jogador, { x: 29.6, z: 5 });
        w.posicionado = true;
      }
      return jogador;
    };
  }
  if (process.env.VISTA?.startsWith("rio")) {
    const game = req("./temporadas/mundo"),
      entrar = game.entrar;
    game.entrar = (w, ...args) => {
      const p = entrar(w, ...args);
      if (!w.captura) {
        w.captura = true;
        p.x = 11;
        p.z = 4.6;
        for (const [tipo, x, z] of [
          ["Canoa", 11, 1],
          ["Casa", 6, -1],
        ])
          w.obras.push({
            tipo,
            x,
            z,
            dono: p.id,
            etapa: 5,
            total: 5,
            vida: 10,
            solo: "rocha",
            rumo: 0,
            carga: {},
          });
      }
      return p;
    };
  }
  io = req("./temporadas/tempo")(server);
  let p;
  const url = "http://127.0.0.1:3467";
  async function iniciar() {
    browser = await chromium.launch({
      args: [
        "--disable-background-timer-throttling",
        "--disable-dev-shm-usage",
        "--use-gl=angle",
        "--use-angle=swiftshader",
      ],
      executablePath: process.env.CHROMIUM_PATH,
    });
    p = await browser.newPage({
      serviceWorkers:
        process.env.LARGURAS || process.env.VISTA === "celular"
          ? "allow"
          : "block",
      hasTouch: !!(process.env.LARGURAS || process.env.TOQUE),
      viewport: { width: 480, height: 520 },
    });
    if (["atalhos", "celular"].includes(process.env.VISTA))
      await p.addInitScript(() => {
        const obter = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (name, ...args) {
          if (name === "webgl2") return null;
          return obter.call(this, name, ...args);
        };
      });
    p.setDefaultTimeout(45000);
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 300));
    });
    p.on("dialog", (d) => d.accept());
    p.on("requestfailed", (r) =>
      console.log(new URL(r.url()).pathname, r.failure()?.errorText),
    );
    p.on("pageerror", (e) => console.log("erro", e.message.slice(0, 140)));
    p.on("response", (r) => {
      if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
    });
    await p.context().addCookies([
      {
        name: "token",
        url,
        value: req("jsonwebtoken").sign(
          { id: 1, tipo_usuario: "leitor" },
          process.env.JWT_SECRET,
          { expiresIn: "1h" },
        ),
      },
    ]);
    await p.addInitScript(() => localStorage.setItem("userId", "1"));
    if (process.env.LARGURAS || process.env.VISTA === "celular")
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "standalone", { value: true }),
      );
  }
  async function etapa(nome, fn) {
    for (let tentativa = 0; ; tentativa++) {
      try {
        if (!browser?.isConnected()) await iniciar();
        await fn();
        console.log("OK", nome);
        return;
      } catch (e) {
        if ((browser?.isConnected() && !p?.isClosed()) || tentativa >= 3)
          throw e;
        console.log("Sessão do Chromium interrompida", nome);
      }
    }
  }
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const fill = (name, x) =>
    p
      .locator('[name="' + name + '"]')
      .first()
      .fill(x);
  const link = (name) =>
    p.getByRole("link", { name, exact: true }).first().click();
  if (process.env.MUNDO) {
    await iniciar();
    const token = req("jsonwebtoken").sign(
      { id: 1, tipo_usuario: "leitor" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );
    async function post(path, body) {
      const r = await fetch("http://127.0.0.1:4678/api" + path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(body),
      });
      const json = await r.json();
      assert.ok(r.ok, JSON.stringify(json));
      return json;
    }
    const { id } = await post("/comunidade", {
      nome: "Peregrinos",
      tipo: "publica",
    });
    const caminho = "/temporadas/" + id;
    const inicio = req("./temporadas/regras").hoje(),
      fim = new Date(Date.parse(inicio) + 49 * 86400000)
        .toISOString()
        .slice(0, 10);
    await post(caminho + "/temporada", {
      inicio,
      fim,
      fases: [15, 25, 30, 20, 10],
      modo: jornada ? "Ninguém Fica Para Trás" : "Terra da Promessa",
      acoes: 5,
      limite: 5,
      xp: 50,
      minutos: 30,
      jogadores: jornada ? 5 : 20,
      npcs: 3,
      dificuldade: "Normal",
      regras: "Explorar",
      vitoria: "Construir",
      personagens: ["Neemias"],
    });
    await post(caminho + "/meta", {
      temporada: 1,
      titulo: "Ler",
      inicio,
      fim,
      alvo: 10,
      unidade: "páginas",
      periodo: "diário",
    });
    if (!process.env.SEM_LEITURA)
      await post(caminho + "/progresso", {
        meta: 1,
        quantidade: 10,
        chave: randomUUID(),
      });
    const av =
      fs
        .readFileSync("src/app/comunidade/avatar.ts", "utf8")
        .split("export const padrao: Visual = ")[1]
        .split("};")[0] + "}";
    const visual = JSON.parse(
      av.replace(/(\w+):/g, '"$1":').replace(/,\s*}/, "}"),
    );
    await post(caminho + "/avatar", {
      visual: { ...visual, modelo: "Feminino", cabelo: "coque" },
    });
  } else {
    await etapa("Grupo", async () => {
      if ((await db.query("SELECT id_comunidade FROM comunidade"))[0].length) {
        await p.goto(url + "/comunidade/peregrinos");
        return;
      }
      await p.goto(url + "/comunidade/v2");
      await p.waitForURL(url + "/comunidade");
      await p.locator("main,body").first().waitFor();
      await p.waitForTimeout(500);
      await click("+ Nova comunidade");
      await p.locator("form input").first().fill("Peregrinos");
      await p.locator("form input").nth(1).fill("Turma");
      await click("Criar Comunidade");
      await p.waitForURL("**/comunidade/peregrinos");
    });

    await etapa("Feed", async () => {
      if (!p.url().includes("peregrinos"))
        await p.goto(url + "/comunidade/peregrinos");
      await p.locator("input[name=publicacao]").fill("Leitura em grupo");
      await click("Publicar");
      await p.getByText("Leitura em grupo", { exact: true }).first().waitFor();
    });
    await db.query(
      "INSERT INTO usuario(id_usuario,nome_login) VALUES (2,'Outro')",
    );
    await db.query(
      "INSERT INTO comunidade_usuario(fk_id_comunidade,fk_id_usuario,status,nivel_acesso) SELECT id_comunidade,2,'aceito','membro' FROM comunidade",
    );
    if (process.env.LARGURAS) {
      await etapa("PWA", async () => {
        if (!p.url().includes("peregrinos"))
          await p.goto(url + "/comunidade/peregrinos");
        assert.equal(
          await p.evaluate(
            async () => (await (await fetch("/manifest.json")).json()).display,
          ),
          "standalone",
        );
        await p.evaluate(async () => {
          await navigator.serviceWorker.register("/sw.js");
          await navigator.serviceWorker.ready;
        });
      });
      for (const aba of [
        "Metas",
        "Registrar",
        "Jogos",
        "Avatar",
        "Chat",
        "Feed",
      ]) {
        await etapa(aba, async () => {
          if (!p.url().includes("peregrinos"))
            await p.goto(url + "/comunidade/peregrinos");
          await link(aba);
          await p
            .locator("nav[aria-label=Comunidade] [aria-current]")
            .filter({ hasText: aba })
            .waitFor();
          for (const width of process.env.LARGURAS.split(",").map(Number)) {
            await p.setViewportSize({ width, height: 820 });
            await p.waitForTimeout(125);
            const size = await p.evaluate(() => [
              document.documentElement.scrollWidth,
              innerWidth,
              getComputedStyle(
                document.querySelector("nav[aria-label=Comunidade]"),
              ).position,
            ]);
            if (size[0] > width)
              console.log(
                aba,
                size,
                await p.evaluate(() =>
                  Array.from(document.querySelectorAll("*"))
                    .filter(
                      (e) => e.getBoundingClientRect().right > innerWidth + 1,
                    )
                    .map((e) => e.className)
                    .slice(0, 4),
                ),
              );
            assert.deepEqual(size, [width, width, "fixed"]);
          }
        });
      }
    }
    if (process.env.LARGURAS) return;
    await etapa("Chat", async () => {
      if (!p.url().includes("peregrinos"))
        await p.goto(url + "/comunidade/peregrinos");
      await p.setViewportSize({ width: 375, height: 820 });
      await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({ path: "/tmp/terra/feed.png" });
      await link("Chat");
      await p.waitForURL("**?aba=chat");
      await p.reload();
      await fill("mensagem", "Olá turma");
      await click("Enviar");
      await p.getByText("Olá turma", { exact: true }).first().waitFor();
      await p.getByLabel("Conversa", { exact: true }).selectOption("2");
      await fill("mensagem", "Mensagem privada");
      await click("Enviar");
      await p.getByText("Mensagem privada", { exact: true }).first().waitFor();
    });
    await etapa("Avatar", async () => {
      if (!p.url().includes("peregrinos"))
        await p.goto(url + "/comunidade/peregrinos");
      await p.setViewportSize({ width: 375, height: 820 });
      await link("Jogos");
      await link("Meu personagem e guarda-roupa");
      await click("Feminino 1");
      await click("Girar");
      await click("Cabelo");
      await click("Cachos");
      await click("Degradê médio");
      await p.waitForTimeout(500);
      await p.screenshot({ path: "/tmp/terra/editor.png" });
      await click("Salvar personagem");
      await p.getByText("Personagem salvo.").waitFor();
      await p.reload();
      await p.locator("canvas").first().waitFor();
      assert.equal(
        await p
          .locator('[data-campo="modelo"][aria-pressed="true"]')
          .innerText(),
        "Feminino",
      );
    });
    await etapa("Treino", async () => {
      if (!p.url().includes("peregrinos"))
        await p.goto(url + "/comunidade/peregrinos");
      if (!(await db.query("SELECT id FROM temporada"))[0].length) {
        await link("Configurações");
        await link("Temporadas");
        await fill(
          "fim",
          new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10),
        );
        await fill("regras", "Respeito");
        await fill("vitoria", "Construir");
        await click("Salvar temporada");
        await p.getByText("Dados salvos.").waitFor();
      } else await link("Configurações");
      await link("Simulações");
      const treino = p.getByLabel(/Partida de treino/);
      await treino.selectOption({ label: "Confronto de Cartas" });
      await p.getByText(/Treino privado · dia 1\//).waitFor();
      await click("Próximo dia");
      await p.getByText(/Treino privado · dia 2\//).waitFor();
      await click("Sair da sala");
      assert.equal(
        (await db.query("SELECT partida FROM temporada"))[0][0].partida,
        null,
      );
    });
    await etapa("Metas", async () => {
      if (!p.url().includes("peregrinos"))
        await p.goto(url + "/comunidade/peregrinos");
      const [metas] = await db.query("SELECT id FROM meta_temporada");
      if (metas.length === 0) {
        await link("Metas");
        await p.getByText("Adicionar meta", { exact: true }).click();
        await fill("titulo", "Livro");
        await fill("alvo", "10");
        await click("Criar meta");
        await p
          .getByText(/0 de 10/)
          .first()
          .waitFor();
      }
      if (metas.length < 2) {
        await link("Metas");
        await link("Adicionar meta");
        await fill("titulo", "Leitura coletiva");
        await fill("alvo", "15");
        await p.locator("[name=coletiva]").check();
        await click("Criar meta");
        await p
          .getByText(/0 de 15/)
          .first()
          .waitFor();
      }
    });
    await etapa("Registrar", async () => {
      if (!p.url().includes("peregrinos"))
        await p.goto(url + "/comunidade/peregrinos");
      const [regs] = await db.query("SELECT id FROM registro_temporada");
      if (!regs.length) {
        await link("Registrar");
        await fill("quantidade", "4");
        await click("Registrar");
        await p.getByText(/Registrado!/).waitFor();
        await link("Metas");
        await p
          .getByText(/4 de 10/)
          .first()
          .waitFor();
      }
      if (regs.length < 2) {
        await link("Registrar");
        await fill("quantidade", "6");
        await click("Registrar");
        await p.getByText(/Registrado!/).waitFor();
      }
      await link("Metas");
      await p
        .getByText(/10 de 15/)
        .first()
        .waitFor();
      await p.getByText(/Meta concluída!/).waitFor();
    });
  }
  if (process.env.SEM_PARTIDA) return;
  await etapa("Partida", async () => {
    if (!p.url().includes("peregrinos"))
      await p.goto(url + "/comunidade/peregrinos");
    await p.setViewportSize(
      process.env.PAISAGEM
        ? { width: 840, height: 390 }
        : process.env.TOQUE
          ? { width: 390, height: 840 }
          : { width: 960, height: 760 },
    );
    if (jornada) {
      const treino = process.env.VISTA === "ensaio",
        cel = process.env.VISTA === "celular";
      if (cel) {
        assert.equal(
          await p.evaluate(async () => {
            await navigator.serviceWorker.register("/sw.js");
            await navigator.serviceWorker.ready;
            return (await (await fetch("/manifest.json")).json()).display;
          }),
          "standalone",
        );
        console.log("PWA com manifesto e service worker ativo");
      }
      if (treino) {
        await link("Configurações");
        await link("Simulações");
        await p
          .getByLabel(/Partida de treino/)
          .selectOption({ value: "Ninguém Fica Para Trás" });
      } else {
        await link("Jogos");
        await click("Entrar na partida");
      }
      const tela = p.locator("canvas[data-motor][data-pronto]").first();
      await tela.waitFor({ timeout: 90000 });
      assert.equal(await tela.getAttribute("data-camera"), "terceira");
      await click("Tela cheia");
      if (!cel) await p.locator("canvas[data-estavel]").first().waitFor();
      const foto = async (nome) => {
        if (nome === "monte") await p.locator("canvas[data-retrato]").waitFor();
        if (nome !== "monte") {
          await p.locator("canvas[data-estavel]").first().waitFor();
          assert.equal(await tela.getAttribute("data-motor"), "webgl2");
          assert.equal(
            await tela.evaluate((c) => c.getContext("webgl2").isContextLost()),
            false,
          );
        }
        await p.waitForTimeout(1700);
        await p
          .getByText("Não foi possível exibir a floresta")
          .waitFor({ state: "hidden" });
        await p.screenshot({
          type: "jpeg",
          quality: 88,
          path:
            (process.env.FOTOS_UNIAO || require("path").dirname(socketPath)) +
            "/" +
            nome +
            ".jpg",
        });
      };
      if (treino) {
        await click("Simular");
        await p
          .getByRole("dialog")
          .getByLabel("Participantes", { exact: true })
          .fill("30");
        await p
          .getByRole("dialog")
          .getByLabel("Dias", { exact: true })
          .fill("10");
        await click("Reiniciar");
        await p.waitForTimeout(1250);
        await click("Simular");
        await click("Ponte pronta");
        await p.waitForTimeout(1200);
        await click("Simular");
        await click("Ver arquipélago");
        await p.locator("canvas[data-aerea]").waitFor();
        await foto("ilhas");
        await click("Voltar à trilha");
        await click("Simular");
        await p
          .getByRole("dialog")
          .getByLabel("Participantes", { exact: true })
          .fill("5");
        await click("Reiniciar");
        await p.waitForTimeout(1300);
        await click("Simular");
        await click("Bosque");
        for (let i = 0; i < 3; i++) {
          await p
            .getByRole("button", {
              name: new RegExp("Cortar madeira · " + i + "/3"),
            })
            .click();
        }
        await p.getByRole("button", { name: /Levar tora/ }).click();
        await p.locator('canvas[data-carga="tronco"]').waitFor();
        await foto("carga");
        await p.getByRole("button", { name: /Largar tronco/ }).click();
        await p.locator('canvas[data-carga="livre"]').waitFor();
        for (const op of [
          "Clareira",
          "Ponte parcial",
          "Ponte pronta",
          "Reunir equipe",
          "Chegada",
        ]) {
          await click("Simular");
          await click(op);
          await p.waitForTimeout(1700);
          if (op === "Ponte parcial") await foto("travessia");
          if (op === "Ponte pronta") await foto("ponte");
        }
        await p
          .getByText("Ninguém ficou para trás", { exact: true })
          .first()
          .waitFor();
        await foto("monte");
        assert.equal(
          (await db.query("SELECT partida FROM temporada"))[0][0].partida,
          null,
        );
        console.log("Ensaio e cerimônia sem partida real");
      } else {
        if (cel) {
          assert.equal(await tela.getAttribute("data-motor"), "econômico");
          await p.getByRole("button", { name: "Mapa", exact: true }).tap();
          await p.locator("svg[aria-label='Áreas exploradas']").waitFor();
          await click("Fechar");
          await p.setViewportSize({ width: 390, height: 840 });
          await p.getByRole("button", { name: "Mochila", exact: true }).tap();
          await p.getByRole("dialog", { name: "Mochila" }).waitFor();
          await click("Fechar");
          console.log("WebGL 1 e toque em duas orientações");
        } else {
          await foto("floresta");
          for (let k = 0; k < 5; k++) {
            const alvo = p
              .getByRole("button", {
                name: /Equipar |Capim ·|Galhos ·|Rocha ·|Tronco caído ·/,
              })
              .first();
            if (!(await alvo.count())) break;
            await alvo.click();
            await p.waitForTimeout(900);
            const [[r]] = await db.query("SELECT partida FROM temporada");
            if (JSON.parse(r.partida).jogadores[1].trilhas) break;
          }
          const [[r]] = await db.query("SELECT partida FROM temporada");
          assert.ok(JSON.parse(r.partida).jogadores[1].trilhas);
          await click("Mapa");
          await foto("carta");
          await click("Fechar");
          console.log("Trilha 3D gravada e carta de exploração");
        }
      }
      return;
    }
    if (process.env.VISTA === "barba") {
      await link("Avatar");
      await click("Masculino 2");
      await click("Cabelo");
      await click("Crespo com degradê");
      await click("Barba");
      await p
        .getByRole("button", { name: /^Barba cheia/ })
        .first()
        .click();
      await p.waitForTimeout(550);
      await p.screenshot({ path: "/tmp/terra/shots/barba.png" });
      await click("Girar");
      await click("Mudar iluminação");
      await p.waitForTimeout(600);
      await p.screenshot({ path: "/tmp/terra/shots/lateral.png" });
      return;
    }
    if (process.env.VISTA === "detalhes") {
      const falhas = [];
      p.on("console", (m) => {
        if (m.type() === "error" && /shader|webgl|program/i.test(m.text()))
          falhas.push(m.text().slice(0, 260));
      });
      p.on("pageerror", (e) => falhas.push(e.message));
      p.on("response", (r) => {
        if (r.url().includes("/terra/") && r.status() >= 400)
          falhas.push(r.url());
      });
      await link("Avatar");
      await click("Cabelo");
      await click("Cachos");
      await click("Costas");
      await click("Coque");
      await click("Degradê alto");
      await click("Perfil");
      await click("Militar");
      await click("Rosto");
      await click("Boca");
      await click("Aberta");
      await click("Extras");
      await p
        .locator('[data-campo="chapeu"]')
        .filter({ hasText: "Chapéu de palha" })
        .click();
      await click("Acessório");
      await click("Colar");
      await click("Óculos");
      await click("Perfil");
      await click("Chapéu");
      await click("Sem chapéu");
      await click("Salvar personagem");
      await p.getByText("Personagem salvo.").waitFor();
      const [[registro]] = await db.query(
        "SELECT visual FROM avatar_usuario WHERE usuario=1",
      );
      const salvo =
        typeof registro.visual === "string"
          ? JSON.parse(registro.visual)
          : registro.visual;
      assert.equal(salvo.acessorio, "oculos");
      assert.equal(salvo.cabelo, "militar");
      assert.equal(salvo.boca, "Aberta");
      assert.equal(salvo.chapeu, "livre");
      assert.ok(
        await p
          .locator("canvas")
          .first()
          .evaluate((c) => {
            const gl = c.getContext("webgl2");
            return gl && !gl.isContextLost() && gl.getError() === gl.NO_ERROR;
          }),
      );
      assert.deepEqual(falhas, []);
      console.log("Detalhes validados e salvos");
      return;
    }
    if (process.env.VISTA === "atelie") {
      const falhas = [];
      p.on("console", (m) => {
        if (m.type() === "error" && /shader|webgl|program/i.test(m.text()))
          falhas.push(m.text().slice(0, 220));
      });
      p.on("pageerror", (e) => falhas.push(e.message));
      await link("Avatar");
      await click("Feminino 3");
      await click("Biotipo");
      await click("Forte");
      await click("Perfil");
      await click("Costas");
      await click("Frente");
      await click("Rosto");
      await click("Diamante");
      await click("Cabelo");
      await click("Cachos");
      await p.waitForTimeout(500);
      await p
        .locator("canvas")
        .first()
        .evaluate((c) => {
          const ext = c.getContext("webgl2").getExtension("WEBGL_lose_context");
          c.addEventListener(
            "webglcontextrestored",
            () => (c.dataset.restaurado = "1"),
            { once: true },
          );
          ext.loseContext();
          setTimeout(() => ext.restoreContext(), 450);
        });
      await p.locator('canvas[data-restaurado="1"]').waitFor();
      await click("Chanel");
      await click("Roupas");
      await click("Jaqueta");
      await click("Salvar personagem");
      await p.getByText("Personagem salvo.").waitFor();
      const [[registro]] = await db.query(
        "SELECT visual FROM avatar_usuario WHERE usuario=1",
      );
      const salvo =
        typeof registro.visual === "string"
          ? JSON.parse(registro.visual)
          : registro.visual;
      assert.equal(salvo.modelo, "Feminino");
      assert.equal(salvo.corpo, "Forte");
      assert.equal(salvo.rosto, "Diamante");
      assert.equal(salvo.cabelo, "chanel");
      assert.equal(salvo.camisa, "jaqueta");
      assert.deepEqual(falhas, []);
      console.log(
        "Avatar restaurado e salvo após troca de pose, corte e biotipo",
      );
      return;
    }
    if (process.env.VISTA === "editor") {
      await link("Avatar");
      await click("Aproximar");
      await click("Cabelo");
      await click("Cachos");
      await p.waitForTimeout(800);
      await p.screenshot({ path: "/tmp/terra/shots/editor.png" });
      await p
        .locator("canvas")
        .first()
        .evaluate((c) => {
          const loss = c
            .getContext("webgl2")
            .getExtension("WEBGL_lose_context");
          if (!loss) throw Error("Sem extensão");
          c.addEventListener(
            "webglcontextrestored",
            () => (c.dataset.restaurado = "1"),
            { once: true },
          );
          loss.loseContext();
          setTimeout(() => loss.restoreContext(), 450);
        });
      await p.locator('canvas[data-restaurado="1"]').waitFor();
      console.log("Recuperação WebGL confirmada");
      await click("Degradê médio");
      await p.waitForTimeout(600);
      await p.screenshot({ path: "/tmp/terra/shots/recuperado.png" });
      return;
    }
    await link("Jogos");
    await click("Entrar na partida");
    await p.locator("canvas[tabindex]").first().waitFor();

    console.log(
      "WebGL",
      await p
        .locator("canvas[tabindex]")
        .first()
        .evaluate((c) => [c.width, c.height, !!c.getContext("webgl2")]),
    );
    if (process.env.VISTA) {
      const prefix = "/tmp/terra/shots/" + process.env.VISTA;
      if (process.env.SEM_LEITURA)
        await p
          .getByText(/Tempo e ações livres/)
          .first()
          .waitFor();
      await click("Tela cheia");
      if (process.env.VISTA === "oficina") {
        await p
          .locator('canvas[data-pronto="1"]')
          .first()
          .waitFor({ timeout: 85000 });
        await click("Abrir baú · machado + Reforço · E");
        await p
          .getByRole("button", { name: /Abrir baú/ })
          .waitFor({ state: "hidden" });
        const saque = await jogadorAtual();
        assert.ok(saque.reforcos && saque.mochila.machado);
        console.log("Baú, carta de Reforço e machado confirmados");
        await click("Catálogo de atalhos");
        await p
          .getByRole("dialog", { name: "Catálogo rápido" })
          .getByRole("button", { name: /^Parede/ })
          .click();
        await click("Assentar · F");
        for (let i = 0; i < 2; i++) {
          await p.waitForTimeout(700);
          await click("Encaixar tábua · F");
          if (!i)
            await p.locator('progress[value="1"][max="2"]').first().waitFor();
        }
        console.log("Parede concluída");
        await click("Pintar · Parede");
        await click("Fundo 3");
        const c = p.getByLabel("Desenhar símbolo");
        await c.scrollIntoViewIfNeeded();
        const rect = await c.boundingBox();
        await p.touchscreen.tap(
          rect.x + rect.width * 0.5,
          rect.y + rect.height * 0.5,
        );
        await p.mouse.move(
          rect.x + rect.width * 0.2,
          rect.y + rect.height * 0.7,
        );
        await p.mouse.down();
        await p.mouse.move(
          rect.x + rect.width * 0.7,
          rect.y + rect.height * 0.2,
          { steps: 8 },
        );
        await p.mouse.up();
        await click("Aplicar pintura");
        for (let i = 0; i < 16; i++) {
          await p.waitForTimeout(800);
          const [[row]] = await db.query("SELECT partida FROM temporada");
          const obra = JSON.parse(row.partida).obras.find(
            (o) => o.tipo === "Parede",
          );
          if (!obra?.pintura) continue;
          assert.equal(obra.pintura.cor, 2);
          assert.equal(obra.pintura.tracos.length, 2);
          assert.ok(obra.pintura.tracos[1].length > 4);
          await p.waitForTimeout(900);
          await p.locator('canvas[data-pronto="1"]').first().waitFor();
          console.log("Símbolo por toque e mouse salvo na partida");
          for (const nome of ["Quina", "Cobrir"]) {
            await click(nome);
            await click("Assentar · F");
            for (let j = 0; j < 2; j++) {
              await p.waitForTimeout(700);
              await click("Encaixar tábua · F");
              if (!j)
                await p
                  .locator('progress[value="1"][max="2"]')
                  .first()
                  .waitFor();
            }
            console.log(nome, "assentado");
          }
          await p
            .getByText(/Teto · 2\/2/)
            .first()
            .waitFor();
          const [[apos]] = await db.query("SELECT partida FROM temporada");
          const estruturas = JSON.parse(apos.partida).obras.filter(
            (o) => o.vida,
          );
          assert.ok(
            estruturas.some(
              (o) =>
                o.tipo === "Parede" && Math.abs(o.rumo - Math.PI / 2) < 0.001,
            ),
          );
          assert.ok(estruturas.some((o) => o.tipo === "Teto"));
          console.log("Quina e cobertura concluídas sem mochila");
          return;
        }
        throw Error("Pintura ausente na partida");
      }
      if (process.env.VISTA === "atalhos") {
        const cena = p.locator(
          'canvas[data-modo="economico"][data-pronto="1"][data-api="webgl"][data-camera="terceira"]',
        );
        await cena.waitFor({ timeout: 85000 });
        assert.ok(
          await cena.evaluate(
            (c) =>
              Number(c.dataset.triangulos) > 1000 &&
              c.getContext("webgl").getError() === 0,
          ),
        );
        console.log(
          "WebGL 1 em terceira pessoa",
          await cena.evaluate((c) => ({ ...c.dataset })),
        );
        await click("Catálogo de atalhos");
        await click("Editar posição 4");
        await p
          .getByRole("dialog", { name: "Catálogo rápido" })
          .getByRole("button", { name: /^Cerca/ })
          .click();
        await p.getByRole("button", { name: "Atalho 4 · Cerca" }).waitFor();
        console.log("Posição 4 configurada");
        for (let j = 0; j < 2; j++) {
          await click("Atalho 2 · Serrar");
          await p.waitForTimeout(1100);
        }
        await click("Atalho 3 · Casa");
        await click("Assentar · F");
        for (let i = 1; i <= 4; i++) {
          await p.waitForTimeout(450);
          await click("Encaixar tábua · F");
          if (i < 4)
            await p
              .locator('progress[value="' + i + '"][max="4"]')
              .first()
              .waitFor();
          console.log("Etapa", i);
        }
        await p
          .getByText(/Casa · 4\/4/)
          .first()
          .waitFor();
        console.log("3D econômico, atalhos e obra completa confirmados");
        return;
      }
      if (["nado", "reinos"].includes(process.env.VISTA)) {
        const cena = p.locator('canvas[data-camera="terceira"]');
        await cena.waitFor({ timeout: 80000 });
        if (process.env.TOQUE) {
          assert.equal(await cena.getAttribute("data-modo"), "compacto");
          console.log(
            "Perfil móvel 3D",
            await cena.evaluate((c) => ({ ...c.dataset })),
          );
        }
        if (process.env.VISTA === "nado") {
          await p.locator('canvas[data-postura="horizontal"]').waitFor();
          console.log("Nado horizontal confirmado");
          if (process.env.CAPTURAS)
            await p.screenshot({
              type: "jpeg",
              quality: 72,
              path: "/tmp/ilhacv/nado.jpg",
            });
          await cena.focus();
          await p.keyboard.down("d");
          await p
            .locator('canvas[data-nado="false"]')
            .waitFor({ timeout: 165000 });
          for (let j = 0; j < 70; j++) {
            await p.waitForTimeout(1000);
            const [[r]] = await db.query("SELECT partida FROM temporada");
            if (JSON.parse(r.partida).jogadores[1].x >= 49) break;
          }
          await p.keyboard.up("d");
          await p.waitForTimeout(4400);
          const [[row]] = await db.query("SELECT partida FROM temporada");
          assert.ok(JSON.parse(row.partida).jogadores[1].x >= 49);
          console.log("Desembarque sem energia confirmado");
          assert.ok(
            await cena.evaluate((c) => !c.getContext("webgl2").isContextLost()),
          );
          return;
        }
        await p.getByRole("button", { name: /^Reforçar/ }).click();
        await p.getByText("Reforço ativo", { exact: true }).first().waitFor();
        await click("Mochila");
        const bolsa = p.getByRole("dialog", { name: "Inventário" });
        const material = bolsa.getByLabel("Material do depósito");
        await material.selectOption("tábua");
        await bolsa
          .getByRole("button", { name: "Guardar", exact: true })
          .first()
          .click();
        await material
          .locator("option[value='tábua']")
          .filter({ hasText: /depósito 1$/ })
          .waitFor({ state: "attached" });
        await bolsa
          .getByRole("button", { name: "Retirar", exact: true })
          .first()
          .click();
        await material
          .locator("option[value='tábua']")
          .filter({ hasText: /depósito 0$/ })
          .waitFor({ state: "attached" });
        console.log("Reforço, depósito e retirada confirmados");
        await bolsa
          .locator("summary")
          .filter({ hasText: /Territórios e comércio/ })
          .click();
        await click("Anunciar terreno e construções");
        await bolsa
          .getByText(/À venda · [0-9]+ D/)
          .first()
          .waitFor();
        await click("Retirar anúncio");
        await bolsa
          .getByRole("button", { name: "Anunciar terreno e construções" })
          .waitFor();
        console.log("Anúncio e retirada do terreno confirmados");
        await click("Tenda");
        await click("Recrutar comerciante · 15 D");
        await bolsa
          .getByText(/Tenda .*Aberta/)
          .first()
          .waitFor();
        await click("Ofertas");
        await click("Publicar lote");
        await bolsa.getByText(/Cancelar e separar/).waitFor();
        console.log("Mercado confirmado");
        if (process.env.CAPTURAS)
          await p.screenshot({
            type: "jpeg",
            quality: 67,
            path: "/tmp/ilhacv/comercio.jpg",
          });
        await click("Cancelar e separar para retirada");
        await click("Carga");
        await bolsa
          .getByText(/Disponível/)
          .first()
          .waitFor();
        await click("Retirar 1");
        await click("Fechar mochila");
        await click("Gerir · Tenda");
        await click("Ampliar para loja · 3 tábuas");
        await click("Prateleira · 12 D · 0/3");
        await p
          .getByRole("button", { name: "Prateleira · 12 D · 1/3" })
          .waitFor();
        await click("Expor por 24 h");
        const balcao = p.getByRole("dialog", { name: "Balcão" });
        await balcao
          .getByText(/D cada/)
          .first()
          .waitFor();
        await click("Fechar painel");
        await p.getByRole("button", { name: "Gerir · Loja" }).waitFor();
        console.log("Loja ampliada com prateleira e exposição");
        await p.keyboard.press("m");
        await click("Maximizar");
        await p.waitForTimeout(800);
        if (process.env.CAPTURAS)
          await p.screenshot({
            type: "jpeg",
            quality: 67,
            path: "/tmp/ilhacv/mapa.jpg",
          });
        await click("Fechar mapa");
        assert.ok(
          await cena.evaluate((c) => !c.getContext("webgl2").isContextLost()),
        );
        if (process.env.TOQUE) {
          await cena.evaluate((c) =>
            c
              .getContext("webgl2")
              .getExtension("WEBGL_lose_context")
              .loseContext(),
          );
          const rec = p.locator(
            'canvas[data-modo="economico"][data-camera="terceira"][data-pronto="1"]',
          );
          await rec.waitFor({ timeout: 90000 });
          assert.ok(
            await rec.evaluate(
              (c) =>
                c.getContext("webgl2").getError() === 0 &&
                Number(c.dataset.triangulos) > 1000,
            ),
          );
          await click("Câmera");
          await p
            .locator('canvas[data-modo="economico"][data-camera="primeira"]')
            .waitFor();
          await click("Câmera");
          await rec.waitFor();
          await p.getByRole("button", { name: "Gerir · Loja" }).waitFor();
          console.log("Recuperação 3D sem sair da sala confirmada");
        }
        return;
      }
      if (process.env.VISTA === "ilhas") {
        const tela = p.locator("canvas[tabindex]").first();
        await p.locator('canvas[data-camera="terceira"]').waitFor();
        await p
          .getByText(/⚑ Ararate/)
          .first()
          .waitFor();
        await click("Câmera");
        await p.locator('canvas[data-camera="primeira"]').waitFor();
        await click("Câmera");
        await p.locator('canvas[data-camera="terceira"]').waitFor();
        await p
          .getByText(/Cortar madeira/)
          .first()
          .waitFor();
        await click("Coletar");
        await p
          .getByText(/Cortar madeira · 1/)
          .first()
          .waitFor();
        await p.waitForFunction(
          () =>
            performance
              .getEntriesByType("resource")
              .filter((r) => r.name.includes("/terra/sons/")).length >= 10,
        );
        assert.ok(
          await tela.evaluate((c) => !c.getContext("webgl2").isContextLost()),
        );
        await click("Sair da tela cheia");
        return;
      }
      if (process.env.VISTA === "cabana") {
        await click("Mochila");
        const bolsa = p.getByRole("dialog", { name: "Inventário" });
        await bolsa.getByText(/Minha primeira cabana/).waitFor();
        for (let j = 0; j < 2; j++) {
          await click("Serrar 1 tronco");
          await p.waitForTimeout(1150);
        }
        await bolsa.getByRole("button", { name: /Assentar fundação/ }).click();
        for (const nome of [
          "Estrutura",
          "Paredes",
          "Telhado",
          "Cabana pronta",
        ]) {
          await bolsa
            .getByRole("button", {
              name: "Encaixar tábua · " + nome,
              exact: true,
            })
            .click();
          console.log("Encaixe", nome);
        }
        await bolsa
          .getByText(/Minha primeira cabana · Cabana pronta/)
          .waitFor();
        await click("Fechar mochila");
        await p.waitForTimeout(1600);
        const [[row]] = await db.query("SELECT partida FROM temporada");
        const casa = JSON.parse(row.partida).obras.find(
          (o) => o.tipo === "Casa",
        );
        assert.equal(casa.vida, 10);
        assert.equal(casa.etapa, 4);
        assert.ok(
          await p
            .locator("canvas[tabindex]")
            .evaluate((c) => !c.getContext("webgl2").isContextLost()),
        );
        return;
      }
      if (process.env.VISTA === "porto") {
        const entrar = p.getByRole("button", {
          name: "Entrar · Canoa",
          exact: true,
        });
        await entrar.waitFor();
        await p.keyboard.press("b");
        const sair = p
          .getByRole("button", { name: "Desembarcar", exact: true })
          .first();
        await sair.waitFor();
        assert.ok((await jogadorAtual()).barco);
        await p
          .locator('canvas[data-sentado="true"][data-remos="2"]')
          .waitFor();
        await sair.click();
        await entrar.waitFor();
        assert.equal((await jogadorAtual()).barco, 0);
        console.log("Embarque e desembarque por proximidade confirmados");
        return;
      }
      if (process.env.VISTA === "hud") {
        await p.waitForTimeout(1200);
        const viewport = await p
          .locator("canvas[tabindex]")
          .evaluate((el) => [el.clientWidth, el.clientHeight]);
        console.log("Tela", viewport);
        assert.ok(viewport[0] > viewport[1]);
        if (process.env.CAPTURAS) await p.screenshot({ path: prefix + ".png" });
        if (process.env.SEM_LEITURA) {
          for (
            let i = 0;
            i < 5 && !(await jogadorAtual()).mochila.tronco;
            i++
          ) {
            await click("Coletar");
            await p.waitForTimeout(1250);
          }
          const lenhador = await jogadorAtual();
          console.log("Troncos", lenhador.mochila.tronco);
          assert.ok(lenhador.mochila.tronco > 0);
          await click("Mochila");
          await p.getByRole("dialog", { name: "Inventário" }).waitFor();
          const inventario = p.getByRole("dialog", { name: "Inventário" });
          await inventario.getByText(/Canoas de teste/).waitFor();
          await inventario.getByText(/Pesca e oficina/).waitFor();
          await click("Mãos livres");
          await p.waitForTimeout(1300);
          assert.equal((await jogadorAtual()).equipado, "mãos");
        } else await click("Mochila");
        await click("Fechar mochila");
        const joy = p.getByRole("button", { name: "Joystick" });
        const box = await joy.boundingBox(),
          cdp = await p.context().newCDPSession(p);
        for (const [type, dx] of [
          ["touchStart", 0],
          ["touchMove", 32],
          ["touchEnd", 0],
        ]) {
          await cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints:
              type === "touchEnd"
                ? []
                : [
                    {
                      x: box.x + box.width / 2 + dx,
                      y: box.y + box.height / 2,
                    },
                  ],
          });
          if (dx) await p.waitForTimeout(3600);
        }
        // A posição só é persistida pelo ciclo de quatro segundos da sala.
        let player = await jogadorAtual();
        for (let i = 0; i < 24 && player.z >= 4; i++) {
          await p.waitForTimeout(250);
          player = await jogadorAtual();
        }
        console.log(
          "Adm",
          player.ilimitado,
          player.acoes,
          player.tempo,
          player.z,
        );
        assert.equal(player.ilimitado, true);
        assert.equal(player.acoes, 0);
        assert.equal(player.tempo, 0);
        assert.ok(player.z < 4);
        await click("Sair da tela cheia");
        return;
      }
      if (!fs.existsSync(prefix + ".png")) {
        await p.waitForTimeout(3200);
        console.log(
          "FPS",
          await p.locator("canvas[tabindex]").getAttribute("data-fps"),
        );
        await p.screenshot({ path: prefix + ".png" });
      }
      if (process.env.VISTA?.startsWith("rio")) return;
      if (!fs.existsSync(prefix + "-mapa.png")) {
        await p.keyboard.press("m");
        await click("Maximizar");
        await p.waitForTimeout(500);
        await p.screenshot({ path: prefix + "-mapa.png" });
        await click("Fechar mapa");
      }
      await click("Câmera");
      await p.waitForTimeout(750);
      await p.screenshot({ path: prefix + "-avatar.png" });
      await click("Sair da tela cheia");
      return;
    }
    async function jogadorAtual() {
      const [[row]] = await db.query("SELECT partida FROM temporada");
      return JSON.parse(row.partida).jogadores[1];
    }
    const salvo = await jogadorAtual();
    if (!salvo.mochila.tronco && !salvo.mochila.tábua) {
      await p.locator("canvas[tabindex]").first().scrollIntoViewIfNeeded();
      await p.waitForTimeout(750);
      await p.screenshot({
        path: process.env.TOQUE
          ? "/tmp/terra/toque.png"
          : "/tmp/terra/mundo.png",
      });
      if (!process.env.TOQUE) {
        await click("Alternar câmera");
        await p.locator("canvas[tabindex]").first().scrollIntoViewIfNeeded();
        await p.waitForTimeout(600);
        await p.screenshot({ path: "/tmp/terra/camera.png" });
        await click("Alternar câmera");
      }
      await p.locator("canvas[tabindex]").first().focus();
      if (process.env.TOQUE) {
        const joy = p.getByRole("button", { name: "Joystick" });
        await joy.scrollIntoViewIfNeeded();
        const box = await joy.boundingBox();
        const cdp = await p.context().newCDPSession(p);
        for (const [type, dy] of [
          ["touchStart", 0],
          ["touchMove", -31],
          ["touchEnd", 0],
        ]) {
          await cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints:
              type === "touchEnd"
                ? []
                : [
                    {
                      x: box.x + box.width / 2,
                      y: box.y + box.height / 2 + dy,
                    },
                  ],
          });
          if (dy) await p.waitForTimeout(650);
        }
      } else {
        await p.keyboard.down("w");
        await p.waitForTimeout(650);
        await p.keyboard.up("w");
      }
    }
    async function aguardar(predicado) {
      for (let i = 0; i < 60; i++) {
        const [[row]] = await db.query("SELECT partida FROM temporada");
        if (predicado(JSON.parse(row.partida).jogadores[1])) return;
        await p.waitForTimeout(100);
      }
      throw Error("A ação não foi persistida no prazo");
    }
    if (!salvo.mochila.tábua) {
      for (let i = 0; i < 4 && !salvo.mochila.tronco; i++) {
        if (process.env.TOQUE) await click("Coletar");
        else await p.keyboard.press("e");
        await aguardar(
          (player) => player.sequencia >= (salvo.sequencia || 0) + i + 1,
        );
        await p.waitForTimeout(285);
        const [[row]] = await db.query("SELECT partida FROM temporada");
        if (JSON.parse(row.partida).jogadores[1].mochila.tronco) break;
      }
      const [[r]] = await db.query("SELECT partida FROM temporada");
      const w = JSON.parse(r.partida);
      console.log(
        "Movimento",
        w.jogadores[1].z,
        "Coleta",
        w.jogadores[1].mochila.tronco,
      );
      assert.ok(w.jogadores[1].z < 4);
      assert.ok(w.jogadores[1].mochila.tronco > 0);
      await click("Serrar tronco");
      await aguardar((player) => player.mochila.tábua > 0);
    }
    if (!salvo.cartas.length) {
      await p
        .getByText(/Cartas e recompensas/)
        .first()
        .click();
      await click("Abrir pacote");
      await aguardar((player) => player.cartas.length === 3);
    }
    const [[result]] = await db.query("SELECT partida FROM temporada");
    const player = JSON.parse(result.partida).jogadores[1];
    assert.ok(player.z < 4);
    assert.equal(player.visual.modelo, "Feminino");
    assert.equal(player.cartas.length, 3);
    assert.ok(player.mochila.tábua > 0);
    console.log("Oficina e cartas OK");
    await click("Sair da sala");
  });
}
run()
  .catch(async (e) => {
    console.error(e.message?.slice(0, 600));
    if (browser)
      console.log(
        (
          await browser.contexts()[0]?.pages()[0]?.locator("body").innerText()
        )?.slice(0, 800),
      );
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    await new Promise((r) => setTimeout(r, 400));
    if (io) await new Promise((r) => io.close(r));
    await new Promise((r) => setTimeout(r, 600));
    server?.close();
    await db.end();
    if (criado) await root.query("DROP DATABASE " + schema);
    await root.end();
  });
