const { createRequire } = require("module"),
  req = createRequire(process.cwd() + "/api/main.js");
const { chromium } = require("playwright"),
  mysql = req("mysql2"),
  fs = require("fs"),
  express = req("express"),
  assert = require("node:assert/strict");
const { randomUUID } = require("crypto");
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
      serviceWorkers: process.env.LARGURAS ? "allow" : "block",
      hasTouch: !!(process.env.LARGURAS || process.env.TOQUE),
      viewport: { width: 480, height: 520 },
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
    if (process.env.LARGURAS)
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
      modo: "Terra da Promessa",
      acoes: 5,
      limite: 5,
      xp: 50,
      minutos: 30,
      jogadores: 20,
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
      await click("Tela cheia");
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
