import { complementos } from "./acessorios";
import { expressao, sobrancelhas } from "./expressoes";
import { densidade } from "./couro";
import { cabelo } from "./cabelos";
import { articular, medidas, vestir } from "./modelagem";
import rostos from "./rostos.json";
import base from "./hm08.json";
import * as T from "three";
export type Visual = Record<string, string>;
export const padrao: Visual = {
  modelo: "Masculino",
  corpo: "Regular",
  rosto: "Oval",
  pele: "Mel",
  olhos: "Amendoados",
  iris: "Castanho",
  nariz: "Pequeno",
  boca: "Sorriso",
  sobrancelha: "Suave",
  comprimento: "Curto",
  corCabelo: "Castanho",
  corBarba: "Castanho",
  cabelo: "topete",
  barba: "sem",
  camisa: "oceano",
  calca: "jeans",
  traje: "casual",
  sapato: "tenis",
  chapeu: "livre",
  acessorio: "nada",
  capa: "leve",
  especial: "natural",
};
export const cores: Record<string, number> = {
  "Castanho-escuro": 0x392215,
  "Castanho-claro": 0x935932,
  Platinado: 0xeee2ca,
  Grisalho: 0x898480,
  Mel: 0xd18b5a,
  Marfim: 0xffd2ae,
  Âmbar: 0xb16a40,
  Canela: 0x85452b,
  Ébano: 0x543323,
  Preto: 0x211c2b,
  Castanho: 0x503125,
  Loiro: 0xd5a96d,
  Ruivo: 0x973f24,
  Branco: 0xf8f7ff,
  Azul: 0x3163c5,
  Roxo: 0x7541b1,
  Verde: 0x217b65,
};
const uvRosto = new Float32Array(base.v.length),
  ajustes = [new Float32Array(base.v.length), new Float32Array(base.v.length)];
for (let k = 0; k < rostos.length; k += 9) {
  const o = 3 * rostos[k];
  uvRosto[o] = rostos[k + 1] / 656;
  uvRosto[o + 1] = rostos[k + 2] / 688;
  uvRosto[o + 2] = 1;
  for (let j = 0; j < 3; j++) {
    ajustes[0][o + j] = rostos[k + 3 + j] / 1000;
    ajustes[1][o + j] = rostos[k + 6 + j] / 1000;
  }
}
export function materiaisFaciais(atualizar?: () => void) {
  const lista = ["masculino", "feminino"].map((tipo) => {
    const tex = new T.TextureLoader().load(
      "/terra/rosto-" + tipo + ".webp",
      () => atualizar?.(),
    );
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  });
  return lista;
}
export function personagem(
  visual: Visual = padrao,
  texturas?: T.Texture[],
  movel = false,
) {
  const v = { ...padrao, ...visual },
    g = new T.Group(),
    f = v.modelo === "Feminino",
    pele = cores[v.pele],
    c = cores[v.corCabelo],
    b = cores[v.corBarba];
  const camisa = (
    {
      oceano: 0x436785,
      lilas: 0x94758e,
      coral: 0xb85b43,
      colete: 0x815633,
      linho: 0xe8ddc8,
      explorador: 0x466053,
      jaqueta: 0x293949,
    } as Record<string, number>
  )[v.camisa];
  const tecido =
    (
      {
        real: 0x543cb0,
        tunica: 0xdbc593,
        marinheiro: 0x244c80,
        viajante: 0x9f4329,
      } as Record<string, number>
    )[v.traje] || camisa;
  const calca = (
    {
      jeans: 0x293f55,
      areia: 0xb69a78,
      noite: 0x292933,
      cargo: 0x555b40,
      reforco: 0x523e37,
    } as Record<string, number>
  )[v.calca];
  const geo = new T.BufferGeometry(),
    pos = [],
    col = [],
    bone: number[] = [],
    weights: number[] = [],
    tinta = new T.Color();
  const escala = 0.112,
    m = medidas(v, base.v.length),
    visivel: boolean[] = [];
  const face =
    v.rosto === "Estreito" ? 0.96 : v.rosto === "Redondo" ? 1.035 : 1;
  const barba =
    (
      {
        sem: 0,
        bigode: 0,
        sombra: 0.25,
        curta: 0.47,
        media: 0.65,
        cheia: 0.77,
        longa: 1,
        cavanhaque: 0.88,
        desenho: 0.4,
        fade: 0.58,
      } as Record<string, number>
    )[v.barba] || 0;
  const corte = v.cabelo,
    cobertura: number[] = [],
    tomFio = new T.Color(c);
  for (let i = 0; i < base.v.length; i += 3) {
    let x = base.v[i] / 1000,
      y = base.v[i + 1] / 1000,
      z = base.v[i + 2] / 1000;
    const delta = ajustes[Number(f)],
      peso =
        0.81 *
        T.MathUtils.smoothstep(y, 5.95, 6.46) *
        (1 - T.MathUtils.smoothstep(y, 7.74, 8.44));
    x += delta[i] * peso;
    y += delta[i + 1] * peso;
    z += delta[i + 2] * peso;
    const k = m.mapa[i / 3] ?? -1;
    const arm = k >= 0 ? m.pesos[2 * k] / 255 : 0,
      leg = k >= 0 ? m.pesos[2 * k + 1] / 255 : 0;
    let cor = pele,
      mostrar = true;
    if (k < 0) {
      // Manter as órbitas junto aos olhos e misturar a forma no pescoço.
      const pesoForma =
        T.MathUtils.smoothstep(y, 6.06, 6.35) *
        (1 -
          0.84 *
            Math.exp(
              -(((y - 7.29) / 0.255) ** 2 + ((Math.abs(x) - 0.3) / 0.32) ** 2),
            ) *
            T.MathUtils.smoothstep(z, 0.83, 1.21));
      x += m.forma[i] * pesoForma;
      y += m.forma[i + 1] * pesoForma;
      z += m.forma[i + 2] * pesoForma;
      const a = Math.abs(x);
      if (z > 1.48 && a < 0.2 && y > 6.77 && y < 7.23) {
        if (v.nariz === "Longo") z += 0.08;
        if (v.nariz === "Largo") x *= 1.3;
      }
      if (
        y < 6.38 + a * 0.63 &&
        y > 5.99 &&
        z > 1.02 &&
        barba &&
        (v.barba !== "cavanhaque" || a < 0.28)
      ) {
        cor =
          v.barba === "sombra"
            ? new T.Color(pele).lerp(new T.Color(b), 0.45).getHex()
            : b;
        z += barba * 0.1;
        y -= Math.max(0, 6.5 - y) * barba * 0.42;
      }
    } else {
      x = m.pos[3 * k] / 1000;
      y = m.pos[3 * k + 1] / 1000;
      z = m.pos[3 * k + 2] / 1000;
      const punho =
        m.camisa === "malha" ? 0.85 : m.camisa === "solta" ? 4.36 : 4.04;
      mostrar =
        (arm > 0.58 && y < punho) ||
        (y > 4.98 && Math.abs(x) < 1.05) ||
        (y < -6.8 && v.sapato === "sandalia");
      if (y < -6.8) {
        if (y < -7.95 || Math.abs(z - 1) < 0.2) cor = 0x74442a;
      }
    }
    visivel.push(mostrar);
    const px = x * escala,
      py = (y + 8.17) * escala,
      pz = z * escala;
    pos.push(px, py, pz);
    tinta.setHex(cor);
    if (cor === pele)
      tinta.multiplyScalar(0.97 + 0.025 * Math.sin(y * 5 + z * 7));
    const dens = k < 0 ? densidade(corte, px, py, pz) : 0;
    cobertura.push(dens);
    if (dens > 0) tinta.lerp(tomFio, 1 - (1 - dens) ** 2);
    col.push(tinta.r, tinta.g, tinta.b);
    articular(bone, weights, x, py, arm, leg);
  }
  expressao(g, v, pos, col, uvRosto);
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("cobertura", new T.Float32BufferAttribute(cobertura, 1));
  geo.setAttribute("mapaFace", new T.BufferAttribute(uvRosto, 3));
  const faces = [];
  for (let i = 0; i < base.i.length; i += 3) {
    const a = base.i[i],
      b = base.i[i + 1],
      c = base.i[i + 2];
    if (visivel[a] || visivel[b] || visivel[c]) faces.push(a, b, c);
  }
  geo.setIndex(faces);
  geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(bone, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  geo.computeVertexNormals();
  const corpo = new T.SkinnedMesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      side: T.DoubleSide,
    }),
  );
  corpo.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float cobertura;varying float dens;attribute vec3 mapaFace;varying vec3 uvFace;varying vec3 localP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlocalP=position;uvFace=mapaFace;dens=cobertura;",
      );
    shader.uniforms.fototipo = { value: texturas?.[Number(f)] || null };
    shader.fragmentShader =
      "uniform sampler2D fototipo;varying float dens;varying vec3 uvFace;varying vec3 localP;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float a=abs(localP.x), h=localP.y;
         if(h<1.51)diffuseColor.rgb*=.95+.05*sin(950.*h)*cos(870.*localP.x);
         if(dens>.001){
           float grao=fract(sin(dot(floor(localP*1800.),vec3(11.41,76.3,39.8)))*3813.);
           diffuseColor.rgb*=mix(1.,.57+.76*grao,dens);
         }
         if(localP.z>.105&&h>1.6&&h<1.826){
           vec3 amostra=texture2D(fototipo,uvFace.xy).rgb;
           if(uvFace.z>.98 && amostra.r>.008){
             vec3 tom=clamp(amostra/vec3(.82,.43,.235),vec3(.13),vec3(1.5));
             float mistura=smoothstep(.106,.139,localP.z)*smoothstep(1.603,1.625,h)*(1.-smoothstep(1.765,1.818,h))*(1.-dens);
             diffuseColor.rgb*=mix(vec3(1.),tom,mistura*.91);
           }
           float olho=length(vec2((a-.035)/.026,(h-1.736)/.014));
           float bochecha=length(vec2((a-.052)/.04,(h-1.695)/.022));
           diffuseColor.rgb*=1.-.32*exp(-olho*olho);
           diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,.82,.8),exp(-bochecha*bochecha));
           diffuseColor.rgb*=.975+.045*fract(sin(dot(floor(localP.xy*1500.),vec2(14.21,67.4)))*3287.);
         }`,
      );
  };
  const raiz = new T.Bone(),
    ossos = [raiz];
  for (const [x, y] of [
    [0.2, 1.5],
    [-0.2, 1.5],
    [0.105, 0.91],
    [-0.105, 0.91],
  ]) {
    const osso = new T.Bone();
    osso.position.set(x, y, 0);
    raiz.add(osso);
    ossos.push(osso);
  }
  for (const i of [3, 4, 1, 2]) {
    const junta = new T.Bone();
    junta.name = (i >= 3 ? "joelho" : "cotovelo") + i;
    junta.position.set(
      i >= 3 ? 0 : i === 1 ? 0.064 : -0.064,
      i >= 3 ? -0.44 : -0.315,
      i >= 3 ? 0.025 : 0,
    );
    ossos[i].add(junta);
    ossos.push(junta);
  }
  // Centros calculados na pose de repouso, antes de aplicar a rotação do cotovelo.
  const dedos: {
    i: number;
    x: number;
    y: number;
    z: number;
    l: number;
    h: number;
    centro: T.Vector3;
  }[] = [];
  for (const l of [0, 1]) {
    const junta = ossos[7 + l],
      mao = new T.Group();
    mao.name = l ? "empunhadura" : "empunhaduraEsquerda";
    const vertices: number[] = [];
    let min = Infinity;
    for (let i = 0; i < pos.length / 3; i++)
      if (bone[i * 4 + 3] === 7 + l && weights[i * 4 + 3] > 0.85) {
        min = Math.min(min, pos[3 * i + 1]);
        vertices.push(i);
      }
    const centro = new T.Vector3();
    let n = 0;
    for (const i of vertices)
      if (Math.abs(pos[3 * i + 1] - min - 0.091) < 0.017) {
        centro.add(new T.Vector3().fromArray(pos, i * 3));
        n++;
      }
    centro.divideScalar(n);
    centro.x += l ? 0.013 : -0.013;
    mao.position
      .copy(centro)
      .sub(ossos[1 + l].position)
      .sub(junta.position);
    junta.add(mao);
    for (const i of vertices) {
      const [x, y, z] = pos.slice(i * 3, i * 3 + 3);
      if (y < centro.y + 0.075)
        dedos.push({ i, x, y, z, l, h: centro.y - y, centro });
    }
  }
  let ultimaPose = 0;
  function fecharMaos(pose: number) {
    if (pose === ultimaPose) return;
    ultimaPose = pose;
    const v = geo.attributes.position;
    for (const { i, x, y, z, l, h, centro } of dedos) {
      if (!pose || (!l && pose === 1)) {
        v.setXYZ(i, x, y, z);
        continue;
      }
      const a = T.MathUtils.smoothstep(h, -0.058, -0.003),
        s = l ? 1 : -1;
      // Enrolar os dedos ao redor do cabo. Na remada, o punho gira para o eixo transversal.
      const ang = T.MathUtils.clamp((h + 0.018) * 37, 0, 4.05);
      const raio =
        0.031 + T.MathUtils.clamp((centro.x - x) * s - 0.013, -0.009, 0.011);
      const u = -s * raio * Math.cos(ang),
        w = (z - centro.z) * 0.82;
      v.setXYZ(
        i,
        T.MathUtils.lerp(x, centro.x + (pose === 2 ? w : u), a),
        T.MathUtils.lerp(y, centro.y - raio * Math.sin(ang), a),
        T.MathUtils.lerp(z, centro.z + (pose === 2 ? -u : w), a),
      );
    }
    v.needsUpdate = true;
    geo.computeVertexNormals();
  }
  corpo.add(raiz);
  corpo.bind(new T.Skeleton(ossos));
  corpo.castShadow = true;
  vestir(corpo, v, m, tecido, calca);
  g.add(corpo);
  const conjunto = new T.Group();
  g.userData.andar = (
    passo: number,
    armado = false,
    golpe = 0,
    nado = false,
    sentado = false,
    fase = performance.now() * 0.009,
    ritmo = Math.min(1, Math.abs(passo) * 2.5),
    remando = false,
    rampa = 0,
    vara = false,
  ) => {
    fecharMaos(sentado ? 2 : armado && !nado ? 1 : 0);
    const ciclo = performance.now() * 0.0043;
    const apoio = T.MathUtils.clamp(rampa, -0.75, 0.85) * ritmo;
    conjunto.rotation.set(
      0.035 * ritmo + 0.095 * apoio,
      passo * 0.19,
      ritmo * Math.cos(fase) * 0.022,
    );
    conjunto.position.set(0, ritmo * (0.009 - 0.019 * Math.cos(fase * 2)), 0);
    for (const l of [0, 1]) {
      const sinal = l ? -1 : 1,
        a = fase + Math.PI * l,
        ombro = ossos[1 + l],
        coxa = ossos[3 + l],
        joelho = ossos[5 + l],
        cotovelo = ossos[7 + l];
      ombro.rotation.set(-sinal * passo * 0.78, 0, sinal * 0.05);
      cotovelo.rotation.z = 0;
      cotovelo.rotation.x = -0.12 - 0.23 * ritmo * (0.5 + 0.5 * Math.sin(a));
      coxa.position.y =
        0.91 - (sentado || nado ? 0 : sinal * passo * 0.24 * apoio);
      coxa.rotation.set(sinal * passo - 0.07 * ritmo - 0.1 * apoio, 0, 0);
      joelho.rotation.x =
        ritmo *
        (0.09 +
          (0.62 + 0.23 * Math.max(0, apoio)) * Math.max(0, -Math.cos(a)) ** 2);
      if (sentado) {
        const remo = remando ? Math.sin(performance.now() * 0.004) : 0;
        coxa.rotation.set(-1.49, 0, sinal * 0.12);
        joelho.rotation.x = 1.26;
        conjunto.rotation.set(-0.06 + remo * 0.12, 0, 0);
        conjunto.position.y = 0;
        ombro.rotation.set(-0.31 - remo * 0.39, 0, -sinal * 0.095);
        cotovelo.rotation.x = -1.08 + remo * 0.22;
      } else if (nado) {
        // Nado peito. O eixo +Y do corpo deitado aponta para a direção de avanço.
        // Estender, abrir as mãos abaixo da superfície, puxar e recolher junto ao peito.
        const t = (ciclo / (2 * Math.PI)) % 1;
        const curva = (inicio: number, fim: number) =>
          T.MathUtils.smoothstep(t, inicio, fim);
        const abrir = curva(0.09, 0.36) - curva(0.45, 0.69);
        const puxar = curva(0.23, 0.51) - curva(0.59, 0.89);
        const juntar = curva(0.34, 0.59) - curva(0.67, 0.92);
        const chute = curva(0.42, 0.68) - curva(0.7, 0.91);
        conjunto.rotation.set(-0.085 * puxar, 0, 0);
        conjunto.position.y = 0;
        ombro.rotation.set(
          -2.96 + 1.94 * puxar,
          0,
          sinal * (0.034 + 0.91 * abrir - 0.1 * juntar),
          "XZY",
        );
        cotovelo.rotation.set(
          -0.055 - 1.64 * juntar,
          0,
          -sinal * (0.26 + 0.66 * abrir + 0.18 * juntar),
        );
        coxa.rotation.set(
          -0.12 - 0.48 * chute,
          0,
          sinal * (0.028 + 0.34 * chute),
        );
        joelho.rotation.x = 0.09 + 1.06 * chute;
      } else if (vara && l === 1) {
        ombro.rotation.set(-0.26 - 0.045 * passo, 0.07, -0.16);
        cotovelo.rotation.set(-1.13 + 0.06 * passo, 0, 0.075);
      } else if (armado && l === 1) {
        ombro.rotation.set(-0.34 - passo * 0.15 - golpe * 0.86, 0.04, -0.12);
        cotovelo.rotation.x = -0.96 + golpe * 0.61;
        conjunto.rotation.y += golpe * 0.32;
      }
    }
  };
  const esfera = new T.SphereGeometry(1, movel ? 7 : 12, movel ? 5 : 9);
  const materiais = new Map<number, T.MeshStandardMaterial>();
  function p(
    cor: number,
    x: number,
    y: number,
    z: number,
    a: number,
    h: number,
    d: number,
    forma: T.BufferGeometry = esfera,
  ) {
    if (!materiais.has(cor))
      materiais.set(
        cor,
        new T.MeshStandardMaterial({ color: cor, roughness: 0.78 }),
      );
    const m = new T.Mesh(forma, materiais.get(cor));
    m.position.set(x, y, z);
    m.scale.set(a, h, d);
    g.add(m);
    return m;
  }
  for (const l of [-1, 1]) {
    const x = l * 0.035 * face,
      h =
        v.olhos === "Redondos"
          ? 0.011
          : v.olhos === "Estreitos"
            ? 0.006
            : 0.008;
    p(0xc3beb5, x, 1.731, 0.15, 0.017, h * 0.86, 0.01);
    const curva = new T.CatmullRomCurve3([
      new T.Vector3(x - l * 0.015, 1.73, 0.161),
      new T.Vector3(x, 1.731 + h * 0.7, 0.161),
      new T.Vector3(x + l * 0.016, 1.733, 0.155),
    ]);
    p(
      0x482f25,
      0,
      0,
      0,
      1,
      1,
      1,
      new T.TubeGeometry(curva, 12, 0.00078, 5, false),
    );
    p(cores[v.iris], x, 1.731, 0.159, 0.0062, h * 0.74, 0.003);
    p(0xffffff, x - 0.002, 1.733, 0.163, 0.00089, 0.00089, 0.00072);
    p(0x1a1515, x, 1.731, 0.161, 0.0027, 0.003, 0.002);
  }
  sobrancelhas(g, v, geo, c);
  if (corte !== "raspado") g.add(cabelo(v, c, geo, movel));
  if (barba > 0 || v.barba === "bigode") {
    // Fitas afiladas em uma única malha. Cada raiz da barba acompanha o triângulo da mandíbula.
    const verts: number[] = [],
      pigmento: number[] = [],
      tri: number[] = [];
    let seed = 123;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function fita(
      x: number,
      y: number,
      z: number,
      cor: number,
      largura: number,
      tamanho: number,
      volta: number,
    ) {
      const tom = new T.Color(cor).multiplyScalar(0.36 + rnd() * 1.11);
      const fase = rnd() * 6.28,
        dx = (rnd() - 0.5) * 0.009,
        n = volta ? 9 : 4;
      for (let k = 0; k <= n; k++) {
        const u = k / n,
          a = fase + u * (volta ? 9 : 3),
          r = largura * (1 - 0.96 * u);
        for (const l of [-1, 1]) {
          const i = verts.length / 3;
          verts.push(
            x + dx * u + Math.cos(a) * volta + l * r,
            y - u * tamanho + Math.sin(a) * volta,
            z + u * 0.003 + Math.sin(a) * volta + l * r * 0.45,
          );
          pigmento.push(tom.r, tom.g, tom.b);
          if (k && l > 0) tri.push(i - 3, i - 2, i, i - 3, i, i - 1);
        }
      }
    }
    if (barba || v.barba === "bigode") {
      const P = geo.attributes.position;
      for (let i = 0; i < base.i.length; i += 3) {
        const ia = base.i[i],
          ib = base.i[i + 1],
          ic = base.i[i + 2];
        if (P.getY(ia) > 1.725 || P.getY(ia) < 1.53 || P.getZ(ia) < 0.05)
          continue;
        const A = new T.Vector3().fromBufferAttribute(P, ia),
          B = new T.Vector3().fromBufferAttribute(P, ib).sub(A),
          C = new T.Vector3().fromBufferAttribute(P, ic).sub(A);
        const n = Math.min(90, Math.ceil(B.clone().cross(C).length() * 255000));
        for (let j = 0; j < n; j++) {
          const t = Math.sqrt(rnd()),
            a = rnd(),
            q = A.clone()
              .addScaledVector(B, t * a)
              .addScaledVector(C, t * (1 - a));
          const x = Math.abs(q.x),
            y = q.y,
            z = q.z,
            bigode =
              y > (f ? 1.676 : 1.666) - 0.21 * x &&
              y < (f ? 1.683 : 1.676) - 0.22 * x &&
              x < 0.031 &&
              z > 0.154;
          if (
            !bigode &&
            (v.barba === "bigode" ||
              z < 0.092 ||
              y > 1.61 + 1.21 * x ||
              y < 1.551 ||
              (x < 0.032 && y > 1.632) ||
              (v.barba === "cavanhaque" && x > 0.034))
          )
            continue;
          if (v.barba === "sombra" && rnd() < 0.46) continue;
          if (v.barba === "fade" && x > 0.05 && rnd() < 0.55) continue;
          fita(
            q.x,
            y,
            z + 0.001,
            b,
            0.0008,
            bigode
              ? 0.004
              : (0.004 + 0.026 * barba * barba) * (0.6 + 0.6 * rnd()),
            0.00055,
          );
        }
      }
    }
    const feixes = new T.BufferGeometry();
    feixes.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    feixes.setAttribute("color", new T.Float32BufferAttribute(pigmento, 3));
    feixes.setIndex(tri);
    feixes.computeVertexNormals();
    g.add(
      new T.Mesh(
        feixes,
        new T.MeshStandardMaterial({
          side: T.DoubleSide,
          vertexColors: true,
          roughness: 0.76,
        }),
      ),
    );
  }
  complementos(g, corpo, v);
  if (v.especial === "estrelas")
    for (let i = 0; i < 10; i++)
      p(
        0xe9bb53,
        0.092 * Math.sin(i * 0.628),
        1.92,
        0.07 + 0.098 * Math.cos(i * 0.628),
        0.017,
        0.028,
        0.017,
        new T.OctahedronGeometry(),
      );
  if (v.capa === "festa" || v.traje === "real") {
    const capa = new T.PlaneGeometry(1, 1, 32, 12);
    const pts = capa.attributes.position;
    for (let i = 0; i < pts.count; i++) {
      const u = pts.getX(i),
        t = 0.5 - pts.getY(i);
      pts.setXYZ(
        i,
        u * (0.36 + 0.24 * t),
        1.51 - t * (1 - 0.19 * u * u),
        -0.048 -
          0.246 * t -
          0.033 * Math.sin(Math.PI * t) +
          (0.012 + 0.016 * t) * Math.cos(u * 41),
      );
    }
    capa.computeVertexNormals();
    const manto = p(0x722e34, 0, 0, 0, 1, 1, 1, capa);
    manto.material.side = T.DoubleSide;
  }
  if (v.acessorio === "bolsa") {
    const caixa = new T.BoxGeometry(1, 1, 1);
    p(0x53362a, 0.13, 1.043, 0.14, 0.143, 0.116, 0.059, caixa);
    p(0x805139, 0.13, 1.071, 0.174, 0.147, 0.064, 0.015, caixa);
    p(0xc6a567, 0.13, 1.038, 0.184, 0.024, 0.024, 0.008, caixa);
  }
  conjunto.add(...g.children.slice());
  g.add(conjunto);
  return g;
}
export function liberar(g: T.Object3D) {
  const geos = new Set<T.BufferGeometry>(),
    rigs = new Set<T.Skeleton>(),
    mats = new Set<T.Material>();
  g.traverse((o) => {
    if (o instanceof T.Mesh) {
      if (o instanceof T.SkinnedMesh) rigs.add(o.skeleton);
      geos.add(o.geometry);
      for (const material of Array.isArray(o.material)
        ? o.material
        : [o.material])
        mats.add(material);
    }
  });
  rigs.forEach((r) => r.dispose());
  geos.forEach((o) => o.dispose());
  mats.forEach((o) => o.dispose());
}
