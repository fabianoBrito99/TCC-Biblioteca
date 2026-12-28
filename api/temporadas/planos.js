// Entitlements apply to reporting only. No paid progression or combat modifiers.
const planos = {
  gratuito: { nome: "Gratuito" },
  premium: { nome: "Premium", estatisticas: true },
  igreja: { nome: "Igreja", estatisticas: true, institucional: true },
};
module.exports = async function plano(query, id, gestor) {
  const [grupo] = await query(
    "SELECT plano FROM comunidade WHERE id_comunidade=?",
    id,
  );
  const acesso = planos[grupo.plano] || planos.gratuito;
  if (!gestor || !acesso.estatisticas) return { nome: acesso.nome };
  const totais = await query(
    `SELECT m.unidade,SUM(r.quantidade) total,COUNT(DISTINCT r.usuario) participantes
   FROM registro_temporada r JOIN meta_temporada m ON m.id=r.meta JOIN temporada t ON m.temporada=t.id
   WHERE t.comunidade=? GROUP BY m.unidade`,
    id,
  );
  return { ...acesso, totais };
};
