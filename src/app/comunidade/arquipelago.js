// Miniatura em relevo do treino. Reutiliza a semente, as cotas e os vãos da partida.
import * as T from "three";
import * as G from "../../lib/travessia";

export function arquipelago(w) {
  const m = w.mapa,
    cena = new T.Scene(),
    cam = new T.PerspectiveCamera(37, 1, 1, 5000),
    r = m.centro + m.etapas * G.passo(m),
    sol = new T.DirectionalLight(0xffebc3, 2.5);
  sol.position.set(-3, 4, 2);
  cena.background = new T.Color(0x9cbebe);
  cena.fog = new T.Fog(0xc1dce2, 2.9 * r, 5.1 * r);
  cena.add(sol, new T.HemisphereLight(0xfff9f2, 0x667885, 1.65));
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  function superficie(tamanho, div, pos, calc) {
    const g = new T.PlaneGeometry(tamanho, tamanho, div, div);
    g.rotateX(-Math.PI / 2);
    const a = g.attributes.position,
      tons = [];
    for (let n = 0; n < a.count; n++) {
      const [altura, cor, valor] = calc(a.getX(n), a.getZ(n));
      a.setY(n, altura);
      const c = new T.Color(cor).multiplyScalar(valor);
      tons.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(tons, 3));
    g.computeVertexNormals();
    const o = new T.Mesh(g, mat);
    pos.add(o);
  }
  superficie(r * 9, 160, cena, (x, z) => [
    0.25 * Math.sin(x + z),
    0x166177,
    0.79 +
      0.19 * Math.sin(z * 0.06) * Math.cos(x * 0.08) +
      0.22 * G.ruido(x, z),
  ]);
  const pedra = new T.DodecahedronGeometry(1, 0),
    pilar = new T.BoxGeometry();
  function ilha(i, rota) {
    const fim = i === m.etapas,
      a = (2 * Math.PI * rota) / m.rotas,
      raio = fim ? m.centro : G.raio(m),
      dist = fim ? 0 : r - G.raio(m) - G.passo(m) * i,
      v0 = -G.passo(m) * i - (fim ? raio - G.raio(m) : 0),
      g = new T.Group(),
      seed = m.semente + 199 * i + 301 * rota;
    g.position.set(dist * Math.sin(a), 0, dist * Math.cos(a));
    g.rotation.y = a;
    cena.add(g);
    const relevo = (x, z) => G.relevo(m, x, z + v0);
    superficie(2 * raio + 16, fim ? 74 : 40, g, (x, z) => {
      const t = relevo(x, z),
        u = G.ruido(x, z, seed);
      return [
        t.borda < 0 ? Math.max(-1, t.y + 0.13) : t.y,
        t.borda < 0
          ? 0x72c9ba
          : t.borda < 1.9
            ? 0xefd697
            : t.riacho
              ? 0x64abac
              : t.y > 4
                ? 0x948671
                : 0x808943,
        0.78 + u * 0.28,
      ];
    });
    const lotes = new Map(),
      b = new T.Object3D();
    function item(geo, x, y, z, l, h, d, c, rot = 0) {
      b.rotation.y = rot;
      b.scale.set(l, h, d);
      b.position.set(x, y, z);
      b.updateMatrix();
      if (!lotes.has(geo)) lotes.set(geo, []);
      lotes.get(geo).push([b.matrix.clone(), new T.Color(c)]);
    }
    for (let k = 0; k < (fim ? 800 : 250); k++) {
      const x = (G.ruido(k, 2, seed) - 0.5) * 2 * raio,
        z = (G.ruido(k, 3, seed) - 0.5) * 2 * raio,
        t = relevo(x, z),
        u = G.ruido(k, 4, seed);
      if (t.borda < -0.8 || (Math.abs(x) < 3 && (fim || Math.abs(z) > 11)))
        continue;
      if (t.borda < 1.6 || (t.y > 4 && u > 0.35)) {
        item(pedra, x, t.y, z, 1 + u, 0.5 + u * 2.8, 1.4 + u, 0x968777, k);
      } else if (!t.riacho) {
        const h = 2.4 + u * 4;
        item(pedra, x, t.y, z, 2, 0.25, 1.6, 0x34482a, k);
        item(
          pedra,
          x,
          t.y + 0.43 * h,
          z,
          1.56,
          h * 0.66,
          1.7,
          [0x355933, 0x536929, 0x78933f, 0x284e34][k % 4],
          k,
        );
      }
    }
    if (fim) {
      for (let j = 0; j < 3; j++)
        item(pilar, 0, 11 + j * 0.76, 0, 14 - j * 2, 1, 10 - j * 2, 0xcfb08e);
      for (let l = -4; l <= 4; l += 2)
        for (let z of [-2, 2]) item(pilar, l, 16, z, 0.9, 6, 0.86, 0xffdfab);
      item(pilar, 0, 19, 0, 11, 1, 7, 0xe5b572);
      item(pilar, 0, 20, 0, 8, 1, 5, 0xffe4b2);
    } else {
      const ponte = w.pontes[G.lote(m, i, rota)],
        comprimento = (22 * ponte.feitas) / ponte.total;
      for (let k = 0; k < comprimento; k += 0.8)
        item(pilar, 0, 1, -G.raio(m) - k, 3, 0.45, 0.75, 0xc38b52);
      for (let s of [-1, 1])
        item(pilar, 1.55 * s, 1.6, 2 - G.raio(m), 0.54, 4, 0.54, 0xffda7b);
    }
    for (const [geo, itens] of lotes) {
      const lote = new T.InstancedMesh(
        geo,
        new T.MeshLambertMaterial(),
        itens.length,
      );
      itens.forEach(([mx, c], k) => {
        lote.setMatrixAt(k, mx);
        lote.setColorAt(k, c);
      });
      g.add(lote);
    }
  }
  ilha(m.etapas, 0);
  for (let j = 0; j < m.rotas; j++)
    for (let i = 0; i < m.etapas; i++) ilha(i, j);
  return {
    cena,
    cam,
    enquadrar(aspect) {
      cam.aspect = aspect;
      const d = r * Math.max(2.58, 3.32 / aspect);
      cam.position.set(0.23 * d, 0.72 * d, 0.65 * d);
      cam.lookAt(0, 0, r * 0.11);
      cam.updateProjectionMatrix();
    },
  };
}
