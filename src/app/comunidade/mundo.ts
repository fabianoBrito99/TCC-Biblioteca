import {
  modular,
  terrenoProprio,
  painel as emPe,
  restricao,
  encaixar,
  ocupado,
  basePeca,
} from "../../lib/oficina";
import { transitavel, inclinacao } from "../../lib/relevo";
import { penedos } from "../../lib/fisica";
import type { Pintura } from "./arte";
import { agruparRecursos, contatos } from "./lotes";
import { animal } from "./fauna";
import { passagem } from "../../lib/fisica";
import { loja, caravansarai } from "./cabana";
import { raioAnimal, selecionarRecurso } from "../../lib/expedicao";
import { cabana, modulo, decorar } from "./cabana";
import { sons } from "./sons";
import {
  terreno,
  regiao,
  nivelAgua,
  nadavel,
  cascoLivre,
  encosta,
} from "../../lib/relevo";
import { local } from "./toque";
import type { renderizadorEconomico } from "./leve";
import { paisagem, solo, penha } from "./bioma";
import { gpu } from "./gpu";
import {
  cores,
  materiaisFaciais,
  personagem,
  padrao,
  liberar,
  Visual,
} from "./avatar";
import * as T from "three";
import type { Socket } from "socket.io-client";
export type Ponto = { x: number; z: number };
type Pessoa = Ponto & {
  visual?: Visual;
  id: number | string;
  nome: string;
  vida: number;
  nota?: number;
  placar?: number;
  profissao?: string;
  senhor?: number;
  barco?: number;
  tenda?: number;
  energia?: number;
  pausa?: boolean;
  base?: number;
  nivel?: number;
  hostil?: boolean;
  nadando?: boolean;
  navegando?: boolean;
  acao?: string;
  papel?: string;
  avanco: number;
  pontos: number;
  dominios?: number;
  vitorias: number;
};
export type Mundo = {
  agora: number;
  noite: boolean;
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
    den: number;
    maxKg: number;
    reforcos?: number;
    batalhas?: number;
    depositos?: Record<number, Record<string, number>>;
    maxTerras: number;
    vistos: Record<number, boolean>;
    vendas?: number;
    produzido?: number;
    diario: { hora: number; msg: string }[];
    licencas: Record<number, { saldo: number; ate: number }>;
    destino?: Ponto;
    sabedoria?: number;
    heroi: string;
    sono?: { ate: number; casa: number };
    retorno?: number;
    escudo: number;
    mochila: Record<string, number>;
    durabilidade: number;
    equipado: string;
    ferramentas: Record<string, number>;
    acoes: number;
    ilimitado?: boolean;
    nadando?: boolean;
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
  recursos: (Ponto & {
    tipo: string;
    bem?: string;
    golpes: number;
    face?: number;
    volta?: number;
  })[];
  obras: (Ponto & {
    aberto?: boolean;
    pintura?: Pintura;
    teste?: boolean;
    prateleiras?: number;
    fundacao?: boolean;
    dono: number;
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
  regras: {
    objetivo: string;
    captura: number;
    protecao: number;
    madeiraMarco: number;
    pedraMarco: number;
    teto: number;
    inicioAtaque: number;
    fimAtaque: number;
    cargaPct: number;
  };
  ofertas: (Ponto & {
    id: number;
    item: string;
    tenda?: number;
    vendedor: number;
    aberta: boolean;
    preco: number;
    qtd: number;
    ilha: number;
    troca?: string;
    ate: number;
    entrega: boolean;
  })[];
  remessas: (Ponto & {
    id: number;
    dono: number;
    item: string;
    n: number;
    frete: boolean;
    destino: Ponto;
  })[];
  perigo?: Ponto & { trilha?: Ponto[]; tipo: string; ate: number; id: number };
  escombros?: Ponto & { ate: number };
  santuario?: Ponto;
  resultadoTeste?: string;
  suprimentos?: (Ponto & {
    item: string;
    carta: string;
    volta: number;
    ilha: number;
  })[];
  bandeiras?: (Ponto & {
    reforco?: boolean;
    nome: string;
    id: number;
    ilha: number;
    estado: string;
    politica: string;
    taxa: number;
    invasao?: { id: number; ate: number };
    protecao?: number;
    recuperacao?: number;
    equipe?: number;
    raio: number;
    valor?: number;
    melhorias?: number;
    venda?: { preco: number; id: number };
    dono: number | null;
    protegida?: boolean;
    tomada?: {
      rival?: number;
      pausada?: boolean;
      id: number;
      inicio: number;
      ate: number;
    };
  })[];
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
export function cena(
  el: HTMLElement,
  w: Mundo,
  socket: Socket,
  agir: Comando,
  recuperar?: () => void,
  alternativo?: typeof renderizadorEconomico,
  qualidade = -1,
  vistaInicial?: { yaw: number; pitch: number; terceira: boolean },
) {
  const economico = !!alternativo;
  const leve =
    economico ||
    matchMedia("(pointer: coarse)").matches ||
    navigator.maxTouchPoints > 1;
  let nivel = economico
      ? 0
      : qualidade >= 0
        ? qualidade
        : leve || el.clientWidth < 700
          ? 0
          : 1,
    auto = qualidade < 0,
    frames = 0,
    amostra = performance.now();
  const renderer = alternativo ? alternativo() : gpu();
  let fechado = false;
  if ("shadowMap" in renderer) renderer.shadowMap.type = T.PCFSoftShadowMap;
  if ("debug" in renderer)
    renderer.debug.onShaderError = (gl, program) => {
      aviso.innerText = "Erro gráfico. " + gl.getProgramInfoLog(program);
      window.clearTimeout(reinicio);
      reinicio = window.setTimeout(() => {
        if (!fechado) recuperar?.();
      }, 100);
    };
  const canvas = renderer.domElement;
  let reinicio: number | undefined;
  canvas.tabIndex = 0;
  canvas.dataset.modo = economico ? "economico" : leve ? "compacto" : "normal";
  canvas.dataset.api ??= "webgl2";
  const aviso = document.createElement("strong");
  aviso.setAttribute("role", "alert");
  el.appendChild(aviso);
  canvas.addEventListener("webglcontextlost", (e) => {
    if (fechado) return;
    e.preventDefault();
    window.clearTimeout(reinicio);
    reinicio = window.setTimeout(() => {
      if (canvas.isConnected && renderer.getContext().isContextLost())
        recuperar?.();
    }, 2400);
    aviso.innerText =
      "Renderização interrompida. Aguardando a recuperação da GPU…";
  });
  canvas.addEventListener("webglcontextrestored", () => {
    window.clearTimeout(reinicio);
    aviso.innerText = "";
    if (economico && !fechado) recuperar?.();
  });
  el.appendChild(canvas);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(70, 1, 0.05, 240);
  scene.add(cam);
  const externa = cam.clone(),
    direcao = new T.Vector3();
  let terceira = vistaInicial?.terceira ?? true;
  cam.position.set(w.eu.x, 1.7, w.eu.z);
  const ceu = new T.Color(0xb3d4db);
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
    mineral = penha(true),
    rocha = new T.SphereGeometry(1, leve ? 9 : 14, leve ? 7 : 10),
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
  const pele = document.createElement("canvas");
  pele.width = 512;
  pele.height = 256;
  const pincel = pele.getContext("2d")!;
  const degradado = pincel.createLinearGradient(0, 0, 0, 256);
  degradado.addColorStop(0, "#754321");
  degradado.addColorStop(0.55, "#cf8a3e");
  degradado.addColorStop(0.86, "#f2deb1");
  pincel.fillStyle = degradado;
  pincel.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 78; i++) {
    const a = (i % 13) * 39 + 18 + 10 * Math.sin(i * 91),
      b = 19 + Math.floor(i / 13) * 42 + 10 * Math.sin(i * 23);
    for (let j = 0; j < 6; j++) {
      pincel.fillStyle = "#251e17";
      pincel.beginPath();
      pincel.ellipse(
        a + (9 + 3 * Math.sin(i + j)) * Math.cos(j * 1.1 + i),
        b + (10 + 2 * Math.cos(i)) * Math.sin(j * 1.1 + i),
        3.5,
        3 + ((j + i) % 4),
        j,
        0,
        Math.PI * 2,
      );
      pincel.fill();
    }
  }
  const fibras = document.createElement("canvas");
  fibras.width = fibras.height = 256;
  const fios = fibras.getContext("2d")!;
  fios.fillStyle = "#eeeae6";
  fios.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 18500; i++) {
    const x = 256 * (0.5 + ((Math.sin(i * 347) * 813) % 1) / 2),
      y = 256 * (0.5 + ((Math.sin(i * 223) * 721) % 1) / 2);
    const a = 2.7 + 0.68 * Math.sin(y * 0.072 + x * 0.039) + 0.32 * Math.sin(i);
    fios.strokeStyle = i % 3 ? "#ffffff89" : "#382c2240";
    fios.beginPath();
    fios.moveTo(x, y);
    fios.lineTo(x + 6 * Math.cos(a), y + 6 * Math.sin(a));
    fios.stroke();
  }
  const pelagem = new T.CanvasTexture(fibras);
  pelagem.wrapS = pelagem.wrapT = T.RepeatWrapping;
  pincel.globalCompositeOperation = "multiply";
  pincel.drawImage(fibras, 0, 0);
  pincel.drawImage(fibras, 256, 0);
  const manchas = new T.CanvasTexture(pele);
  manchas.colorSpace = T.SRGBColorSpace;
  const faces = materiaisFaciais();
  const madeira = new T.TextureLoader().load("/terra/madeira.jpg");
  madeira.colorSpace = T.SRGBColorSpace;
  for (const cor of [0xa67347, 0x814427, 0x935532])
    mats.set(
      cor,
      new T.MeshStandardMaterial({ map: madeira, color: 0xeac7a0 }),
    );
  const ambiente = paisagem(scene, w, leve || nivel === 0, economico);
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
  const nadadeira = new T.BufferGeometry();
  nadadeira.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, 0, -0.13, 0.085, 0, -0.09, 0, 0, 0, 0, 0, -0.09, 0, 0, -0.13,
        -0.085, 0,
      ],
      3,
    ),
  );
  nadadeira.computeVertexNormals();
  mats.set(
    0x805334,
    new T.MeshStandardMaterial({ color: 0x805334, side: T.DoubleSide }),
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
      const peixe = new T.Group();
      cardume.add(peixe);
      forma(
        peixe,
        rocha,
        n % 2 ? 0x436965 : 0x877447,
        0,
        0,
        0,
        0.205,
        0.071,
        0.047,
      );
      forma(peixe, rocha, 0xbfc3a5, 0.015, -0.025, 0, 0.17, 0.049, 0.043);
      forma(peixe, nadadeira, 0x805334, -0.156, 0, 0, 1, 1, 1);
      forma(
        peixe,
        nadadeira,
        0x805334,
        0.046,
        0.05,
        0,
        0.86,
        0.63,
        1,
      ).rotation.z = -0.28;
      for (const l of [-1, 1]) {
        forma(
          peixe,
          rocha,
          0x161910,
          0.139,
          0.015,
          l * 0.034,
          0.012,
          0.012,
          0.008,
        );
        forma(
          peixe,
          nadadeira,
          0x805334,
          0.058,
          -0.01,
          l * 0.039,
          0.51,
          0.25,
          1,
        ).rotation.y = l * 0.55;
      }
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
      const remo = new T.Group();
      remo.userData.remo = l;
      remo.userData.largura = largura;
      g.add(remo);
      forma(remo, pau, 0x935532, 0, 0.785, 0, 0.028, 1.95, 0.028);
      forma(remo, pau, 0x553522, 0, 0, 0, 0.033, 0.25, 0.033);
      forma(remo, rocha, 0x814427, 0, 1.71, 0, 0.052, 0.281, 0.111);
      remo.position.set(0.16 * l, 0.725, 0.395);
      remo.rotation.z = -l * 2.08;
    }
    for (const s of [-0.48, 0, 0.48])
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
  scene.add(caravansarai(madeira, ambiente.pedra, cubo));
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
  forma(machado, pau, 0x814427, 0, 0, 0, 0.023, 0.51, 0.023);
  const metal = new T.MeshStandardMaterial({
    color: 0x697480,
    bumpMap: madeira,
    bumpScale: 0.002,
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
  const fio = forjar([
    [-0.146, 0.074],
    [-0.155, 0.012],
    [-0.139, -0.078],
    [-0.125, -0.069],
    [-0.14, 0.01],
    [-0.132, 0.069],
  ]);
  fio.material = new T.MeshStandardMaterial({
    color: 0xe2e7ed,
    metalness: 0.32,
    roughness: 0.23,
  });
  fio.scale.z = 1.12;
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
  forma(vara, pau, 0x975635, 0, 0.206, -0.64, 0.012, 1.62, 0.012).rotation.x =
    -1.26;
  forma(vara, pau, 0xfdfbea, 0, -0.75, -1.41, 0.002, 2.4, 0.002);
  forma(vara, pau, 0x573923, 0, 0, 0, 0.024, 0.312, 0.024).rotation.x = -1.26;
  for (const d of [-0.12, -0.078, 0.11, 0.148, 0.41, 0.75, 1.07, 1.42])
    forma(
      vara,
      pau,
      0xceb676,
      0,
      d * 0.306,
      -d * 0.952,
      d > 0.17 ? 0.015 : 0.026,
      0.016,
      d > 0.17 ? 0.015 : 0.026,
    ).rotation.x = -1.26;
  forma(vara, pau, 0x3a3129, 0, -0.013, -0.19, 0.053, 0.048, 0.053).rotation.z =
    Math.PI / 2;
  forma(vara, pau, 0xc6ac70, 0, -0.013, -0.19, 0.042, 0.061, 0.042).rotation.z =
    Math.PI / 2;
  const previa = new T.Mesh(
    new T.PlaneGeometry(2.6, 2.6),
    new T.MeshBasicMaterial({
      color: 0x50e6b0,
      transparent: true,
      opacity: 0.48,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  scene.add(previa);
  previa.visible = false;
  let projeto = "",
    rumoProjeto = 0;
  const objetos = new Map<string, T.Group>();
  const agrupar = leve ? agruparRecursos(scene) : undefined;
  const sombras = contatos(scene);
  const alertaRisco = new T.Mesh(
    new T.RingGeometry(2.86, 3, 60),
    new T.MeshBasicMaterial({
      color: 0xff482d,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.9,
    }),
  );
  alertaRisco.rotation.x = -Math.PI / 2;
  scene.add(alertaRisco);
  const pedras = new T.Group();
  scene.add(pedras);
  for (let i = 0; i < 12; i++) {
    const m = forma(
      pedras,
      new T.DodecahedronGeometry(1),
      0x635750,
      Math.cos(i * 2.4) * Math.sqrt(i) * 0.64,
      0,
      Math.sin(i * 2.4) * Math.sqrt(i) * 0.64,
      0.63,
      0.45,
      0.48,
    );
    m.userData.destino = m.position.clone();
    m.scale.multiplyScalar(0.55 + 0.48 * (0.5 + 0.5 * Math.cos(9 * i)));
    m.rotation.set(i, i * 0.6, 0.8);
  }
  let risco = 0;
  if (w.santuario) {
    const g = new T.Group();
    scene.add(g);
    const { x, z } = w.santuario;
    g.position.set(x, solo(x, z), z);
    for (const l of [-1, 1]) {
      forma(g, pau, 0xa29278, l * 1.66, 1.9, 0, 0.5, 4, 0.5);
      forma(g, cubo, 0x847561, l * 1.66, 3.93, 0, 1, 0.55, 0.88);
    }
    forma(g, cubo, 0x736957, 0, 4.38, 0, 4.6, 0.55, 1);
    forma(g, cubo, 0x7b4e22, 0, 0.42, 0, 1.22, 0.74, 0.85);
    for (const i of [-1, 1])
      forma(g, cubo, 0xe5b453, 0.4 * i, 0.44, 0, 0.085, 0.78, 0.89);
  }
  const mao = new T.Group();
  cam.add(mao);
  const tom = cores[w.eu.visual?.pele || "Mel"] || cores.Mel;
  const unha = new T.Color(tom).lerp(new T.Color(0xffc9b4), 0.25).getHex();
  forma(mao, rocha, tom, 0.035, -0.016, 0.005, 0.033, 0.057, 0.045).rotation.x =
    -0.16;
  forma(
    mao,
    rocha,
    tom,
    0.064,
    -0.087,
    0.063,
    0.041,
    0.109,
    0.043,
  ).rotation.set(-0.79, 0, 0.36);
  forma(
    mao,
    pau,
    0x663722,
    0.085,
    -0.133,
    0.11,
    0.052,
    0.083,
    0.052,
  ).rotation.set(-0.79, 0, 0.36);
  forma(
    mao,
    pau,
    0xa16a3b,
    0.074,
    -0.108,
    0.085,
    0.048,
    0.009,
    0.048,
  ).rotation.set(-0.79, 0, 0.36);
  // Falanges arredondadas ao redor do cabo, com o polegar em oposição.
  function dedo(pontos: number[][], raio: number) {
    const curva = new T.CatmullRomCurve3(
      pontos.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    forma(
      mao,
      new T.TubeGeometry(curva, 16, raio, 9, false),
      tom,
      0,
      0,
      0,
      1,
      1,
      1,
    );
    const fim = curva.getPoint(1);
    forma(mao, rocha, tom, fim.x, fim.y, fim.z, raio, raio, raio);
    forma(
      mao,
      rocha,
      unha,
      fim.x - raio * 0.89,
      fim.y,
      fim.z,
      0.0019,
      raio * 0.62,
      raio * 0.75,
    );
  }
  for (let k = 0; k < 4; k++) {
    const y = 0.022 - k * 0.023,
      r = 0.0116 - k * 0.00065;
    dedo(
      [
        [0.044, y - 0.006, 0.006],
        [0.021, y, 0.03],
        [-0.012, y + 0.003, 0.033],
        [-0.031, y, 0.014],
        [-0.031, y - 0.003, -0.009 + k * 0.004],
      ],
      r,
    );
  }
  dedo(
    [
      [0.046, -0.016, -0.022],
      [0.023, 0.012, -0.035],
      [-0.008, 0.033, -0.029],
      [-0.029, 0.037, -0.004],
    ],
    0.014,
  );
  const naMao = machado.clone(),
    cana = vara.clone();
  naMao.scale.setScalar(1.42);
  naMao.position.set(0, 0, 0);
  cana.position.set(0, 0, 0);
  // O cabo atravessa o centro da palma em ambas as ferramentas.
  const mochila = new T.Group();
  forma(mochila, cubo, 0x61422b, 0, 1.298, -0.188, 0.315, 0.39, 0.145);
  forma(mochila, rocha, 0x845634, 0, 1.407, -0.256, 0.17, 0.104, 0.034);
  forma(mochila, cubo, 0x935f36, 0, 1.206, -0.276, 0.258, 0.127, 0.06);
  for (const l of [-1, 1]) {
    forma(
      mochila,
      cubo,
      0x472d1d,
      l * 0.089,
      1.291,
      -0.309,
      0.028,
      0.344,
      0.018,
    );
    forma(
      mochila,
      cubo,
      0xe0b264,
      l * 0.089,
      1.335,
      -0.321,
      0.038,
      0.035,
      0.011,
    );
    forma(
      mochila,
      cubo,
      0x623b22,
      l * 0.124,
      1.488,
      -0.048,
      0.043,
      0.042,
      0.269,
    ).rotation.x = 0.13;
    forma(
      mochila,
      cubo,
      0x623b22,
      l * 0.124,
      1.351,
      0.102,
      0.041,
      0.286,
      0.027,
    ).rotation.x = -0.11;
  }
  const orientacao = new T.Quaternion(),
    eixosVara = new T.Euler();
  const suporte = new T.Group();
  suporte.add(naMao, cana);
  const costas = machado.clone();
  costas.children[machado.children.indexOf(pico)].visible = false;
  costas.scale.setScalar(1.38);
  costas.position.set(0.04, 1.26, -0.18);
  costas.rotation.set(0.05, 0, -0.63);
  const som = sons(el);
  const lascas = new T.InstancedMesh(
    cubo,
    new T.MeshStandardMaterial({ color: 0xe9b777 }),
    16,
  );
  lascas.frustumCulled = false;
  lascas.visible = false;
  scene.add(lascas);
  const pedaco = new T.Object3D();
  let impacto = -5000,
    face = 0;
  function objeto(key: string, p: Ponto, criar: (g: T.Group) => void) {
    let g = objetos.get(key);
    const visual = key.startsWith("o")
      ? (p as Mundo["obras"][number]).tipo +
        ":" +
        ((p as Mundo["obras"][number]).prateleiras || 0) +
        ":" +
        ((p as Mundo["obras"][number]).rumo || 0) *
          (modular((p as Mundo["obras"][number]).tipo) ? 1 : 0)
      : JSON.stringify((p as Pessoa).visual);
    if (g && g.userData.visual !== visual) {
      scene.remove(g);
      g.userData.simbolo?.dispose();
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
    const alvo = new T.Vector3(p.x, Math.max(-0.25, solo(p.x, p.z)), p.z);
    if (key.startsWith("animal") || key.startsWith("pb")) {
      if (!g.userData.alvo || alvo.distanceTo(g.position) > 6)
        g.position.copy(alvo);
      g.userData.alvo = alvo;
    } else g.position.copy(alvo);
    g.visible = true;
    return g;
  }
  let ultimaSync = performance.now();
  function sincronizar(estado: Mundo) {
    ultimaSync = performance.now();
    const anterior = w;
    w = estado;
    if (w.eu.retorno !== anterior.eu.retorno) {
      corrigir(w.eu);
      atualizarNado(false);
    }
    if (anterior !== w) {
      if (w.eu.vida < anterior.eu.vida || w.eu.retorno !== anterior.eu.retorno)
        som.dano(1);
      if (
        w.eu.mochila.tronco < anterior.eu.mochila.tronco &&
        w.eu.mochila.tábua > anterior.eu.mochila.tábua
      )
        som.serrar();
      for (const a of [...w.bots, ...w.jogadores]) {
        const old = [...anterior.jogadores, ...anterior.bots].find(
          (p) => p.id === a.id,
        );
        if (old && old.vida > a.vida && a.id !== w.eu.id)
          som.dano(
            Math.max(0, 1 - Math.hypot(a.x - w.eu.x, a.z - w.eu.z) / 10),
          );
      }
    }
    pico.visible = w.eu.equipado === "picareta";
    naMao.children[machado.children.indexOf(pico)].visible = pico.visible;
    for (const parte of [fio, lamina])
      naMao.children[machado.children.indexOf(parte)].visible = !pico.visible;
    lamina.visible = fio.visible = !pico.visible;
    objetos.forEach((g) => (g.visible = false));
    w.suprimentos?.forEach((a, i) => {
      if (
        a.volta > w.agora ||
        Math.hypot(w.eu.x - a.x, w.eu.z - a.z) > (leve ? 18 : 33)
      )
        return;
      objeto("bau" + i, a, (g) => {
        const dourado = a.carta === "Batalha" ? 0xc77a46 : 0xeaca82;
        forma(g, cubo, 0x784221, 0, 0.177, 0, 0.76, 0.38, 0.47);
        forma(g, cubo, 0x995b32, 0, 0.42, 0, 0.79, 0.129, 0.49);
        for (const l of [-1, 1]) {
          forma(g, cubo, 0x40372d, l * 0.269, 0.244, 0, 0.055, 0.5, 0.51);
          forma(g, cubo, dourado, 0, 0.34, l * 0.254, 0.115, 0.16, 0.035);
        }
        forma(g, cubo, dourado, 0, 0.505, 0, 0.19, 0.04, 0.072);
      });
    });
    w.bandeiras?.forEach((f, i) => {
      if (Math.hypot(w.eu.x - f.x, w.eu.z - f.z) > (leve ? 24 : 39)) return;
      const marco = objeto("dominio" + i, f, (g) => {
        forma(g, pau, 0x774528, 0, 1.64, 0, 0.055, 3.28, 0.055);
        forma(g, rocha, 0xe5b962, 0, 3.28, 0, 0.073, 0.09, 0.073);
        const pano = new T.Mesh(
          new T.PlaneGeometry(1.22, 0.73, 12, 3).translate(0.61, 0, 0),
          new T.MeshStandardMaterial({ side: T.DoubleSide }),
        );
        pano.position.y = 2.8;
        pano.castShadow = true;
        g.add(pano);
        g.userData.pano = pano;
      });
      const cor =
        f.tomada || f.invasao
          ? 0xff912f
          : f.dono === null
            ? f.estado === "NPC"
              ? 0xaf88ff
              : 0xffdc87
            : f.dono === w.eu.id
              ? 0x43deaf
              : 0xef5348;
      marco.userData.pano.material.color.setHex(cor);
      const pano = marco.userData.pano as T.Mesh<
        T.PlaneGeometry,
        T.MeshStandardMaterial
      >;
      const dono = w.jogadores.find((a) => a.id === f.dono);
      if (pano.userData.dono !== f.dono) {
        pano.userData.dono = f.dono;
        pano.material.map?.dispose();
        pano.material.map = null;
        if (dono) {
          const c = document.createElement("canvas");
          c.width = 512;
          c.height = 300;
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#ffefd1";
          ctx.fillRect(0, 0, 512, 300);
          ctx.strokeStyle = "#472a18";
          ctx.lineWidth = 6;
          ctx.strokeRect(15, 15, 482, 270);
          ctx.fillStyle = "#342112";
          ctx.textAlign = "center";
          ctx.font = "bold 104px Georgia";
          ctx.fillText("✦", 256, 143);
          ctx.font = "bold 64px Georgia";
          ctx.fillText(dono.nome, 256, 230, 444);
          pano.material.map = new T.CanvasTexture(c);
          pano.material.map.colorSpace = T.SRGBColorSpace;
        }
        pano.material.needsUpdate = true;
      }
    });
    for (const carga of w.remessas || []) {
      const g = objeto("frete" + carga.id, carga, (q) => {
        forma(q, cubo, 0x79411f, 0, 0.36, 0, 0.8, 0.62, 0.74);
        for (const s of [-1, 1])
          forma(q, cubo, 0xdbac6e, s * 0.24, 0.36, 0, 0.072, 0.66, 0.8);
        if (carga.frete) forma(q, rocha, 0x693b23, 0, 0.1, 0, 0.75, 0.26, 1.5);
      });
      g.rotation.y = Math.atan2(
        carga.destino.x - carga.x,
        carga.destino.z - carga.z,
      );
    }
    w.recursos.forEach((r, i) => {
      if (
        (r.volta && r.tipo !== "tronco") ||
        Math.hypot(r.x - w.eu.x, r.z - w.eu.z) > (leve ? 21 : 48)
      )
        return;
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
          const cor =
            (
              {
                pedra: 0xa3a095,
                minério: 0x6f8098,
                fibra: 0x448642,
                alimento: 0xd98435,
              } as Record<string, number>
            )[r.tipo] ??
            (
              {
                ferro: 0x805341,
                cristal: 0x72d0ea,
                ouro: 0xe9bc49,
                cobre: 0xab6447,
                granito: 0x746e70,
                obsidiana: 0x363246,
                prata: 0xcbd1dd,
                argila: 0xb96240,
                água: 0x4cbed8,
                ervas: 0x55923e,
                trigo: 0xd8ab54,
                vegetais: 0x739341,
                frutas: 0xcf5127,
              } as Record<string, number>
            )[r.tipo] ??
            0xb59461;
          if (
            [
              "alimento",
              "trigo",
              "vegetais",
              "frutas",
              "ervas",
              "cevada",
              "semente",
            ].includes(r.tipo)
          ) {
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
              r.tipo === "fibra"
                ? cone
                : [
                      "pedra",
                      "granito",
                      "obsidiana",
                      "minério",
                      "ferro",
                      "ouro",
                      "cristal",
                      "prata",
                      "cobre",
                      "argila",
                    ].includes(r.tipo)
                  ? mineral
                  : rocha,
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
      if (r.tipo === "tronco") {
        const copa = g.getObjectByName("copa")!;
        const antes = g.userData.golpes;
        g.rotation.y = r.face || 0;
        if (antes !== r.golpes) {
          // Só a cunha gira para a direção do golpe. Os galhos e as raízes mantêm o azimute.
          for (const parte of [...g.children, ...copa.children])
            if (parte instanceof T.InstancedMesh)
              parte.rotation.y = -g.rotation.y;
          g.userData.cortar(r.golpes);
          g.userData.golpes = r.golpes;
          if (antes !== undefined && r.golpes > antes) {
            impacto = performance.now();
            face = g.rotation.y;
            lascas.position.copy(g.position);
            lascas.position.y += 0.68;
            g.userData.tremor = impacto;
            if (r.golpes === 3) som.queda(g.position.distanceTo(cam.position));
          }
          g.userData.caiu =
            r.golpes === 3
              ? antes === undefined
                ? -5000
                : performance.now()
              : 0;
          copa.rotation.x = 0;
        }
        g.userData.recolhida = !!r.volta;
        copa.visible = !r.volta || performance.now() - g.userData.caiu < 1650;
      }
    });
    w.fauna.forEach((a, i) => {
      if (
        (a.volta || 0) > w.agora ||
        Math.hypot(a.x - w.eu.x, a.z - w.eu.z) > (leve ? 16 : 38)
      )
        return;
      const g = objeto("animal" + i, a, (g) =>
        animal(g, a.tipo, i, manchas, pelagem, leve),
      );
      if (!g.userData.iniciado) {
        g.rotation.y = i * 2.4 + 0.65;
        g.userData.iniciado = true;
      }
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
      if (
        o.desmontada ||
        (o.teste && !w.eu.ilimitado) ||
        (leve && Math.hypot(o.x - w.eu.x, o.z - w.eu.z) > 28)
      )
        return;
      const old = anterior.obras[i];
      const volume = Math.max(
        0,
        1 - Math.hypot(o.x - w.eu.x, o.z - w.eu.z) / 14,
      );
      if (
        anterior !== w &&
        (!old || o.etapa > old.etapa || o.vida > old.vida) &&
        volume
      )
        som.montar(volume, o.etapa === o.total);
      if (old && o.vida < old.vida && volume) som.romper(volume, !o.vida);
      const grupo = objeto("o" + i, o, (g) => {
        if (modular(o.tipo)) {
          g.userData.nivel = basePeca(o.tipo, o.x, o.z, o.rumo).y;
          modulo(g, o.tipo, o.total, madeira, ambiente.pedra, cubo);
          return;
        }
        if (o.tipo === "Loja") {
          loja(g, madeira, ambiente.pedra, cubo, o.prateleiras || 0);
          return;
        }
        if (o.tipo === "Tenda") {
          const base = g;
          for (let k = 0; k < 4; k++) base.add(new T.Group());
          const gT = base.children[0];
          forma(gT, cubo, 0x7c5133, 0, 0.05, 0, 2.5, 0.1, 1.48);
          const construirTenda = (g: T.Group) => {
            for (const l of [-1, 1]) {
              forma(g, pau, 0x663b23, l * 1.15, 1.28, 0, 0.066, 2.56, 0.066);
              forma(g, cubo, 0x81553b, l, 0.5, 0.62, 0.1, 1, 0.55);
            }
            forma(g, cubo, 0x995933, 0, 0.95, 0.62, 2.38, 0.12, 0.62);
            for (let j = -4; j <= 4; j++) {
              forma(
                g,
                cubo,
                j % 2 ? 0xb74c2b : 0xe7c493,
                j * 0.29,
                2.45,
                0.46,
                0.29,
                0.05,
                1.5,
              ).rotation.x = 0.21;
              forma(
                g,
                cubo,
                j % 2 ? 0xb74c2b : 0xe7c493,
                j * 0.29,
                2.19,
                1.18,
                0.29,
                0.24,
                0.04,
              );
            }
          };
          const partes = new T.Group();
          construirTenda(partes);
          [...partes.children].forEach((p, i) =>
            base.children[i < 4 ? 1 : i < 5 ? 2 : 3].add(p),
          );
          return;
        }
        if (o.tipo === "Carrinho" || o.tipo === "Baú") {
          const rodas = o.tipo === "Carrinho",
            h = rodas ? 0.48 : 0.08;
          const base = new T.Group(),
            lados = new T.Group(),
            tampa = new T.Group();
          g.add(base, lados, tampa);
          for (let i = -3; i <= 3; i++)
            forma(base, cubo, 0x845131, i * 0.15, h, 0, 0.148, 0.08, 0.86);
          for (const lado of [-1, 1]) {
            for (let j = 0; j < 3; j++) {
              forma(
                lados,
                cubo,
                j % 2 ? 0x704024 : 0x905937,
                lado * 0.5,
                h + 0.11 + j * 0.15,
                0,
                0.06,
                0.14,
                0.89,
              );
              forma(
                lados,
                cubo,
                0x935931,
                0,
                h + 0.11 + j * 0.15,
                lado * 0.42,
                1.04,
                0.14,
                0.06,
              );
            }
            if (rodas) {
              forma(
                base,
                new T.TorusGeometry(0.37, 0.054, 7, 22),
                0x36281d,
                lado * 0.61,
                0.39,
                0,
                1,
                1,
                1,
              ).rotation.y = Math.PI / 2;
              for (let j = 0; j < 5; j++)
                forma(
                  base,
                  cubo,
                  0x704325,
                  lado * 0.61,
                  0.39,
                  0,
                  0.05,
                  0.72,
                  0.04,
                ).rotation.x = j * 0.63;
              forma(
                tampa,
                cubo,
                0x8b5232,
                lado * 0.4,
                0.54,
                1.1,
                0.07,
                0.08,
                1.84,
              );
            } else
              forma(
                tampa,
                cubo,
                0x433b32,
                lado * 0.32,
                h + 0.28,
                0,
                0.075,
                0.64,
                0.99,
              );
          }
          if (!rodas)
            forma(tampa, cubo, 0x875835, 0, h + 0.53, 0, 1.09, 0.1, 0.96);
          return;
        }
        if (o.tipo === "Fortaleza") {
          for (let nivel = 0; nivel <= 8; nivel++) {
            const andar = new T.Group();
            g.add(andar);
            for (let j = 0; j < 16; j++) {
              if (
                (nivel === 8 && j % 2) ||
                (nivel < 4 && Math.min(j, 16 - j) < 2)
              )
                continue;
              const a = (j * Math.PI) / 8 + (nivel % 2) * 0.14;
              forma(
                andar,
                cubo,
                nivel % 2 ? 0x796c58 : 0x928573,
                1.35 * Math.sin(a),
                nivel * 0.44 + 0.18,
                1.35 * Math.cos(a),
                0.54,
                0.43,
                0.38,
              ).rotation.y = a;
            }
          }
          return;
        }
        if (o.tipo === "Casa") {
          cabana(g, madeira, ambiente.pedra, cubo);
          return;
        }
        if (["Portão", "Muralha", "Cerca"].includes(o.tipo)) {
          const base = new T.Group(),
            estrutura = new T.Group(),
            painel = new T.Group();
          g.add(base, estrutura, painel);
          if (o.tipo === "Portão") g.add(new T.Group());
          forma(base, cubo, 0x814427, 0, 0.065, 0, 2.6, 0.13, 0.29);
          const h = o.tipo === "Cerca" ? 1.16 : 2.32;
          for (const l of [-1, 1])
            forma(estrutura, pau, 0x814427, l * 1.2, h / 2, 0, 0.135, h, 0.14);
          for (let j = -5; j <= 5; j++) {
            if (o.tipo === "Portão" && Math.abs(j) <= 2) continue;
            forma(
              painel,
              cubo,
              j % 2 ? 0x935532 : 0xa67347,
              j * 0.211,
              h * 0.49,
              0,
              0.203,
              h * 0.98,
              0.17,
            );
          }
          forma(estrutura, cubo, 0x814427, 0, h, 0, 2.6, 0.14, 0.23);
          if (o.tipo === "Portão") {
            const portao = g.children[3];
            for (let j = -2; j <= 2; j++)
              forma(
                portao,
                cubo,
                0x814427,
                j * 0.21,
                1.08,
                0,
                0.19,
                2.14,
                0.18,
              );
            forma(
              portao,
              cubo,
              0x935532,
              0,
              1.03,
              0.12,
              1.38,
              0.12,
              0.09,
            ).rotation.z = 0.79;
            portao.visible = o.dono !== w.eu.id;
          }
          return;
        }
        if (
          o.tipo === "Canoa" ||
          o.tipo === "Pesqueiro" ||
          o.tipo === "Veleiro" ||
          o.tipo === "Barco"
        ) {
          cascoAberto(g, o.tipo === "Canoa");
          if (o.tipo === "Veleiro") {
            forma(g, pau, 0x583516, 0, 1.98, 1.68, 0.054, 3.82, 0.054);
            forma(g, cone, 0xe6cf99, 0, 2.83, 1.68, 1.21, 1.95, 0.068);
          }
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
            for (const y of [1.08, 1.7])
              forma(paredes, cubo, 0x814427, l * 1.13, y, 0, 0.21, 0.065, 1.27);
            forma(
              paredes,
              cubo,
              0x814427,
              l * 1.13,
              1.39,
              0,
              0.09,
              0.66,
              0.056,
            );
            forma(
              frente,
              cubo,
              0x814427,
              l * 0.53,
              1.08,
              1.17,
              0.095,
              2.15,
              0.16,
            );
            for (let j = 0; j < 6; j++)
              forma(
                teto,
                cubo,
                0x935532,
                l * (0.14 + j * 0.25),
                3.28 - j * 0.145,
                0,
                0.31,
                0.078,
                2.92,
              ).rotation.z = -l * 0.53;
          }
          forma(frente, cubo, 0x814427, 0, 0.09, 1.42, 1.42, 0.17, 0.55);
          forma(
            teto,
            pau,
            0x814427,
            0,
            3.37,
            0,
            0.098,
            2.99,
            0.098,
          ).rotation.x = Math.PI / 2;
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
        if (o.tipo === "Bancada") {
          for (const l of [-1, 1])
            forma(g, cubo, 0x935532, l, 1, 0, 0.16, 1, 0.16);
          forma(g, cubo, 0xa67347, 0, 1.23, 0, 2.4, 0.24, 1);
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
      if (grupo.userData.nivel !== undefined)
        grupo.position.y = grupo.userData.nivel;
      if (o.pintura && o.etapa === o.total)
        decorar(grupo, o.tipo, o.pintura, ambiente.pedra);
      grupo.children.forEach(
        (c, j) => (c.visible = j <= o.etapa || o.etapa === o.total),
      );
      if (o.tipo === "Loja" || o.tipo === "Tenda") {
        const ofertas =
          w.ofertas?.filter((a) => a.tenda === i && a.qtd > 0) || [];
        const assinatura = ofertas
          .map((a) => a.item + ":" + Math.min(a.qtd, 3))
          .join(",");
        if (grupo.userData.estoque !== assinatura) {
          grupo.userData.estoque = assinatura;
          const vitrine = grupo.getObjectByName("vitrine") || new T.Group();
          vitrine.name = "vitrine";
          vitrine.clear();
          grupo.children[o.total].add(vitrine);
          ofertas.forEach((a, k) => {
            const fileira = o.tipo === "Loja" ? Math.floor(k / 3) : 0;
            for (let j = 0; j < Math.min(3, a.qtd); j++) {
              const lado = fileira === 1 ? -1 : 1;
              const x =
                fileira === 0
                  ? o.tipo === "Loja"
                    ? ((k % 3) - 1) * 0.71
                    : ((k - (ofertas.length - 1) / 2) * 2.11) /
                      Math.max(3, ofertas.length)
                  : fileira === 3
                    ? 0
                    : lado * 1.98;
              const y = fileira === 0 ? 1.13 : 0.4 + 0.51 * (k % 3);
              const z = fileira === 0 ? 0.62 : fileira === 3 ? -1.42 : -0.43;
              const cor =
                (
                  {
                    cristal: 0x58e6ee,
                    ouro: 0xffc456,
                    pedra: 0x888884,
                    tronco: 0x9f5627,
                    alimento: 0xd65721,
                    frutas: 0x903346,
                    água: 0x75b7ed,
                    ferro: 0x728797,
                  } as Record<string, number>
                )[a.item] || 0xdaa05e;
              const lateral = fileira === 1 || fileira === 2;
              const margem = (j - 1) * (fileira ? 0.35 : 0.16);
              forma(
                vitrine,
                a.item === "cristal"
                  ? cone
                  : ["tronco", "tábua"].includes(a.item)
                    ? cubo
                    : rocha,
                cor,
                x + (lateral ? 0 : margem),
                y,
                z + (lateral ? margem : 0),
                0.082,
                a.item === "cristal" ? 0.241 : 0.099,
                0.085,
              );
            }
          });
        }
      }
      if (o.rumo !== undefined) grupo.rotation.y = o.rumo;
      if (o.tipo === "Portão" && (o.aberto || o.dono === w.eu.id))
        grupo.children[3].visible = false;
      if (grupo.userData.lampada)
        grupo.userData.lampada.emissive.setHex(w.noite ? 0xff8a19 : 0x422000);
      const ruina = o.etapa === o.total && !o.vida;
      if (o.tipo === "Casa" && o.etapa === o.total) {
        grupo.children[3].rotation.z = ruina ? 0.43 : o.vida <= 4 ? 0.12 : 0;
        grupo.children[4].visible = o.vida > 4;
      }
      grupo.scale.y = ruina ? 0.16 : 1;
      grupo.rotation.z = ruina ? 0.08 : 0;
    });
    const proximos = [...w.jogadores, ...w.bots].filter(
      (p) =>
        p.vida && Math.hypot(p.x - w.eu.x, p.z - w.eu.z) <= (leve ? 15 : 32),
    );
    if (leve)
      proximos.sort(
        (a, b) =>
          Number(b.id === w.eu.id) - Number(a.id === w.eu.id) ||
          Math.hypot(a.x - w.eu.x, a.z - w.eu.z) -
            Math.hypot(b.x - w.eu.x, b.z - w.eu.z),
      );
    for (const p of leve ? proximos.slice(0, economico ? 4 : 6) : proximos) {
      if (p.navegando)
        objeto("canoa" + p.id, p, (g) => {
          navio(g);
          g.scale.set(0.6, 0.4, 0.85);
        });
      const jogador = objeto("p" + p.id, p, (g) =>
        g.add(
          personagem(
            p.visual || {
              ...padrao,
              camisa: p.hostil ? "explorador" : "linho",
              cabelo: "militar",
            },
            faces,
            leve,
          ),
        ),
      );
      jogador.userData.nadando = p.nadando;
      jogador.userData.barco = p.barco;
      if (p.tenda != null) jogador.rotation.y = w.obras[p.tenda]?.rumo || 0;
      if (typeof p.id === "number" && p.id !== w.eu.id)
        jogador.userData.posicao = jogador.position.clone();
    }
    objetos.forEach((g, key) => {
      if (
        !g.visible &&
        (key.startsWith("animal") ||
          (key.startsWith("p") && key !== "p" + w.eu.id))
      ) {
        scene.remove(g);
        g.userData.simbolo?.dispose();
        liberar(g);
        objetos.delete(key);
      }
      if (!g.visible && (key.startsWith("r") || key.startsWith("o"))) {
        scene.remove(g);
        if (key.startsWith("o")) {
          g.userData.simbolo?.dispose();
          liberar(g);
        }
        g.traverse((m) => {
          if (m instanceof T.InstancedMesh) m.dispose();
        });
        objetos.delete(key);
      }
    });
    agrupar?.(objetos);
  }
  sincronizar(w);
  const teclas = new Set<string>();
  let yaw = vistaInicial?.yaw ?? -0.225,
    pitch = vistaInicial?.pitch ?? 0,
    vel = 0,
    ultimo = performance.now(),
    envio = 0,
    batida = -1000;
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
  let encaixe: Ponto | undefined;
  function ponto() {
    return (
      encaixe ||
      encaixar(
        projeto,
        cam.position.x - Math.sin(yaw) * 2.85,
        cam.position.z - Math.cos(yaw) * 2.85,
        rumoProjeto,
      )
    );
  }
  function obra() {
    const i = perto(
      w.obras,
      (o) => !o.desmontada && (!o.teste || !!w.eu.ilimitado),
    );
    const o = w.obras[i];
    if (!o || !["Piso", "Teto"].includes(o.tipo)) return i;
    // Os módulos empilhados compartilham X/Z. A mira vertical distingue suas alturas.
    const tipo = pitch > 0 ? "Teto" : "Piso";
    const camada = w.obras.findIndex(
      (a) =>
        !a.desmontada &&
        a.tipo === tipo &&
        Math.hypot(a.x - o.x, a.z - o.z) < 0.01,
    );
    return camada >= 0 ? camada : i;
  }
  function foco() {
    const pessoas = [...w.bots, ...w.jogadores];
    const i = perto(pessoas, (p) => p.id !== w.eu.id && p.vida > 0);
    const indice = obra(),
      o = w.obras[indice],
      p = pessoas[i];
    const d = (a: Ponto) =>
      Math.hypot(a.x - cam.position.x, a.z - cam.position.z);
    if (p && d(p) <= 3 && (!o || d(p) < d(o)))
      return {
        nome: p.nome,
        vida: p.vida,
        alvo: p.id,
        atacavel: !!p.hostil || w.modo === 0,
      };
    if (o)
      return {
        nome: o.tipo,
        vida: o.vida,
        indice,
        etapa: o.etapa,
        total: o.total,
        atacavel:
          w.modo === 0 &&
          !!o.vida &&
          o.dono !== w.eu.id &&
          !o.teste &&
          d(o) <= 3,
      };
  }
  function atacar() {
    const alvo = foco();
    if (!alvo?.atacavel || performance.now() - batida < 520) return;
    batida = performance.now();
    som.golpe();
    agir("atacar", {
      arma:
        alvo.indice != null && w.eu.equipado === "machado"
          ? "machado"
          : "cajado",
      alvo: alvo.alvo,
      indice: alvo.indice,
    });
  }
  function recurso() {
    return selecionarRecurso(
      w.recursos,
      cam.position.x,
      cam.position.z,
      yaw,
      w.eu.equipado,
    );
  }
  function caixa() {
    return (
      w.suprimentos?.findIndex(
        (a) =>
          a.volta <= w.agora &&
          Math.hypot(a.x - cam.position.x, a.z - cam.position.z) < 2.6,
      ) ?? -1
    );
  }
  function coletar() {
    const bau = caixa();
    if (bau >= 0 && !w.eu.barco && !nado) {
      agir("abrirCaixa", { indice: bau });
      return;
    }
    if (performance.now() - batida < 480) return;
    som.golpe();
    batida = performance.now();
    const indice = recurso();
    window.setTimeout(() => {
      if (canvas.isConnected) agir("coletar", { indice });
    }, 190);
  }
  function key(e: KeyboardEvent) {
    if (
      e.defaultPrevented ||
      el.parentElement?.querySelector("canvas[data-full=true], [role=dialog]")
    )
      return;
    if (
      document.pointerLockElement !== canvas &&
      document.activeElement !== canvas
    )
      return;
    teclas.add(e.code);
    if (e.repeat) return;
    if (e.code === "KeyV") terceira = !terceira;
    if (e.code === "KeyG" && w.modo === 0) {
      const f = w.bandeiras?.find(
        (f) => Math.hypot(f.x - cam.position.x, f.z - cam.position.z) <= f.raio,
      );

      agir(
        f && (f.dono || f.estado === "NPC") && !f.tomada && !f.invasao
          ? "invadir"
          : "conquistar",
      );
    }
    if (e.code === "KeyE") coletar();
    if (e.code === "KeyQ") atacar();

    if (e.code === "Space") {
      e.preventDefault();
      if (!nado && vel === 0) vel = 5;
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
      const q = local(canvas, e.clientX, e.clientY);
      toque = { x: q.x, y: q.z };
      canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onpointermove = (e) => {
    if (e.pointerType !== "touch" || !toque) return;
    const q = local(canvas, e.clientX, e.clientY);
    yaw -= (q.x - toque.x) * 0.006;
    pitch = T.MathUtils.clamp(pitch - (q.z - toque.y) * 0.006, -1.35, 1.35);
    toque = { x: q.x, y: q.z };
  };
  canvas.onpointercancel = canvas.onpointerup = () => {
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
  // Mude só o tamanho do framebuffer quando a carga variar. Evite recompilar
  // shaders, recriar o terreno ou restaurar a resolução ao girar o aparelho.
  let fator = 1;
  function dimensionar() {
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const limite = economico
      ? 320000
      : leve
        ? [470000, 640000, 850000][nivel]
        : 2350000;
    const escala =
      Math.min(
        devicePixelRatio,
        (leve ? [1.12, 1.35, 1.6] : [0.8, 1.16, 1.5])[nivel],
        Math.sqrt(limite / (w * h)),
      ) * fator;
    if (
      canvas.width === Math.floor(w * escala) &&
      canvas.height === Math.floor(h * escala)
    )
      return;
    renderer.setPixelRatio(escala);
    renderer.setSize(w, h);
  }
  const resize = new ResizeObserver(dimensionar);
  resize.observe(el);
  function corrigir(p: Ponto) {
    cam.position.x = p.x;
    cam.position.z = p.z;
  }
  function movimento(p: Ponto & { id: number; nadando?: boolean }) {
    const g = objetos.get("p" + p.id);
    if (!g) return;
    g.position.set(p.x, Math.max(-0.25, solo(p.x, p.z)), p.z);
    g.userData.posicao = g.position.clone();
    g.userData.nadando = p.nadando;
  }
  const eixoRemo = new T.Vector3(0, 1, 0),
    direcaoRemo = new T.Vector3();
  function sentar(g: T.Group, numero: number, id: number | string) {
    const casco = objetos.get("o" + (numero - 1));
    if (!casco) return;
    const o = w.obras[numero - 1];
    const fila = w.jogadores
      .filter((p) => p.barco === numero)
      .sort(
        (a, b) =>
          Number(b.id === o.piloto) - Number(a.id === o.piloto) ||
          Number(a.id) - Number(b.id),
      );
    const i = Math.max(
      0,
      fila.findIndex((p) => p.id === id),
    );
    const [x, z] =
      o.tipo === "Veleiro"
        ? [
            [0, 0],
            [-0.32, -1.17],
            [0.32, -1.17],
            [-0.36, 1.17],
            [0.36, 1.17],
          ][i] || [0, 0]
        : [0, [0, -1.17, 1.17][i] || 0];
    g.userData.nado = 0;
    g.position
      .set(x, -0.4, z)
      .applyQuaternion(casco.quaternion)
      .add(casco.position);
    g.quaternion.copy(casco.quaternion);
    if (i !== 0) return;
    const conferir = id === w.eu.id && !canvas.dataset.remos;
    let presos = 0;
    for (const remo of casco.children) {
      const lado = remo.userData.remo;
      if (!lado) continue;
      const mao = g.getObjectByName(
        lado < 0 ? "empunhadura" : "empunhaduraEsquerda",
      );
      if (!mao) continue;
      // O cabo passa pela palma e pela forqueta fixa no bordo.
      casco.worldToLocal(mao.getWorldPosition(remo.position));
      direcaoRemo
        .set(lado * remo.userData.largura, 0.458, 0.39)
        .sub(remo.position)
        .normalize();
      remo.quaternion.setFromUnitVectors(eixoRemo, direcaoRemo);
      if (
        conferir &&
        remo.children[1]
          .getWorldPosition(direcaoRemo)
          .distanceTo(mao.getWorldPosition(new T.Vector3())) < 0.001
      )
        presos++;
    }
    if (conferir) canvas.dataset.remos = String(presos);
  }
  let fasePasso = 0,
    ritmo = 0;
  let nado = !!w.eu.nadando,
    energia = w.eu.vitais.energia;
  function nadar(g: T.Group, ativo: boolean, dt: number, now: number) {
    const alvo = ativo ? 1 : 0;
    const peso = (g.userData.nado = T.MathUtils.damp(
      g.userData.nado ?? alvo,
      alvo,
      10,
      dt,
    ));
    // Girar pelo peito em vez de deixar os pés como pivô da rotação.
    const a = peso * (1.475 - 0.048 * Math.sin(now * 0.0043 - 1.15));
    g.rotation.order = "YXZ";
    g.rotation.x = a;
    if (peso > 0.001) {
      const fundo = solo(g.position.x, g.position.z);
      const peito = mar.position.y + 0.058 - 0.048 * Math.cos(now * 0.0043);
      g.position.y =
        T.MathUtils.lerp(fundo + 1.25, peito, peso) - 1.25 * Math.cos(a);
    }
    g.position.x -= Math.sin(g.rotation.y) * 1.08 * Math.sin(a);
    g.position.z -= Math.cos(g.rotation.y) * 1.08 * Math.sin(a);
  }
  function atualizarNado(ativo: boolean, valor?: number) {
    if (valor !== undefined) energia = valor;
    nado = ativo;
  }
  socket.on("folego", atualizarNado);
  socket.on("corrigir", corrigir);
  socket.on("movimento", movimento);
  socket.on("estado", sincronizar);
  function perfil(q: number) {
    nivel = q;
    fator = 1;
    dimensionar();
    if ("shadowMap" in renderer) renderer.shadowMap.enabled = q > 0;
    cam.far = [105, 165, 225][q];
    cam.updateProjectionMatrix();
    externa.far = cam.far;
    externa.updateProjectionMatrix();
  }
  perfil(nivel);
  scene.add(sol.target);
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.04;

  let aquecendo = true;
  renderer.setAnimationLoop((now: number) => {
    if (
      now - ultimo < (leve ? 31 : 15) ||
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
    if (aquecendo) {
      aquecendo = false;
      amostra = now;
      frames = 0;
    }
    frames++;
    if (now - amostra > 3000) {
      const fps = (frames * 1000) / (now - amostra);
      if (leve && auto) {
        const escala = fator;
        if (fps < 23) fator = Math.max(0.62, fator - 0.13);
        else if (fps > 28) fator = Math.min(1, fator + 0.06);
        if (fator !== escala) dimensionar();
      } else if (auto && fps < 24 && nivel) perfil(nivel - 1);
      else if (auto && !leve && fps > 49 && nivel < 2) perfil(nivel + 1);
      canvas.dataset.fps = fps.toFixed(1);
      frames = 0;
      amostra = now;
    }
    sol.position.set(cam.position.x + 15, 26, cam.position.z - 13);
    sol.target.position.copy(cam.position);
    const dt = Math.min(0.12, (now - ultimo) / 1000);
    ultimo = now;
    const anda = (k: string) => Number(!w.eu.sono && teclas.has(k));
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
    const antesX = cam.position.x,
      antesZ = cam.position.z;
    const rampa =
      barco || nado ? 0 : inclinacao(antesX, antesZ, delta.x, delta.z);
    delta.multiplyScalar(1 / Math.sqrt(1 + 1.45 * rampa * rampa));
    if (!w.fim && !barco)
      cam.position.addScaledVector(
        delta,
        nado
          ? (energia <= 0 ? 0.95 : 1.95) / (anda("ShiftLeft") ? 6 : 3.6)
          : w.eu.vitais.resistencia < 5
            ? 0.52
            : 1,
      );
    if (!barco && (cam.position.x !== antesX || cam.position.z !== antesZ)) {
      const origem = {
        x: antesX,
        z: antesZ,
        id: w.eu.id,
        ilimitado: w.eu.ilimitado,
      };
      const destino = { x: cam.position.x, z: cam.position.z };
      const livre = (q: Ponto) =>
        transitavel(origem, q) && passagem(w, origem, q, 0.24, w.agora) === 1;
      if (!livre(destino)) {
        // Desliza pela face livre em vez de atravessar e sofrer correção da sala.
        if (livre({ x: destino.x, z: antesZ }) && destino.x !== antesX)
          cam.position.z = antesZ;
        else if (livre({ x: antesX, z: destino.z })) cam.position.x = antesX;
        else {
          cam.position.x = antesX;
          cam.position.z = antesZ;
        }
      }
    }
    if (barco && barco.piloto === w.eu.id && !barco.ancora)
      cam.position.addScaledVector(
        delta,
        (
          {
            Jangada: 2.7,
            Barco: 4.5,
            Pesqueiro: 4.4,
            Veleiro: 6.5,
            Canoa: 5.5,
          } as Record<string, number>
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
        if (delta.lengthSq() && barco.piloto === w.eu.id && !barco.ancora) {
          const novo = Math.atan2(delta.x, delta.z);
          if (cascoLivre(barco.tipo, cam.position.x, cam.position.z, novo))
            g.rotation.y = novo;
          else if (
            !cascoLivre(
              barco.tipo,
              cam.position.x,
              cam.position.z,
              g.rotation.y,
            )
          ) {
            cam.position.x = antesX;
            cam.position.z = antesZ;
            g.position.x = antesX;
            g.position.z = antesZ;
          }
        }
      }
    }

    peixes.forEach((g) => {
      if (leve) {
        g.visible =
          Math.hypot(
            g.position.x - cam.position.x,
            g.position.z - cam.position.z,
          ) < 21;
        if (!g.visible) return;
      }
      g.position.y = mar.position.y;
      g.children.forEach((p, i) => {
        const a = now * 0.00046 + i * 1.83,
          r = 1.4 + i * 0.21;
        p.position.set(
          r * Math.sin(a),
          -0.23 - 0.05 * i + 0.055 * Math.sin(a * 4),
          0.57 * r * Math.cos(a),
        );
        p.rotation.y = Math.atan2(0.57 * Math.sin(a), Math.cos(a));
        p.children[2].rotation.y = 0.6 * Math.sin(now * 0.013 + i);
      });
    });
    const riscoAtual = w.perigo || w.escombros;
    alertaRisco.visible = !!w.perigo;
    pedras.visible = !!riscoAtual;
    if (!riscoAtual) pedras.userData.id = undefined;
    if (riscoAtual) {
      if (w.perigo && risco !== w.perigo.id) {
        risco = w.perigo.id;
        som.queda(
          Math.hypot(
            cam.position.x - riscoAtual.x,
            cam.position.z - riscoAtual.z,
          ),
        );
      }
      const { x: u, z: v } = riscoAtual;
      const y = solo(u, v);
      alertaRisco.position.set(u, y + 0.16, v);
      alertaRisco.material.opacity = 0.68 + 0.26 * Math.sin(now * 0.012);
      if (pedras.userData.id !== risco) {
        pedras.userData.id = risco;
        pedras.userData.trilha = w.perigo?.trilha || encosta(u, v);
      }
      const trilha = pedras.userData.trilha as Ponto[];
      const origem = trilha[0] || riscoAtual;
      const duracao = Math.min(6, Math.max(2.7, trilha.length * 0.31));
      const restante = w.perigo
        ? (w.perigo.ate - w.agora - now + ultimaSync) / 1000
        : 0;
      pedras.visible = !w.perigo || trilha.length > 1;
      pedras.children.forEach((m, i) => {
        const t = T.MathUtils.clamp(1 - restante / (duracao - 0.08 * i), 0, 1);
        const f = t * t * (1.83 - 0.83 * t),
          offset = m.userData.destino;
        const a =
          T.MathUtils.lerp(origem.x, u, f) + offset.x * (0.25 + 0.75 * f);
        const b =
          T.MathUtils.lerp(origem.z, v, f) + offset.z * (0.25 + 0.75 * f);
        const d = Math.hypot(a - origem.x, b - origem.z);
        const salto =
          0.19 * Math.abs(Math.sin(d * 1.9 + i)) * Math.sin(t * Math.PI);
        m.position.set(a, solo(a, b) + m.scale.y * 0.82 + salto, b);
        const ang = d / m.scale.y;
        m.rotation.set(
          i + (ang * (v - origem.z)) / Math.max(trilha.length, 1),
          i * 0.62,
          0.8 - (ang * (u - origem.x)) / Math.max(trilha.length, 1),
        );
      });
    }
    previa.visible = !!projeto;
    if (projeto) {
      const q = ponto();
      const marinho = [
        "Jangada",
        "Pesqueiro",
        "Canoa",
        "Barco",
        "Veleiro",
        "Píer",
        "Ponte",
      ].includes(projeto);
      const { x, z } = cam.position;
      const d = Math.hypot(q.x - x, q.z - z);
      const margem = modular(projeto)
        ? 1.45
        : ["Cerca", "Muralha", "Portão"].includes(projeto)
          ? 0.4
          : 1.2;
      const valido =
        terrenoProprio(w, w.eu, projeto, q, rumoProjeto) &&
        !w.suprimentos?.some(
          (a) =>
            Math.hypot(a.x - q.x, a.z - q.z) < (projeto === "Loja" ? 3.5 : 2),
        ) &&
        (modular(projeto)
          ? d <= 4.85 && (!emPe(projeto) || d > 0.55)
          : d > 1.5 && d <= 4) &&
        !restricao(w, w.eu, projeto, q, rumoProjeto) &&
        ((marinho && !["Píer", "Ponte"].includes(projeto)) ||
          ((Math.abs(q.x) > 2.97 + margem ||
            q.z < 6.7 - margem ||
            q.z > 9.65 + margem) &&
            !penedos[regiao(q.x, q.z)]?.some(
              (r) => Math.hypot(q.x - r.x, q.z - r.z) < r.h * 0.87 + margem,
            ))) &&
        marinho === terreno(q.x, q.z, regiao(q.x, q.z)).d < 0 &&
        (!marinho ||
          ["Píer", "Ponte"].includes(projeto) ||
          cascoLivre(projeto, q.x, q.z, rumoProjeto)) &&
        !w.obras.some(
          (o) =>
            !o.desmontada &&
            (!o.teste || w.eu.ilimitado) &&
            ocupado(o, projeto, q),
        ) &&
        !w.recursos.some(
          (r) =>
            r.tipo === "tronco" &&
            Math.hypot(q.x - r.x, q.z - r.z) < (projeto === "Loja" ? 2.7 : 1.5),
        ) &&
        !w.bandeiras?.some((f) => Math.hypot(q.x - f.x, q.z - f.z) < 2.1);
      previa.position.set(
        q.x,
        modular(projeto)
          ? basePeca(projeto, q.x, q.z, rumoProjeto).y +
              (emPe(projeto) ? 1.28 : projeto === "Teto" ? 2.61 : 0.032)
          : Math.max(mar.position.y, solo(q.x, q.z)) + 0.08,
        q.z,
      );
      previa.rotation.set(
        emPe(projeto) ? 0 : -Math.PI / 2,
        rumoProjeto,
        0,
        "YXZ",
      );
      previa.material.color.setHex(valido ? 0x50e6b0 : 0xef5151);
      previa.scale.x = projeto === "Loja" ? 1.86 : 1;
      previa.scale.y =
        projeto === "Loja"
          ? 1.44
          : ["Portão", "Cerca", "Muralha"].includes(projeto)
            ? 0.2
            : 1;
    }
    const idade = (now - impacto) / 1000;
    lascas.visible = idade >= 0 && idade < 0.74;
    if (lascas.visible) {
      for (let i = 0; i < 16; i++) {
        const a = face + 1.1 * Math.sin(i * 3.55),
          d = 0.2 + idade * (0.6 + i * 0.09);
        pedaco.position.set(
          Math.sin(a) * d,
          idade * (1.1 + i * 0.115) - 4.91 * idade * idade,
          Math.cos(a) * d,
        );
        pedaco.rotation.set(i + idade * 13, idade * 9, i);
        pedaco.scale.set(0.018, 0.054 + i * 0.002, 0.012);
        pedaco.updateMatrix();
        lascas.setMatrixAt(i, pedaco.matrix);
      }
      lascas.instanceMatrix.needsUpdate = true;
    }
    let mata = 30,
      pertoAnimal = 30,
      bicho = "",
      pan = 0;
    objetos.forEach((g, id) => {
      if (!g.visible) return;
      if (g.userData.cortar) {
        const topo = g.getObjectByName("copa")!;
        const tempo = now - (g.userData.tremor || -5000);
        if (g.userData.caiu) {
          const u = Math.max(0, (now - g.userData.caiu) / 1290);
          const rebote =
            u < 1
              ? 0
              : 0.115 *
                Math.abs(Math.sin((u - 1) * 11)) *
                Math.exp(-(u - 1) * 5);
          topo.visible = !g.userData.recolhida || u < 1.28;
          topo.rotation.x = -1.65 * Math.min(1, u * u) + rebote;
          topo.position.y =
            0.68 - 0.41 * T.MathUtils.smoothstep(u, 0.85, 1.16) + rebote;
        } else {
          topo.visible = true;
          topo.position.y = 0.68;
          topo.rotation.x =
            tempo < 480
              ? -0.043 * Math.sin(tempo * 0.022) * Math.exp(-tempo / 140)
              : 0;
        }
        if (!g.userData.caiu)
          mata = Math.min(mata, g.position.distanceTo(cam.position));
      }
      if (id.startsWith("animal")) {
        const d = g.position.distanceTo(cam.position);
        if (d < pertoAnimal) {
          pertoAnimal = d;
          bicho = g.userData.tipo;
          pan =
            (g.position.x - cam.position.x) * Math.cos(yaw) -
            (g.position.z - cam.position.z) * Math.sin(yaw);
        }
      }
      if (g.userData.alvo) {
        const d = g.userData.alvo.clone().sub(g.position);
        const anda = d.length() > 0.015;
        if (anda) {
          const ang = Math.atan2(d.x, d.z) - g.rotation.y;
          g.rotation.y +=
            Math.atan2(Math.sin(ang), Math.cos(ang)) * Math.min(1, dt * 6);
          g.position.add(
            d.clampLength(0, dt * (id.startsWith("pb") ? 1.15 : 0.72)),
          );
        }
        g.userData.andando = anda;
        if (id.startsWith("animal")) {
          g.userData.animar(now, dt, anda ? Math.hypot(d.x, d.z) : 0);
          g.position.y = solo(g.position.x, g.position.z);
        }
      }
      if (id.startsWith("p") && id !== "p" + w.eu.id) {
        if (g.userData.posicao) g.position.copy(g.userData.posicao);
        const pos = g.userData.ultima as T.Vector3 | undefined;
        const andou = pos && pos.distanceTo(g.position) > 0.001;
        if (andou) {
          g.userData.ate = now + 190;
          if (pos && g.userData.posicao)
            g.rotation.y = Math.atan2(
              g.position.x - pos.x,
              g.position.z - pos.z,
            );
        }
        g.userData.ultima = g.position.clone();
        g.children[0]?.userData.andar?.(
          g.userData.ate > now ? Math.sin(now * 0.012) * 0.4 : 0,
          false,
          0,
          !!g.userData.nadando,
          !!g.userData.barco,
          now * 0.012,
          g.userData.ate > now ? 1 : 0,
        );
        if (g.userData.posicao) {
          if (g.userData.nadando && !g.userData.costas) {
            const ferramenta = costas.clone();
            ferramenta.position.set(0, 1.25, -0.21);
            g.add(ferramenta);
            g.userData.costas = ferramenta;
          }
          if (g.userData.costas)
            g.userData.costas.visible = !!g.userData.nadando;
          if (g.userData.barco)
            sentar(g, g.userData.barco, Number(id.slice(1)));
          else {
            g.position.y = solo(g.position.x, g.position.z);
            nadar(g, !!g.userData.nadando, dt, now);
          }
        }
      }
    });
    const { x, z } = cam.position;
    // Os caminhos entre duas posições válidas ainda podem se cruzar.
    const animais: T.Group[] = [];
    for (const [id, g] of objetos) {
      if (!g.visible) continue;
      if (id.startsWith("animal")) animais.push(g);
      if (id.startsWith("dominio")) {
        const pos = g.userData.pano.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++)
          pos.setZ(
            i,
            0.13 *
              pos.getX(i) *
              Math.sin(now * 0.004 - pos.getX(i) * 5 + pos.getY(i)),
          );
        pos.needsUpdate = true;
      }
    }
    for (let k = 0; k < 4; k++) {
      let mudou = false;
      for (const [i, a] of animais.entries()) {
        const p = a.position,
          r = raioAnimal(a.userData.tipo);
        for (let j = -1; j < i; j++) {
          const b = animais[j],
            q = b ? b.position : cam.position;
          const minimo = r + (b ? raioAnimal(b.userData.tipo) + 0.12 : 0.38);
          const dx = p.x - q.x,
            dz = p.z - q.z,
            d = Math.hypot(dx, dz);
          if (d >= minimo) continue;
          const f = (minimo - d) * (b ? 0.5 : 1);
          const u = d ? dx / d : 1,
            v = d ? dz / d : 0;
          p.x += f * u;
          p.z += f * v;
          if (b) {
            q.x -= f * u;
            q.z -= f * v;
          }
          mudou = true;
        }
      }
      if (!mudou) break;
    }
    for (const a of animais) {
      a.position.y = Math.max(-0.25, solo(a.position.x, a.position.z));
      a.userData.apoiar?.(solo);
    }
    const soloAtual = terreno(x, z, regiao(x, z));
    let chao = solo(x, z);
    w.obras.forEach((o, i) => {
      if (
        o.tipo === "Piso" &&
        o.vida &&
        !o.desmontada &&
        Math.max(Math.abs(x - o.x), Math.abs(z - o.z)) <= 1.3
      )
        chao = Math.max(chao, objetos.get("o" + i)?.position.y ?? chao);
    });
    // Mesma profundidade do servidor, sem esperar o pacote de posição da margem.
    nado =
      !barco &&
      nadavel(x, z, w.agua, nado) &&
      !w.obras.some(
        (o) =>
          o.tipo === "Ponte" && o.vida && Math.hypot(x - o.x, z - o.z) < 2.6,
      );
    som.atualizar(
      now,
      w.noite,
      !barco && !vel ? Math.hypot(x - antesX, z - antesZ) : 0,
      !barco && soloAtual.d < 0,
      nado,
      bicho,
      pertoAnimal,
      pan / Math.max(1, pertoAnimal),
      mata,
      !!anda("ShiftLeft"),
    );
    const torre = w.obras.find(
      (o) =>
        o.vida &&
        o.tipo === "Torre" &&
        Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < 1.5,
    );
    const altura = torre
      ? chao + 4.25
      : barco?.vida
        ? mar.position.y - 0.36
        : nado
          ? mar.position.y - 1.38 + 0.043 * Math.sin(now * 0.004)
          : chao;
    if (
      !vel &&
      !barco &&
      !nado &&
      Math.abs(cam.position.y - 1.7 - altura) < 0.54
    )
      cam.position.y = 1.7 + altura;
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
    vara.visible = !terceira && !nado && w.eu.equipado === "vara";
    const linha = !!w.eu.pesca && w.eu.pesca + 5500 > w.agora;
    vara.children[1].visible = linha;
    vara.rotation.x =
      linha && w.eu.pesca! <= w.agora
        ? -0.14 + 0.056 * Math.sin(now * 0.023)
        : 0.12 + 0.025 * Math.sin(now * 0.004);
    const t = Math.min(1, (now - batida) / 540),
      golpe =
        t < 0.36
          ? Math.pow(t / 0.36, 2)
          : 1 - T.MathUtils.smoothstep(t, 0.36, 1);
    machado.position.x *= 1 - 0.76 * golpe;
    machado.position.y =
      -0.18 +
      0.006 * Math.sin(now * 0.003) +
      0.091 * Math.sin(Math.PI * t) -
      0.05 * golpe;
    machado.position.z = -0.51 - 0.22 * golpe;
    machado.rotation.set(
      0.45 * Math.sin(Math.PI * Math.min(1, t / 0.35)) - 1.02 * golpe,
      -0.48 - 0.62 * golpe,
      -0.31 + 0.93 * golpe,
    );
    mao.visible = !terceira && !barco && !nado;
    mao.position.copy(vara.visible ? vara.position : machado.position);
    mao.rotation.copy(vara.visible ? vara.rotation : machado.rotation);
    if (vara.visible) mao.rotation.x -= 1.26;
    mao.scale.copy(machado.scale);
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
      (w.noite
        ? 0.36
        : 0.87 + 0.21 * Math.cos((w.agora * (w.velocidade || 1)) / 47000)) *
      (chuva.visible ? 0.65 : 1);
    sol.intensity = dia * 2.35;
    luz.intensity = 0.68 + dia * 1.66;
    ceu.setRGB(0.25 * dia, 0.64 * dia, 0.87 * dia);
    scene.fog?.color.copy(ceu);
    ambiente.atualizar(now, cam.position, dia, nivel);
    mar.position.y =
      nivelAgua(w.agua) +
      0.032 * Math.sin(now / 1200) +
      0.04 * Math.sin(now / 22000);
    w.obras.forEach((o, i) => {
      const casco = objetos.get("o" + i);
      if (casco && o.tipo === "Teto" && o.vida) {
        const dentro = Math.max(Math.abs(x - o.x), Math.abs(z - o.z)) < 1.3;
        casco.userData.interior = dentro;
      }
      if (casco?.userData.folhasPorta && o.vida) {
        const perto =
          Math.hypot(x - o.x, z - o.z) < 1.85 ||
          w.jogadores.some(
            (p) => p.vida && Math.hypot(p.x - o.x, p.z - o.z) < 1.85,
          );
        casco.userData.folhasPorta.forEach((b: T.Group, j: number) => {
          b.rotation.y = T.MathUtils.damp(
            b.rotation.y,
            perto ? (j ? 1 : -1) * 1.52 : 0,
            10,
            dt,
          );
        });
      }
      if (
        casco &&
        ["Canoa", "Pesqueiro", "Barco", "Jangada", "Veleiro"].includes(o.tipo)
      ) {
        casco.position.y =
          mar.position.y + 0.036 + 0.016 * Math.sin(now / 570 + i);
        if (o.vida) casco.rotation.z = 0.028 * Math.sin(now / 730 + i);
      }
    });
    for (const [id, g] of objetos)
      if (id.startsWith("r"))
        g.visible =
          (!w.recursos[Number(id.slice(1))].volta || g.userData.caiu) &&
          g.position.distanceTo(cam.position) < [25, 36, 48][nivel];
    const eu = objetos.get("p" + w.eu.id);
    if (eu) {
      if (costas.parent !== eu) eu.add(costas, mochila);
      mochila.visible = w.modo === 0;
      const livre = !nado && !barco && w.eu.equipado !== "mãos";
      costas.visible = !livre || w.eu.equipado !== "machado";
      const modelo = eu.children[0];
      if (!modelo.getObjectById(suporte.id)) {
        modelo.getObjectByName("empunhadura")?.add(suporte);
      }
      suporte.visible = livre;
      cana.visible = w.eu.equipado === "vara";
      cana.children[1].visible = linha;
      naMao.visible = !cana.visible;
      const levantar = t < 0.22 ? Math.sin((t / 0.22) * Math.PI) : 0;
      naMao.rotation.set(
        Math.PI / 2 + golpe * 0.84 - levantar * 0.55,
        Math.PI / 2,
        0,
        "ZXY",
      );
      const distancia = Math.hypot(x - antesX, z - antesZ);
      if (!barco) fasePasso += Math.min(0.6, distancia) * 4.1;
      ritmo = T.MathUtils.damp(
        ritmo,
        !barco && distancia > 0.001 ? 1 : 0,
        15,
        dt,
      );
      modelo.userData.andar?.(
        Math.sin(fasePasso) * ritmo * 0.46,
        livre,
        golpe + levantar * 0.89,
        nado,
        !!barco,
        fasePasso,
        ritmo,
        distancia > 0.001,
        rampa,
        livre && cana.visible,
      );
      eu.visible = terceira && w.eu.vida > 0;
      eu.position.copy(cam.position);
      eu.position.y -= 1.7;
      if (eu.userData.nado === undefined) eu.rotation.y = yaw + Math.PI;
      if (nado || (!barco && !livre && delta.lengthSq() && !projeto)) {
        if (delta.lengthSq() > 0) {
          const rumo = Math.atan2(delta.x, delta.z) - eu.rotation.y;
          eu.rotation.y +=
            Math.atan2(Math.sin(rumo), Math.cos(rumo)) *
            (1 - Math.exp(-9 * dt));
        }
      } else eu.rotation.y = yaw + Math.PI;
      if (barco) sentar(eu, w.eu.barco, w.eu.id);
      else {
        if (canvas.dataset.remos) delete canvas.dataset.remos;
        nadar(eu, nado, dt, now);
      }
      if (livre && cana.visible) {
        suporte.getWorldQuaternion(cana.quaternion).invert();
        orientacao.setFromEuler(
          eixosVara.set(
            (linha ? 0.16 : 0.41) + 0.022 * Math.sin(fasePasso) * ritmo,
            eu.rotation.y + Math.PI,
            0,
            "YXZ",
          ),
        );
        cana.quaternion.multiply(orientacao);
      }
      canvas.dataset.sentado = String(!!barco);
      costas.position.set(
        0,
        1.25,
        mochila.visible ? -0.356 : nado ? -0.21 : -0.18,
      );
      costas.rotation.set(0, 0, -0.74);
      if (canvas.dataset.nado !== String(nado))
        canvas.dataset.nado = String(nado);
    }
    machado.visible =
      !terceira && !nado && w.eu.equipado !== "mãos" && !barco && !vara.visible;
    if (terceira) {
      if (externa.aspect !== cam.aspect) {
        externa.aspect = cam.aspect;
        externa.updateProjectionMatrix();
      }
      const inclinacao = T.MathUtils.clamp(
        pitch - (nado ? 0.4 : 0.22),
        -1.1,
        nado ? -0.12 : 0.28,
      );
      const alvo = direcao.copy(cam.position);
      alvo.y -= nado ? 0.02 : barco ? 0.56 : 0.34;
      const atraso = new T.Vector3(
        Math.sin(yaw) * Math.cos(inclinacao),
        -Math.sin(inclinacao),
        Math.cos(yaw) * Math.cos(inclinacao),
      );
      atraso.multiplyScalar(3.65);
      atraso.x += 0.48 * Math.cos(yaw);
      atraso.z -= 0.48 * Math.sin(yaw);
      // Reter a câmera do lado do jogador ao passar perto de uma parede, encosta ou árvore.
      let limite = 1;
      // Em interiores, mantenha a câmera sob as vigas ao inclinar a visão.
      if (atraso.y > 0)
        w.obras.forEach((o, i) => {
          if (o.tipo !== "Teto" || !o.vida || o.desmontada) return;
          const teto = objetos.get("o" + i);
          if (teto?.userData.interior)
            limite = Math.min(
              limite,
              (teto.position.y + 2.25 - alvo.y) / atraso.y,
            );
        });
      for (let j = 1; j <= 16; j++) {
        const f = j / 16,
          u = x + atraso.x * f,
          v = z + atraso.z * f,
          h = alvo.y + atraso.y * f;
        if (h < Math.max(mar.position.y, solo(u, v)) + 0.24) {
          limite = (j - 1) / 16;
          break;
        }
      }
      const frente = passagem(
        w,
        { x, z, id: w.eu.id, barco: w.eu.barco, ilimitado: w.eu.ilimitado },
        { x: x + atraso.x, z: z + atraso.z },
        0.12,
        w.agora,
      );
      if (frente < 1) limite = Math.min(limite, frente - 0.04);
      externa.position
        .copy(alvo)
        .addScaledVector(atraso, Math.max(0.014, limite));
      externa.lookAt(
        alvo.addScaledVector(cam.getWorldDirection(new T.Vector3()), 1.85),
      );
    }
    if (nado && eu && terceira)
      canvas.dataset.postura =
        eu.rotation.x > 1.2 && costas.visible && !suporte.visible
          ? "horizontal"
          : "transição";
    else delete canvas.dataset.postura;
    const vista = terceira ? "terceira" : "primeira";
    if (canvas.dataset.camera !== vista) canvas.dataset.camera = vista;
    if (scene.fog instanceof T.Fog && regiao(x, z) === 7) {
      scene.fog.far = Math.min(42, scene.fog.far);
      scene.fog.near = 6;
      luz.intensity *= 0.56;
    }
    sombras.atualizar(objetos, cam.position, mar.position.y);
    try {
      renderer.render(scene, terceira ? externa : cam);
    } catch (e) {
      console.error("Desenho da cena 3D", e);
      renderer.setAnimationLoop(null);
      recuperar?.();
      return;
    }
    if (!canvas.dataset.pronto || frames === 1) {
      canvas.dataset.triangulos = String(renderer.info.render.triangles);
      canvas.dataset.chamadas = String(renderer.info.render.calls);
    }
    if (!canvas.dataset.pronto && !renderer.getContext().isContextLost())
      canvas.dataset.pronto = "1";
  });
  return {
    prever(tipo: string, angulo: number, fixo?: Ponto) {
      encaixe = tipo ? fixo : undefined;
      projeto = tipo;
      rumoProjeto = angulo;
    },
    foco,
    recurso,
    caixa,
    atacar,

    animal: () => perto(w.fauna, (a) => !(a.volta && a.volta > w.agora)),
    obra,
    ponto,
    coletar,
    camera() {
      terceira = !terceira;
    },
    pular() {
      if (!nado && vel === 0) vel = 5;
    },
    tecla(codigo: string, ligada: boolean) {
      if (ligada) teclas.add(codigo);
      else teclas.delete(codigo);
    },
    posicao: () => ({ x: cam.position.x, z: cam.position.z, yaw }),
    vista: () => ({ yaw, pitch, terceira }),
    qualidade(q: number) {
      auto = q < 0;
      perfil(auto ? (leve ? 0 : 1) : q);
    },
    fechar() {
      fechado = true;
      window.clearTimeout(reinicio);
      som.fechar();
      lascas.material.dispose();
      renderer.setAnimationLoop(null);
      resize.disconnect();
      socket.off("folego", atualizarNado);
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
      objetos.forEach((g) => {
        g.userData.simbolo?.dispose();
        liberar(g);
      });
      mats.forEach((m) => m.dispose());
      gotas.dispose();
      chuva.material.dispose();
      sombras.fechar();
      ambiente.fechar();
      metal.dispose();
      sol.shadow.dispose();
      aviso.remove();
      faces.forEach((t) => t.dispose());
      manchas.dispose();
      pelagem.dispose();
      madeira.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
