const test = require("node:test");
const assert = require("node:assert/strict");
const { terreno, regiao, costa } = require("../../src/lib/relevo");
const ilhas = require("../../src/lib/ilhas.json");
const { agua, margem } = require("./terra");
test("Costa, rios, mapa e validação de navegação coincidem", () => {
  for (let x = -40; x <= 196; x += 1.5)
    for (let z = -40; z < 201; z += 1.5) {
      const i = regiao(x, z),
        t = terreno(x, z, i);
      assert.equal(t.d < 0, agua(x, z));
      assert.equal(margem(x, z), -costa(x, z, i));
      assert.ok(Number.isFinite(t.y));
    }
});
test("Desembarque em terra e canais livres nas sete regiões", () => {
  assert.ok(!agua(0, 4));
  ilhas.forEach(([, x, z, r], i) => {
    assert.equal(regiao(x, z), i);
    assert.ok(!agua(x, z));
    assert.ok(agua(x, z + r + 3));
    assert.ok(terreno(x - 6, z - 0.63 * r, i).y > 2);
  });
});

test("Apoio na diagonal de cada triângulo e bloqueio de encostas quase verticais", () => {
  const { divisoes, superficie, transitavel } = require("../../src/lib/relevo");
  for (const [id, [, cx, cz, r]] of ilhas.entries()) {
    const largura = (2 * r + 12) / divisoes;
    for (let i = 8; i < divisoes - 8; i += 5) {
      const x = cx - r - 6 + i * largura,
        z = cz - r - 6 + (divisoes - i) * largura;
      const h = (a, b) => terreno(x + a * largura, z + b * largura, id).y;
      for (const [u, v, media] of [
        [0.2, 0.3, 0.5 * h(0, 0) + 0.2 * h(1, 0) + 0.3 * h(0, 1)],
        [0.8, 0.6, 0.4 * h(1, 1) + 0.4 * h(1, 0) + 0.2 * h(0, 1)],
      ])
        assert.ok(
          Math.abs(superficie(x + u * largura, z + v * largura, id) - media) <
            0.00001,
        );
    }
  }
  assert.equal(transitavel({ x: -9.25, z: 57 }, { x: -9.25, z: 58 }), false);
  assert.equal(transitavel({ x: 0, z: 3 }, { x: 0, z: 4 }), true);
});
