import * as T from "three";
import type { Visual } from "./avatar";
const { sin, cos, PI, abs } = Math,
  tau = 2 * PI;
const V = T.Vector3;
type P = [number, number, number];

function curva(pontos: P[], raio: number, fechado = false, passos = 24) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(
      pontos.map((p) => new V(...p)),
      fechado,
    ),
    passos,
    raio,
    7,
    fechado,
  );
}
function esfera(p: P, raios: P) {
  return new T.SphereGeometry(1, 16, 10).scale(...raios).translate(...p);
}
// Agregar as peças pequenas do mesmo acabamento em uma chamada de desenho.
function montar(
  g: T.Group,
  nome: string,
  pecas: [T.BufferGeometry, number][],
  metal = 0,
  aspereza = 0.58,
) {
  const pos: number[] = [],
    normais: number[] = [],
    cores: number[] = [],
    idx: number[] = [];
  for (const [forma, tom] of pecas) {
    const tinta = new T.Color(tom),
      k = pos.length / 3;
    const { position: p, normal: n, color: c } = forma.attributes;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      normais.push(n.getX(i), n.getY(i), n.getZ(i));
      const escala = c ? c.getX(i) : 1;
      cores.push(tinta.r * escala, tinta.g * escala, tinta.b * escala);
    }
    if (forma.index) for (const i of forma.index.array) idx.push(i + k);
    else for (let i = 0; i < p.count; i++) idx.push(k + i);
    forma.dispose();
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(normais, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      metalness: metal,
      roughness: aspereza,
    }),
  );
  mesh.name = nome;
  mesh.castShadow = true;
  g.add(mesh);
  return mesh;
}
function oculos(g: T.Group, v: Visual) {
  const dourado = v.acessorio === "ouro",
    cor = dourado ? 0xe8bd70 : 0x28242a;
  const pecas: [T.BufferGeometry, number][] = [];
  const perfil = (n: number) =>
    Math.sign(n) * abs(n) ** (dourado ? 0.84 : 0.61);
  const frente = (x: number) => 0.181 - 0.012 * ((x - 0.012) / 0.056) ** 2;
  const pontos: number[] = [],
    tri: number[] = [];
  for (const l of [-1, 1]) {
    const aro: P[] = [];
    for (let j = 0; j < 48; j++) {
      const a = (tau * j) / 48,
        x = 0.039 + 0.0273 * perfil(cos(a));
      aro.push([
        x * l,
        1.73 + (dourado ? 0.022 : 0.018) * perfil(sin(a)) + 0.0015 * cos(a),
        frente(x),
      ]);
    }
    pecas.push([curva(aro, dourado ? 0.00112 : 0.00185, true, 64), cor]);
    // Lentes curvas transparentes, com face externa ligeiramente convexa.
    const centro = pontos.length / 3;
    pontos.push(0.039 * l, 1.73, frente(0.039) + 0.001);
    for (let j = 0; j < 48; j++) {
      pontos.push(...aro[j]);
      tri.push(centro, centro + 1 + j, centro + 1 + ((j + 1) % 48));
    }
    pecas.push(
      [
        curva(
          [
            [0.065 * l, 1.738, 0.171],
            [0.072 * l, 1.738, 0.167],
            [0.078 * l, 1.737, 0.151],
            [0.085 * l, 1.738, 0.1],
            [0.089 * l, 1.741, 0.061],
            [0.089 * l, 1.738, 0.048],
            [0.088 * l, 1.718, 0.025],
          ],
          dourado ? 0.00135 : 0.00195,
        ),
        cor,
      ],
      [
        curva(
          [
            [0.089 * l, 1.74, 0.058],
            [0.089 * l, 1.738, 0.046],
            [0.087 * l, 1.716, 0.024],
          ],
          0.00228,
        ),
        0x362620,
      ],
      [
        esfera([0.071 * l, 1.738, 0.168], [0.0028, 0.0031, 0.0025]),
        dourado ? 0xf2d6a1 : 0x9e9185,
      ],
      [
        curva(
          [
            [0.012 * l, 1.731, 0.181],
            [0.011 * l, 1.726, 0.177],
            [0.011 * l, 1.72, 0.169],
          ],
          0.00084,
        ),
        cor,
      ],
      [esfera([0.011 * l, 1.719, 0.168], [0.0018, 0.005, 0.0034]), 0xb6a496],
    );
  }
  pecas.push([
    curva(
      [
        [-0.012, 1.734, 0.181],
        [-0.006, 1.738, 0.183],
        [0, 1.739, 0.184],
        [0.006, 1.738, 0.183],
        [0.012, 1.734, 0.181],
      ],
      dourado ? 0.0013 : 0.0018,
    ),
    cor,
  ]);
  montar(g, "armacao", pecas, dourado ? 0.45 : 0.18, 0.28);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pontos, 3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  const lentes = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: 0xbad4dc,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.115,
      depthWrite: false,
      roughness: 0.14,
    }),
  );
  lentes.name = "lentes";
  g.add(lentes);
}
function palha(g: T.Group) {
  // Perfil da aba, copa amassada e fita. Os anéis acompanham a inclinação da testa.
  const pecas: [T.BufferGeometry, number][] = [];
  const ponto = (t: number, r: number, h: number): P => [
    r * sin(t),
    h +
      0.008 * cos(t) +
      Math.max(0, r - 0.115) * (0.145 * sin(t) ** 2 - 0.068 * cos(t)),
    0.057 + (r + 0.023) * cos(t),
  ];
  function perfil(linhas: number[][], cor: number) {
    const geo = new T.BufferGeometry(),
      pts: number[] = [],
      tri: number[] = [],
      pig: number[] = [];
    const n = 96;
    for (const [i, [r, y, luz]] of linhas.entries()) {
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n;
        const k = pts.length / 3,
          b = j === n - 1 ? k - n + 1 : k + 1;
        const tom = luz * (1 + 0.043 * sin(39 * t + i * 2));
        pts.push(...ponto(t, r, y));
        pig.push(tom, tom, tom);
        if (i) tri.push(k - n, b - n, k, k, b - n, b);
      }
    }
    geo.setIndex(tri);
    geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(pig, 3));
    geo.computeVertexNormals();
    pecas.push([geo, cor]);
  }
  perfil(
    [
      [0.099, 1.793, 0.67],
      [0.141, 1.789, 0.74],
      [0.181, 1.78, 0.68],
      [0.182, 1.783, 0.91],
      [0.145, 1.792, 1.04],
      [0.113, 1.797, 0.95],
      [0.11, 1.815, 0.88],
      [0.109, 1.843, 0.94],
      [0.099, 1.878, 1],
      [0.089, 1.889, 0.96],
      [0.067, 1.892, 0.92],
      [0.049, 1.887, 0.72],
      [0.025, 1.884, 0.77],
    ],
    0xd4ad6f,
  );
  // Fechar a copa com a mesma inclinação da aba.
  const tampa = esfera([0, 1.883, 0.057], [0.061, 0.006, 0.085]);
  const pos = tampa.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, pos.getY(i) + 0.136 * (pos.getZ(i) - 0.057));
  tampa.computeVertexNormals();
  pecas.push([tampa, 0xb88e59]);
  perfil(
    [
      [0.114, 1.798, 0.46],
      [0.114, 1.8, 0.97],
      [0.111, 1.821, 1],
      [0.109, 1.822, 0.54],
    ],
    0x573929,
  );
  for (const [r, h] of [
    [0.182, 1.782],
    [0.114, 1.799],
    [0.111, 1.82],
  ]) {
    pecas.push([
      curva(
        Array.from({ length: 48 }, (_, i) => ponto((tau * i) / 48, r, h)),
        0.00132,
        true,
        80,
      ),
      r > 0.12 ? 0xb18750 : 0x362620,
    ]);
  }
  const chapeu = montar(g, "palha", pecas);
  chapeu.material.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 tramaPalha;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntramaPalha=position;",
      );
    s.fragmentShader =
      "varying vec3 tramaPalha;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 p=tramaPalha.xz-vec2(0.,.057);
      float t=atan(p.x,p.y);
      float fio=length(p)*1920.-(tramaPalha.y-.008*cos(t))*1740.;
      diffuseColor.rgb*=.96+.10*sin(fio)+.085*cos(172.*t+sin(fio));
    `,
      );
  };
}
function adornos(g: T.Group, corpo: T.SkinnedMesh, v: Visual) {
  const ouro = 0xe9b85c,
    pecas: [T.BufferGeometry, number][] = [];
  if (v.acessorio === "brinco") {
    for (const l of [-1, 1]) {
      const x = 0.088 * l;
      pecas.push(
        [esfera([x, 1.692, 0.059], [0.0035, 0.0035, 0.004]), ouro],
        [
          new T.TorusGeometry(0.009, 0.00128, 7, 32)
            .rotateY(l * 0.72)
            .translate(x, 1.682, 0.059),
          ouro,
        ],
        [esfera([x, 1.671, 0.059], [0.003, 0.004, 0.003]), 0xf3e1c9],
      );
    }
    montar(g, "brincos", pecas, 0.39, 0.3);
  }
  if (v.acessorio === "colar") {
    // Medir sobre a peça vestida para pousar a corrente mesmo nas malhas mais espessas.
    const roupa = corpo.children.find(
      (o) => o instanceof T.SkinnedMesh && o.name !== "calca",
    ) as T.SkinnedMesh;
    const superficies = [corpo, roupa].map(
      (o) => new T.Mesh(o.geometry, o.material),
    );
    const ray = new T.Raycaster(new V(), new V(0, 0, -1));
    const linha: P[] = [];
    for (let i = -20; i <= 20; i++) {
      const t = i / 20,
        x = t * 0.079,
        y = 1.472 + 0.092 * Math.abs(t) ** 1.4;
      ray.ray.origin.set(x, y, 0.32);
      const z = ray.intersectObjects(superficies, false)[0]?.point.z ?? 0.077;
      linha.push([x, y, z + 0.003]);
    }
    for (let j = 1; j < 20; j++) {
      const a = (j * PI) / 20;
      linha.push([
        0.079 * cos(a),
        1.564 + 0.017 * sin(a),
        0.078 - 0.105 * sin(a),
      ]);
    }
    pecas.push([curva(linha, 0.0016, true, 112), ouro]);
    const [x, y, z] = linha[20];
    pecas.push(
      [
        new T.TorusGeometry(0.003, 0.001, 6, 20).translate(
          x,
          y - 0.002,
          z + 0.002,
        ),
        ouro,
      ],
      [
        new T.CylinderGeometry(0.012, 0.012, 0.003, 32)
          .rotateX(PI / 2)
          .translate(x, y - 0.015, z + 0.006),
        ouro,
      ],
      [
        new T.TorusGeometry(0.01, 0.00084, 6, 30).translate(
          x,
          y - 0.015,
          z + 0.008,
        ),
        0xa3733a,
      ],
      [esfera([0, y - 0.015, z + 0.009], [0.004, 0.005, 0.0025]), 0x256859],
    );
    montar(g, "colar", pecas, 0.34, 0.29);
  }
  if (v.acessorio === "lenco") {
    for (let j = 0; j < 5; j++) {
      const r = 0.086 + 0.013 * sin(j * 0.8);
      pecas.push([
        curva(
          Array.from({ length: 36 }, (_, i) => {
            const a = (tau * i) / 36;
            return [
              r * sin(a),
              1.572 - 0.01 * j - 0.032 * cos(a) + 0.008 * sin(2 * a + j * 0.41),
              0.058 + 0.105 * cos(a),
            ] as P;
          }),
          0.012,
          true,
          60,
        ),
        [0x823529, 0x963a2e, 0x9e4133, 0xb14d3a, 0x923a2a][j],
      ]);
    }
    montar(g, "lenco", pecas);
  }
}
export function complementos(g: T.Group, corpo: T.SkinnedMesh, v: Visual) {
  if (v.chapeu === "sol") palha(g);
  if (["oculos", "ouro"].includes(v.acessorio)) oculos(g, v);
  adornos(g, corpo, v);
}
