import { penedos } from "../../lib/fisica";
import * as T from "three";
import { terreno, superficie, divisoes } from "../../lib/relevo";
import type { Mundo } from "./mundo";
export const solo = (x: number, z: number) => superficie(x, z);
// Deformação contínua no espaço local mantém as costuras e os polos unidos.
export function penha(pequena = false) {
  const g = new T.SphereGeometry(1, pequena ? 10 : 16, pequena ? 7 : 12);
  const v = g.attributes.position,
    tons = [];
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const veio = Math.sin(8 * y + 3 * x + Math.sin(5 * z));
    const escala =
      0.94 +
      0.087 * Math.sin(4 * x + 2 * z) * Math.cos(5 * y) +
      0.064 * Math.cos(5 * z - 3 * x) +
      0.037 * veio;
    v.setXYZ(
      i,
      x * escala + 0.09 * y,
      Math.min(0.82, y * escala) + 0.055 * z,
      z * escala,
    );
    const musgo = T.MathUtils.smoothstep(y + 0.28 * veio, 0.29, 1);
    const luz = 0.79 + 0.12 * veio + 0.09 * y;
    tons.push(
      luz * (1 - musgo * 0.36),
      luz * (0.94 + musgo * 0.07),
      luz * (0.89 - musgo * 0.51),
    );
  }
  g.setAttribute("color", new T.Float32BufferAttribute(tons, 3));
  g.computeVertexNormals();
  return g;
}
export function paisagem(
  scene: T.Scene,
  w: Mundo,
  leve = false,
  economico = false,
) {
  const texturas = [
    "0",
    "1",
    "2",
    "3",
    "sky",
    "sandy_gravel",
    "grass_path_2",
    "rocky_terrain_02",
    "casca",
    "casca-normal",
    "casca-or",
    "pedra-normal",
    "pedra-or",
  ].map((n) => {
    const t = new T.TextureLoader().load(
      "/terra/bioma/" + (leve ? "leve/" : "") + n + ".webp",
    );
    if (!n.includes("-")) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  });
  const [copa, palma, mato, capim, sky, areia, grama, pedra] = texturas;
  const nuvens = new T.Mesh(
    new T.SphereGeometry(95, 48, 28),
    new T.MeshBasicMaterial({
      map: sky,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  nuvens.renderOrder = -5;
  scene.add(nuvens);
  const terra = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.93,
  });
  terra.userData.solo = [areia, grama, pedra];
  terra.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      areia: { value: areia },
      grama: { value: grama },
      pedra: { value: pedra },
    });
    s.fragmentShader =
      "uniform sampler2D areia,grama,pedra;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `vec2 p=vUv*18.; vec3 t=texture2D(areia,p).rgb*1.35*vColor.r+texture2D(grama,p).rgb*vec3(.76,1.08,.53)*vColor.g*(.76+.58*texture2D(grama,p.yx*2.47).g)+texture2D(pedra,p*.7).rgb*vColor.b;diffuseColor.rgb*=t;`,
      );
  };
  terra.defines = { USE_UV: "" };
  const folhas = [copa, palma, mato, capim].map(
    (map) =>
      new T.MeshLambertMaterial({
        map,
        alphaTest: 0.48,
        side: T.DoubleSide,
        color: 0xb9c894,
      }),
  );
  const placa = new T.PlaneGeometry(1, 1);
  placa.translate(0, 0.5, 0);
  const fronde = new T.PlaneGeometry(0.63, 1, 1, leve ? 5 : 9);
  fronde.translate(0, 0.5, 0);
  const v = fronde.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const a = v.getY(i);
    v.setZ(i, a);
    v.setY(i, 0.45 * Math.sin(a * 2.8));
  }
  fronde.computeVertexNormals();
  const casca = new T.MeshStandardMaterial({
    map: texturas[8],
    normalMap: texturas[9],
    aoMap: texturas[10],
    roughnessMap: texturas[10],
    color: 0xffeed9,
  });
  const tronco = new T.CylinderGeometry(
    0.63,
    1,
    1,
    leve ? 8 : 14,
    leve ? 4 : 8,
  );
  tronco.translate(0, 0.5, 0);
  const tv = tronco.attributes.position;
  for (let j = 0; j < tv.count; j++)
    tv.setX(j, tv.getX(j) + Math.sin(tv.getY(j) * Math.PI) * 0.38);
  tronco.computeVertexNormals();
  const geos = [placa, fronde, placa, placa, tronco];
  function lote(g: T.Group, k: number, lista: T.Matrix4[]) {
    if (!lista.length) return;
    const m = new T.InstancedMesh(geos[k], folhas[k] || casca, lista.length);
    lista.forEach((a, i) => m.setMatrixAt(i, a));
    m.castShadow = k !== 3;
    m.receiveShadow = true;
    g.add(m);
  }
  const obj = new T.Object3D();
  function matriz(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    yaw: number,
    rx = 0,
  ) {
    obj.position.set(x, y, z);
    obj.rotation.set(rx, yaw, 0, "YXZ");
    obj.scale.set(a, b, c);
    obj.updateMatrix();
    return obj.matrix.clone();
  }
  const lenho = new T.MeshStandardMaterial({
    color: 0xe5ad69,
    side: T.DoubleSide,
  });
  const secoes = new Map<number, T.BufferGeometry>();
  function secao(n: number, s: number) {
    const chave = (n + 1) * s;
    const pronta = secoes.get(chave);
    if (pronta) return pronta;
    const geo = new T.CylinderGeometry(
      s > 0 ? 0.227 : 0.23,
      s > 0 ? 0.23 : 0.353,
      s > 0 ? 0.28 : 0.93,
      32,
      1,
    );
    const v = geo.attributes.position;
    const limite = n === 0 ? 0.3 : n === 1 ? 0.138 : n === 2 ? 0.036 : -0.096;
    for (let j = 0; j < v.count; j++) {
      const x = v.getX(j),
        z = v.getZ(j);
      const interno = v.getY(j) * s < 0;
      if (interno && !x && !z) {
        v.setZ(j, Math.min(0.2, limite));
        v.setY(j, 0);
        continue;
      }
      const y = interno
        ? Math.max(0, z - limite) * 0.46 +
          (n === 3 ? 0.012 * (1 + Math.sin(x * 112 + z * 39)) : 0)
        : s > 0
          ? 0.28
          : 0.93;
      v.setY(j, s * y);
    }
    geo.computeVertexNormals();
    secoes.set(chave, geo);
    return geo;
  }
  function arvore(base: T.Group, i: number) {
    const g = new T.Group();
    g.name = "copa";
    g.position.y = 0.68;
    base.add(g);
    const palm = i % 3 === 1,
      h = 4.3 + 1.6 * Math.sin(i * 44) + Number(palm) * 2;
    const raizes: T.Matrix4[] = [];
    const intacto = new T.Mesh(secao(0, -1), casca);
    intacto.position.y = 0.68;
    intacto.castShadow = true;
    const uniao = new T.Mesh(secao(0, 1), casca);
    base.add(intacto);
    g.add(uniao);
    const baixo = new T.Mesh(secao(0, -1), [casca, lenho, casca]);
    const alto = new T.Mesh(secao(0, 1), [casca, casca, lenho]);
    baixo.position.y = 0.68;
    baixo.castShadow = alto.castShadow = true;
    base.add(baixo);
    g.add(alto);
    base.userData.cortar = (n: number) => {
      intacto.visible = uniao.visible = !n;
      baixo.visible = alto.visible = n > 0;
      baixo.geometry = secao(n, -1);
      alto.geometry = secao(n, 1);
    };
    const paus = [matriz(0, 0.27, 0, 0.227, h - 0.27, 0.227, i)],
      ramos = [];
    for (let j = 0; j < (economico ? 8 : leve ? 10 : 12); j++) {
      const a = i + j * 2.4,
        l = Math.sin(a),
        d = Math.cos(a);
      if (j < 5) raizes.push(matriz(0, 0.41, 0, 0.14, 1.48, 0.14, a, 2.46));
      if (palm)
        ramos.push(matriz(0, h, 0, 2.35, 2.8, 3.3, a, (j % 4) * 0.25 - 0.32));
      else {
        const y = h - 1.65 + (j % 5) * 0.38;
        paus.push(matriz(0, y, 0, 0.106, 1.5, 0.106, a, 1.08));
        ramos.push(
          matriz(
            l * 1.1,
            y + 0.38,
            d * 1.1,
            3.6,
            2.75,
            1,
            a + 1,
            0.28 + (j % 3) * 0.34,
          ),
        );
      }
    }
    lote(base, 4, raizes);
    lote(g, 4, paus);
    lote(g, palm ? 1 : 0, ramos);
  }
  const setores = w.ilhas.map(([, x, z, r], id) => {
    const malha = new T.PlaneGeometry(
      r * 2 + 12,
      r * 2 + 12,
      divisoes,
      divisoes,
    );
    malha.rotateX(-Math.PI / 2);
    const v = malha.attributes.position,
      cores = [];
    for (let j = 0; j < v.count; j++) {
      const { y, d, caminho } = terreno(x + v.getX(j), z + v.getZ(j), id);
      v.setY(j, y);
      const u = x + v.getX(j),
        a = z + v.getZ(j);
      const variacao =
        0.61 * Math.sin(1.49 * u + 0.72 * a) +
        0.52 * Math.cos(0.83 * a - 1.11 * u);
      const declive =
        Math.hypot(
          terreno(u + 0.5, a, id).y - y,
          terreno(u, a + 0.5, id).y - y,
        ) * 2;
      const rock =
          id === 6
            ? T.MathUtils.smoothstep(y + 0.45 * variacao, 3.6, 5.5)
            : T.MathUtils.smoothstep(
                y * 0.42 + declive * 2.3 + 0.55 * variacao,
                1.27,
                4.38,
              ) * T.MathUtils.smoothstep(d, 0.5, 2.8),
        grass =
          id === 6
            ? 0
            : T.MathUtils.smoothstep(d, 1, 3) *
              T.MathUtils.smoothstep(caminho, 0.65, 1.56);
      const ao = 0.84 + 0.15 * Math.sin(v.getX(j) * 0.43 + Math.sin(v.getZ(j)));
      cores.push((1 - rock) * (1 - grass), (1 - rock) * grass * ao, rock);
    }
    malha.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
    malha.computeVertexNormals();
    const m = new T.Mesh(malha, terra);
    m.position.set(x, 0, z);
    m.receiveShadow = true;
    scene.add(m);
    if ([3, 6, 7].includes(id)) {
      const pedraBruta = penha(leve);
      const pedras = new T.InstancedMesh(
        pedraBruta,
        new T.MeshStandardMaterial({
          color: id === 6 ? 0xffcc97 : 0xf2ede6,
          vertexColors: true,
          map: pedra,
          normalMap: leve ? null : texturas[11],
          normalScale: new T.Vector2(0.65, 0.65),
          roughnessMap: leve ? null : texturas[12],
          roughness: 0.96,
        }),
        120,
      );
      const obj = new T.Object3D();
      let n = 0;
      for (const p of penedos[id]) {
        const { h, j } = p;
        obj.position.set(
          p.x - x,
          solo(p.x, p.z) - (0.33 + 0.13 * Math.cos(j)) * h,
          p.z - z,
        );
        obj.scale.set(
          h * (0.94 + 0.1 * Math.sin(j)),
          h * (1 + 0.19 * Math.cos(3 * j)),
          h * 0.86,
        );
        obj.rotation.set(
          0.22 * Math.cos(j),
          j * 1.3,
          0.27 * Math.sin(j * 0.74),
        );
        obj.updateMatrix();
        pedras.setMatrixAt(n++, obj.matrix);
      }
      pedras.count = n;
      pedras.castShadow = true;
      pedras.receiveShadow = true;
      m.add(pedras);
    }
    const grupo = new T.Group();
    scene.add(grupo);
    function gerar(n: number) {
      let seed = id + 419;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const a: T.Matrix4[] = [],
        b: T.Matrix4[] = [];
      for (let j = 0; j < n; j++) {
        const u = x + (rnd() * 2 - 1) * r,
          v = z + (rnd() * 2 - 1) * r,
          t = terreno(u, v, id);
        if (t.d < 1.2 || t.y > 9 || t.caminho < 1.42 || (id === 6 && j % 8))
          continue;
        const s = 0.25 + rnd() ** 2 * 0.91,
          flor = j % 8 === 0;
        for (let k = 0; k < 2; k++)
          (flor ? a : b).push(
            matriz(u, solo(u, v) - 0.065, v, s * 1.35, s, 1, j + 1.57 * k),
          );
      }
      const d: T.Matrix4[] = [];
      if (id !== 6)
        for (let j = 0; j < (leve ? 115 : 270); j++) {
          const u = x + (rnd() * 2 - 1) * r,
            v = z + (rnd() * 2 - 1) * r,
            t = terreno(u, v, id);
          if (t.d > 1.7 && t.caminho > 3.6 && t.y > 1.1 && t.y < 6) {
            const h = 1.1 + 1.85 * rnd();
            for (let a = 0; a < 2; a++)
              d.push(
                matriz(u, solo(u, v) - 0.45, v, h * 1.3, h, 1, j + a * 1.57),
              );
          }
        }
      lote(grupo, 0, d);
      lote(grupo, 2, a);
      lote(grupo, 3, b);
    }
    return { x, z, grupo, gerar, m };
  });
  const agua = new T.ShaderMaterial({
    transparent: true,
    uniforms: { hora: { value: 0 }, ceu: { value: sky }, luz: { value: 1 } },
    vertexShader: `
 uniform float hora;varying vec3 p;varying float fundo;attribute float leito;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;p.y+=.044*sin(p.x*2.+hora)*cos(p.z+hora);fundo=p.y-leito;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float hora,luz;uniform sampler2D ceu;varying vec3 p;varying float fundo;
 void main(){vec2 u=p.xz;float a=sin(u.y*7.+sin(u.x*3.+hora)+hora*2.)+.6*cos(u.x*9.-hora*3.+sin(u.y*4.));
 vec3 n=normalize(vec3(.073*a,1.,.08*cos(u.x*4.+a+hora)));vec3 v=normalize(cameraPosition-p);vec3 r=reflect(-v,n);
 vec3 env=texture2D(ceu,vec2(atan(r.z,r.x)/6.283+.5,.5-asin(abs(r.y))/3.142)).rgb;
 float f=pow(1.-max(dot(n,v),0.),3.);vec3 col=mix(vec3(.036,.51,.43),vec3(.006,.094,.146),smoothstep(.1,3.,fundo));
 col=mix(col,env,.11+f*.61)+pow(max(dot(r,normalize(vec3(.4,.43,-.8))),0.),125.)*2.;
 col+=vec3(.37)*(1.-smoothstep(-.10,.066,fundo+a*.034));
 gl_FragColor=vec4(col*luz,clamp(.32+fundo*.35+f,.38,.98));
 #include <colorspace_fragment>
 }`,
  });
  const aguaGeo = new T.PlaneGeometry(
    420,
    420,
    economico ? 62 : leve ? 86 : 155,
    economico ? 62 : leve ? 86 : 155,
  );
  aguaGeo.rotateX(-Math.PI / 2);
  aguaGeo.translate(75, 0, 78);
  const pos = aguaGeo.attributes.position;
  aguaGeo.setAttribute(
    "leito",
    new T.Float32BufferAttribute(
      Array.from({ length: pos.count }, (_, i) =>
        solo(pos.getX(i), pos.getZ(i)),
      ),
      1,
    ),
  );
  const mar = new T.Mesh(aguaGeo, agua);
  scene.add(mar);
  function limpar(g: T.Group) {
    for (const m of g.children) if (m instanceof T.InstancedMesh) m.dispose();
    g.clear();
  }
  return {
    normal: texturas[11],
    orm: texturas[12],
    mar,
    nuvens,
    arvore,
    pedra,
    folhas,
    placa,
    atualizar(now: number, p: T.Vector3, dia: number, q: number) {
      nuvens.position.y = p.y - 3;
      nuvens.material.color.setScalar(dia);
      agua.uniforms.hora.value = now * 0.001;
      agua.uniforms.luz.value = dia;
      for (const s of setores) {
        const dist = Math.hypot(p.x - s.x, p.z - s.z);
        s.m.visible = dist < [76, 122, 210][q];
        if (s.grupo.userData.q !== q || dist > 65) limpar(s.grupo);
        s.grupo.userData.q = q;
        if (dist < 55 && !s.grupo.children.length)
          s.gerar([economico ? 330 : leve ? 660 : 1060, 2200, 3650][q]);
      }
    },
    fechar() {
      [
        ...texturas,
        ...folhas,
        terra,
        casca,
        agua,
        nuvens.material,
        lenho,
        ...secoes.values(),
        ...geos,
      ].forEach((t) => t.dispose());
    },
  };
}
