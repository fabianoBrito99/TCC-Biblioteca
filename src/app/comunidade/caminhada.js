import { arquipelago } from "./arquipelago";
import * as T from "three";
import { gpu } from "./gpu";
import { renderizadorEconomico } from "./leve";
import { personagem, materiaisFaciais, liberar } from "./avatar";
import { penha } from "./bioma";
import { sons } from "./sons";
import * as G from "../../lib/travessia";

function instrumento(nome, madeira) {
  const g = new T.Group(),
    ferro = new T.MeshStandardMaterial({
      color: 0xabb6b5,
      metalness: 0.38,
      roughness: 0.44,
    }),
    couro = new T.MeshStandardMaterial({ color: 0x4a3021 });
  function parte(geo, m, x, y, z) {
    const a = new T.Mesh(geo, m);
    a.position.set(x, y, z);
    g.add(a);
    return a;
  }
  const curta = ["Facão", "Serrote", "Foice"].includes(nome),
    h = curta ? 0.16 : nome === "Vara" ? 1.55 : 0.46;
  parte(
    new T.CylinderGeometry(0.019, 0.026, h + 0.18, 12),
    madeira,
    0,
    h * 0.5 - 0.09,
    0,
  );
  for (let i = 0; i < 12; i++)
    parte(
      new T.CylinderGeometry(0.027, 0.027, 0.013, 9),
      couro,
      0,
      i * 0.014 - 0.08,
      0,
    );
  if (nome === "Vara") {
    parte(
      new T.CylinderGeometry(0.055, 0.055, 0.05, 12),
      ferro,
      0,
      0.18,
      0.04,
    ).rotation.z = 1.57;
    parte(new T.CylinderGeometry(0.001, 0.001, 1.9, 5), couro, 0, 0.61, -0.025);
  } else {
    const pts = {
      Facão: [
        [0, 0],
        [-0.016, 0.45],
        [-0.105, 0.55],
        [-0.092, 0.32],
        [-0.061, 0],
      ],
      Foice: [
        [0, 0],
        [0.046, 0.12],
        [0.033, 0.23],
        [-0.05, 0.31],
        [-0.18, 0.315],
        [-0.32, 0.205],
        [-0.167, 0.251],
        [-0.08, 0.236],
        [-0.028, 0.17],
        [-0.028, 0],
      ],
      Machado: [
        [0.064, -0.052],
        [0.064, 0.046],
        [-0.101, 0.067],
        [-0.202, 0.12],
        [-0.217, 0.017],
        [-0.197, -0.112],
        [-0.076, -0.045],
      ],
      Pá: [
        [-0.028, 0],
        [-0.11, 0.04],
        [-0.1, 0.25],
        [0, 0.32],
        [0.1, 0.25],
        [0.11, 0.04],
        [0.028, 0],
      ],
      Martelo: [
        [-0.14, -0.043],
        [-0.14, 0.043],
        [0.08, 0.043],
        [0.12, -0.009],
        [0.062, 0.006],
        [0.024, -0.043],
      ],
      Serrote: [
        [0.02, 0],
        [0.01, 0.44],
        [-0.045, 0.44],
        ...Array.from({ length: 46 }, (_, i) => [
          -0.046 - i * 0.0009 - (i % 2) * 0.014,
          0.43 - i * 0.009,
        ]),
      ],
    }[nome];
    const shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
    shape.closePath();
    const d = curta ? 0.007 : 0.048;
    parte(
      new T.ExtrudeGeometry(shape, {
        depth: d,
        bevelSize: 0.003,
        bevelThickness: 0.004,
        bevelSegments: 2,
      }),
      ferro,
      0,
      h - 0.05,
      -d / 2,
    );
    if (curta)
      parte(new T.BoxGeometry(0.115, 0.018, 0.041), couro, -0.03, 0.106, 0);
  }
  return g;
}

export function caminhada(
  el,
  estado,
  qualidade,
  controles,
  enviar,
  atualizar,
  erro,
) {
  const simples = qualidade === "Econômico",
    compacto = simples || qualidade === "Móvel" || innerWidth < 740;
  let render;
  try {
    render = simples ? renderizadorEconomico() : gpu();
  } catch {
    render = renderizadorEconomico();
  }
  const eco = !render.isWebGLRenderer,
    canvas = render.domElement;
  el.append(canvas);
  canvas.tabIndex = 0;
  canvas.dataset.motor = eco ? "econômico" : "webgl2";
  const som = sons(canvas),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(66, 1, 0.045, 140);
  scene.add(cam);
  scene.background = new T.Color(0xb7ced0);
  scene.fog = new T.Fog(0xc1d4cd, 8, 37);
  const luz = new T.DirectionalLight(0xffebc1, 2.26);
  scene.add(new T.HemisphereLight(0xfaffff, 0x918065, 1.67), luz, luz.target);
  if (!compacto && !eco) {
    render.shadowMap.enabled = true;
    render.shadowMap.type = T.PCFSoftShadowMap;
    luz.castShadow = true;
    luz.shadow.mapSize.set(1024, 1024);
    Object.assign(luz.shadow.camera, {
      left: -15,
      right: 15,
      top: 15,
      bottom: -15,
      near: 0.1,
      far: 65,
    });
    luz.shadow.normalBias = 0.035;
    luz.shadow.camera.updateProjectionMatrix();
  }
  const rostos = materiaisFaciais(),
    texturas = [...rostos],
    loader = new T.TextureLoader();
  function tex(k) {
    const t = loader.load(
      "/terra/bioma/" + (compacto ? "leve/" : "") + k + ".webp",
    );
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    texturas.push(t);
    return t;
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(94, 40, 16),
    new T.MeshBasicMaterial({
      map: tex("sky"),
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -5;
  scene.add(sky);
  const material = (color, map = null, op = {}) =>
    new (compacto && !op.metalness
      ? T.MeshLambertMaterial
      : T.MeshStandardMaterial)({ map, color, ...op });
  const casca = material(0xb99367, tex("casca")),
    rocha = material(0xccbda9, tex("rocky_terrain_02"), { vertexColors: true }),
    piso = material(0xffffff, tex("grass_path_2"), { vertexColors: true }),
    pilar = material(0xe4c18e, tex("sandy_gravel")),
    madeira = material(0xd0a578, casca.map),
    espuma = material(0xb5ecf0, null, {
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.48,
    }),
    corda = material(0xb39159),
    ouro = material(0xe6a544, null, { emissive: 0x8a4412 }),
    tecido = material(0xb06535, null, { side: T.DoubleSide });
  const folhas = [0, 2, 3].map(
    (n, i) =>
      new T.MeshLambertMaterial({
        map: tex(n),
        color: [0xa1b077, 0x99af66, 0xc1ca8f][i],
        alphaTest: 0.42,
        side: T.DoubleSide,
      }),
  );
  // Recorte o mato entre a câmera e o personagem sem revelar a trilha adiante.
  for (const mat of [...folhas, casca, rocha]) {
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader="varying vec3 recorte;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nrecorte=-mvPosition.xyz;");
      shader.fragmentShader = "varying vec3 recorte;\n"+shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        if(recorte.z<3.05 && abs(recorte.x)<.68 && abs(recorte.y)<1.16)discard;
      `,
      );
    };
  }
  const cubo = new T.BoxGeometry(),
    pau = new T.CylinderGeometry(0.85, 1, 1, 9),
    pedra = penha(compacto),
    plano = new T.PlaneGeometry();
  // Tufos de lâminas afiladas com inclinação e variação de cor da raiz até a ponta.
  const grama = new T.BufferGeometry(),
    vertices = [],
    coresGrama = [];
  for (let a = 0; a < 12; a++) {
    const x = G.ruido(a, 2) - 0.5,
      z = G.ruido(3, a) - 0.5,
      h = 0.18 + G.ruido(5, a) * 0.29;
    const dx = Math.sin(a) * 0.032,
      dz = Math.cos(a) * 0.032;
    vertices.push(
      x - dx,
      0,
      z - dz,
      x + dx,
      0,
      z + dz,
      x + dz * 4,
      h,
      z - dx * 4,
    );
    coresGrama.push(0.026, 0.05, 0.008, 0.035, 0.08, 0.011, 0.36, 0.48, 0.09);
  }
  grama.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  grama.setAttribute("color", new T.Float32BufferAttribute(coresGrama, 3));
  grama.computeVertexNormals();
  const verde = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });

  plano.translate(0, 0.5, 0);
  const aguaGeo = new T.PlaneGeometry(
    124,
    124,
    compacto ? 98 : 170,
    compacto ? 98 : 170,
  );
  aguaGeo.rotateX(-Math.PI / 2);
  const mar = new T.Mesh(
    aguaGeo,
    material(0x248b8f, null, { roughness: 0.19, metalness: 0.12 }),
  );
  const relogio = { value: 0 };
  mar.material.onBeforeCompile = (shader) => {
    shader.uniforms.onda = relogio;
    shader.vertexShader =
      "varying vec3 localAgua;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlocalAgua=(modelMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 localAgua; uniform float onda;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 q=localAgua.xz;
      float crista=sin(6.*q.y+sin(q.x*3.2+onda)+onda*1.7)+.58*cos(8.*q.y+q.x*4.-onda);
      float fresnel=pow(1.-clamp(dot(normalize(cameraPosition-localAgua),vec3(0.,1.,0.)),0.,1.),3.);
      diffuseColor.rgb=mix(vec3(.035,.33,.31),vec3(.20,.47,.55),fresnel);
      diffuseColor.rgb+=vec3(.045)*crista+vec3(.49,.46,.365)*smoothstep(1.34,1.58,crista)*fresnel;
    `,
      );
  };
  const oceano = new T.Group();
  oceano.add(mar);
  scene.add(oceano);
  const chuvaGeo = new T.BufferGeometry();
  const gotas = [];
  for (let n = 0; n < 440; n++) {
    const x = Math.random() * 17 - 8.5,
      y = Math.random() * 11,
      z = Math.random() * 17 - 8.5;
    gotas.push(x, y, z, x - 0.03, y - 0.33, z);
  }
  chuvaGeo.setAttribute("position", new T.Float32BufferAttribute(gotas, 3));
  const chuva = new T.LineSegments(
    chuvaGeo,
    new T.LineBasicMaterial({
      color: 0xe5f4ee,
      transparent: true,
      opacity: 0.42,
    }),
  );
  scene.add(chuva);
  let w = estado,
    m = w.mapa,
    x = w.eu.x,
    z = w.eu.z,
    yaw = 0,
    pitch = -0.32;
  const mapas = new T.Group();
  scene.add(mapas);
  let chave = "",
    lotes = [],
    solos = [];
  function reconstruir(i) {
    for (const a of lotes) {
      a.removeFromParent();
      a.dispose();
    }
    for (const a of solos) {
      a.removeFromParent();
      a.geometry.dispose();
    }
    lotes = [];
    solos = [];
    const grupos = new Map(),
      base = new T.Object3D();
    function adicionar(geo, mat, x, y, z, a, h, b, ry = 0, rx = 0, rz = 0) {
      base.position.set(x, y, z);
      base.rotation.set(rx, ry, rz, "YXZ");
      base.scale.set(a, h, b);
      base.updateMatrix();
      const key = geo.id + "-" + mat.id;
      if (!grupos.has(key)) grupos.set(key, { geo, mat, ms: [] });
      grupos.get(key).ms.push(base.matrix.clone());
    }
    function haste(mat, a, b, l) {
      const u = new T.Vector3(...a),
        v = new T.Vector3(...b),
        d = v.clone().sub(u);
      const e = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          d.clone().normalize(),
        ),
        "YXZ",
      );
      adicionar(
        pau,
        mat,
        ...u.lerp(v, 0.5).toArray(),
        l,
        d.length(),
        l,
        e.y,
        e.x,
        e.z,
      );
    }
    function arvore(u, y, v, k) {
      const h = 5 + G.ruido(k, 1) * 5;
      adicionar(
        pau,
        casca,
        u,
        y + h / 2 - 0.12,
        v,
        0.18,
        h + 0.3,
        0.19,
        k,
        0.033,
      );
      for (let j = 0; j < (compacto ? 5 : 9); j++) {
        const a = k + 2.4 * j,
          dx = Math.sin(a),
          dz = Math.cos(a),
          t = y + h - 2.3 + (j % 3) * 0.6;
        if (j < 4)
          haste(
            casca,
            [u, t - 0.7, v],
            [u + dx * 1.42, t + 0.65, v + dz * 1.42],
            0.085,
          );
        adicionar(
          plano,
          folhas[0],
          u + dx * 1.28,
          t,
          v + dz * 1.28,
          4,
          3,
          1,
          a + 0.5,
          0.25 + 0.34 * (j % 3),
        );
      }
    }
    for (let s = Math.max(0, i - 1); s <= Math.min(i + 1, m.etapas); s++) {
      const final = s === m.etapas,
        centro = -G.passo(m) * s,
        R = final ? m.centro : G.raio(m) + 3,
        v0 = centro - (final ? R - G.raio(m) : 0);
      if (Math.abs(z - v0) > R + 55) continue;
      const linhas = Math.min(180, (R + 4) * (compacto ? 2 : 4));
      const geo = new T.PlaneGeometry(2 * R + 7, 2 * R + 7, linhas, linhas);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position,
        cores = [];
      for (let n = 0; n < pos.count; n++) {
        const u = pos.getX(n),
          v = v0 + pos.getZ(n),
          t = G.relevo(m, u, v),
          q = G.celula(m, w.eu.rota, u, v);
        const caminho =
          q && w.trilhas[q.id] && Math.hypot(q.x - u, q.z - v) < 1.7;
        const c = new T.Color(
          t.borda < 1
            ? 0xf5d79b
            : t.riacho
              ? 0x688873
              : caminho
                ? 0xcfaa76
                : t.y > 4
                  ? 0x8e8268
                  : 0x7a994b,
        );
        c.multiplyScalar(
          0.82 +
            0.11 * Math.sin(u * 2 + v) * Math.cos(v * 2) +
            0.12 * G.ruido(u, v),
        );
        cores.push(c.r, c.g, c.b);
        pos.setY(n, t.y - 0.02);
        geo.attributes.uv.setXY(n, u / 3.3, v / 3.3);
      }
      geo.computeVertexNormals();
      geo.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
      const o = new T.Mesh(geo, piso);
      o.position.z = v0;
      o.receiveShadow = true;
      mapas.add(o);
      solos.push(o);
      const limite = Math.ceil(R / 3);
      const seed = m.semente + s * 199 + w.eu.rota * 301;
      for (let a = -limite; a <= limite; a++)
        for (let b = -limite; b <= limite; b++) {
          const u = a * 3,
            v = v0 + b * 3,
            t = G.relevo(m, u, v),
            q = G.celula(m, w.eu.rota, u, v),
            k = G.ruido(a, b, seed) * 128;
          const distancia = Math.hypot(u - x, v - z);
          if (t.borda < 0.2 || distancia > 49) continue;
          if (distancia > 27 && compacto) {
            if (q && k % 3 < 1.84 && !w.trilhas[q.id]) {
              adicionar(pau, casca, u, t.y + 2, v, 0.2, 5.6, 0.18, k);
              for (let j = 0; j < 2; j++)
                adicionar(
                  plano,
                  folhas[0],
                  u,
                  t.y + 3.8,
                  v,
                  6,
                  3 + (k % 2),
                  1,
                  j * 1.57,
                  0.16,
                );
            }
            continue;
          }
          if (distancia < 19 && !t.riacho) {
            for (let n = 0; n < (compacto ? 7 : 14); n++) {
              const X = u + G.ruido(n, k) * 3 - 1.5,
                Z = v + G.ruido(k, n) * 3 - 1.5;
              const escala = q && !w.trilhas[q.id] ? 1.25 : 0.48;
              adicionar(
                grama,
                verde,
                X,
                G.altura(m, X, Z) - 0.035,
                Z,
                1.2,
                escala,
                1.2,
                n + k,
              );
            }
          }
          if (!q && (!final || Math.abs(u) < 6)) continue;
          const limpo = q && w.trilhas[q.id];
          const d = limpo ? 0.09 : 1 - (q ? w.golpes[q.id] || 0 : 0) * 0.18;
          if (
            !limpo &&
            (!q || q.tipo === "Galhos" || k % 3 < 0.9) &&
            Math.abs(u) > 2
          )
            arvore(u + 0.73, t.y - 0.36, v - 0.65, k);
          if (!limpo && q?.tipo === "Rocha")
            adicionar(pedra, rocha, u, t.y + 0.33, v, 1.55, 1.45 * d, 1.22, k);
          if (!limpo && q?.tipo === "Tronco caído")
            adicionar(
              pau,
              casca,
              u,
              t.y + 0.46,
              v,
              0.34,
              3.2,
              0.34,
              k / 18,
              0.11,
              1.47,
            );
          const total = limpo
            ? 3
            : distancia > 23
              ? 0
              : distancia > 14
                ? 3
                : compacto
                  ? 7
                  : 14;
          for (let l = 0; l < total; l++) {
            const X = u + G.ruido(l, k) * 3 - 1.5,
              Z = v + G.ruido(k, l) * 3 - 1.5;
            const Y = G.relevo(m, X, Z).y;
            if (limpo) {
              adicionar(
                pau,
                madeira,
                X,
                Y + 0.055,
                Z,
                0.03,
                0.36,
                0.024,
                k + l,
                1.56,
              );
              continue;
            }
            const h =
              (l % 3 === 1 ? 1.7 : 0.8) * d * (0.75 + G.ruido(l, l, k) * 0.7);
            if (l % 3 === 1 || l < 4)
              adicionar(
                plano,
                folhas[1],
                X,
                Y - 0.1,
                Z,
                h * 1.65,
                h,
                1,
                k + l,
                0.11,
              );
            adicionar(
              plano,
              folhas[2],
              X,
              Y - 0.07,
              Z,
              1.35,
              0.92 * d,
              1,
              k + 2 * l,
              0.19,
            );
          }
        }
      const cz = centro;
      // Cristas, garganta de basalto e água correndo na encosta.
      for (const side of [-1, 1])
        for (let a = 0; a < 25; a++) {
          const u = side * (G.raio(m) - 2 + Math.sin(a * 1.6) * 1.5),
            v = cz + a - 12,
            k = G.ruido(a, s, side);
          if (side === 1 && a > 8 && a < 14) continue;
          adicionar(
            pedra,
            rocha,
            u,
            G.relevo(m, u, v).y - 0.9,
            v,
            2.3,
            2 + k * 4,
            2,
            a,
          );
        }
      for (let h = 0; h < 9; h++)
        adicionar(
          pedra,
          rocha,
          20,
          5 + 3 * Math.sin((Math.PI * h) / 8),
          cz - 4 + h * 0.72,
          1.6,
          1.1,
          1.36,
          h,
        );
      if (!final) {
        for (let f = 0; f < 7; f++)
          adicionar(
            plano,
            espuma,
            18.48 + 0.24 * Math.sin(f * 2),
            G.relevo(m, 18, cz).y - 0.3,
            cz - 1 + f * 0.39,
            0.62,
            4.6 + 0.63 * Math.cos(f),
            1,
            -1.56,
            0.12,
          );
        for (let f = 0; f < 11; f++)
          adicionar(
            pedra,
            espuma,
            17.7 + 0.45 * Math.sin(f * 2),
            G.relevo(m, 18, cz).y,
            cz - 1 + f * 0.24,
            0.98,
            0.35,
            0.62,
            f,
          );
      }
      if (final) {
        const v = G.destino(m, s).z,
          y = G.altura(m, 0, v);
        for (let l = 0; l < 4; l++)
          adicionar(
            cubo,
            pilar,
            0,
            y - 0.45 + l * 0.21,
            v,
            11 - l,
            0.26,
            8 - l,
          );
        for (const u of [-3.7, -1.3, 1.3, 3.7])
          for (const k of [-1.8, 1.8]) {
            adicionar(pau, pilar, u, y + 2.8, v + k, 0.32, 5, 0.32);
            adicionar(cubo, pilar, u, y + 5.39, v + k, 0.92, 0.36, 0.92);
          }
        adicionar(cubo, pilar, 0, y + 5.8, v, 9.2, 0.62, 5.1);
        adicionar(cubo, ouro, 0, y + 6.36, v, 8.5, 0.49, 4.7);
        continue;
      }
      const j = G.lote(m, s, w.eu.rota),
        ponte = w.pontes[j];
      const inicio = centro - G.raio(m) + 22;
      const y = (u, v) => G.altura(m, u, v + inicio);
      for (const side of [-1, 1]) {
        const dy = y(side * 1.5, -19);
        adicionar(
          pau,
          casca,
          side * 1.5,
          dy + 1.6,
          inicio - 19,
          0.114,
          3.4,
          0.114,
        );
        adicionar(
          plano,
          tecido,
          side * 1.5,
          dy + 1.55,
          inicio - 19,
          0.74,
          1.35,
          1,
          0,
          0.1,
        );
      }
      adicionar(
        pau,
        madeira,
        0,
        3.95,
        inicio - 19,
        0.115,
        3.5,
        0.12,
        0,
        0,
        1.57,
      );
      const Y = y(-3, -13);
      adicionar(cubo, madeira, -3, Y + 0.81, inicio - 13, 2, 0.19, 1);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          adicionar(
            cubo,
            casca,
            -3 + 0.79 * a,
            Y + 0.4,
            inicio - 13 + 0.35 * b,
            0.14,
            1,
            0.14,
          );
      const bosque = G.ponto(m, s, "bosque"),
        L = G.altura(m, bosque.x, bosque.z);
      arvore(bosque.x, L, bosque.z, 8);
      adicionar(pau, casca, bosque.x, L + 1.92, bosque.z, 0.35, 4, 0.39);
      for (let a = 0; a < 3; a++)
        adicionar(
          pau,
          casca,
          bosque.x + 1,
          L + 0.2 + 0.33 * a,
          bosque.z - 0.52,
          0.19,
          1.9,
          0.19,
          0,
          0,
          1.57,
        );
      if (i === s && w.madeira)
        adicionar(
          cubo,
          madeira,
          bosque.x,
          L + 1,
          bosque.z + 0.35,
          0.43,
          w.madeira * 0.09,
          0.1,
        );
      if (i === s && w.posto?.fogo) {
        for (let a = 0; a < 9; a++)
          adicionar(
            pedra,
            rocha,
            -3 + 0.59 * Math.sin(a * 0.7),
            y(-3, -17),
            inicio - 17 + 0.59 * Math.cos(a * 0.7),
            0.22,
            0.16,
            0.18,
            a,
          );
        adicionar(
          pedra,
          ouro,
          -3,
          y(-3, -17) + 0.22,
          inicio - 17,
          0.32,
          0.6,
          0.27,
        );
      }
      if (i === s && w.posto?.abrigo)
        for (const side of [-1, 1])
          adicionar(
            cubo,
            tecido,
            3 + side * 0.6,
            y(3, -17) + 0.84,
            inicio - 17,
            2.22,
            0.1,
            2.72,
            0,
            0,
            -side * 0.96,
          );
      if (i === s && w.posto?.bauPronto) {
        adicionar(
          cubo,
          casca,
          -1.6,
          y(-1.6, -16) + 0.35,
          inicio - 16,
          1,
          0.7,
          0.65,
        );
        adicionar(
          cubo,
          ouro,
          -1.6,
          y(-1.6, -16) + 0.37,
          inicio - 15.66,
          0.17,
          0.23,
          0.05,
        );
      }
      const fim = (22 * ponte.feitas) / ponte.total;
      const n = Math.max(48, Math.min(176, ponte.total * 2));
      const H = (t) => 0.81 + 0.42 * Math.sin((Math.PI * t) / 22);
      if (fim > 0)
        for (let a = 0; a < 4; a++)
          adicionar(
            cubo,
            madeira,
            0,
            0.811,
            inicio - 21.16 - a * 0.24,
            2.63,
            0.17,
            0.228,
          );
      for (let a = 0; a < (n * fim) / 22; a++) {
        const d = (a * 22) / n,
          f = Math.min(fim, ((a + 1) * 22) / n);
        adicionar(
          cubo,
          madeira,
          0,
          H(d),
          inicio - 22 - (d + f) * 0.5,
          2.56,
          0.135,
          (f - d) * 0.95,
          G.ruido(a, 1) * 0.018,
        );
      }
      for (let d = 0; d < fim; d += 2.75)
        for (const side of [-1, 1]) {
          const X = side * 1.16,
            V = inicio - 22 - d,
            h = H(d);
          adicionar(pau, casca, X, h - 0.45, V, 0.11, 3.32, 0.11);
          for (const off of [0.3, 0.87, -0.2]) {
            const e = Math.min(fim, d + 2.75);
            haste(
              off < 0 ? casca : corda,
              [X, h + off, V],
              [X, H(e) + off, inicio - 22 - e],
              off < 0 ? 0.13 : 0.032,
            );
          }
        }
    }
    for (const a of w.pilhas) {
      const tora = a.item === "tronco";
      for (let n = 0; n < Math.min(a.n, 15); n++) {
        const v = a.z + 0.5 + (n % 3) * 0.26;
        adicionar(
          tora ? pau : cubo,
          tora ? casca : madeira,
          a.x,
          G.altura(m, a.x, v) + 0.13 + Math.floor(n / 3) * (tora ? 0.24 : 0.09),
          v,
          tora ? 0.13 : 1.78,
          tora ? 1.72 : 0.08,
          tora ? 0.13 : 0.22,
          0,
          0,
          tora ? 1.57 : 0,
        );
      }
    }
    for (const { geo, mat, ms } of grupos.values()) {
      const batch = new T.InstancedMesh(geo, mat, ms.length);
      ms.forEach((a, n) => batch.setMatrixAt(n, a));
      batch.renderOrder = geo === plano ? 1 : 0;
      batch.castShadow = batch.receiveShadow = true;
      mapas.add(batch);
      lotes.push(batch);
    }
  }
  const eu = personagem(w.eu.visual || undefined, rostos, compacto);
  scene.add(eu);
  canvas.dataset.camera = "terceira";
  function equipar(g, a) {
    const atual = a.carga || a.ferramenta;
    if (g.userData.item === atual) return;
    const velho = g.userData.anexo;
    if (velho) {
      velho.removeFromParent();
      liberar(velho);
    }
    const objeto = a.carga ? new T.Group() : instrumento(atual, madeira);
    if (a.carga) {
      const tora = atual === "tronco";
      objeto.add(
        new T.Mesh(
          tora
            ? new T.CylinderGeometry(0.113, 0.13, 1.73, 14)
            : new T.BoxGeometry(0.24, 1.78, 0.077),
          tora ? casca : madeira,
        ),
      );
      for (const y of [-0.27, 0.27]) {
        const laço = new T.Mesh(
          tora
            ? new T.CylinderGeometry(0.133, 0.133, 0.047, 16)
            : new T.BoxGeometry(0.254, 0.045, 0.09),
          corda,
        );
        laço.position.y = y;
        objeto.add(laço);
      }
      objeto.position.set(0, 1.25, tora ? -0.258 : -0.212);
      objeto.rotation.z = 1.09;
      g.add(objeto);
    } else {
      objeto.rotation.set(1.57, 1.57, 0, "ZXY");
      g.getObjectByName("empunhadura")?.add(objeto);
    }
    g.userData.anexo = objeto;
    g.userData.item = atual;
  }
  let vista,
    ritmo = 0,
    tempo = 0,
    passos = 0,
    ultimo = 0,
    ultimoEnvio = 0,
    aviso = 0,
    fim = false,
    estavel = 0,
    anima = 0;
  const atores = new Map(),
    teclas = new Set(),
    toques = new Map();
  const resize = new ResizeObserver(() => {
    const a = el.clientWidth,
      b = el.clientHeight;
    if (!a || !b) return;
    render.setPixelRatio(
      Math.min(
        devicePixelRatio,
        compacto ? 1 : 1.45,
        Math.sqrt((compacto ? 375000 : 1360000) / (a * b)),
      ),
    );
    render.setSize(a, b);
    cam.aspect = a / b;
    cam.updateProjectionMatrix();
  });
  resize.observe(el);
  function perder(e) {
    e.preventDefault();
    delete canvas.dataset.pronto;
    delete canvas.dataset.estavel;
    render.setAnimationLoop(null);
    erro("Contexto gráfico interrompido. O progresso continua salvo.");
  }
  function restaurar() {
    erro("restaurado");
  }
  canvas.addEventListener("webglcontextlost", perder);
  canvas.addEventListener("webglcontextrestored", restaurar);
  function down(e) {
    if (controles.pausa || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))
      return;
    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
        e.code,
      )
    )
      e.preventDefault();
    teclas.add(e.code);
    if (!e.repeat && ["KeyE", "KeyF", "Space"].includes(e.code))
      controles.usar?.();
  }
  const soltar = (e) => teclas.delete(e.code),
    limpar = () => {
      teclas.clear();
      toques.clear();
      controles.mx = controles.my = 0;
    };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", soltar);
  window.addEventListener("blur", limpar);
  canvas.onpointerdown = (e) => {
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    toques.set(e.pointerId, [e.clientX, e.clientY]);
  };
  canvas.onpointermove = (e) => {
    const p = toques.get(e.pointerId);
    if (p) {
      yaw -= (e.clientX - p[0]) * 0.005;
      pitch = T.MathUtils.clamp(
        pitch - (e.clientY - p[1]) * 0.004,
        -1.05,
        0.18,
      );
      toques.set(e.pointerId, [e.clientX, e.clientY]);
    }
  };
  canvas.onpointerup = canvas.onpointercancel = (e) =>
    toques.delete(e.pointerId);
  function frame(now) {
    if (fim) return;
    try {
      if (controles.aerea && w.treino) {
        if (!vista) vista = arquipelago(w);
        if (vista.largura !== canvas.width || vista.altura !== canvas.height) {
          vista.enquadrar(cam.aspect);
          render.render(vista.cena, vista.cam);
          vista.largura = canvas.width;
          vista.altura = canvas.height;
          canvas.dataset.aerea = "1";
        }
        limpar();
        return;
      }
      if (vista) {
        vista.cena.traverse((a) => {
          if (a.isInstancedMesh) a.dispose();
        });
        liberar(vista.cena);
        vista = null;
        delete canvas.dataset.aerea;
      }
      if (
        (document.hidden || controles.pausa) &&
        canvas.dataset.estavel &&
        now - ultimo < 220
      )
        return;
      if (compacto && now - ultimo < 32) return;
      if (
        canvas.dataset.estavel &&
        !teclas.size &&
        !toques.size &&
        !controles.mx &&
        !controles.my &&
        now - anima > 750 &&
        now - ultimo < (compacto ? 95 : 48)
      )
        return;
      const dt = Math.min(0.12, (now - ultimo) * 0.001 || 0);
      ultimo = now;
      tempo += dt;
      const p = w.eu,
        i = G.trecho(m, z);
      const nova = [
        i,
        p.rota,
        m.semente,
        m.etapas,
        Math.round(z / 7),
        Math.round(x / 7),
        Object.keys(w.trilhas).length,
        JSON.stringify(w.golpes),
        JSON.stringify(w.pilhas),
        w.madeira,
        w.pontes.map((a) => a.feitas),
        w.posto?.fogo,
        w.posto?.abrigo,
        w.posto?.bauPronto,
      ].join(";");
      if (nova !== chave) {
        reconstruir(i);
        chave = nova;
      }
      const t = G.relevo(m, x, z),
        key = (k) => Number(teclas.has(k));
      if (controles.pausa) limpar();
      yaw += (key("ArrowLeft") - key("ArrowRight")) * dt * 2;
      const u = key("KeyD") - key("KeyA") + controles.mx,
        v =
          key("KeyW") +
          key("ArrowUp") -
          key("KeyS") -
          key("ArrowDown") -
          controles.my;
      const andar = Math.min(1, Math.hypot(u, v)),
        a = yaw - Math.atan2(u, v);
      const d =
        dt *
        andar *
        (p.carga
          ? 1.52
          : p.energia < 10
            ? 2
            : key("ShiftLeft") || controles.correr
              ? 5
              : 3.35) *
        (t.riacho ? 0.57 : 1) *
        (w.clima === "Tempestade" ? 0.77 : 1);
      const X = x - d * Math.sin(a),
        Z = z - d * Math.cos(a);
      const antes = { x, z },
        mover = (X, Z) => G.caminho(w, { ...p, x, z }, X, Z);
      if (d && p.restante > 0) {
        if (mover(X, Z)) {
          x = X;
          z = Z;
        } else if (mover(X, z)) x = X;
        else if (mover(x, Z)) z = Z;
      }
      const andou = G.dist(antes, { x, z });
      passos += andou * 3.55;
      if (
        now - ultimoEnvio > 100 &&
        (Math.hypot(x - p.x, z - p.z) > 0.001 || andou)
      ) {
        enviar(x, z);
        ultimoEnvio = now;
      }
      const chuvaAtiva = w.clima !== "Sol";
      scene.fog.far = chuvaAtiva ? 33 : 52;
      scene.fog.near = chuvaAtiva ? 3 : 10;
      chuva.visible = chuvaAtiva;
      chuva.position.set(x, 3 + cam.position.y - ((tempo * 9) % 6), z);
      const h = G.altura(m, x, z);
      const dist = cam.aspect < 0.8 ? 4.1 : 3.38;
      const recuo = Math.cos(pitch) * dist;
      const cx = x + recuo * Math.sin(yaw),
        cz = z + recuo * Math.cos(yaw);
      cam.position.set(
        cx,
        Math.max(G.altura(m, cx, cz) + 0.65, h + 1.18 - Math.sin(pitch) * dist),
        cz,
      );
      cam.lookAt(x, h + 1.18, z);
      luz.position.set(x - 10, 18, z - 12);
      luz.target.position.set(x, h, z);
      sky.position.copy(cam.position);
      oceano.position.set(x, 0, z);
      relogio.value = tempo;
      const pos = aguaGeo.attributes.position;
      for (let n = 0; n < pos.count; n++) {
        const a = pos.getX(n) + x,
          b = pos.getZ(n) + z;
        pos.setY(
          n,
          0.07 * Math.sin(2 * a + tempo * 1.4) +
            0.047 * Math.sin(3.1 * b + tempo * 1.7) +
            0.04 * Math.cos(2.4 * a + b + tempo),
        );
      }
      pos.needsUpdate = true;
      aguaGeo.computeVertexNormals();
      espuma.opacity = 0.5 + 0.1 * Math.sin(tempo * 3);
      const golpe = Math.sin(Math.PI * Math.min(1, (now - anima) / 560));
      ritmo = T.MathUtils.damp(ritmo, andou ? 1 : 0, 13, dt);
      eu.position.set(x, h, z);
      eu.rotation.y = yaw + Math.PI;
      equipar(eu, p);
      eu.userData.andar(
        Math.sin(passos) * ritmo * 0.46,
        !p.carga,
        p.carga ? 0 : golpe,
        false,
        false,
        passos,
        ritmo,
        false,
        0,
        p.ferramenta === "Vara",
      );
      canvas.dataset.carga = p.carga || "livre";
      // Apenas os vizinhos imediatos precisam de uma malha de personagem completa.
      const vizinhos = w.jogadores
        .filter((a) => a.id !== p.id && a.x != null)
        .sort((a, b) => G.dist(p, a) - G.dist(p, b))
        .slice(0, compacto ? 6 : 12);
      for (const [id, g] of atores)
        if (!vizinhos.some((a) => a.id === id)) {
          scene.remove(g);
          liberar(g);
          atores.delete(id);
        }
      for (const a of vizinhos) {
        let g = atores.get(a.id);
        if (!g) {
          g = personagem(a.visual || undefined, rostos, compacto);
          scene.add(g);
          atores.set(a.id, g);
          g.position.set(a.x, 0, a.z);
        }
        const vx = a.x - g.position.x,
          vz = a.z - g.position.z,
          vel = Math.min(1, Math.hypot(vx, vz) * 3);
        if (vel > 0.15) g.rotation.y = Math.atan2(vx, vz);
        g.position.lerp(
          new T.Vector3(a.x, G.altura(m, a.x, a.z), a.z),
          1 - Math.exp(-12 * dt),
        );
        equipar(g, a);
        g.userData.andar(
          Math.sin(tempo * 9) * 0.46 * vel,
          !a.carga,
          Math.max(0, 1 - (w.agora - (a.hora || 0)) / 500),
          false,
          a.acao === "descansar" && !vel,
        );
      }
      som.atualizar(
        now,
        false,
        andou,
        t.riacho,
        false,
        "",
        50,
        0,
        4,
        !!key("ShiftLeft"),
      );
      render.render(scene, cam);
      if (!canvas.dataset.pronto) canvas.dataset.pronto = "1";
      if (
        !canvas.dataset.estavel &&
        texturas.every((t) => t.image) &&
        ++estavel >= 3
      )
        canvas.dataset.estavel = "1";
      if (now - aviso > 120) {
        aviso = now;
        atualizar({
          x,
          z,
          yaw,
          alvo: G.alvo(w, { ...p, x, z }, yaw),
          motor: canvas.dataset.motor,
        });
      }
    } catch (e) {
      render.setAnimationLoop(null);
      erro(e.message);
    }
  }
  render.setAnimationLoop(frame);
  return {
    estado(n) {
      w = n;
      m = n.mapa;
    },
    mover(a, b) {
      x = a;
      z = b;
      yaw = 0;
      chave = "";
    },
    animar(k) {
      anima = performance.now();
      if (k === "serrar") som.serrar();
      else if (k === "instalar" || k === "construir") som.montar(1, false);
      else som.golpe();
    },
    fechar() {
      fim = true;
      render.setAnimationLoop(null);
      resize.disconnect();
      som.fechar();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", soltar);
      window.removeEventListener("blur", limpar);
      canvas.removeEventListener("webglcontextlost", perder);
      canvas.removeEventListener("webglcontextrestored", restaurar);
      for (const b of lotes) b.dispose();
      if (vista) {
        vista.cena.traverse((a) => {
          if (a.isInstancedMesh) a.dispose();
        });
        liberar(vista.cena);
      }
      chuvaGeo.dispose();
      chuva.material.dispose();
      liberar(scene);
      texturas.forEach((t) => t.dispose());
      luz.shadow.dispose();
      render.dispose();
      render.forceContextLoss();
      canvas.remove();
    },
  };
}
