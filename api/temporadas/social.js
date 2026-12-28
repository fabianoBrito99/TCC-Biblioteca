const { exigir, texto, inteiro } = require("./regras");
const host = "img.helenaramazzotte.online";
function imagem(s) {
  if (!s) return null;
  exigir(
    typeof s === "string" &&
      s.length <= 500 &&
      s.startsWith("https://" + host + "/") &&
      URL.canParse(s) &&
      new URL(s).hostname === host,
    "Use uma URL HTTPS do servidor de imagens da biblioteca.",
  );
  return s;
}
async function social({ id, usuario, gestor, query, b }) {
  const notificar = (destino, msg) =>
    query(
      "INSERT INTO notificacoes(fk_id_usuario,tipo,mensagem) VALUES(?,'comunidade',?)",
      destino,
      msg,
    );
  const [grupo] = await query(
    "SELECT nome,slug FROM comunidade WHERE id_comunidade=?",
    id,
  );
  const [autor] = await query(
    "SELECT nome_login FROM usuario WHERE id_usuario=?",
    usuario,
  );
  if (b.tipo === "perfil") {
    exigir(gestor, "Apenas gestores.", 403);
    await query(
      "UPDATE comunidade SET capa=?,avatar=? WHERE id_comunidade=?",
      imagem(b.capa),
      imagem(b.avatar),
      id,
    );
  } else if (b.tipo === "convite") {
    exigir(gestor, "Apenas gestores.", 403);
    const [alvo] = await query(
      "SELECT id_usuario FROM usuario WHERE nome_login=?",
      texto(b.login, 100),
    );
    exigir(alvo, "Leitor não encontrado.");
    await notificar(
      alvo.id_usuario,
      autor.nome_login +
        " convidou você para " +
        grupo.nome +
        ". Acesse Comunidades e solicite ingresso.",
    );
  } else if (["amigo", "bloqueio", "desbloquear"].includes(b.tipo)) {
    const outro = inteiro(b.usuario);
    const [alvo] = await query(
      "SELECT 1 FROM comunidade_usuario WHERE fk_id_comunidade=? AND fk_id_usuario=? AND status='aceito'",
      id,
      outro,
    );
    exigir(alvo && outro !== usuario);
    if (b.tipo === "desbloquear")
      await query(
        "DELETE FROM vinculo_social WHERE origem=? AND destino=? AND tipo='bloqueio'",
        usuario,
        outro,
      );
    else {
      if (b.tipo === "amigo") {
        const [bloq] = await query(
          "SELECT 1 FROM vinculo_social WHERE tipo='bloqueio' AND ((origem=? AND destino=?) OR (origem=? AND destino=?))",
          outro,
          usuario,
          usuario,
          outro,
        );
        exigir(!bloq, "Indisponível.");
      } else
        await query(
          "DELETE FROM vinculo_social WHERE tipo='amigo' AND ((origem=? AND destino=?) OR (origem=? AND destino=?))",
          outro,
          usuario,
          usuario,
          outro,
        );
      const r = await query(
        "INSERT IGNORE INTO vinculo_social(origem,destino,tipo) VALUES(?,?,?)",
        usuario,
        outro,
        b.tipo,
      );
      if (b.tipo === "amigo" && r.affectedRows)
        await notificar(
          outro,
          autor.nome_login +
            " adicionou você em " +
            grupo.nome +
            ". Adicione de volta para confirmar amizade.",
        );
    }
  } else {
    const comentario = inteiro(b.comentario);
    const [post] = await query(
      "SELECT 1 FROM comentarios_comunidade WHERE fk_id_comunidade=? AND fk_id_comentario=?",
      id,
      comentario,
    );
    exigir(post);
    if (b.tipo === "curtir") {
      const r = await query(
        "DELETE FROM curtida_comentario WHERE fk_id_usuario=? AND fk_id_comentario=?",
        usuario,
        comentario,
      );
      if (!r.affectedRows)
        await query(
          "INSERT INTO curtida_comentario(fk_id_usuario,fk_id_comentario,qtdCurtida) VALUES(?,?,1)",
          usuario,
          comentario,
        );
    } else if (b.tipo === "denunciar") {
      await query(
        `INSERT INTO notificacoes(fk_id_usuario,tipo,mensagem)
       SELECT fk_id_usuario,'denuncia',? FROM comunidade_usuario WHERE fk_id_comunidade=? AND status='aceito' AND nivel_acesso IN ('admin','auxiliar')`,
        "Denúncia em " + grupo.nome + " · publicação #" + comentario,
        id,
      );
    } else {
      exigir(gestor && b.tipo === "ocultar", "Apenas gestores.", 403);
      await query(
        "UPDATE comentarios SET moderado=1 WHERE id_comentario=?",
        comentario,
      );
    }
  }
  return { ok: true };
}
module.exports = social;
