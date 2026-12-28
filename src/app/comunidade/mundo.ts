import { paisagem, solo } from "./bioma";
import { gpu } from "./gpu";
import { personagem, padrao, liberar, Visual } from "./avatar";
import * as T from "three";
import type { Socket } from "socket.io-client";
export type Ponto = { x: number; z: number };
type Pessoa = Ponto & {
  visual?: Visual;
  id: number | string;
  nome: string;
  vida: number;
  hostil?: boolean;
  navegando?: boolean;
  acao?: string;
  papel?: string;
  avanco: number;
  pontos: number;
  vitorias: number;
};
export type Mundo = {
  agora: number;
  velocidade?: number;
  xpTeste?: number;
  ilhas: [string, number, number, number, number][];
  fauna: (Ponto & {
    tipo: string;
    estado: string;
    volta?: number;
    dono?: number;
  })[];
  hortas: (Ponto & { pronta: number })[];
  pactos: number[][];
  diaTreino?: number;
  parceiroOnline?: boolean;
  eu: Pessoa & {
    id: number;
    heroi: string;
    escudo: number;
    mochila: Record<string, number>;
    durabilidade: number;
    equipado: string;
    ferramentas: Record<string, number>;
    acoes: number;
    gastas: number;
    tempo: number;
    sequencia: number;
    pacotes: number;
    cartas: number[];
    deck: number[];
    relato?: string;
    pista?: string;
    barco: number;
    pesca?: number;
    vitais: Record<string, number>;
  };
  jogadores: Pessoa[];
  bots: Pessoa[];
  recursos: (Ponto & { tipo: string; golpes: number; volta?: number })[];
  obras: (Ponto & {
    tipo: string;
    desmontada?: boolean;
    solo: string;
    piloto?: number;
    rumo?: number;
    ancora?: boolean;
    carga?: Record<string, number>;
    etapa: number;
    total: number;
    vida: number;
  })[];
  clima: string;
  agua: number;
  fase?: string;
  territorios?: Record<string, string>;
  estoque: number;
  modo: number;
  alvo: number;
  marco: number;
  missoes: number;
  eventos: string[];
  fim: string;
  reuniao: boolean;
  duelos: {
    ids: (number | string)[];
    vida: number[];
    vez: number;
    fim: boolean;
  }[];
  desafios: {
    indice: number;
    de: number;
    para: number;
    estado: string;
    ate: number;
    aposta: number;
  }[];
};
export type Comando = (tipo: string, dados?: Record<string, unknown>) => void;
export function cena(el: HTMLElement, w: Mundo, socket: Socket, agir: Comando) {
  let nivel = el.clientWidth < 700 ? 0 : 1,
    auto = true,
    frames = 0,
    amostra = performance.now();
  const renderer = gpu();
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.debug.onShaderError = (gl, program) => {
    aviso.innerText = "Erro gráfico. " + gl.getProgramInfoLog(program);
  };
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  const aviso = document.createElement("strong");
  aviso.setAttribute("role", "alert");
  el.appendChild(aviso);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    aviso.innerText =
      "Renderização interrompida. Aguardando a recuperação da GPU…";
  });
  canvas.addEventListener("webglcontextrestored", () => {
    aviso.innerText = "";
  });
  el.appendChild(canvas);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(70, 1, 0.05, 240);
  scene.add(cam);
  const externa = cam.clone(),
    direcao = new T.Vector3();
  let terceira = false;
  cam.position.set(w.eu.x, 1.7, w.eu.z);
  const ceu = new T.Color(0x91d6ed);
  scene.background = ceu;
  scene.fog = new T.Fog(ceu, 34, 149);
  const sol = new T.DirectionalLight(0xffefc9, 2.4);
  sol.position.set(12, 30, 10);
  sol.castShadow = true;
  Object.assign(sol.shadow.camera, {
    left: -30,
    right: 30,
    top: 30,
    bottom: -30,
  });
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.mapSize.set(1024, 1024);
  const luz = new T.HemisphereLight(0xfff7ea, 0x6b8264, 1.7);
  scene.add(sol, luz);
  const mats = new Map<number, T.MeshStandardMaterial>();
  const cubo = new T.BoxGeometry(),
    rocha = new T.SphereGeometry(1, 14, 10),
    cone = new T.ConeGeometry(1, 1, 8),
    pau = new T.CylinderGeometry(0.72, 1, 1, 9);
  function forma(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
  ) {
    if (!mats.has(c))
      mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.76 }));
    const m = new T.Mesh(geo, mats.get(c));
    m.scale.set(a, b, d);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const madeira = new T.TextureLoader().load("/terra/madeira.jpg");
  madeira.colorSpace = T.SRGBColorSpace;
  for (const cor of [0xa67347, 0x814427, 0x935532])
    mats.set(
      cor,
      new T.MeshStandardMaterial({ map: madeira, color: 0xeac7a0 }),
    );
  const ambiente = paisagem(scene, w, nivel === 0);
  const { mar, nuvens } = ambiente;
  for (const cor of [0xa3a095, 0x6f8098])
    mats.set(
      cor,
      new T.MeshStandardMaterial({
        map: ambiente.pedra,
        normalMap: ambiente.normal,
        roughnessMap: ambiente.orm,
        aoMap: ambiente.orm,
        color: cor,
      }),
    );
  const peixes: T.Group[] = [];
  for (const [id, [nome, x, z, r]] of w.ilhas.entries()) {
    if (id) {
      const marco = new T.Group();
      marco.position.set(x + 4, solo(x + 4, z - 4), z - 4);
      scene.add(marco);
      if (nome === "Farol") {
        forma(marco, pau, 0xffe6b9, 0, 6, 0, 1.8, 12, 1.8);
        forma(marco, pau, 0xffb934, 0, 12.5, 0, 1.48, 1.5, 1.48);
        forma(marco, cone, 0xc45135, 0, 14, 0, 2, 2, 2);
      } else
        for (const l of [-1, 1]) {
          forma(marco, pau, 0xe2caa5, l * 1.4, 2, 0, 0.43, 4, 0.43);
          forma(marco, cubo, 0x957561, l * 0.9, 4.12, 0, 2, 0.45, 1);
        }
    }
    const cardume = new T.Group();
    cardume.position.set(x, 0, z + r + 1);
    scene.add(cardume);
    peixes.push(cardume);
    for (let n = 0; n < 7; n++) {
      const a = n * 0.8;
      forma(
        cardume,
        rocha,
        n % 2 ? 0x78c9e7 : 0xf5b44c,
        Math.cos(a) * 2,
        -0.18,
        Math.sin(a),
        0.23,
        0.09,
        0.07,
      );
      forma(
        cardume,
        cone,
        0xf69449,
        Math.cos(a) * 2 - 0.23,
        -0.18,
        Math.sin(a),
        0.09,
        0.15,
        0.04,
      ).rotation.z = 1.57;
    }
  }
  function navio(parent: T.Object3D) {
    const casco = new T.Shape();
    casco.moveTo(-1, 0);
    casco.lineTo(-0.62, -0.55);
    casco.lineTo(0.62, -0.55);
    casco.lineTo(1, 0);
    casco.closePath();
    forma(
      parent,
      new T.ExtrudeGeometry(casco, {
        depth: 2.8,
        bevelSize: 0.08,
        bevelThickness: 0.1,
        bevelSegments: 1,
      }),
      0x814427,
      0,
      0.58,
      -1.4,
      1,
      1,
      1,
    );
    forma(parent, pau, 0x633619, 0, 1.85, 0.65, 0.07, 3, 0.07);
    forma(parent, cone, 0xffe7ac, 0, 2.18, 0.65, 0.85, 1.95, 0.09);
  }
  function cascoAberto(g: T.Group, estreito: boolean) {
    const largura = estreito ? 0.6 : 0.98,
      comprimento = estreito ? 2.1 : 2.45;
    const madeiraCurva = new T.MeshStandardMaterial({
      map: madeira,
      color: 0xc79866,
      side: T.DoubleSide,
    });
    const geo = new T.PlaneGeometry(1, 1, 20, 32);
    const v = geo.attributes.position;
    const bordo = (s: number, l: number) =>
      new T.Vector3(
        l * largura * (1 - 0.999 * Math.pow(Math.abs(s), 2.35)),
        0.49 + 0.28 * s * s,
        s * comprimento,
      );
    for (let j = 0; j < v.count; j++) {
      const s = v.getY(j) * 2,
        u = v.getX(j) * 2;
      const b = bordo(s, u);
      v.setXYZ(j, b.x, 0.035 + 0.28 * s * s + 0.455 * Math.pow(u, 4), b.z);
    }
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, madeiraCurva);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    for (const l of [-1, 1]) {
      const linha = new T.CatmullRomCurve3(
        Array.from({ length: 17 }, (_, i) => bordo(i / 8 - 1, l)),
      );
      const beira = new T.Mesh(
        new T.TubeGeometry(linha, 36, 0.041, 8, false),
        madeiraCurva,
      );
      g.add(beira);
      forma(
        g,
        pau,
        0x935532,
        l * largura,
        0.34,
        0,
        0.032,
        1.85,
        0.039,
      ).rotation.z = l * 1.15;
      forma(
        g,
        rocha,
        0x814427,
        l * (largura + 0.82),
        -0.016,
        0,
        0.27,
        0.037,
        0.106,
      ).rotation.z = -l * 0.42;
    }
    for (const s of [-0.48, 0.48])
      forma(
        g,
        cubo,
        0xa67347,
        0,
        0.399,
        s * comprimento,
        largura * 1.6,
        0.06,
        0.29,
      );
  }
  const arca = new T.Group();
  navio(arca);
  arca.scale.setScalar(3);
  arca.position.set(0, -1.95, 7.8);
  forma(arca, cubo, 0xa67347, 0, 0.61, -0.65, 1.93, 0.08, 1.94);
  for (const l of [-1, 1]) {
    forma(arca, cubo, 0x935532, l * 0.96, 0.78, -0.64, 0.07, 0.28, 2);
    forma(arca, cubo, 0x814427, l * 0.73, 0.89, 0.38, 0.33, 0.5, 0.58);
  }
  forma(arca, cubo, 0x814427, 0, 1.26, 0.9, 1.7, 0.15, 1.15);
  scene.add(arca);
  const gotas = new T.BufferGeometry();
  const chuva = new T.Points(
    gotas,
    new T.PointsMaterial({
      color: 0xccedff,
      size: 0.055,
      transparent: true,
      opacity: 0.78,
    }),
  );
  gotas.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 1800 }, () => Math.random() * 19 - 9.5),
      3,
    ),
  );
  scene.add(chuva);
  const machado = new T.Group();
  cam.add(machado);
  forma(machado, pau, 0x844927, 0, 0, 0, 0.019, 0.55, 0.019);
  const metal = new T.MeshStandardMaterial({
    color: 0xabb3bc,
    metalness: 0.48,
    roughness: 0.32,
  });
  function forjar(pontos: number[][]) {
    const shape = new T.Shape(pontos.map(([x, y]) => new T.Vector2(x, y)));
    const m = new T.Mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.024,
        bevelSegments: 3,
        bevelSize: 0.006,
        bevelThickness: 0.006,
      }),
      metal,
    );
    m.position.set(0, 0.201, -0.012);
    machado.add(m);
    return m;
  }
  const lamina = forjar([
    [0.045, 0.033],
    [-0.05, 0.041],
    [-0.146, 0.074],
    [-0.155, 0.012],
    [-0.139, -0.078],
    [-0.07, -0.031],
    [0.046, -0.028],
  ]);
  const pico = forjar([
    [-0.21, -0.07],
    [-0.11, 0.015],
    [0, 0.035],
    [0.11, 0.015],
    [0.21, -0.07],
    [0.11, -0.018],
    [0, -0.008],
    [-0.11, -0.018],
  ]);
  for (let i = 0; i < 10; i++)
    forma(machado, pau, 0x603a21, 0, 0.135 - i * 0.009, 0, 0.022, 0.008, 0.022);
  machado.rotation.y = -0.36;
  machado.rotation.z = -0.29;
  machado.position.set(0.285, -0.26, -0.57);
  const vara = new T.Group();
  cam.add(vara);
  vara.position.set(0.32, -0.23, -0.51);
  forma(vara, pau, 0x975635, 0, 0.07, -0.66, 0.019, 1.62, 0.018).rotation.x =
    -1.26;
  forma(vara, pau, 0xfdfbea, 0, -0.9, -1.42, 0.003, 2.4, 0.003);
  const objetos = new Map<string, T.Group>();
  function objeto(key: string, p: Ponto, criar: (g: T.Group) => void) {
    let g = objetos.get(key);
    const visual = JSON.stringify((p as Pessoa).visual);
    if (g && g.userData.visual !== visual) {
      scene.remove(g);
      liberar(g);
      g = undefined;
    }
    if (!g) {
      g = new T.Group();
      g.userData.visual = visual;
      criar(g);
      scene.add(g);
      objetos.set(key, g);
    }
    g.position.set(p.x, Math.max(-0.25, solo(p.x, p.z)), p.z);
    g.visible = true;
    return g;
  }
  function sincronizar(estado: Mundo) {
    w = estado;
    pico.visible = w.eu.equipado === "picareta";
    lamina.visible = !pico.visible;
    objetos.forEach((g) => (g.visible = false));
    w.recursos.forEach((r, i) => {
      if (r.volta || Math.hypot(r.x - w.eu.x, r.z - w.eu.z) > 48) return;
      const g = objeto("r" + i, r, (grupo) => {
        if (r.tipo === "tronco") {
          ambiente.arvore(grupo, i);
        } else if (r.tipo === "fibra") {
          for (let j = 0; j < 3; j++) {
            const m = new T.Mesh(ambiente.placa, ambiente.folhas[2]);
            m.rotation.y = j;
            grupo.add(m);
          }
        } else {
          const cor = (
            {
              pedra: 0xa3a095,
              minério: 0x6f8098,
              fibra: 0x448642,
              alimento: 0xd98435,
            } as Record<string, number>
          )[r.tipo];
          if (r.tipo === "alimento") {
            for (let k = 0; k < 3; k++) {
              const folhagem = new T.Mesh(ambiente.placa, ambiente.folhas[2]);
              folhagem.rotation.y = k;
              folhagem.scale.setScalar(1.25);
              grupo.add(folhagem);
            }
          }
          for (let j = 0; j < 4; j++)
            forma(
              grupo,
              r.tipo === "fibra" ? cone : rocha,
              cor,
              Math.sin(j * 4) * 0.3,
              solo(r.x + Math.sin(j * 4) * 0.3, r.z + Math.cos(j * 4) * 0.3) -
                solo(r.x, r.z) +
                0.058,
              Math.cos(j * 4) * 0.3,
              0.27,
              r.tipo === "alimento" ? 0.16 : 0.23 + 0.065 * j,
              0.24,
            );
        }
      });
      g.rotation.z = r.golpes === 3 ? 1.48 : r.golpes * 0.13;
    });
    w.fauna.forEach((a, i) => {
      if (
        (a.volta || 0) > w.agora ||
        Math.hypot(a.x - w.eu.x, a.z - w.eu.z) > 38
      )
        return;
      const g = objeto("animal" + i, a, (g) => {
        const ave = a.tipo === "Galinha",
          coelho = a.tipo === "Coelho",
          chifre = ["Cervo", "Cabra", "Vaca"].includes(a.tipo),
          cor = (
            {
              Ovelha: 0xf7ead5,
              Coelho: 0xd7bb9c,
              Galinha: 0xf4d5a4,
              Cervo: 0xb36a39,
              Lobo: 0x616774,
              Cabra: 0xcdb89f,
              Vaca: 0xfefefe,
              Cavalo: 0x773919,
              Javali: 0x633c2e,
            } as Record<string, number>
          )[a.tipo];
        if (!mats.has(cor))
          mats.set(
            cor,
            new T.MeshStandardMaterial({
              color: cor,
              bumpMap: ambiente.pedra,
              bumpScale: 0.038,
              roughness: 0.92,
            }),
          );
        if (!ave) {
          forma(g, rocha, cor, 0, 0.76, -0.63, 0.062, 0.225, 0.065).rotation.x =
            0.55;
          for (const l of [-1, 1])
            for (const h of [-1, 1]) {
              forma(
                g,
                rocha,
                cor,
                l * 0.172,
                0.53,
                h * 0.37,
                0.134,
                0.235,
                0.154,
              );
              forma(
                g,
                rocha,
                0x44352c,
                l * 0.172,
                0.056,
                h * 0.37,
                0.088,
                0.064,
                0.119,
              );
            }
        }
        forma(g, rocha, cor, 0, 0.73, 0, 0.34, 0.36, 0.63);
        forma(g, rocha, cor, 0, 1, 0.46, 0.21, 0.37, 0.22).rotation.x = 0.37;
        forma(g, rocha, cor, 0, 1.21, 0.62, 0.236, 0.24, 0.3);
        forma(
          g,
          rocha,
          ave ? 0xff9e30 : 0x493425,
          0,
          1.15,
          0.87,
          0.14,
          0.115,
          0.136,
        );
        for (const l of [-1, 1]) {
          forma(g, rocha, 0x17191f, l * 0.158, 1.26, 0.81, 0.039, 0.049, 0.042);
          forma(
            g,
            cone,
            cor,
            l * 0.134,
            1.46,
            0.58,
            0.085,
            coelho ? 0.55 : 0.22,
            0.065,
          ).rotation.z = -l * 0.33;
          if (chifre)
            forma(
              g,
              pau,
              0x764022,
              l * 0.174,
              1.55,
              0.59,
              0.047,
              0.43,
              0.041,
            ).rotation.z = -l * 0.38;
          for (const h of ave ? [0] : [-1, 1]) {
            const perna = forma(
              g,
              pau,
              ave ? 0xefb429 : cor,
              l * 0.172,
              0.32,
              h * 0.37,
              0.08,
              0.68,
              0.087,
            );
            perna.userData.lado = l * (h || 1);
          }
        }
        if (a.tipo === "Vaca")
          for (const l of [-1, 1])
            forma(g, rocha, 0x392d29, l * 0.276, 0.75, 0, 0.087, 0.26, 0.24);
        g.scale.setScalar(
          ave || coelho ? 0.39 : ["Cavalo", "Vaca"].includes(a.tipo) ? 1.37 : 1,
        );
      });
      g.rotation.y = i * 2.4 + 0.65;
      g.userData.andando = a.estado !== "Pastando";
    });
    w.hortas.forEach((a, i) => {
      const g = objeto("h" + i, a, (g) => {
        forma(g, cubo, 0x704431, 0, 0.12, 0, 1.3, 0.14, 1.3);
        for (let n = 0; n < 9; n++)
          forma(
            g,
            cone,
            0x6ab538,
            ((n % 3) - 1) * 0.39,
            0.52,
            (Math.floor(n / 3) - 1) * 0.39,
            0.15,
            0.87,
            0.16,
          );
      });
      g.scale.y = a.pronta > w.agora ? 0.5 : 1;
    });
    w.obras.forEach((o, i) => {
      if (o.desmontada) return;
      const grupo = objeto("o" + i, o, (g) => {
        if (o.tipo === "Canoa" || o.tipo === "Barco") {
          cascoAberto(g, o.tipo === "Canoa");
          return;
        }
        forma(
          g,
          cubo,
          0xa67347,
          0,
          0.11,
          0,
          2.4,
          0.2,
          ["Ponte", "Píer"].includes(o.tipo) ? 5 : 2.4,
        );
        if (["Barco", "Jangada", "Canoa", "Veleiro"].includes(o.tipo)) {
          if (o.tipo === "Jangada") {
            for (const l of [-1, 1])
              forma(
                g,
                pau,
                0x714622,
                l * 0.8,
                0.24,
                0,
                0.23,
                3,
                0.23,
              ).rotation.x = 1.57;
          } else {
            navio(g);

            if (o.tipo === "Veleiro") {
              forma(g, pau, 0x714622, 0, 2, 0, 0.087, 5, 0.087);
              forma(g, cone, 0xfff3d0, 0, 3, 0, 1.4, 3, 0.07);
            }
          }

          for (const l of [-1, 1])
            forma(
              g,
              pau,
              0x654126,
              l * 1.03,
              0.32,
              0,
              0.055,
              2,
              0.07,
            ).rotation.z = l * 1.1;
          return;
        }
        if (["Fogueira", "Poço", "Reservatório", "Cama"].includes(o.tipo)) {
          if (o.tipo === "Fogueira")
            forma(g, cone, 0xff7621, 0, 0.62, 0, 0.45, 1, 0.45);
          else if (o.tipo === "Cama")
            forma(g, cubo, 0xdfcfaa, 0, 0.4, 0, 1, 0.45, 2);
          else {
            forma(g, pau, 0x948775, 0, 0.5, 0, 1, 1, 1);
            forma(g, pau, 0x3099ba, 0, 1.02, 0, 0.86, 0.06, 0.86);
          }
          return;
        }
        if (
          [
            "Casa",
            "Abrigo",
            "Biblioteca",
            "Templo",
            "Mercado",
            "Armazém",
            "Posto",
          ].includes(o.tipo)
        ) {
          const pilares = new T.Group(),
            paredes = new T.Group(),
            frente = new T.Group(),
            teto = new T.Group();
          g.add(pilares, paredes, frente);
          for (const l of [-1, 1]) {
            for (const z of [-1, 1])
              forma(
                pilares,
                cubo,
                0x814427,
                l * 1.12,
                1.3,
                z * 1.12,
                0.16,
                2.5,
                0.16,
              );
            for (const y of [0.66, 2.12])
              forma(paredes, cubo, 0xa67347, l * 1.12, y, 0, 0.12, 0.9, 2.2);
            for (const z of [-0.82, 0.82])
              forma(
                paredes,
                cubo,
                0x935532,
                l * 1.12,
                1.39,
                z,
                0.13,
                0.59,
                0.54,
              );
            forma(
              frente,
              cubo,
              0xa67347,
              l * 0.84,
              1.33,
              1.12,
              0.63,
              2.34,
              0.12,
            );
            forma(
              teto,
              cubo,
              o.tipo === "Templo" ? 0x574895 : 0xb45331,
              l * 0.76,
              2.93,
              0,
              1.81,
              0.16,
              3.1,
            ).rotation.z = -l * 0.53;
          }
          forma(paredes, cubo, 0xa67347, 0, 1.33, -1.12, 2.32, 2.34, 0.12);
          forma(frente, cubo, 0x935532, 0, 2.32, 1.12, 1.12, 0.38, 0.17);
          if (o.tipo === "Biblioteca")
            for (let n = 0; n < 15; n++)
              forma(
                g,
                cubo,
                n % 2 ? 0x9c3733 : 0x224689,
                -0.87 + 0.122 * n,
                1,
                -0.88,
                0.1,
                0.55,
                0.23,
              );
          if (o.tipo === "Mercado")
            forma(g, cubo, 0xebba52, 0, 2.09, 1.66, 2.7, 0.09, 1.1);
          if (o.tipo === "Posto")
            forma(g, pau, 0x343539, 0.8, 3.9, 0, 0.06, 2, 0.06);
          g.add(teto);
          return;
        }
        if (o.tipo === "Bancada" || o.tipo === "Cerca" || o.tipo === "Portão") {
          for (const l of [-1, 1])
            forma(
              g,
              cubo,
              0x935532,
              l,
              1,
              0,
              0.16,
              o.tipo === "Bancada" ? 1 : 2,
              0.16,
            );
          forma(
            g,
            cubo,
            0xa67347,
            0,
            o.tipo === "Portão" ? 2 : 1.23,
            0,
            2.4,
            0.24,
            o.tipo === "Bancada" ? 1 : 0.22,
          );
          return;
        }
        for (let j = 0; j < o.total; j++) {
          const h = o.tipo === "Torre" ? j + 1 : (j + 1) * 0.59;
          if (["Ponte", "Píer"].includes(o.tipo))
            forma(g, cubo, 0x935532, 1, 0.35, j - 1, 0.1, 0.6, 1);
          else if (j === o.total - 1 && o.tipo !== "Muralha")
            forma(
              g,
              cone,
              0xb45232,
              0,
              h + 0.4,
              0,
              2.15,
              1.35,
              2.15,
            ).rotation.y = Math.PI / 4;
          else
            forma(
              g,
              cubo,
              j % 2 ? 0xb77d4f : 0xc69359,
              0,
              h,
              0,
              2.4,
              o.tipo === "Torre" ? 1 : 0.56,
              o.tipo === "Muralha" ? 0.44 : 2.4,
            );
        }
      });
      grupo.children.forEach(
        (c, j) => (c.visible = j <= o.etapa || o.etapa === o.total),
      );
      if (o.rumo !== undefined) grupo.rotation.y = o.rumo;
      grupo.rotation.z = o.etapa === o.total && !o.vida ? 0.8 : 0;
    });
    for (const p of [...w.jogadores, ...w.bots]) {
      if (!p.vida || Math.hypot(p.x - w.eu.x, p.z - w.eu.z) > 32) continue;
      if (p.navegando)
        objeto("canoa" + p.id, p, (g) => {
          navio(g);
          g.scale.set(0.6, 0.4, 0.85);
        });
      objeto("p" + p.id, p, (g) =>
        g.add(
          personagem(
            p.visual || {
              ...padrao,
              camisa: p.hostil ? "explorador" : "linho",
              cabelo: "militar",
            },
          ),
        ),
      );
    }
    objetos.forEach((g, key) => {
      if (!g.visible && key.startsWith("r")) {
        scene.remove(g);
        g.traverse((m) => {
          if (m instanceof T.InstancedMesh) m.dispose();
        });
        objetos.delete(key);
      }
    });
  }
  sincronizar(w);
  const teclas = new Set<string>();
  let yaw = -0.225,
    pitch = 0,
    vel = 0,
    ultimo = performance.now(),
    envio = 0,
    batida = 0;
  function perto<Tipo extends Ponto>(
    lista: Tipo[],
    valido: (r: Tipo) => boolean,
  ) {
    let id = -1,
      d = 4;
    lista.forEach((r, i) => {
      const dx = r.x - cam.position.x,
        dz = r.z - cam.position.z,
        dist = Math.hypot(dx, dz);
      if (
        valido(r) &&
        dist < d &&
        -dx * Math.sin(yaw) - dz * Math.cos(yaw) > dist * 0.45
      ) {
        id = i;
        d = dist;
      }
    });
    return id;
  }
  function ponto() {
    return {
      x: cam.position.x - Math.sin(yaw) * 2.85,
      z: cam.position.z - Math.cos(yaw) * 2.85,
    };
  }
  function obra() {
    return perto(w.obras, (o) => !o.desmontada);
  }
  let audio: AudioContext | undefined;
  function coletar() {
    if (window.AudioContext) {
      audio ??= new AudioContext();
      if (audio.state === "suspended") void audio.resume();
      const impacto = audio.createBufferSource(),
        ganho = audio.createGain(),
        filtro = audio.createBiquadFilter();
      const buffer = audio.createBuffer(
        1,
        Math.ceil(audio.sampleRate * 0.14),
        audio.sampleRate,
      );
      const amostras = buffer.getChannelData(0);
      for (let i = 0; i < amostras.length; i++)
        amostras[i] =
          (Math.random() * 2 - 1) * Math.exp((-i / amostras.length) * 7);
      impacto.buffer = buffer;
      filtro.frequency.value = w.eu.equipado === "picareta" ? 4000 : 750;
      ganho.gain.value = 0.23;
      impacto.connect(filtro).connect(ganho).connect(audio.destination);
      impacto.start();
    }
    batida = performance.now();
    agir("coletar", { indice: perto(w.recursos, (r) => !r.volta) });
  }
  function key(e: KeyboardEvent) {
    if (el.parentElement?.querySelector("canvas[data-full=true]")) return;
    if (
      document.pointerLockElement !== canvas &&
      document.activeElement !== canvas
    )
      return;
    teclas.add(e.code);
    if (e.repeat) return;
    if (e.code === "KeyE") coletar();
    if (e.code === "KeyF") agir("construir", { indice: obra() });
    if (e.code === "Space") {
      e.preventDefault();
      if (vel === 0) vel = 5;
    }
  }
  const up = (e: KeyboardEvent) => teclas.delete(e.code);
  const mouse = (e: MouseEvent) => {
    if (document.pointerLockElement === canvas) {
      yaw -= e.movementX * 0.0025;
      pitch = T.MathUtils.clamp(pitch - e.movementY * 0.0025, -1.35, 1.35);
    }
  };
  function limpar() {
    teclas.clear();
  }
  let toque: { x: number; y: number } | null = null;
  canvas.onpointerdown = (e) => {
    if (e.pointerType === "touch") {
      toque = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onpointermove = (e) => {
    if (e.pointerType !== "touch" || !toque) return;
    yaw -= (e.clientX - toque.x) * 0.006;
    pitch = T.MathUtils.clamp(
      pitch - (e.clientY - toque.y) * 0.006,
      -1.35,
      1.35,
    );
    toque = { x: e.clientX, y: e.clientY };
  };
  canvas.onpointerup = () => {
    toque = null;
  };
  canvas.onclick = (e) => {
    if ("pointerType" in e && e.pointerType === "touch") return;
    if (document.pointerLockElement === canvas) coletar();
    else {
      canvas.focus();
      canvas.requestPointerLock?.()?.catch(() => {});
    }
  };
  document.addEventListener("keydown", key);
  document.addEventListener("keyup", up);
  document.addEventListener("mousemove", mouse);
  document.addEventListener("pointerlockchange", limpar);
  window.addEventListener("blur", limpar);
  const resize = new ResizeObserver(() => {
    if (!el.clientHeight || !el.clientWidth) return;
    cam.aspect = el.clientWidth / el.clientHeight;
    cam.updateProjectionMatrix();
    renderer.setSize(el.clientWidth, el.clientHeight);
  });
  resize.observe(el);
  function corrigir(p: Ponto) {
    cam.position.x = p.x;
    cam.position.z = p.z;
  }
  function movimento(p: Ponto & { id: number }) {
    objetos
      .get("p" + p.id)
      ?.position.set(p.x, Math.max(-0.25, solo(p.x, p.z)), p.z);
  }
  socket.on("corrigir", corrigir);
  socket.on("movimento", movimento);
  socket.on("estado", sincronizar);
  function perfil(q: number) {
    nivel = q;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [0.72, 1.1, 1.5][q],
        Math.sqrt(2350000 / Math.max(1, el.clientWidth * el.clientHeight)),
      ),
    );
    renderer.shadowMap.enabled = q > 0;
    cam.far = [105, 165, 225][q];
    cam.updateProjectionMatrix();
    scene.traverse((m) => {
      if (m instanceof T.Mesh) m.material.needsUpdate = true;
    });
  }
  perfil(nivel);
  scene.add(sol.target);
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.04;
  const inicio = performance.now();
  renderer.setAnimationLoop((now) => {
    if (
      now - ultimo < 15 ||
      document.hidden ||
      renderer.getContext().isContextLost()
    )
      return;
    if (el.parentElement?.querySelector("canvas[data-full=true]")) {
      teclas.clear();
      ultimo = now;
      frames = 0;
      amostra = now;
      return;
    }
    frames++;
    if (now - amostra > 3000) {
      const fps = (frames * 1000) / (now - amostra);
      if (auto && fps < 24 && nivel) perfil(nivel - 1);
      else if (auto && fps > 49 && nivel < 2) perfil(nivel + 1);
      canvas.dataset.fps = fps.toFixed(1);
      frames = 0;
      amostra = now;
    }
    sol.position.set(cam.position.x + 15, 26, cam.position.z - 13);
    sol.target.position.copy(cam.position);
    const dt = Math.min(0.12, (now - ultimo) / 1000);
    ultimo = now;
    const anda = (k: string) => Number(teclas.has(k));
    yaw += (anda("ArrowLeft") - anda("ArrowRight")) * dt * 2;
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    const delta = new T.Vector3(
      anda("KeyD") - anda("KeyA"),
      0,
      anda("KeyS") - anda("KeyW"),
    )
      .normalize()
      .multiplyScalar(dt * (anda("ShiftLeft") ? 6 : 3.6))
      .applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    const barco = w.obras[w.eu.barco - 1];
    if (!w.fim && !barco)
      cam.position.addScaledVector(
        delta,
        w.eu.vitais.resistencia < 5 ? 0.52 : 1,
      );
    if (barco && barco.piloto === w.eu.id && !barco.ancora)
      cam.position.addScaledVector(
        delta,
        (
          { Jangada: 2.7, Barco: 4.5, Veleiro: 6.5, Canoa: 5.5 } as Record<
            string,
            number
          >
        )[barco.tipo] / (anda("ShiftLeft") ? 6 : 3.6),
      );
    if (barco) {
      const g = objetos.get("o" + (w.eu.barco - 1));
      if (g) {
        g.position.set(
          cam.position.x,
          0.1 * Math.sin(now / 520),
          cam.position.z,
        );
        if (delta.lengthSq()) g.rotation.y = Math.atan2(delta.x, delta.z);
      }
    }
    arca.position.y = -1.95 + Math.max(0, 1 - (now - inicio) / 3000) * 0.36;
    peixes.forEach((g) => {
      g.rotation.y = now * 0.0005;
      g.position.y = 0.06 * Math.sin(now * 0.005) + w.agua;
    });
    objetos.forEach((g, id) => {
      if (id.startsWith("p")) {
        const pos = g.userData.ultima as T.Vector3 | undefined;
        const andou = pos && pos.distanceTo(g.position) > 0.001;
        if (andou) g.userData.ate = now + 190;
        g.userData.ultima = g.position.clone();
        g.children[0]?.userData.andar?.(
          g.userData.ate > now ? Math.sin(now * 0.012) * 0.4 : 0,
        );
      }
      if (g.userData.andando)
        g.children.forEach((c) => {
          if (c.userData.lado)
            c.rotation.x = c.userData.lado * Math.sin(now * 0.006) * 0.27;
        });
    });
    const chao = solo(cam.position.x, cam.position.z);
    const torre = w.obras.find(
      (o) =>
        o.vida &&
        o.tipo === "Torre" &&
        Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < 1.5,
    );
    const altura = torre
      ? chao + 4.25
      : barco?.vida
        ? mar.position.y + 0.51
        : Math.max(-0.89 + w.agua, chao);
    vel -= dt * 12;
    cam.position.y = Math.max(1.7 + altura, cam.position.y + vel * dt);
    if (cam.position.y <= 1.7 + altura) vel = 0;
    if (now - envio > 120 && socket.connected && !w.fim) {
      socket.volatile.emit("posicao", { x: cam.position.x, z: cam.position.z });
      envio = now;
    }
    machado.scale.setScalar(Math.min(1, 0.53 + cam.aspect * 0.41));
    machado.position.x = Math.min(0.285, 0.198 * cam.aspect);
    vara.position.x = Math.min(0.32, 0.26 * cam.aspect);
    vara.visible = !terceira && !!w.eu.pesca && w.eu.pesca + 5500 > w.agora;
    vara.rotation.x = 0.05 * Math.sin(now * 0.006);
    machado.rotation.x = -Math.max(0, 1 - (now - batida) / 300);
    chuva.visible = ["Chuva", "Tempestade"].includes(w.clima);
    if (scene.fog instanceof T.Fog) {
      scene.fog.near = w.clima === "Neblina" ? 3 : 30;
      scene.fog.far =
        w.clima === "Neblina" ? 32 : w.clima === "Tempestade" ? 68 : 149;
    }
    chuva.position.set(cam.position.x, 5 - ((now / 110) % 5), cam.position.z);
    nuvens.position.set(cam.position.x, 0, cam.position.z);
    nuvens.rotation.y = now * 0.000016;
    const dia =
      (0.76 + 0.32 * Math.cos((Date.now() * (w.velocidade || 1)) / 47000)) *
      (chuva.visible ? 0.65 : 1);
    sol.intensity = dia * 2.35;
    luz.intensity = 0.68 + dia * 1.66;
    ceu.setRGB(0.25 * dia, 0.64 * dia, 0.87 * dia);
    scene.fog?.color.copy(ceu);
    ambiente.atualizar(now, cam.position, dia, nivel);
    mar.position.y =
      -0.35 +
      Math.min(0.24, w.agua || 0) +
      0.032 * Math.sin(now / 1200) +
      0.04 * Math.sin(now / 22000);
    w.obras.forEach((o, i) => {
      const casco = objetos.get("o" + i);
      if (casco && ["Canoa", "Barco", "Jangada", "Veleiro"].includes(o.tipo)) {
        casco.position.y =
          mar.position.y + 0.036 + 0.016 * Math.sin(now / 570 + i);
        if (o.vida) casco.rotation.z = 0.028 * Math.sin(now / 730 + i);
      }
    });
    for (const [id, g] of objetos)
      if (id.startsWith("r"))
        g.visible =
          !w.recursos[Number(id.slice(1))].volta &&
          g.position.distanceTo(cam.position) < [25, 36, 48][nivel];
    const eu = objetos.get("p" + w.eu.id);
    if (eu) {
      eu.visible = terceira && w.eu.vida > 0;
      eu.position.copy(cam.position);
      eu.position.y -= 1.7;
      eu.rotation.y = yaw + Math.PI;
    }
    machado.visible =
      !terceira && w.eu.equipado !== "mãos" && !barco && !vara.visible;
    if (terceira) {
      externa.aspect = cam.aspect;
      externa.updateProjectionMatrix();
      externa.position
        .copy(cam.position)
        .addScaledVector(cam.getWorldDirection(direcao), -3.3);
      externa.position.y = Math.max(1.1, externa.position.y + 0.68);
      externa.lookAt(cam.position);
    }
    renderer.render(scene, terceira ? externa : cam);
  });
  return {
    animal: () => perto(w.fauna, (a) => !(a.volta && a.volta > w.agora)),
    obra,
    ponto,
    coletar,
    camera() {
      terceira = !terceira;
    },
    pular() {
      if (vel === 0) vel = 5;
    },
    tecla(codigo: string, ligada: boolean) {
      if (ligada) teclas.add(codigo);
      else teclas.delete(codigo);
    },
    posicao: () => ({ x: cam.position.x, z: cam.position.z, yaw }),
    qualidade(q: number) {
      auto = q < 0;
      perfil(auto ? 1 : q);
    },
    fechar() {
      void audio?.close();
      renderer.setAnimationLoop(null);
      resize.disconnect();
      socket.off("corrigir", corrigir);
      socket.off("movimento", movimento);
      socket.off("estado", sincronizar);
      document.removeEventListener("keydown", key);
      document.removeEventListener("keyup", up);
      document.removeEventListener("mousemove", mouse);
      document.removeEventListener("pointerlockchange", limpar);
      window.removeEventListener("blur", limpar);
      scene.traverse((m) => {
        if (m instanceof T.InstancedMesh) m.dispose();
        if (m instanceof T.Mesh) m.geometry.dispose();
      });
      objetos.forEach((g) => liberar(g));
      mats.forEach((m) => m.dispose());
      gotas.dispose();
      chuva.material.dispose();
      ambiente.fechar();
      metal.dispose();
      sol.shadow.dispose();
      aviso.remove();
      madeira.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
