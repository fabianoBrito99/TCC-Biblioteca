import * as T from "three";

// Medidas em metros. Altura do ombro, comprimento, meia largura, profundidade,
// elevação da nuca, projeção do pescoço, focinho e cor da pelagem.
const perfis: Record<string, number[]> = {
  "Onça-pintada": [0.65, 1.31, 0.196, 0.216, 0.125, 0.24, 0.215, 0xbd7a33],
  Lobo: [0.69, 1.19, 0.16, 0.218, 0.205, 0.254, 0.276, 0x978470],
  Cabra: [0.725, 1.02, 0.169, 0.205, 0.322, 0.19, 0.221, 0xad8560],
  Ovelha: [0.68, 1.024, 0.246, 0.27, 0.223, 0.175, 0.217, 0xe4d4b5],
  Lhama: [0.963, 1.15, 0.243, 0.3, 0.735, 0.147, 0.223, 0xc59b72],
  Cervo: [0.97, 1.23, 0.185, 0.258, 0.38, 0.29, 0.28, 0xa8693e],
  Javali: [0.614, 1.08, 0.217, 0.263, 0.023, 0.12, 0.316, 0x674937],
  Vaca: [1.08, 1.56, 0.316, 0.36, 0.198, 0.327, 0.304, 0xe1cdb3],
  Cavalo: [1.29, 1.73, 0.298, 0.355, 0.505, 0.324, 0.361, 0x83452a],
  Coelho: [0.185, 0.38, 0.109, 0.114, 0.078, 0.045, 0.103, 0xb29b85],
  Galinha: [0.239, 0.326, 0.12, 0.135, 0.151, 0.051, 0.071, 0xab5226],
};
type Secao = [number, number, number, number, number]; // x,y,z e raios da seção transversal
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const claro = 0xefdfc2,
  escuro = 0x261d18;
export function animal(
  g: T.Group,
  tipo: string,
  indice: number,
  manchas: T.Texture,
  fibras?: T.Texture,
  movel = false,
) {
  const [altura, comprimento, largura, prof, nuca, avanco, focinho, cor] =
    perfis[tipo] || perfis.Ovelha;
  const onca = tipo === "Onça-pintada",
    lobo = tipo === "Lobo",
    felino = onca || lobo,
    cabra = tipo === "Cabra",
    cervo = tipo === "Cervo",
    boi = tipo === "Vaca",
    cavalo = tipo === "Cavalo",
    la = tipo === "Ovelha" || tipo === "Lhama",
    ave = tipo === "Galinha",
    lebre = tipo === "Coelho",
    porco = tipo === "Javali";
  const cabeca = new T.Group();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.89,
    map: fibras || null,
  });
  const malhas = new Map<
    T.Group,
    { pos: number[]; cores: number[]; idx: number[]; uv: number[] }
  >();
  const variacao = 0.9 + 0.12 * Math.sin(indice * 74);
  // Uma malha por articulação. Interpolar os anéis dá continuidade ao contorno.
  function volume(
    pai: T.Group,
    pontos: Secao[],
    tom: number,
    pelagem = false,
    div = 10,
  ) {
    const dados = malhas.get(pai) || { pos: [], cores: [], idx: [], uv: [] };
    malhas.set(pai, dados);
    const { pos, cores, idx, uv } = dados;
    const linha = new T.CatmullRomCurve3(pontos.map(([x, y, z]) => v(x, y, z)));
    if (movel) div = Math.max(6, Math.round(div * 0.75));
    const n =
      (pontos.length - 1) * (movel ? (pelagem ? 3 : 1) : pelagem ? 4 : 2);
    const corBase = new T.Color(tom),
      tinta = new T.Color(),
      luz = new T.Color(claro);
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        centro = linha.getPoint(t),
        dir = linha.getTangent(t);
      const cima = dir
          .clone()
          .cross(v(1, 0, 0))
          .normalize(),
        lado = cima.clone().cross(dir);
      const f = t * (pontos.length - 1),
        k = Math.min(pontos.length - 2, Math.floor(f));
      const raio = (e: number) =>
        T.MathUtils.lerp(pontos[k][e], pontos[k + 1][e], f - k);
      const a = raio(3),
        b = raio(4);
      for (let i = 0; i <= div; i++) {
        const u = i / div,
          ang = Math.PI * 2 * u,
          sen = Math.sin(ang),
          cos = Math.cos(ang);
        const r = Math.sin(j * 143 + (i % div) * 71 + indice * 371);
        const pelo = pelagem && la ? 1 + 0.057 * r : 1;
        const q = centro
          .clone()
          .addScaledVector(lado, sen * a * pelo)
          .addScaledVector(cima, cos * b * pelo);
        const base = pos.length / 3;
        pos.push(q.x, q.y, q.z);
        // O dorso ocupa o alto da textura. Os membros recebem recortes menores.
        const costas = Math.abs(2 * u - 1);
        if (onca && pai !== cabeca) {
          const tronco = pontos.length > 7;
          uv.push(
            t * (tronco ? 0.98 : pai === cauda ? 0.67 : 0.38),
            tronco
              ? costas
              : pai === cauda
                ? 0.25 + costas * 0.19
                : 0.28 + costas * 0.48,
          );
        } else
          uv.push(t * (pontos.length > 7 ? 2.65 : 1), u * (pelagem ? 2 : 1));
        tinta.copy(corBase);
        if (pelagem) {
          if (
            boi &&
            Math.sin(15 * t + 3 * cos) + Math.cos(7 * cos + sen * 5) > 0.24
          )
            tinta.setHex(0x39241b);
          if (!onca)
            tinta
              .lerp(luz, Math.max(0, -cos) * 0.45)
              .multiplyScalar(
                variacao * (0.93 - 0.16 * cos + (la ? 0.125 : 0.066) * r),
              );
          else if (pai !== cabeca) tinta.setScalar(0.91 + 0.09 * r);
        }
        if (lobo && pelagem) {
          const dorsal = T.MathUtils.smoothstep(cos + r * 0.16, -0.2, 0.85);
          if (pai === cabeca)
            tinta.lerp(luz, T.MathUtils.smoothstep(t, 0.41, 0.91) * 0.68);
          if (pai === corpo || pai === cabeca || pai === pescoco)
            tinta.lerp(new T.Color(0x352f29), dorsal * (0.85 + 0.12 * r));
          else if (pai === cauda)
            tinta.multiplyScalar(
              1 - 0.82 * T.MathUtils.smoothstep(t, 0.54, 0.92),
            );
          else tinta.lerp(luz, t * t * 0.6);
        }
        cores.push(tinta.r, tinta.g, tinta.b);
        if (i && j)
          idx.push(
            base - div - 2,
            base - 1,
            base,
            base - div - 2,
            base,
            base - div - 1,
          );
      }
    }
  }
  const grupo = (padre: T.Group, x: number, y: number, z: number) => {
    const o = new T.Group();
    o.position.set(x, y, z);
    padre.add(o);
    return o;
  };
  function detalhe(
    o: T.Group,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    c: number,
  ) {
    volume(
      o,
      [-1, -0.7, 0, 0.7, 1].map((k) => [
        x,
        y,
        z + k * d,
        a * Math.sqrt(1 - k * k),
        b * Math.sqrt(1 - k * k),
      ]),
      c,
      false,
      8,
    );
  }
  const corpo = grupo(g, 0, altura, 0),
    L = comprimento / 2;
  const cauda = grupo(corpo, 0, prof * 0.44, -L * 0.86);
  const torso: Secao[] = [
    [-1, -0.15, 0.03, 0.03],
    [-0.92, 0, 0.7, 0.74],
    [-0.73, 0.075, 1, 1],
    [-0.46, 0.02, 0.96, 0.93],
    [-0.22, felino ? 0.08 : -0.08, 0.92, felino ? 0.84 : 1.05],
    [0.18, -0.02, 1, 1.07],
    [0.48, 0.03, 0.96, 1.12],
    [0.69, 0.098, 0.91, 1.08],
    [0.86, 0.05, 0.78, 0.92],
    [1, 0.04, 0.34, 0.6],
    [1.04, 0, 0.01, 0.01],
  ].map(([z, y, a, b]) => [0, y * prof, z * L, a * largura, b * prof]);
  volume(corpo, torso, cor, true, la ? 28 : 20);
  const pescoco = grupo(corpo, 0, 0.036, L * 0.66),
    h = nuca,
    d = avanco + L * 0.25;
  const r = largura * (onca ? 0.76 : la ? 0.6 : ave ? 0.36 : 0.64);
  volume(
    pescoco,
    [
      [0, -prof * 0.55, 0, 0.78 * largura, 0.74 * prof],
      [0, 0, 0.04, 0.84 * largura, 0.91 * prof],
      [0, h * 0.45, d * 0.5, r, r * 1.1],
      [0, h * 0.91, d * 0.9, r * 0.73, r * 0.77],
      [0, h, d, r * 0.59, r * 0.59],
    ],
    cor,
    true,
    16,
  );
  cabeca.position.set(0, h, d);
  pescoco.add(cabeca);
  const F = focinho;
  cabeca.scale.setScalar(F);
  const face = onca ? 0.65 : lobo ? 0.444 : lebre || ave ? 0.69 : 0.41;
  const mascara = tipo === "Ovelha" ? 0x614937 : cabra ? 0x977455 : cor;
  volume(
    cabeca,
    [
      [0, 0, -0.47, 0.01, 0.01],
      [0, 0.04, -0.3, face * 0.83, face * 0.86],
      [0, 0.03, -0.02, face, face * 1.09],
      [0, -0.015, 0.27, face * 0.92, face * 0.91],
      [0, -0.13, 0.47, face * 0.73, face * 0.72],
      [0, -0.218, 0.76, face * 0.61, face * 0.54],
      [0, -0.24, 0.93, face * 0.5, face * 0.37],
      [0, -0.24, 1, 0.01, 0.01],
    ],
    mascara,
    onca || lobo,
    18,
  );
  detalhe(
    cabeca,
    0,
    -0.356,
    0.666,
    0.55 * face,
    0.131,
    0.31,
    felino || cabra ? claro : mascara,
  );
  detalhe(
    cabeca,
    0,
    -0.211,
    0.96,
    face * 0.43,
    0.108,
    0.092,
    porco ? 0xc2876e : escuro,
  );
  for (const s of [-1, 1]) {
    const ex = s * face * (onca ? 0.676 : 0.848),
      ez = onca ? 0.373 : 0.287;
    detalhe(cabeca, ex, 0.081, ez, 0.085, 0.069, 0.095, escuro);
    detalhe(
      cabeca,
      ex + s * 0.031,
      0.087,
      ez + 0.044,
      0.058,
      0.051,
      0.064,
      0xb8873b,
    );
    detalhe(
      cabeca,
      ex + s * 0.051,
      0.092,
      ez + 0.073,
      0.045,
      0.043,
      0.046,
      0x160f0a,
    );
    detalhe(
      cabeca,
      ex + s * 0.06,
      0.117,
      ez + 0.108,
      0.014,
      0.015,
      0.013,
      0xfff7e2,
    );
    detalhe(
      cabeca,
      s * 0.28 * face,
      -0.25,
      1.018,
      0.042,
      0.029,
      0.028,
      0x100c0b,
    );
    if (!ave) {
      volume(
        cabeca,
        [
          [s * face * 0.7, 0.16, ez - 0.16, 0.014, 0.02],
          [ex + s * 0.02, 0.18, ez + 0.01, 0.075, 0.044],
          [s * face * 0.59, 0.119, ez + 0.16, 0.029, 0.012],
        ],
        felino ? 0x65402b : mascara,
      );
      volume(
        cabeca,
        [
          [s * face * 0.61, -0.33, 0.59, 0.006, 0.004],
          [s * face * (onca ? 0.65 : 0.59), -0.367, 0.792, 0.018, 0.012],
          [s * face * 0.43, -0.352, 0.94, 0.008, 0.009],
          [0, -0.328, 0.995, 0.005, 0.004],
        ],
        escuro,
      );
    }
    if (lobo) {
      // Franja das bochechas e gola clara que acompanha a cabeça.
      for (let j = 0; j < 4; j++) {
        const y = 0.11 - j * 0.078;
        volume(
          cabeca,
          [
            [s * 0.29, y, 0.27, 0.09, 0.085],
            [s * 0.402, y - 0.046, 0.05, 0.079, 0.126],
            [s * (0.55 - 0.014 * j), y - 0.144, -0.193, 0.009, 0.008],
          ],
          j < 2 ? 0x998877 : 0xcfbf9f,
        );
      }
      volume(
        pescoco,
        [
          [s * 0.052, 0.153, 0.303, 0.057, 0.064],
          [s * 0.077, 0.043, 0.21, 0.061, 0.089],
          [s * 0.051, -0.134, 0.166, 0.031, 0.049],
          [s * 0.027, -0.194, 0.134, 0.004, 0.004],
        ],
        0xd2c09f,
      );
    }
    if (cabra || cervo || lobo) {
      volume(
        cabeca,
        [
          [s * face * 0.53, 0.34, -0.11, 0.028, 0.028],
          [s * face * 0.57, 0.258, 0.14, 0.069, 0.053],
          [s * face * 0.49, 0.135, 0.36, 0.043, 0.036],
          [s * face * 0.39, -0.061, 0.62, 0.023, 0.012],
        ],
        cervo ? 0xe2bc8b : claro,
      );
    }
    if (onca) {
      detalhe(cabeca, s * 0.22, -0.27, 0.81, 0.228, 0.133, 0.182, claro);
      for (let j = 0; j < 5; j++)
        detalhe(
          cabeca,
          s * (0.495 + 0.09 * Math.sin(j * 1.4)),
          -0.082 - 0.1 * Math.cos(j),
          0.25 - 0.088 * j,
          0.044,
          0.042,
          0.035,
          escuro,
        );
    }
    if (!ave) {
      const x = s * face * 0.72,
        y = face * 0.52;
      const alturaOrelha = lebre
        ? 1.47
        : onca
          ? 0.47
          : lobo
            ? 0.74
            : tipo === "Lhama"
              ? 0.73
              : 0.295;
      const ponta = x + s * (lebre ? 0.23 : felino ? 0.19 : 0.49);
      volume(
        cabeca,
        [
          [x, y, -0.11, 0.135, 0.091],
          [(x + ponta) / 2, y + alturaOrelha * 0.57, -0.15, 0.184, 0.098],
          [ponta, y + alturaOrelha, -0.19, onca ? 0.08 : 0.012, 0.013],
        ],
        felino ? escuro : mascara,
      );
      volume(
        cabeca,
        [
          [x, y, -0.018, 0.04, 0.01],
          [(x + ponta) / 2, y + alturaOrelha * 0.53, -0.052, 0.107, 0.012],
          [ponta, y + alturaOrelha * 0.93, -0.137, 0.012, 0.01],
        ],
        0xbf8c75,
      );
    }
    if (cabra || cervo || boi) {
      const tamanho = cervo ? 1.33 : boi ? 0.56 : 1;
      volume(
        cabeca,
        [
          [s * 0.235, 0.296, -0.09, 0.127, 0.127],
          [s * 0.34, 0.32 + tamanho * 0.5, -0.23, 0.105, 0.092],
          [s * 0.53, 0.39 + tamanho * 0.58, -0.57, 0.071, 0.071],
          [s * 0.68, 0.46 + tamanho * 0.44, -0.935, 0.049, 0.047],
          [s * 0.788, 0.23 + tamanho * 0.37, -1.2, 0.005, 0.008],
        ],
        0x58412b,
      );
      if (cervo)
        for (let i = 0; i < 3; i++)
          volume(
            cabeca,
            [
              [s * (0.35 + i * 0.14), 1, -0.24 - i * 0.33, 0.059, 0.061],
              [s * (0.47 + i * 0.16), 1.57, -0.08 - i * 0.26, 0.01, 0.01],
            ],
            0x95744d,
          );
    }
  }
  if (cabra)
    volume(
      cabeca,
      [
        [0, -0.39, 0.643, 0.105, 0.125],
        [0, -0.61, 0.638, 0.083, 0.105],
        [0, -0.93, 0.493, 0.003, 0.005],
      ],
      0x443225,
    );
  if (ave) {
    volume(
      cabeca,
      [
        [0, 0, 0.31, 0.31, 0.33],
        [0, -0.09, 1.46, 0.01, 0.01],
      ],
      0xe19b2e,
    );
    for (let j = 0; j < 4; j++)
      detalhe(cabeca, 0, 0.64, j * 0.222 - 0.54, 0.14, 0.32, 0.194, 0xbc2921);
  }
  if (cavalo)
    volume(
      pescoco,
      [
        [0, 0, -0.17, 0.095, 0.109],
        [0, h * 0.55, d * 0.18, 0.071, 0.156],
        [0, h + 0.055, d - 0.096, 0.071, 0.103],
      ],
      escuro,
    );

  const caudaL = onca
    ? 0.838
    : cavalo
      ? 0.98
      : lobo
        ? 0.619
        : lebre
          ? 0.083
          : 0.25;
  const esp = onca ? 0.044 : lobo || cavalo ? 0.08 : 0.06;
  volume(
    cauda,
    [
      [0, 0, 0, esp, esp],
      [0, -caudaL * 0.14, -caudaL * 0.23, esp * 1.11, esp],
      [0.016, -caudaL * 0.54, -caudaL * 0.39, esp, esp],
      [0.061, -caudaL * 0.76, -caudaL * 0.56, esp * 0.74, esp * 0.69],
      [0.042, -caudaL * 0.684, -caudaL * 0.81, 0.007, 0.008],
    ],
    cavalo ? escuro : cor,
    true,
  );
  const patas: {
    perna: T.Group;
    junta: T.Group;
    frente: number;
    fase: number;
  }[] = [];
  for (const s of [-1, 1])
    for (const frente of ave ? [1] : [-1, 1]) {
      const perna = grupo(
        g,
        s * largura * 0.617,
        altura,
        ave ? 0 : L * frente * 0.62,
      );
      const z = frente === 1 ? -0.035 : 0.068,
        b = altura * 0.52;
      const a = largura * (ave ? 0.13 : frente === 1 ? 0.43 : 0.527),
        canela = a * (felino ? 0.585 : ave ? 1 : 0.425);
      volume(
        perna,
        [
          [0, prof * 0.48, 0, 0.55 * a, a],
          [0, -prof * 0.07, 0, a, a * 1.62],
          [0, -b * 0.59, z * 0.4, a * 0.84, a * 1.23],
          [0, -b, z, canela, canela * 1.25],
          [0, -b - 0.025, z, 0.01, 0.015],
        ],
        cor,
        true,
        12,
      );
      const junta = grupo(perna, 0, -b, z);
      const baixo = altura - b;
      const jarrete = frente === 1 ? -0.014 : -baixo * 0.38;
      volume(
        junta,
        [
          [0, 0.035, 0, canela * 0.74, canela * 0.8],
          [0, 0, 0, canela, canela * 1.16],
          [0, -baixo * 0.48, jarrete, canela * 0.78, canela * 0.92],
          [0, -baixo * 0.82, -z, canela * 0.69, canela * 0.84],
          [0, -baixo * 0.946, -z + 0.016, canela * 0.89, canela],
        ],
        ave ? 0xd09937 : la ? 0x76543d : cor,
      );
      const sola = Math.min(0.052, baixo * 0.195);
      const casco = !felino && !ave && !lebre;
      if (casco && !cavalo) {
        for (const pe of [-1, 1])
          volume(
            junta,
            [
              [
                pe * canela * 0.38,
                -baixo + sola * 1.8,
                -z,
                canela * 0.52,
                canela * 0.84,
              ],
              [
                pe * canela * 0.56,
                -baixo + sola * 0.71,
                -z + 0.021,
                canela * 0.72,
                canela * 1.42,
              ],
              [
                pe * canela * 0.64,
                -baixo + 0.003,
                -z + 0.034,
                canela * 0.68,
                canela * 1.49,
              ],
              [pe * canela * 0.64, -baixo, -z + 0.034, 0, 0],
            ],
            escuro,
            false,
            8,
          );
      } else {
        detalhe(
          junta,
          0,
          -baixo + sola,
          -z + 0.03,
          canela * 1.32,
          sola,
          canela * (lebre ? 3.5 : 1.68),
          felino || lebre ? mascara : escuro,
        );
        if (felino || ave)
          for (const pe of [-1, 0, 1])
            detalhe(
              junta,
              pe * canela * 0.75,
              -baixo + sola * 0.65,
              -z + 0.03 + canela * 1.42,
              canela * (ave ? 0.18 : 0.51),
              sola * (ave ? 0.29 : 0.6),
              canela * (ave ? 2 : 0.84),
              ave ? 0xcc8f35 : claro,
            );
      }
      patas.push({
        perna,
        junta,
        frente,
        fase: (s === 1 ? 0 : Math.PI) + (frente === 1 ? Math.PI * 0.82 : 0),
      });
    }
  for (const [o, { pos, cores, idx, uv }] of malhas) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(
      geo,
      onca && o !== cabeca
        ? new T.MeshStandardMaterial({
            map: manchas,
            vertexColors: true,
            roughness: 0.9,
          })
        : mat,
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    o.add(mesh);
  }
  g.scale.setScalar(0.95 + 0.05 * Math.sin(indice * 431));
  let fase = indice,
    mov = 0;
  g.userData.tipo = tipo;
  g.userData.apoiar = (solo: (x: number, z: number) => number) => {
    const s = g.scale.x,
      cos = Math.cos(g.rotation.y),
      sen = Math.sin(g.rotation.y);
    const nivel = (x: number, z: number) =>
      (solo(
        g.position.x + s * (x * cos + z * sen),
        g.position.z + s * (z * cos - x * sen),
      ) -
        g.position.y) /
      s;
    const inclinar = Math.atan2(
      nivel(0, 0.62 * L) - nivel(0, -0.62 * L),
      1.24 * L,
    );
    corpo.rotation.x = -T.MathUtils.clamp(inclinar, -0.42, 0.42);
    for (const { perna, junta } of patas) {
      const a = perna.rotation.x;
      const z =
        perna.position.z -
        altura * (0.52 * Math.sin(a) + 0.48 * Math.sin(a + junta.rotation.x));
      perna.position.y =
        (perna.userData.base ?? altura) +
        T.MathUtils.clamp(
          nivel(perna.position.x, z),
          -altura * 0.31,
          altura * 0.31,
        );
    }
  };
  g.userData.animar = (tempo: number, dt: number, distancia: number) => {
    const t = tempo * 0.001 + indice * 1.9;
    mov = T.MathUtils.damp(
      mov,
      Math.min(1, distancia / Math.max(0.001, dt * 0.5)),
      12,
      dt,
    );
    fase += (distancia * 5.6) / altura;
    const pastar =
      felino || ave || lebre
        ? 0
        : (1 - mov) * (0.48 + 0.46 * Math.sin(t * 1.06));
    pescoco.rotation.x =
      0.048 * Math.sin(t * 2.22) + pastar * (tipo === "Lhama" ? 1.63 : 1.21);
    cabeca.rotation.x =
      (felino ? 0.046 : 0.243) + 0.17 * pastar + 0.026 * Math.sin(t * 3);
    cabeca.rotation.y = 0.19 * Math.sin(t * 1.35) * (1 - 0.8 * mov);
    cauda.rotation.y = 0.31 * Math.sin(t * 2.05);
    corpo.position.y =
      altura + 0.005 * Math.sin(t * 2.6) + mov * 0.014 * Math.cos(fase * 2);
    corpo.rotation.z = 0.025 * mov * Math.sin(fase);
    cabeca.rotation.z = (1 - mov) * 0.07 * Math.sin(t * 0.87);
    for (const { perna, junta, frente, fase: offset } of patas) {
      const a = fase + offset,
        dobra = Math.max(0, Math.cos(a)) ** 2 * 0.59 * mov;
      perna.rotation.x = -0.318 * Math.sin(a) * mov - frente * 0.44 * dobra;
      junta.rotation.x = frente * dobra;
      const passo = perna.rotation.x;
      const apoio =
        altura *
        (0.52 * Math.cos(passo) + 0.48 * Math.cos(passo + junta.rotation.x));
      perna.userData.base = perna.position.y = apoio + altura * dobra * 0.16;
    }
  };
}
