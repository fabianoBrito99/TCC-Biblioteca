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
  cabelo: "liso",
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
  Castanho: 0x603624,
  Loiro: 0xf3be58,
  Ruivo: 0xb74520,
  Branco: 0xf8f7ff,
  Azul: 0x3163c5,
  Roxo: 0x7541b1,
  Verde: 0x217b65,
};
export function personagem(visual: Visual = padrao) {
  const v = { ...padrao, ...visual },
    g = new T.Group(),
    f = v.modelo === "Feminino",
    pele = cores[v.pele],
    c = cores[v.corCabelo],
    b = cores[v.corBarba];
  const camisa = (
    {
      oceano: 0x346ac9,
      lilas: 0x9864eb,
      coral: 0xe56147,
      colete: 0x98723b,
      linho: 0xf2e7bf,
      explorador: 0x467366,
      jaqueta: 0x283c59,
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
      jeans: 0x324670,
      areia: 0xbe945e,
      noite: 0x272439,
      cargo: 0x667143,
      reforco: 0x523e37,
    } as Record<string, number>
  )[v.calca];
  const geo = new T.BufferGeometry(),
    pos = [],
    col = [],
    bone = [],
    weights = [],
    tinta = new T.Color();
  const escala = 0.112,
    perfil =
      (v.corpo === "Forte" ? 1.14 : v.corpo === "Esguio" ? 0.91 : 1) *
      (f ? 0.96 : 1.04);
  const face = v.rosto === "Redondo" ? 1.09 : v.rosto === "Quadrado" ? 1.05 : 1;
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
    fade = ["baixo", "medio", "alto", "militar", "crespo"].indexOf(corte);
  for (let i = 0; i < base.v.length; i += 3) {
    let x = base.v[i] / 1000,
      y = base.v[i + 1] / 1000,
      z = base.v[i + 2] / 1000;
    const a = Math.abs(x),
      l = x > 0 ? 1 : -1,
      arm = a > 1.96 && y > 0,
      hand = arm && z > 1.54 && a > 3.75;
    let cor = pele,
      j = 0,
      w = 1;
    if (y > 5.84) {
      x *= face;
      if (v.rosto === "Quadrado" && y < 6.9) x *= 1.12;
      if (z > 1.48 && a < 0.2 && y > 6.77 && y < 7.23) {
        if (v.nariz === "Longo") z += 0.08;
        if (v.nariz === "Largo") x *= 1.3;
      }
      if (y > 6.5 && y < 6.72 && z > 1.39 && a < 0.24) {
        cor = new T.Color(pele).lerp(new T.Color(0x9e4c44), 0.54).getHex();
        if (v.boca === "Sorriso") y += a * 0.1;
      }
      if (
        y < 6.52 + a * 0.5 &&
        y > 5.98 &&
        z > 1.02 &&
        barba &&
        (v.barba !== "cavanhaque" || a < 0.28)
      ) {
        cor =
          v.barba === "sombra"
            ? new T.Color(pele).lerp(new T.Color(b), 0.45).getHex()
            : b;
        z += barba * 0.1;
        y -= Math.max(0, 6.5 - y) * barba * 0.78;
      }
      if (y > 7.9 + Math.max(0, z - 1.1) * 0.5 && corte === "raspado") cor = c;
    } else if (arm) {
      j = l === 1 ? 1 : 2;
      w = T.MathUtils.smoothstep(a, 1.76, 2.45);
      if (!hand && (y > 4.12 || v.camisa === "jaqueta" || v.traje !== "casual"))
        cor = tecido;
      const dx = a - 1.78,
        dy = y - 5.22;
      x = T.MathUtils.lerp(x, l * (1.78 + dx * 0.881 + dy * 0.472), w);
      y = T.MathUtils.lerp(y, 5.22 - dx * 0.472 + dy * 0.881, w);
      z = T.MathUtils.lerp(z, 0.18 + (z - 0.18) * 0.49, w);
    } else {
      if (y > 5.44 && a < 0.68) cor = pele;
      else if (y > 0.6) {
        cor = tecido;
        if (v.traje === "marinheiro" && Math.floor(y * 3) % 2) cor = 0xf2e7d3;
        if (["jaqueta", "colete"].includes(v.camisa) && a < 0.44)
          cor = 0xebe3c9;
        if (
          v.camisa === "explorador" &&
          a > 0.42 &&
          a < 1.08 &&
          y > 3.4 &&
          y < 4.12
        )
          cor = 0x9d8547;
        z *= 1.04;
      } else if (y > 0.28) cor = a < 0.21 ? 0xd5ae57 : 0x4b3021;
      else {
        j = l === 1 ? 3 : 4;
        w = T.MathUtils.smoothstep(-y, 0.1, 1.9);
        x -= l * Math.max(0, -y) * 0.119;
        cor = calca;
        if (v.traje === "tunica" && y > -2) cor = tecido;
        if (v.calca === "cargo" && a > 1.36 && y < -1 && y > -2.7)
          cor = 0x343f28;
        if (v.calca === "reforco" && Math.abs(y + 3.7) < 0.65) cor = 0x211f24;
        if (y < (v.sapato === "botas" ? -6.28 : -7.12))
          cor =
            v.sapato === "tenis"
              ? 0xfbf7ea
              : v.sapato === "botas"
                ? 0x49312a
                : y < -7.9 || Math.abs(z - 1) < 0.2
                  ? 0x925c37
                  : pele;
        if (y < 0.2 && y > -1.9) z *= 0.95;
      }
    }
    if (!arm && y > 1 && y < 5.5 && z > 0)
      z *= 1 - (f ? 0.13 : 0.28) * Math.sin(((y - 1) / 4.5) * Math.PI);
    if (y < 5.8) x *= perfil;
    if (fade >= 0 && y > 7.1 && z < 1.2 && a > 0.35) {
      const grad = T.MathUtils.smoothstep(
        y,
        7.13 + fade * 0.14,
        7.9 + fade * 0.08,
      );
      if (grad > 0) cor = new T.Color(pele).lerp(new T.Color(c), grad).getHex();
    }
    pos.push(x * escala, (y + 8.17) * escala, z * escala);
    tinta.setHex(cor);
    if (cor === tecido || cor === calca)
      tinta.multiplyScalar(
        0.89 +
          0.09 * Math.sin(7 * y + 3 * x + z) +
          0.045 * Math.cos(15 * y - x),
      );
    if (cor === pele)
      tinta.multiplyScalar(0.955 + 0.04 * Math.sin(y * 5 + z * 7));
    col.push(tinta.r, tinta.g, tinta.b);
    bone.push(j, 0, 0, 0);
    weights.push(w, 1 - w, 0, 0);
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(base.i);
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
      "varying vec3 localP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlocalP=position;",
      );
    shader.uniforms.pano = { value: new T.Color(tecido) };
    shader.uniforms.derme = { value: new T.Color(pele) };
    shader.fragmentShader =
      "uniform vec3 pano,derme;varying vec3 localP;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float a=abs(localP.x), h=localP.y;
         if(h<1.51)diffuseColor.rgb*=.95+.05*sin(950.*h)*cos(870.*localP.x);
         if(h>1.445&&h<1.592&&a<.145){
           float gola=h-1.475-1.48*a*a-0.058*smoothstep(.056,.091,a);
           vec3 tecidoFinal=mix(pano*.84,pano*.48,smoothstep(-.018,-.015,gola));
           float mascara=1.-smoothstep(.094,.145,a);
           diffuseColor.rgb=mix(diffuseColor.rgb,mix(tecidoFinal,derme*.86,smoothstep(-.002,.001,gola)),mascara);
         }
         if(localP.z>.105&&h>1.6&&h<1.797){
           float olho=length(vec2((a-.035)/.026,(h-1.736)/.014));
           float bochecha=length(vec2((a-.052)/.04,(h-1.695)/.022));
           diffuseColor.rgb*=1.-.32*exp(-olho*olho);
           diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,.82,.8),exp(-bochecha*bochecha));
           float labio=h-1.653-.002*smoothstep(.012,.026,a);
           if(a<.03)diffuseColor.rgb*=1.-.52*exp(-abs(labio)*640.)*(1.-smoothstep(.014,.029,a));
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
  corpo.add(raiz);
  corpo.bind(new T.Skeleton(ossos));
  corpo.castShadow = true;
  g.add(corpo);
  g.userData.andar = (passo: number) => {
    for (let i = 1; i <= 4; i++)
      ossos[i].rotation.x = (i === 1 || i === 4 ? 1 : -1) * passo;
  };
  const esfera = new T.SphereGeometry(1, 12, 9);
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
    p(0xe5dac9, x, 1.731, 0.15, 0.017, h * 0.86, 0.01);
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
      new T.TubeGeometry(curva, 12, 0.0012, 5, false),
    );
    const sobrancelha = new T.CatmullRomCurve3([
      new T.Vector3(l * 0.014, 1.75, 0.169),
      new T.Vector3(x, 1.754, 0.162),
      new T.Vector3(
        l * 0.048,
        v.sobrancelha === "Arqueada" ? 1.758 : 1.754,
        0.155,
      ),
      new T.Vector3(l * 0.06, 1.75, 0.147),
    ]);
    p(
      c,
      0,
      0,
      0,
      1,
      1,
      1,
      new T.TubeGeometry(
        sobrancelha,
        14,
        v.sobrancelha === "Espessa" ? 0.0042 : 0.0028,
        6,
        false,
      ),
    );

    p(cores[v.iris], x, 1.731, 0.159, 0.0055, h * 0.68, 0.003);
    p(0xffffff, x - 0.002, 1.733, 0.163, 0.0014, 0.0014, 0.001);
    p(0x1a1515, x, 1.731, 0.161, 0.0027, 0.003, 0.002);
    if (v.acessorio === "brinco")
      p(0xffc454, l * 0.096, 1.69, 0.071, 0.007, 0.016, 0.006);
    if (["oculos", "ouro"].includes(v.acessorio))
      p(
        v.acessorio === "ouro" ? 0xe7ba54 : 0x262636,
        x,
        1.731,
        0.177,
        0.028,
        0.022,
        0.016,
        new T.TorusGeometry(1, 0.08, 6, 24),
      );
    if (v.barba === "bigode" || v.barba === "cheia")
      p(b, l * 0.016, 1.667, 0.176, 0.022, 0.006, 0.006).rotation.z = -l * 0.18;
  }
  if (v.boca === "Aberta") p(0x672b2b, 0, 1.651, 0.173, 0.019, 0.007, 0.004);
  if (corte !== "raspado") {
    const curto = fade >= 0 || corte === "pixie",
      afro = corte === "afro";
    const comprimento =
      corte === "longo"
        ? 0.22
        : corte === "chanel"
          ? 0.112
          : curto
            ? 0.024
            : v.comprimento === "Longo"
              ? 0.24
              : v.comprimento === "Médio"
                ? 0.15
                : 0.077;
    const h = fade >= 0 ? 0.078 - fade * 0.005 : 0.077;
    p(c, 0, 1.803, 0.074, 0.104 * face, h, 0.111);
    // Mechas curvas com raiz no couro cabeludo e seção afilada.
    const mechas: number[] = [],
      indices: number[] = [],
      tons: number[] = [];
    for (let i = 0; i < 154; i++) {
      const t = i * 2.39996,
        frente = Math.cos(t),
        longo = frente < 0.57 && !curto;
      const queda = longo
        ? comprimento * (1 - 0.25 * frente)
        : corte === "franja"
          ? 0.068
          : 0.021;
      const arco = (curto ? 1.02 : 1.28) + 0.21 * Math.sin(i * 31),
        volume = (afro ? 1.32 : 1) + 0.04 * Math.cos(i * 72);
      const cor = new T.Color(c).multiplyScalar(
        0.66 + 0.62 * (0.5 + 0.5 * Math.sin(i * 42)),
      );
      for (let k = 0; k <= 12; k++) {
        const u = k / 12,
          ang = arco * Math.min(1, u * 1.5),
          fator = Math.max(0, 3 * u - 2);
        const az =
          t +
          (1 - u) * (corte === "lateral" ? 0.95 : 0.41) +
          (corte === "ondas" ? 0.12 * Math.sin(u * 9) : 0);
        const r =
          (0.104 * Math.sin(ang) + 0.006 * fator) * volume * (curto ? 0.96 : 1);
        const y =
          1.803 +
          h * volume * Math.cos(ang) -
          queda * fator +
          (corte === "topete"
            ? 0.042 * Math.sin(ang) * Math.max(0, frente)
            : 0);
        const w = 0.011 * (1 - 0.96 * u ** 5);
        for (let j = 0; j < 5; j++) {
          const q = j * 1.256637,
            a = az + w * 10 * Math.cos(q),
            d = r + w * Math.sin(q);
          mechas.push(
            d * Math.sin(a) * face,
            y + w * Math.sin(q) * Math.cos(ang),
            0.074 + d * Math.cos(a) * 1.07,
          );
          tons.push(cor.r, cor.g, cor.b);
          if (k) {
            const n = mechas.length / 3 - 1,
              b = n + (j === 4 ? -4 : 1);
            indices.push(n - 5, n, b, b, b - 5, n - 5);
          }
        }
      }
    }
    const fios = new T.BufferGeometry();
    fios.setAttribute("position", new T.Float32BufferAttribute(mechas, 3));
    fios.setAttribute("color", new T.Float32BufferAttribute(tons, 3));
    fios.setIndex(indices);
    fios.computeVertexNormals();
    const penteado = new T.Mesh(
      fios,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.54,
      }),
    );
    penteado.castShadow = true;
    g.add(penteado);
    if (corte === "trancas")
      for (let i = 0; i < 26; i++) {
        const theta = (i * 2 * Math.PI) / 26,
          frente = Math.cos(theta),
          lado = Math.sin(theta);
        const altura = frente > 0.55 ? 0.034 : comprimento * (1 - 0.3 * frente);
        p(
          c,
          lado * 0.092 * face,
          1.818 - altura * 0.76,
          0.074 + frente * 0.098,
          0.019,
          altura,
          0.024,
        );
        if (corte === "trancas" && frente < 0.3)
          for (let k = 0; k < 7; k++)
            p(
              c,
              lado * 0.107 + 0.007 * Math.sin(k * 3),
              1.75 - k * 0.044,
              0.073 + frente * 0.105,
              0.015,
              0.029,
              0.015,
            );
      }
    if (["cachos", "afro", "crespo"].includes(corte))
      for (let i = 0; i < 52; i++) {
        const a = i * 2.4,
          r = Math.sqrt(i / 52),
          d = afro ? 0.052 : 0.026;
        p(
          c,
          Math.sin(a) * r * (afro ? 0.13 : 0.106),
          1.85 - r * r * 0.054,
          0.075 + Math.cos(a) * r * 0.103,
          d,
          d,
          d,
        );
      }
    if (corte === "coque" || corte === "rabo")
      p(
        c,
        0,
        corte === "coque" ? 1.87 : 1.69,
        -0.044,
        0.063,
        corte === "coque" ? 0.066 : 0.15,
        0.064,
      );
    if (["topete", "lateral", "pixie"].includes(corte))
      p(
        c,
        -0.016,
        1.826,
        0.15,
        0.097,
        corte === "topete" ? 0.071 : 0.038,
        0.055,
      ).rotation.z = 0.22;
  }
  if (v.chapeu === "sol") {
    p(0xd0a355, 0, 1.82, 0.075, 0.199, 0.01, 0.19);
    p(0xc09343, 0, 1.85, 0.075, 0.121, 0.085, 0.127);
  }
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
  if (v.capa === "festa" || v.traje === "real")
    p(0x943a3a, 0, 1.05, -0.15, 0.25, 0.52, 0.06);
  if (v.acessorio === "bolsa")
    p(0x6d4930, 0.18, 0.92, 0.13, 0.084, 0.109, 0.051);
  if (v.acessorio === "colar" || v.acessorio === "lenco")
    p(
      v.acessorio === "colar" ? 0xe7b74a : 0xc54c32,
      0,
      1.515,
      0.06,
      0.136,
      v.acessorio === "colar" ? 0.009 : 0.041,
      0.104,
    );
  return g;
}
export function liberar(g: T.Object3D) {
  const geos = new Set<T.BufferGeometry>(),
    mats = new Set<T.Material>();
  g.traverse((o) => {
    if (o instanceof T.Mesh) {
      if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
      geos.add(o.geometry);
      mats.add(o.material);
    }
  });
  geos.forEach((o) => o.dispose());
  mats.forEach((o) => o.dispose());
}
