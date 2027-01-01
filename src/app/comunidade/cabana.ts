import { desenhar, type Pintura } from "./arte";
import { paleta } from "../../lib/oficina";
import * as T from "three";
import { patio } from "../../lib/fisica";

// Alvenaria com juntas desencontradas. Instanciar por fase e material reduz os desenhos no celular.
function oficina(
  g: T.Group,
  madeira: T.Texture,
  pedra: T.Texture,
  cubo: T.BoxGeometry,
  n: number,
) {
  const grupos = Array.from({ length: n }, () => new T.Group());
  g.add(...grupos);
  const obj = new T.Object3D(),
    lotes = new Map<string, T.Matrix4[]>();
  const tons = [
    0xe6cb9e, 0xc9a775, 0x99744a, 0x673e22, 0x8b3725, 0xe6d4ac, 0x354f50,
    0xffb04b,
  ];
  function p(
    f: number,
    m: number,
    x: number,
    y: number,
    z: number,
    l: number,
    h: number,
    d: number,
    ang = 0,
  ) {
    obj.position.set(x, y, z);
    obj.scale.set(l, h, d);
    obj.rotation.z = ang;
    obj.updateMatrix();
    const k = f + "-" + m;
    if (!lotes.has(k)) lotes.set(k, []);
    lotes.get(k)!.push(obj.matrix.clone());
  }
  function fechar() {
    for (const [k, matrizes] of lotes) {
      const [f, m] = k.split("-").map(Number);
      const mat = new T.MeshStandardMaterial({
        color: tons[m],
        map: m < 2 ? pedra : m < 4 ? madeira : null,
        roughness: 0.91,
      });
      if (m === 7) {
        g.userData.lampada = mat;
        mat.emissive.setHex(0x87330b);
      }
      const mesh = new T.InstancedMesh(cubo, mat, matrizes.length);
      matrizes.forEach((v, i) => mesh.setMatrixAt(i, v));
      mesh.castShadow = mesh.receiveShadow = true;
      grupos[f].add(mesh);
    }
  }
  return { p, fechar, grupos };
}
function anfora(g: T.Group, x: number, y: number, z: number, escala: number) {
  const pontos = [
    [0, 0],
    [0.11, 0],
    [0.195, 0.23],
    [0.195, 0.32],
    [0.16, 0.42],
    [0.075, 0.49],
    [0.072, 0.56],
    [0.09, 0.565],
    [0.09, 0.59],
    [0.052, 0.59],
    [0.052, 0.49],
    [0, 0.4],
  ];
  const jarro = new T.Mesh(
    new T.LatheGeometry(
      pontos.map(([a, b]) => new T.Vector2(a, b)),
      18,
    ),
    new T.MeshStandardMaterial({ color: 0xac5431, roughness: 0.83 }),
  );
  for (const l of [-1, 1]) {
    const asa = new T.Mesh(
      new T.TorusGeometry(0.095, 0.015, 6, 18),
      jarro.material,
    );
    asa.position.set(0.14 * l, 0.426, 0);
    jarro.add(asa);
  }
  jarro.position.set(x, y, z);
  jarro.scale.setScalar(escala);
  jarro.castShadow = true;
  g.add(jarro);
}
export function cabana(
  g: T.Group,
  madeira: T.Texture,
  pedra: T.Texture,
  cubo: T.BoxGeometry,
) {
  const { p, fechar, grupos } = oficina(g, madeira, pedra, cubo, 5);
  // Embasamento, postes de cedro e soleira.
  p(0, 1, 0, -0.19, 0, 2.4, 0.6, 2.4);
  p(0, 1, 0, 0.04, 1.36, 1.12, 0.1, 0.33);
  for (const l of [-1, 1]) {
    for (const z of [-1.1, 1.1]) p(1, 3, l * 1.09, 1.28, z, 0.16, 2.44, 0.16);
    p(1, 3, l * 0.465, 1.19, 1.1, 0.075, 2.23, 0.19);
    p(1, 3, l * 1.09, 2.48, 0, 0.16, 0.18, 2.54);
    // Vãos laterais profundos e treliça.
    for (const y of [1.09, 1.91]) p(2, 3, l * 1.1, y, 0, 0.26, 0.087, 0.95);
    for (let j = -2; j <= 2; j++)
      p(2, 2, l * 1.1, 1.5, j * 0.148, 0.045, 0.79, 0.035);
    for (let j = 0; j < 10; j++) {
      const y = 0.226 + j * 0.232,
        m = j % 4 === 0 ? 1 : 0;
      p(2, m, l * 0.82, y, 1.1, 0.704, 0.228, 0.187);
      if (j >= 4 && j <= 7)
        for (const a of [-1, 1])
          p(2, m, l * 1.1, y, a * 0.765, 0.19, 0.228, 0.68);
      else p(2, m, l * 1.1, y, 0, 0.19, 0.228, 2.16);
      const junta = j % 2 ? 0.18 : -0.18;
      p(2, m, (l * 1.09 + junta) / 2, y, -1.1, 1.084 - l * junta, 0.228, 0.19);
    }
    p(3, 0, l * 1.14, 2.8, 0, 0.15, 0.36, 2.46);
    p(3, 1, l * 1.14, 3, 0, 0.18, 0.065, 2.46);
    for (const z of [-1.14, 1.14]) p(3, 0, l * 0.58, 2.8, z, 1.16, 0.36, 0.16);
    p(4, 3, l * 0.91, 1.16, 1.78, 0.09, 2.31, 0.09);
    p(4, 2, l * 0.77, 2.03, 1.78, 0.48, 0.066, 0.065, l * 0.8);
  }
  p(2, 3, 0, 2.29, 1.1, 1.18, 0.21, 0.24);
  p(2, 0, 0, 2.408, 1.1, 1.04, 0.065, 0.17);
  for (let i = -3; i <= 3; i++) p(3, 3, i * 0.33, 2.48, 0, 0.124, 0.13, 2.8);
  p(3, 1, 0, 2.59, 0, 2.48, 0.16, 2.52);
  for (let i = -6; i <= 6; i++) {
    const m = Math.abs(i) % 4 === 0 ? 4 : 5;
    p(4, m, i * 0.165, 2.31, 1.58, 0.166, 0.045, 0.91);
    p(4, m, i * 0.165, 2.22, 2.016, 0.163, 0.18, 0.022);
  }
  p(4, 3, 0, 2.249, 1.78, 2.15, 0.09, 0.1);
  p(4, 3, -0.65, 0.26, -0.15, 0.6, 0.29, 1.54);
  p(4, 6, -0.65, 0.45, 0.01, 0.61, 0.12, 1.19);
  p(4, 5, -0.65, 0.5, -0.77, 0.52, 0.15, 0.29);
  p(4, 7, 0.645, 1.78, 1.26, 0.12, 0.2, 0.13);
  for (const y of [1.66, 1.9]) p(4, 3, 0.645, y, 1.26, 0.165, 0.05, 0.16);
  anfora(grupos[4], -0.69, 0.1, 1.43, 0.84);
  fechar();
}

// Pátio de acolhida em Ararate. A faixa central liga o caminho ao abrigo.
export function caravansarai(
  madeira: T.Texture,
  pedra: T.Texture,
  cubo: T.BoxGeometry,
) {
  const g = new T.Group(),
    { p, fechar } = oficina(g, madeira, pedra, cubo, 1);
  for (const [x, z] of patio.slice(0, 4)) {
    p(0, 1, x, 0.43, z, 0.48, 0.96, 0.48);
    p(0, 0, x, 0.93, z, 0.55, 0.11, 0.55);
    p(0, 3, x, 2, z, 0.21, 2.25, 0.21);
    p(0, 2, x, 3, z, 0.39, 0.185, 0.39);
    p(
      0,
      3,
      x - Math.sign(x) * 0.32,
      2.79,
      z,
      1,
      0.12,
      0.14,
      Math.sign(x) * 0.76,
    );
  }
  for (const l of [-1, 1]) {
    p(0, 3, l * 2.7, 3.22, 8.2, 0.18, 0.2, 3.27);
    for (let j = 0; j < 6; j++)
      for (let a = 0; a < 4; a++) {
        const m = (j + a) % 4 ? 0 : 1;
        p(
          0,
          m,
          l * (0.225 + j * 0.45),
          0.205 + a * 0.249,
          9.4,
          0.443,
          0.242,
          0.39,
        );
        if (j < 5)
          p(
            0,
            m,
            l * 2.7,
            0.205 + a * 0.249,
            7.24 + j * 0.48,
            0.38,
            0.242,
            0.471,
          );
      }
  }
  for (const z of [7, 9.4]) p(0, 3, 0, 3.19, z, 6.3, 0.18, 0.2);
  p(0, 3, 0, 3.78, 8.2, 0.17, 0.17, 3.36);
  for (let j = -8; j <= 8; j++)
    p(0, 2, j * 0.34, 3.175, 8.2, 0.08, 0.085, 3.36);
  // Toldo de faixas tingidas, com flecha entre a cumeeira e os beirais.
  for (let j = -30; j <= 30; j++) {
    const x = j * 0.102,
      u = Math.abs(x) / 3.1,
      h = 3.89 - 0.6 * u - 0.14 * Math.sin(u * Math.PI);
    const m = Math.abs(j) % 12 < 2 ? 4 : Math.abs(j) % 12 === 3 ? 6 : 5;
    p(
      0,
      m,
      x,
      h,
      8.2,
      0.106,
      0.037,
      3.52,
      -Math.sign(x) * (0.19 + 0.14 * Math.cos(u * Math.PI)),
    );
    p(0, m, x, h - 0.1, 6.45, 0.103, 0.21, 0.025);
  }
  p(0, 3, -1.35, 0.81, 8.82, 1.53, 0.48, 0.64);
  p(0, 4, -1.35, 1.067, 8.82, 1.38, 0.045, 0.61);
  for (let j = 0; j < 3; j++)
    anfora(g, 1.52 + 0.31 * j, 0.48, 8.94 - 0.22 * j, 1.25 - 0.21 * j);
  for (let j = 0; j < 2; j++) anfora(g, -1.78 + 0.45 * j, 1.1, 8.85, 0.75);
  fechar();
  return g;
}

// Mercado coberto, com balcão central e duas passagens laterais.
export function loja(
  g: T.Group,
  madeira: T.Texture,
  pedra: T.Texture,
  cubo: T.BoxGeometry,
  estantes: number,
) {
  const { p, fechar, grupos } = oficina(g, madeira, pedra, cubo, 7);
  p(0, 1, 0, -0.17, 0, 4.84, 0.51, 3.75);
  for (const lado of [-1, 1]) {
    for (const z of [-1.72, 0, 1.72]) {
      p(1, 3, 2.3 * lado, 1.58, z, 0.19, 3.12, 0.19);
      p(1, 2, 2.3 * lado, 2.92, z, 0.31, 0.16, 0.31);
    }
    p(1, 3, 2.3 * lado, 3.11, 0, 0.2, 0.22, 4.24);
    for (let j = 0; j < 9; j++) {
      p(
        2,
        j % 3 === 0 ? 1 : 0,
        2.3 * lado,
        0.19 + 0.222 * j,
        0,
        0.22,
        0.215,
        3.44,
      );
      p(2, 0, lado * 1.17, 0.19 + 0.222 * j, -1.73, 2.33, 0.215, 0.23);
    }
    p(2, 0, 2.06 * lado, 1.33, 1.72, 0.61, 2.66, 0.22);
    p(2, 1, 2.06 * lado, 2.71, 1.72, 0.72, 0.14, 0.32);
    p(3, 3, 0, 3.14, 1.72 * lado, 5.12, 0.19, 0.23);
    p(3, 2, 1.52 * lado, 2.7, 1.72, 1.1, 0.12, 0.2, lado * 0.79);
  }
  p(3, 0, 0, 3.29, 0, 5.04, 0.16, 4.01);
  for (let j = -7; j <= 7; j++) {
    p(3, 3, j * 0.337, 3.13, 0, 0.104, 0.119, 4.44);
    p(5, j % 2 === 0 ? 6 : 5, j * 0.337, 2.96, 2.16, 0.339, 0.07, 1.1);
    p(5, j % 2 === 0 ? 6 : 5, j * 0.337, 2.77, 2.69, 0.335, 0.34, 0.049);
  }
  p(4, 2, 0, 0.49, 0.62, 2.28, 0.88, 0.5);
  p(4, 3, 0, 0.975, 0.62, 2.48, 0.13, 0.69);
  for (let j = -3; j <= 3; j++)
    p(4, 3, j * 0.338, 0.49, 0.886, 0.045, 0.8, 0.034);
  for (const lado of [-1, 1]) {
    p(6, 7, lado * 1.53, 2.21, 2.27, 0.16, 0.271, 0.16);
    p(6, 3, lado * 1.53, 2.61, 2.27, 0.022, 0.62, 0.022);
    for (const y of [2.05, 2.36])
      p(6, 3, lado * 1.53, y, 2.27, 0.231, 0.058, 0.23);
    anfora(grupos[6], lado * 2, 0.086, 1.28, 1.15);
  }
  for (let i = 0; i < estantes; i++) {
    const lateral = i < 2,
      x = i === 0 ? -1.975 : i === 1 ? 1.975 : 0,
      z = lateral ? -0.43 : -1.42;
    for (const l of [-1, 1])
      p(
        6,
        3,
        x + (lateral ? 0 : l * 0.91),
        0.93,
        z + (lateral ? l * 0.91 : 0),
        lateral ? 0.44 : 0.08,
        1.72,
        lateral ? 0.08 : 0.44,
      );
    for (let j = 0; j < 4; j++)
      p(
        6,
        2,
        x,
        0.25 + j * 0.51,
        z,
        lateral ? 0.44 : 1.91,
        0.079,
        lateral ? 1.91 : 0.44,
      );
  }
  fechar();
}

// Cada fase corresponde a uma tábua assentada. As laterais terminam no
// mesmo eixo, para que fileiras, esquinas e vãos usem a mesma modulação.
export function modulo(
  g: T.Group,
  tipo: string,
  total: number,
  madeira: T.Texture,
  pedra: T.Texture,
  cubo: T.BoxGeometry,
) {
  const { p, grupos, fechar } = oficina(g, madeira, pedra, cubo, total + 1);
  if (tipo === "Piso" || tipo === "Teto") {
    const teto = tipo === "Teto",
      y = teto ? 2.61 : 0;
    for (const a of [-1.14, 0, 1.14])
      p(
        0,
        teto ? 3 : 0,
        a,
        y - (teto ? 0.13 : 0.34),
        0,
        teto ? 0.14 : 0.32,
        teto ? 0.18 : 0.56,
        2.58,
      );
    for (let i = 0; i < 14; i++)
      p(
        i < 7 ? 1 : 2,
        teto ? 2 : 1,
        0,
        y - 0.05,
        ((i - 6.5) * 2.6) / 14,
        2.599,
        0.1,
        0.182,
      );
    if (teto) {
      for (let i = 0; i < 12; i++)
        p(
          2,
          i % 3 === 0 ? 1 : 0,
          ((i - 5.5) * 2.6) / 12,
          y + 0.049,
          0,
          0.214,
          0.1,
          2.593,
        );
      for (const a of [-1, 1]) p(2, 3, 0, y - 0.08, 1.23 * a, 2.6, 0.18, 0.12);
    }
    fechar();
    return;
  }
  const abertura = tipo === "Porta" || tipo === "Portal";
  for (const l of [-1, 1]) {
    p(0, 0, l * 1.195, -0.15, 0, 0.21, 0.76, 0.27);
    p(1, 3, l * 1.195, 1.27, 0, 0.17, 2.54, 0.25);
    if (abertura) p(1, 3, l * 0.66, 1.07, 0, 0.135, 2.14, 0.245);
  }
  p(1, 3, 0, 2.435, 0, 2.59, 0.19, 0.26);
  if (abertura) {
    for (const l of [-1, 1]) {
      for (let j = 0; j < 10; j++)
        p(2, j % 3 ? 0 : 1, l * 0.92, 0.12 + j * 0.235, 0, 0.445, 0.231, 0.17);
      p(2, 2, l * 0.66, 2.05, 0, 0.255, 0.16, 0.31);
    }
    p(2, 3, 0, 2.2, 0, 1.58, 0.22, 0.3);
    if (tipo === "Porta") {
      const batentes: T.Group[] = [];
      for (const l of [-1, 1]) {
        const batente = new T.Group();
        const tabua = new T.Mesh(
          cubo,
          new T.MeshStandardMaterial({ map: madeira, color: 0xad7847 }),
        );
        batente.position.set(l * 0.61, 0, 0.087);
        tabua.position.set(-l * 0.301, 1, 0);
        tabua.scale.set(0.605, 2, 0.066);
        tabua.castShadow = true;
        batente.add(tabua);
        for (const y of [0.25, 1.73]) {
          const faixa = new T.Mesh(
            cubo,
            new T.MeshStandardMaterial({ color: 0x473a2e }),
          );
          faixa.position.set(-l * 0.3, y, 0);
          faixa.scale.set(0.6, 0.073, 0.087);
          batente.add(faixa);
        }
        grupos[3].add(batente);
        batentes.push(batente);
      }
      g.userData.folhasPorta = batentes;
    }
  } else {
    p(0, 1, 0, -0.26, 0, 2.54, 0.63, 0.235);
    for (let i = 0; i < 11; i++) {
      const alt = i * 0.21 + 0.16,
        deslocar = i % 2 ? 0.24 : -0.24;
      for (const l of [-1, 1]) {
        const largura = 1.13 - l * deslocar;
        p(
          i < 5 ? 1 : 2,
          i % 3 ? 0 : 1,
          deslocar + (l * largura) / 2,
          alt,
          0,
          largura - 0.008,
          0.205,
          0.17,
        );
      }
    }
    if (tipo === "Estante") {
      for (const l of [-1, 1])
        p(3, 3, l * 1.025, 1.14, 0.207, 0.11, 2.26, 0.324);
      for (let j = 0; j < 6; j++) {
        p(3, 2, 0, 0.13 + j * 0.412, 0.202, 2.09, 0.071, 0.34);
        if (j === 5) continue;
        for (let k = 0; k < 17; k++) {
          if ((j * 7 + k) % 13 === 1) continue;
          const h = 0.2 + 0.115 * Math.sin(k * 6.71 + j) ** 2;
          p(
            3,
            [3, 4, 6, 2, 5][(j * 3 + k * k + k) % 5],
            (k - 8) * 0.109,
            0.169 + h / 2 + j * 0.412,
            0.232,
            0.1,
            h,
            0.228,
          );
          p(3, 5, (k - 8) * 0.109, 0.21 + j * 0.412, 0.349, 0.082, 0.018, 0.01);
        }
      }
    }
  }
  fechar();
}

export function decorar(
  g: T.Group,
  tipo: string,
  arte: Pintura,
  pedra: T.Texture,
) {
  const chave = JSON.stringify(arte);
  if (g.userData.chave === chave) return;
  g.userData.chave = chave;
  g.traverse((o) => {
    if (o instanceof T.InstancedMesh && o.material.map === pedra)
      o.material.color.set(paleta[arte.cor]);
  });
  let mapa: T.CanvasTexture = g.userData.simbolo;
  if (!mapa) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    mapa = new T.CanvasTexture(c);
    mapa.colorSpace = T.SRGBColorSpace;
    g.userData.simbolo = mapa;
    const [x, y, z, l] = (
      {
        Casa: [0, 2.807, 1.229, 0.36],
        Loja: [0, 2.77, 2.724, 0.33],
        Biblioteca: [0, 2.31, 1.215, 0.38],
        Porta: [0, 2.29, 0.162, 0.4],
        Portal: [0, 2.29, 0.162, 0.4],
        Portão: [0, 2.32, 0.13, 0.37],
        Muralha: [0, 1.28, 0.16, 1.36],
      } as Record<string, number[]>
    )[tipo] || [0, 1.26, 0.094, 1.41];
    const placa = new T.PlaneGeometry(l, l),
      material = new T.MeshStandardMaterial({ map: mapa, roughness: 0.9 });
    for (const a of tipo === "Estante" ? [-1] : z > 1 ? [1] : [1, -1]) {
      const face = new T.Mesh(placa, material);
      face.position.set(x, y, z * a);
      face.rotation.y = a < 0 ? Math.PI : 0;
      g.add(face);
    }
  }
  desenhar(mapa.image, arte);
  mapa.needsUpdate = true;
}
