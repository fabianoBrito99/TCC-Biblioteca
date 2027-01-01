// Folga do focinho à garupa, inclusive durante uma curva.
function raioAnimal(tipo) {
  return (
    {
      Coelho: 0.48,
      Galinha: 0.48,
      Cavalo: 1.48,
      Vaca: 1.42,
      "Onça-pintada": 1.32,
      Lobo: 1.16,
      Cervo: 1.24,
      Lhama: 1.19,
    }[tipo] ?? 1.03
  );
}

function selecionarRecurso(recursos, x, z, yaw, equipado) {
  let indice = -1,
    melhor = Infinity;
  const frenteX = -Math.sin(yaw),
    frenteZ = -Math.cos(yaw);
  recursos.forEach((r, i) => {
    if (r.volta) return;
    const dx = r.x - x,
      dz = r.z - z,
      d = Math.hypot(dx, dz);
    if (d >= 3.95) return;
    const mira = (dx * frenteX + dz * frenteZ) / Math.max(0.01, d);
    if (mira < 0.48 && d > 0.86) return;
    const preferido =
      (equipado === "machado" && r.tipo === "tronco") ||
      (equipado === "picareta" && ["pedra", "minério"].includes(r.tipo));
    const custo =
      d * 0.55 + 3 * (1 - mira) - (preferido && mira > 0.76 ? 1.95 : 0);
    if (custo < melhor) {
      melhor = custo;
      indice = i;
    }
  });
  return indice;
}
module.exports = { raioAnimal, selecionarRecurso };
