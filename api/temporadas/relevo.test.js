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
