import * as T from "three";
import { terreno, regiao } from "../../lib/relevo";
import type { Mundo } from "./mundo";
export const solo = (x: number, z: number) => terreno(x, z, regiao(x, z)).y;
export function paisagem(scene: T.Scene, w: Mundo, leve = false) {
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
        `vec2 p=vUv*18.; vec3 t=texture2D(areia,p).rgb*1.35*vColor.r+texture2D(grama,p).rgb*vec3(.64,1.23,.46)*vColor.g+texture2D(pedra,p*.7).rgb*vColor.b;diffuseColor.rgb*=t;`,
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
  const fronde = new T.PlaneGeometry(0.63, 1, 1, 9);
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
  const tronco = new T.CylinderGeometry(0.63, 1, 1, 14, 8);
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
  function arvore(g: T.Group, i: number) {
    const palm = i % 3 === 1,
      h = 4.3 + 1.6 * Math.sin(i * 44) + Number(palm) * 2;
    const paus = [matriz(0, -0.25, 0, 0.3, h + 0.25, 0.3, i)],
      ramos = [];
    for (let j = 0; j < 12; j++) {
      const a = i + j * 2.4,
        l = Math.sin(a),
        d = Math.cos(a);
      if (j < 5) paus.push(matriz(0, 0.57, 0, 0.14, 1.48, 0.14, a, 2.46));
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
    lote(g, 4, paus);
    lote(g, palm ? 1 : 0, ramos);
  }
  const setores = w.ilhas.map(([, x, z, r], id) => {
    const malha = new T.PlaneGeometry(r * 2 + 12, r * 2 + 12, 92, 92);
    malha.rotateX(-Math.PI / 2);
    const v = malha.attributes.position,
      cores = [];
    for (let j = 0; j < v.count; j++) {
      const { y, d, caminho } = terreno(x + v.getX(j), z + v.getZ(j), id);
      v.setY(j, y);
      const rock = T.MathUtils.smoothstep(y, 1.1, 3.5),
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
        if (t.d < 1.2 || t.y > 5 || t.caminho < 1.42 || (id === 6 && j % 8))
          continue;
        const s = 0.35 + rnd() ** 3 * 1.18,
          flor = j % 8 === 0;
        for (let k = 0; k < 2; k++)
          (flor ? a : b).push(
            matriz(u, t.y - 0.09, v, s * 1.35, s, 1, j + 1.57 * k),
          );
      }
      const d: T.Matrix4[] = [];
      if (id !== 6)
        for (let j = 0; j < 270; j++) {
          const u = x + (rnd() * 2 - 1) * r,
            v = z + (rnd() * 2 - 1) * r,
            t = terreno(u, v, id);
          if (t.d > 1.7 && t.caminho > 3.6 && t.y > 1.1 && t.y < 6) {
            const h = 1.1 + 1.85 * rnd();
            for (let a = 0; a < 2; a++)
              d.push(matriz(u, t.y - 0.45, v, h * 1.3, h, 1, j + a * 1.57));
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
  const aguaGeo = new T.PlaneGeometry(420, 420, 155, 155);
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
          s.gerar([850, 1700, 2900][q]);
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
        ...geos,
      ].forEach((t) => t.dispose());
    },
  };
}
