// Usar somente os campos obtidos da associação aprovada e do usuário no banco.
const { normalizarNivel } = require("../controllers/comunidade.controllers");
module.exports = function ilimitado(m) {
  return (
    normalizarNivel(m.nivel_acesso) === "admin" ||
    normalizarNivel(m.tipo_usuario) === "admin"
  );
};
