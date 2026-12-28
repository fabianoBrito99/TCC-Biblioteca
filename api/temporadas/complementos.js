const { exigir, inteiro, texto } = require("./regras");
const avatar = require("./avatar");
const conversas = require("./conversas");
const multer = require("multer");
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
}).single("imagem");
module.exports = function registrar(router, executar) {
  router.get(
    "/:id/avatar",
    executar((c) => avatar(c)),
  );
  router.post(
    "/:id/avatar",
    executar((c) => avatar(c, true)),
  );
  router.post("/:id/conversa", executar(conversas.listar));
  router.post(
    "/:id/imagem",
    (req, res, next) =>
      upload(req, res, (err) =>
        err
          ? res.status(400).json({ error: "Use uma imagem de até 3 MB." })
          : next(),
      ),
    executar(async ({ query, gestor, b, id, file }) => {
      exigir(gestor, "Apenas gestores.", 403);
      exigir(["avatar", "capa"].includes(b.campo) && file);
      const hex = file.buffer.subarray(0, 12).toString("hex");
      const mime = hex.startsWith("ffd8ff")
        ? "image/jpeg"
        : hex.startsWith("89504e470d0a1a0a")
          ? "image/png"
          : hex.startsWith("52494646") && hex.endsWith("57454250")
            ? "image/webp"
            : null;
      exigir(mime && file.mimetype === mime, "Use JPEG, PNG ou WebP.");
      const url =
        await require("../controllers/livros.controllers").salvarImagemNoDisco(
          file,
          "comunidades",
        );
      await query(
        "UPDATE comunidade SET " + b.campo + "=? WHERE id_comunidade=?",
        url,
        id,
      );
      return { url };
    }),
  );
  router.post(
    "/:id/informacoes",
    executar(async ({ query, id, b, gestor }) => {
      exigir(gestor, "Apenas gestores.", 403);
      exigir(["publica", "privada"].includes(b.tipo));
      await query(
        "UPDATE comunidade SET nome=?,descricao=?,tipo=? WHERE id_comunidade=?",
        texto(b.nome, 100),
        texto(b.descricao || "Comunidade de leitura", 1000),
        b.tipo,
        id,
      );
      return { ok: true };
    }),
  );
  router.post(
    "/:id/gerir-meta",
    executar(async ({ query, id, b, gestor }) => {
      exigir(gestor, "Apenas gestores.", 403);
      const [m] = await query(
        "SELECT id_objetivo FROM objetivo WHERE fk_id_comunidade=? AND id_objetivo=? AND temporada IS NOT NULL AND encerrado_em IS NULL",
        id,
        inteiro(b.meta),
      );
      exigir(m, "Meta indisponível.");
      if (b.encerrar === true)
        await query(
          "UPDATE objetivo SET encerrado_em=NOW() WHERE id_objetivo=?",
          b.meta,
        );
      else {
        const [r] = await query(
          "SELECT 1 FROM registro_temporada WHERE meta=? LIMIT 1",
          b.meta,
        );
        if (r)
          await query(
            "UPDATE objetivo SET titulo=? WHERE id_objetivo=?",
            texto(b.titulo, 100),
            b.meta,
          );
        else
          await query(
            "UPDATE objetivo SET titulo=?,total_paginas=? WHERE id_objetivo=?",
            texto(b.titulo, 100),
            inteiro(b.alvo),
            b.meta,
          );
      }
      return { ok: true };
    }),
  );
};
