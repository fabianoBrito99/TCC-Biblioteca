const { exigir, inteiro } = require("./regras");
const { herois, cartas } = require("./mundo");
const iniciais = Object.keys(herois).filter((n) => n !== "Paulo");
const indices = cartas.map((_, i) => i);
function opcoes(b) {
  const personagens = b.personagens ?? iniciais;
  const baralho = b.baralho ?? indices;
  exigir(
    Array.isArray(personagens) &&
      personagens.length > 0 &&
      personagens.every((n) => iniciais.includes(n)),
    "Selecione pelo menos um personagem.",
  );
  exigir(
    Array.isArray(baralho) &&
      baralho.length > 0 &&
      baralho.every((n) => indices.includes(n)),
    "Selecione pelo menos uma carta.",
  );
  exigir(
    b.modo !== "Dedução Social" || b.jogadores >= 2,
    "Dedução Social exige dois jogadores.",
  );
  exigir(
    b.modo !== "Confronto de Cartas" || b.jogadores >= 2 || b.npcs >= 1,
    "Inclua outro jogador ou um NPC.",
  );
  return {
    ...require("../../src/lib/estrategia").parametros(b),
    ...Object.fromEntries(
      Object.keys(require("../../src/lib/estrategia").pesos).map((k) => [
        "peso_" + k,
        b["peso_" + k],
      ]),
    ),
    personagens: [...new Set(personagens)],
    baralho: [...new Set(baralho)],
    tabuas: inteiro(b.tabuas ?? 3, 10),
    troncos: inteiro(b.troncos ?? 3, 10),
    evento: inteiro(b.evento ?? 12, 120),
    alvo: b.alvoFinal ? inteiro(b.alvoFinal, 1000) : null,
  };
}
module.exports = { opcoes, iniciais, cartas: cartas.map((c) => c[0]) };
