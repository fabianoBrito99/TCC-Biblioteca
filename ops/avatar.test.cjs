const fs = require("fs"),
  ts = require("typescript");
require.extensions[".ts"] = (m, file) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText,
    file,
  );
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Vector3 } = require("three");
const {
  personagem,
  liberar,
  padrao,
} = require("../src/app/comunidade/avatar.ts");
const { base } = require("../src/app/comunidade/modelos.ts");
const formatos = Object.keys(require("../src/app/comunidade/formatos.json"));
const cortes =
  "liso lateral topete chanel franja coque rabo trancas longo ondas pixie cachos afro crespo alto baixo medio militar raspado".split(
    " ",
  );

test("Seis bases, peças articuladas e pesos normalizados ao caminhar", () => {
  assert.equal(new Set(base.map((v) => v.modelo + v.corpo)).size, 6);
  for (const v of base)
    for (const camisa of ["linho", "oceano", "jaqueta"]) {
      const g = personagem({ ...v, camisa });
      const malhas = [];
      g.traverse((o) => {
        if (o.isSkinnedMesh) malhas.push(o);
      });
      assert.equal(malhas.length, 3);
      for (const m of malhas) {
        assert.equal(m.skeleton, malhas[0].skeleton);
        const w = m.geometry.attributes.skinWeight;
        for (let i = 0; i < w.count; i++) {
          const a = [w.getX(i), w.getY(i), w.getZ(i), w.getW(i)];
          assert.ok(
            Math.abs(a.reduce((x, y) => x + y) - 1) < 1e-5 &&
              Math.min(...a) >= 0,
          );
        }
      }
      for (const t of [-0.9, 0.9]) {
        g.userData.andar(t);
        g.updateMatrixWorld(true);
        const p = new Vector3();
        for (const m of malhas) {
          for (let i = 0; i < m.geometry.attributes.position.count; i += 11) {
            m.getVertexPosition(i, p);
            assert.ok(Number.isFinite(p.length()) && p.length() < 2.25);
          }
        }
      }
      liberar(g);
    }
});

test("Formatos e penteados válidos em ambas as bases", () => {
  for (const modelo of ["Masculino", "Feminino"]) {
    const vistos = new Set();
    for (const [i, cabelo] of cortes.entries()) {
      const rosto = formatos[i % formatos.length];
      const g = personagem({
        ...padrao,
        modelo,
        cabelo,
        rosto,
        comprimento: "Longo",
      });
      assert.equal(Boolean(g.getObjectByName("cabelo")), cabelo !== "raspado");
      g.traverse((m) => {
        if (!m.isMesh) return;
        const geo = m.geometry;
        geo.computeBoundingBox();
        assert.ok(
          Number.isFinite(
            geo.boundingBox.min.length() + geo.boundingBox.max.length(),
          ),
        );
        if (m.isSkinnedMesh && !m.name)
          vistos.add(geo.attributes.position.array.join(","));
        if (geo.index)
          assert.ok(
            geo.index.array.every((k) => k < geo.attributes.position.count),
          );
      });
      liberar(g);
    }
    assert.equal(vistos.size, formatos.length);
  }
});

test("A abertura dos lábios usa a borda da malha masculina e feminina", () => {
  for (const modelo of ["Masculino", "Feminino"]) {
    const distancias = [];
    for (const boca of ["Neutra", "Aberta"]) {
      const g = personagem({ ...padrao, modelo, boca });
      g.traverse((o) => {
        if (o.isSkinnedMesh && !o.name) {
          const p = o.geometry.attributes.position;
          distancias.push(p.getY(474) - p.getY(523));
        }
      });
      assert.ok(g.getObjectByName("interiorBoca"));
      liberar(g);
    }
    assert.ok(distancias[0] < 0.002 && distancias[1] > 0.008);
  }
});

test("Óculos têm ponte, dois aros, hastes e lentes separadas", () => {
  for (const acessorio of ["oculos", "ouro"]) {
    const g = personagem({ ...padrao, acessorio });
    const p = g.getObjectByName("armacao").geometry.attributes.position;
    assert.ok(g.getObjectByName("lentes").material.transparent);
    let esquerda = false,
      direita = false,
      ponte = false;
    for (let i = 0; i < p.count; i++) {
      esquerda ||= p.getX(i) < -0.08 && p.getZ(i) < 0.04;
      direita ||= p.getX(i) > 0.08 && p.getZ(i) < 0.04;
      ponte ||= Math.abs(p.getX(i)) < 0.002 && p.getZ(i) > 0.17;
    }
    assert.ok(esquerda && direita && ponte);
    liberar(g);
  }
});

test("O coque fica contido sob o chapéu e a nuca permanece coberta", () => {
  for (const cabelo of ["cachos", "afro", "coque", "rabo", "topete"]) {
    const g = personagem({
      ...padrao,
      cabelo,
      comprimento: "Longo",
      chapeu: "sol",
    });
    const geo = g.getObjectByName("cabelo").geometry;
    geo.computeBoundingBox();
    assert.ok(geo.boundingBox.max.y <= 1.86);
    assert.ok(geo.boundingBox.min.z < -0.038);
    assert.ok(g.getObjectByName("palha"));
    liberar(g);
  }
});

test("Remada sentada, braçada limitada e joelhos alternados", (t) => {
  const g = personagem(padrao);
  t.after(() => liberar(g));
  let ossos;
  g.traverse((m) => {
    if (m.isSkinnedMesh) ossos = m.skeleton.bones;
  });
  const andar = g.userData.andar;
  andar(0, false, 0, false, true);
  for (const lado of [0, 1]) {
    assert.ok(
      ossos[3 + lado].rotation.x < -1.4 && ossos[5 + lado].rotation.x > 1,
    );
    const quadril = ossos[3 + lado].getWorldPosition(new Vector3());
    const joelho = ossos[5 + lado].getWorldPosition(new Vector3());
    assert.ok(
      joelho.z - quadril.z > 0.4 && Math.abs(joelho.y - quadril.y) < 0.07,
    );
  }
  let tempo = 0;
  t.mock.method(performance, "now", () => tempo);
  const arcos = [[], []];
  for (let i = 0; i <= 72; i++) {
    tempo = (i * Math.PI) / 36 / 0.0043;
    andar(0.3, false, 0, true);
    for (const lado of [0, 1]) arcos[lado].push(ossos[1 + lado].rotation.x);
  }
  for (const arco of arcos) {
    const amplitude = Math.max(...arco) - Math.min(...arco);
    assert.ok(amplitude > 1.7 && amplitude < Math.PI);
    assert.ok(Math.abs(arco[0] - arco.at(-1)) < 1e-6);
  }
  for (const lado of [0, 1]) {
    andar(0.3, false, 0, false, false, Math.PI * lado, 1);
    assert.ok(ossos[5 + lado].rotation.x < ossos[6 - lado].rotation.x);
  }
});

test("Nado peito estende as duas mãos à frente e puxa sob a superfície", (t) => {
  const g = personagem(padrao);
  t.after(() => liberar(g));
  let ossos;
  g.traverse((m) => {
    if (m.isSkinnedMesh) ossos = m.skeleton.bones;
  });
  let tempo = 0;
  t.mock.method(performance, "now", () => tempo);
  function amostra(f) {
    tempo = (f * 2 * Math.PI) / 0.0043;
    g.rotation.x = 1.475 - 0.048 * Math.sin(tempo * 0.0043 - 1.15);
    g.userData.andar(0, false, 0, true);
    g.updateMatrixWorld(true);
    return [0, 1].map((i) =>
      ossos[7 + i]
        .localToWorld(new Vector3(0, -0.32, 0))
        .sub(ossos[1 + i].getWorldPosition(new Vector3())),
    );
  }
  const alcance = amostra(0),
    puxada = amostra(0.37);
  for (const i of [0, 1]) {
    assert.ok(alcance[i].z > 0.56);
    assert.ok(puxada[i].z < alcance[i].z - 0.18);
    assert.ok(puxada[i].y < alcance[i].y - 0.12);
  }
  assert.ok(Math.abs(puxada[0].x + puxada[1].x) < 0.01);
});
test("As onze espécies têm malhas válidas em repouso e marcha", () => {
  const { Group, Texture, Box3 } = require("three");
  const { animal } = require("../src/app/comunidade/fauna.ts");
  for (const movel of [false, true])
    for (const tipo of [
      "Onça-pintada",
      "Lobo",
      "Cabra",
      "Ovelha",
      "Lhama",
      "Cervo",
      "Vaca",
      "Javali",
      "Cavalo",
      "Galinha",
      "Coelho",
    ]) {
      const g = new Group();
      animal(g, tipo, 1, new Texture(), new Texture(), movel);
      for (const d of [0, 0.08]) {
        g.userData.animar(1120, 0.1, d);
        const b = new Box3().setFromObject(g);
        assert.ok(b.min.y > -0.13 && b.max.y > 0.22 && b.max.y < 2.9, tipo);
        assert.ok(b.max.z - b.min.z > 0.28, tipo);
      }
      g.traverse((m) => {
        if (m.isMesh) {
          const a = m.geometry.attributes;
          assert.equal(a.position.count, a.color.count);
          assert.ok(a.position.array.every(Number.isFinite));
          assert.ok(m.geometry.index.array.every((i) => i < a.position.count));
        }
      });
      liberar(g);
    }
});

test("Cortes móveis mantêm geometria válida e deixam margem para os índices WebGL 1", () => {
  for (const cabelo of cortes) {
    const g = personagem({ ...padrao, cabelo }, undefined, true);
    g.traverse((m) => {
      if (!m.isMesh) return;
      const a = m.geometry.attributes.position;
      assert.ok(a.array.every(Number.isFinite), cabelo);
      assert.ok(a.count < 65536, cabelo);
      if (m.name === "cabelo" && cabelo === "militar") {
        const n = m.geometry.attributes.normal;
        let soma = 0;
        for (let i = 0; i < 48 * 10; i++)
          if (a.getY(i) > 1.79) soma += n.getY(i);
        assert.ok(soma > 0, "Normais da calota voltadas para fora");
      }
      if (m.geometry.index)
        assert.ok(
          m.geometry.index.array.every((i) => i < a.count),
          cabelo,
        );
    });
    liberar(g);
  }
});

test("Árvore em lote volta a ser individual no primeiro golpe e pode rebrotar", () => {
  const {
    Scene,
    Group,
    Mesh,
    InstancedMesh,
    BoxGeometry,
    MeshBasicMaterial,
    Matrix4,
  } = require("three");
  const { agruparRecursos } = require("../src/app/comunidade/lotes.ts");
  const cena = new Scene(),
    agrupar = agruparRecursos(cena),
    itens = new Map();
  const geo = new BoxGeometry(),
    mat = new MeshBasicMaterial();
  for (let i = 0; i < 40; i++) {
    const base = new Group();
    base.position.x = i;
    const m = new InstancedMesh(geo, mat, 2);
    m.setMatrixAt(0, new Matrix4());
    m.setMatrixAt(1, new Matrix4().makeTranslation(0.5, 2, 0));
    base.add(m);
    itens.set("r" + i, base);
  }
  agrupar(itens);
  const lote = cena.children[0],
    m = new Matrix4();
  assert.equal(lote.count, 80);
  lote.getMatrixAt(79, m);
  assert.equal(m.elements[12], 39.5);
  const arvore = itens.get("r1");
  assert.equal(arvore.children[0].layers.isEnabled(0), false);
  arvore.userData.golpes = 1;
  agrupar(itens);
  assert.equal(lote.count, 78);
  assert.ok(arvore.children[0].layers.isEnabled(0));
  arvore.userData.golpes = 0;
  agrupar(itens);
  assert.equal(lote.count, 80);
  itens.clear();
  agrupar(itens);
  assert.equal(lote.visible, false);
  mat.dispose();
  geo.dispose();
  lote.dispose();
});

test("Apoios independentes dos animais em rampa, sem acumular desnível em repouso", () => {
  const { Group, Texture } = require("three");
  const { animal } = require("../src/app/comunidade/fauna.ts");
  for (const [i, tipo] of [
    "Lobo",
    "Cabra",
    "Ovelha",
    "Onça-pintada",
  ].entries()) {
    const g = new Group();
    animal(g, tipo, i, new Texture(), undefined, true);
    g.userData.animar(1340, 0.016, 0);
    const solo = (x, z) => 0.35 * z;
    g.userData.apoiar(solo);
    const antes = g.children.map((p) => p.position.y);
    assert.ok(antes[2] > antes[1]);
    g.userData.apoiar(solo);
    assert.deepEqual(
      g.children.map((p) => p.position.y),
      antes,
    );
    g.updateMatrixWorld(true);
    g.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    liberar(g);
  }
});

test("A vara mantém apoio na palma e cotovelo flexionado nos seis biotipos em subida", () => {
  for (const visual of base) {
    const g = personagem(visual);
    const mao = g.getObjectByName("empunhadura");
    const braco = mao.parent;
    const ancoragem = mao.position.clone();
    for (let j = 0; j < 12; j++) {
      const fase = (j * Math.PI) / 6;
      g.userData.andar(
        0.46 * Math.sin(fase),
        true,
        0,
        false,
        false,
        fase,
        1,
        false,
        0.62,
        true,
      );
      g.updateMatrixWorld(true);
      assert.ok(braco.rotation.x < -0.96 && braco.rotation.x > -1.28);
      assert.ok(mao.position.equals(ancoragem));
      assert.ok(
        mao.getWorldPosition(new Vector3()).z >
          braco.getWorldPosition(new Vector3()).z,
      );
    }
    liberar(g);
  }
});

test("Cada peça da oficina tem todas as etapas e a porta tem duas dobradiças", () => {
  const { Group, BoxGeometry, Texture } = require("three");
  const { modulo } = require("../src/app/comunidade/cabana.ts");
  const { pecas } = require("../src/lib/oficina");
  const madeira = new Texture(),
    pedra = new Texture();
  for (const [tipo, n] of Object.entries(pecas)) {
    const g = new Group();
    modulo(g, tipo, n, madeira, pedra, new BoxGeometry());
    assert.equal(g.children.length, n + 1);
    assert.ok(
      g.children.every((o) => o.children.length > 0),
      tipo,
    );
    if (tipo === "Porta") {
      const [a, b] = g.userData.folhasPorta;
      assert.ok(a.position.x < -0.5 && b.position.x > 0.5);
    }
    liberar(g);
  }
  madeira.dispose();
  pedra.dispose();
});

test("Palmas envolvem as empunhaduras no golpe, na pesca e nos dois remos", () => {
  for (const visual of base) {
    const g = personagem(visual);
    g.position.set(3, 0.56, -12);
    g.rotation.set(0.09, 1.9, -0.13);
    let pele;
    g.traverse((m) => {
      if (m.isSkinnedMesh && m.skeleton.bones[0].parent === m) pele = m;
    });
    const { skinIndex, skinWeight, position } = pele.geometry.attributes;
    const antes = position.array.slice();
    for (const modo of ["golpe", "pesca", "remada"]) {
      const sentado = modo === "remada";
      g.userData.andar(
        0.32,
        !sentado,
        modo === "golpe" ? 1 : 0,
        false,
        sentado,
        1,
        0.7,
        sentado,
        0.4,
        modo === "pesca",
      );
      g.updateMatrixWorld(true);
      for (const lado of sentado ? [0, 1] : [1]) {
        const mao = g.getObjectByName(
          lado ? "empunhadura" : "empunhaduraEsquerda",
        );
        const inversa = mao.matrixWorld
          .clone()
          .invert()
          .multiply(pele.matrixWorld);
        const vertice = new Vector3();
        let frente = 0,
          tras = 0;
        for (let i = 0; i < position.count; i++) {
          if (skinIndex.getW(i) !== 7 + lado || skinWeight.getW(i) < 0.95)
            continue;
          pele.getVertexPosition(i, vertice).applyMatrix4(inversa);
          if (vertice.length() > 0.052) continue;
          const ladoCabo = sentado ? vertice.z : vertice.x;
          if (ladoCabo > 0.012) frente++;
          if (ladoCabo < -0.012) tras++;
        }
        assert.ok(frente && tras, [modo, lado, frente, tras].join(" "));
      }
    }
    g.userData.andar(0, false, 0, true);
    assert.deepEqual(position.array, antes);
    liberar(g);
  }
});
