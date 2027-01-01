import * as T from "three";
import type { Visual } from "./avatar";

// Marcadores da topologia HM08, na borda interna dos lábios.
const superior = 474,
  inferior = 523;
// As duas fileiras da mucosa quase se tocam em repouso. Usar a topologia em vez de separar pela altura.
const cima = new Set([
  520, 521, 522, 514, 515, 516, 5360, 5362, 469, 470, 7267, 7268, 7261, 7262,
  7263, 11962, 11964, 7225, 7226,
]);
const baixoInterno = new Set([
  523, 517, 518, 519, 534, 535, 536, 481, 475, 7264, 7265, 7266, 7279, 7280,
  7281, 7236, 7230,
]);
export function expressao(
  g: T.Group,
  v: Visual,
  pos: number[],
  cores: number[],
  uv: Float32Array,
) {
  const suave = T.MathUtils.smoothstep,
    aberta = v.boca === "Aberta",
    sorriso = v.boca === "Sorriso";
  const meio = (pos[3 * superior + 1] + pos[3 * inferior + 1]) * 0.5;
  const fundo = pos[3 * superior + 2] - 0.008;
  const feminino = v.modelo === "Feminino",
    largura = feminino ? 0.025 : 0.027;
  const cor = new T.Color(),
    sombra = new T.Color(0x4e1d1a);
  for (let i = 0; i < pos.length; i += 3) {
    const x = Math.abs(pos[i]),
      y = pos[i + 1],
      z = pos[i + 2];
    if (z < 0.105 || x > 0.058 || y < 1.57 || y > 1.7) continue;
    const u = x / largura,
      dy = y - meio;
    const oral =
      suave(z, 0.122, 0.155) *
      (1 - suave(x, 0.025, 0.045)) *
      (1 - suave(Math.abs(dy), 0.018, 0.035));
    if (!uv[i + 2] && oral > 0.001) {
      // Manter a mucosa atrás da pele também no molde feminino.
      pos[i + 2] -= 0.021 * oral;
      cor.fromArray(cores, i).lerp(sombra, oral).toArray(cores, i);
      continue;
    }
    const queda = 1 - suave(dy, -0.008, 0.001);
    const centro = 1 - suave(u, 0.15, 1.09);
    const canto =
      suave(u, 0.11, 1) *
      (1 - suave(u, 1, 1.85)) *
      (1 - suave(Math.abs(dy), 0.002, 0.024)) *
      suave(z, 0.121, 0.16);
    if (sorriso) {
      pos[i + 1] += 0.0058 * canto;
      pos[i] *= 1 + 0.105 * canto;
      pos[i + 2] -= 0.0015 * canto;
    }
    if (aberta) {
      const baixo =
        baixoInterno.has(i / 3) ||
        (!cima.has(i / 3) && dy < 0.00036 * suave(x, 0, 0.013));
      // A mandíbula acompanha o lábio inferior com deslocamento decrescente nas bochechas.
      const maxilar =
        (1 - suave(x, 0.022, 0.058)) *
        suave(z, 0.106, 0.151) *
        suave(y, 1.576, 1.61);
      pos[i + 1] += baixo
        ? -0.0068 * centro * oral - 0.004 * queda * maxilar
        : 0.0024 * oral * centro;
      pos[i + 2] -= 0.0019 * queda * maxilar;
      pos[i] *= 1 - 0.048 * canto;
    }
    const borda =
      (dy > 0
        ? 0.0086 + 0.0019 * Math.exp(-(((u - 0.29) / 0.22) ** 2))
        : 0.0109) *
      (1 - 0.78 * Math.min(1, u ** 1.6));
    const pigmento =
      (1 - suave(Math.abs(dy), borda * 0.69, borda + 0.0014)) *
      (1 - suave(u, 0.87, 1.11)) *
      suave(z, 0.145, 0.161);
    if (pigmento > 0) {
      cor.fromArray(cores, i);
      cor.r *= 1 + 0.025 * pigmento;
      cor.g *= 1 - 0.255 * pigmento;
      cor.b *= 1 - 0.12 * pigmento;
      cor.multiplyScalar(1 - (dy > 0 ? 0.19 : 0.06) * pigmento);
      cor.lerp(sombra, 0.71 * (1 - suave(Math.abs(dy), 0, 0.00195)) * pigmento);
      cor.toArray(cores, i);
    }
  }
  // Cavidade côncava e borda dos incisivos visíveis na abertura real entre os lábios.
  const geo = new T.BufferGeometry(),
    pts: number[] = [],
    tri: number[] = [],
    tintas: number[] = [];
  function faixa(
    topo: number,
    base: number,
    prof: number,
    larg: number,
    tom: number,
    dente = false,
  ) {
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 - 1,
        x = t * larg;
      const divisao = dente ? Math.abs(Math.cos(t * 2 * Math.PI)) ** 20 : 0;
      const z = fundo + prof - 17 * x * x - 0.00045 * divisao;
      const y = meio + 0.001 * t * t;
      const k = pts.length / 3;
      pts.push(x, y + topo, z, x, y + base + 0.00065 * divisao, z);
      if (i) tri.push(k - 2, k - 1, k, k, k - 1, k + 1);
      cor.setHex(tom).multiplyScalar(1 - 0.7 * t * t - 0.28 * divisao);
      tintas.push(
        ...cor.clone().multiplyScalar(0.48).toArray(),
        ...cor.toArray(),
      );
    }
  }
  faixa(0.008, -0.014, 0.001, 0.03, 0x3d1518);
  if (aberta) faixa(0.004, -0.00155, 0.002, 0.016, 0xd6c7ac, true);
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tintas, 3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true }),
  );
  m.name = "interiorBoca";
  g.add(m);
}

// Projeta a base de cada fio na testa. A extremidade da sobrancelha afina sobre a têmpora.
export function sobrancelhas(
  g: T.Group,
  v: Visual,
  geo: T.BufferGeometry,
  tom: number,
) {
  const p = geo.attributes.position,
    idx = geo.index!.array;
  const faces: T.Vector3[][] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const k = idx[i];
    if (p.getY(k) < 1.727 || p.getY(k) > 1.782 || p.getZ(k) < 0.118) continue;
    faces.push(
      [k, idx[i + 1], idx[i + 2]].map((n) =>
        new T.Vector3().fromBufferAttribute(p, n),
      ),
    );
  }
  const raio = new T.Ray(new T.Vector3(), new T.Vector3(0, 0, -1)),
    q = new T.Vector3();
  const pts: number[] = [],
    cores: number[] = [],
    tri: number[] = [];
  for (const lado of [-1, 1]) {
    const caminho = [];
    for (let j = 0; j <= 24; j++) {
      const t = j / 24,
        x = lado * (0.013 + 0.047 * t);
      const y =
        1.749 +
        (v.sobrancelha === "Arqueada" ? 0.009 : 0.005) * Math.sin(t * 2.91) -
        0.001 * t;
      raio.origin.set(x, y, 0.24);
      let z = 0;
      for (const [a, b, c] of faces)
        if (raio.intersectTriangle(a, b, c, false, q)) z = Math.max(z, q.z);
      caminho.push(new T.Vector3(x, y, z + 0.00086));
    }
    const linha = new T.CatmullRomCurve3(caminho);
    const espessura = v.sobrancelha === "Espessa" ? 0.0044 : 0.0029;
    const tinta = new T.Color(tom).multiplyScalar(0.49);
    for (let j = 0; j <= 24; j++) {
      const t = j / 24,
        pt = caminho[j],
        k = pts.length / 3;
      const altura =
        espessura * (1 - t * t) * (0.67 + 0.21 * Math.sin(Math.PI * t));
      pts.push(pt.x, pt.y - altura, pt.z, pt.x, pt.y + altura, pt.z);
      cores.push(...tinta.toArray(), ...tinta.toArray());
      if (j) tri.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
    for (let i = 0; i < 98; i++) {
      const u = i / 100,
        larg = espessura * (1 - u ** 2) * (0.92 + 0.1 * Math.sin(i * 7));
      const cor = new T.Color(tom).multiplyScalar(
        0.54 + 0.28 * Math.sin(i * 31),
      );
      for (let k = 0; k <= 4; k++) {
        const t = k / 4,
          pt = linha.getPoint(Math.min(1, u + (0.043 + 0.052 * u) * t));
        pt.y += larg * (t * 1.9 - 1);
        pt.z += 0.00029 * Math.sin(t * Math.PI);
        const m = pts.length / 3;
        for (const l of [-1, 1]) {
          pts.push(pt.x + l * 0.00035 * (1 - 0.84 * t), pt.y, pt.z);
          cores.push(...cor.toArray());
        }
        if (k) tri.push(m - 2, m - 1, m, m, m - 1, m + 1);
      }
    }
  }
  const forma = new T.BufferGeometry();
  forma.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  forma.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
  forma.setIndex(tri);
  forma.computeVertexNormals();
  const m = new T.Mesh(
    forma,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.87,
      side: T.DoubleSide,
    }),
  );
  m.name = "sobrancelhas";
  g.add(m);
}
