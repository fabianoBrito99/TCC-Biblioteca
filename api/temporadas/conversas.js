const { exigir, texto, inteiro } = require("./regras");
const canais = new Map();
function conectar(socket, usuario) {
  const sockets = canais.get(usuario) || new Set();
  canais.set(usuario, sockets);
  sockets.add(socket);
  socket.once("disconnect", () => {
    sockets.delete(socket);
    if (!sockets.size) canais.delete(usuario);
  });
}
function atualizar(ids, grupo) {
  for (const id of ids)
    for (const s of canais.get(id) || []) {
      if (s.data.exp * 1000 < Date.now()) s.disconnect();
      else s.emit("conversa", grupo);
    }
}
const filtro = `m.grupo=? AND (m.destino IS NULL OR m.destino=? OR m.autor=?)
 AND NOT EXISTS(SELECT 1 FROM vinculo_social v WHERE v.tipo='bloqueio' AND
 ((v.origem=? AND v.destino=m.autor) OR (v.destino=? AND v.origem=m.autor)
 OR (v.origem=? AND v.destino=m.destino) OR (v.destino=? AND v.origem=m.destino)))`;
const args = (id, u) => [id, u, u, u, u, u, u];
async function listar({ query, id, usuario: u, b }) {
  const canal = b.canal === 0 ? 0 : inteiro(b.canal);
  const membros = await query(
    `SELECT m.fk_id_usuario id FROM comunidade_usuario m WHERE m.fk_id_comunidade=? AND m.status='aceito' AND m.fk_id_usuario<>? AND NOT EXISTS(SELECT 1 FROM vinculo_social WHERE tipo='bloqueio' AND ((origem=? AND destino=m.fk_id_usuario) OR (destino=? AND origem=m.fk_id_usuario)))`,
    id,
    u,
    u,
    u,
  );
  exigir(
    !canal || membros.some((m) => m.id === canal),
    "Conversa indisponível.",
    403,
  );
  let aviso;
  if (b.denuncia) {
    const [r] = await query(
      "SELECT m.id FROM conversa_comunidade m WHERE " +
        filtro +
        " AND m.id=? AND m.autor<>?",
      ...args(id, u),
      inteiro(b.denuncia),
      u,
    );
    exigir(r, "Mensagem indisponível.", 403);
    await query(
      "INSERT INTO notificacoes(fk_id_usuario,tipo,mensagem) SELECT fk_id_usuario,'denuncia',? FROM comunidade_usuario WHERE fk_id_comunidade=? AND status='aceito' AND nivel_acesso IN ('admin','auxiliar')",
      "Denúncia de mensagem #" + r.id + " no grupo " + id,
      id,
    );
  }
  if (b.mensagem !== undefined) {
    const msg = texto(b.mensagem, 1800);
    await query(
      "INSERT INTO conversa_comunidade(grupo,autor,destino,mensagem) VALUES(?,?,?,?)",
      id,
      u,
      canal || null,
      msg,
    );
    if (canal)
      await query(
        "INSERT INTO notificacoes(fk_id_usuario,tipo,mensagem) SELECT ?,'chat',CONCAT('Nova mensagem em ',nome) FROM comunidade WHERE id_comunidade=?",
        canal,
        id,
      );
    aviso = [u, ...(canal ? [canal] : membros.map((m) => m.id))];
  }
  if (b.lido) {
    const [m] = await query(
      "SELECT id FROM conversa_comunidade WHERE grupo=? AND id=? AND ((destino IS NULL AND ?=0) OR (destino=? AND autor=?))",
      id,
      inteiro(b.lido),
      canal,
      u,
      canal,
    );
    exigir(m);
    await query(
      "INSERT INTO conversa_lida(grupo,usuario,canal,ultimo) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE ultimo=GREATEST(ultimo,VALUES(ultimo))",
      id,
      u,
      canal,
      m.id,
    );
    aviso = canal ? [u, canal] : [u];
  }
  const pendentes = await query(
    `SELECT IF(m.destino IS NULL,0,m.autor) canal,COUNT(*) n FROM conversa_comunidade m LEFT JOIN conversa_lida l ON l.grupo=m.grupo AND l.usuario=? AND l.canal=IF(m.destino IS NULL,0,m.autor) WHERE ${filtro} AND m.autor<>? AND m.id>COALESCE(l.ultimo,0) GROUP BY IF(m.destino IS NULL,0,m.autor)`,
    u,
    ...args(id, u),
    u,
  );
  const mensagens = b.resumo
    ? []
    : await query(
        `SELECT m.id,m.autor,u.nome_login nome,m.mensagem,UNIX_TIMESTAMP(m.criado)*1000 instante,IF(m.destino IS NULL,NULL,l.ultimo>=m.id) lida
 FROM conversa_comunidade m JOIN usuario u ON u.id_usuario=m.autor LEFT JOIN conversa_lida l ON l.usuario=m.destino AND l.grupo=m.grupo AND l.canal=m.autor
 WHERE ${filtro} AND ((?=0 AND m.destino IS NULL) OR (m.destino=? AND m.autor=?) OR (m.destino=? AND m.autor=?)) AND m.id<? ORDER BY m.id DESC LIMIT 50`,
        ...args(id, u),
        canal,
        canal,
        u,
        u,
        canal,
        b.antes ? inteiro(b.antes) : 2147483647,
      );
  return {
    mensagens: mensagens.reverse(),
    pendentes,
    permitidos: membros.map((m) => m.id),
    aviso,
  };
}
module.exports = { listar, conectar, atualizar };
