const { passagem } = require("../../src/lib/fisica");
const ilhas = require("../../src/lib/ilhas.json");
const { exigir } = require("./regras");
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const {
  costa,
  rio,
  regiao,
  superficie,
  transitavel,
} = require("../../src/lib/relevo");
const margem = (x, z) => -costa(x, z, regiao(x, z));
const ilha = (x, z) => (margem(x, z) > 0 ? -1 : regiao(x, z));
const doce = (x, z) => ilha(x, z) >= 0 && rio(x, z, regiao(x, z)) < 0;
const agua = (x, z) => ilha(x, z) < 0 || doce(x, z);
const frota = {
  Jangada: [1, 250, 3],
  Canoa: [1, 100, 6],
  Pesqueiro: [2, 180, 5],
  Barco: [3, 600, 5],
  Veleiro: [5, 2000, 7],
};
const barco = (o) => o && Object.hasOwn(frota, o.tipo);
const especies = [
  ["Ovelha", "Cabra", "Coelho"],
  ["Cervo", "Lobo", "Javali"],
  ["Cabra", "Galinha"],
  ["Cabra", "Lobo"],
  ["Vaca", "Cavalo", "Galinha", "Ovelha"],
  ["Cervo", "Coelho"],
  ["Cabra", "Coelho"],
  ["Lobo", "Javali"],
  ["Cabra", "Cervo"],
];
const { nadavel: profunda, cascoLivre } = require("../../src/lib/relevo");
function diversidade(w) {
  if (w.faunaExtra) return;
  for (const [ilha, tipo, dx, dz] of [
    [0, "Lhama", -5, -5],
    [0, "Onça-pintada", 16, 10],
    [1, "Onça-pintada", 7, -5],
    [3, "Lhama", -8, 4],
    [4, "Lhama", 6, 6],
    [5, "Onça-pintada", 7, 4],
  ]) {
    const [, x, z] = ilhas[ilha];
    w.fauna.push({ ilha, tipo, x: x + dx, z: z + dz });
  }
  w.faunaExtra = true;
}
const { raioAnimal } = require("../../src/lib/expedicao");
function apoio(q) {
  return (
    Math.hypot(
      superficie(q.x + 0.4, q.z) - superficie(q.x - 0.4, q.z),
      superficie(q.x, q.z + 0.4) - superficie(q.x, q.z - 0.4),
    ) < 0.62
  );
}
function separar(w, now, ativos) {
  const ocupados = ilhas.map(() => []);
  for (const [i, a] of w.fauna.entries()) {
    if (a.volta > now) continue;
    const grupo = ocupados[a.ilha],
      raio = raioAnimal(a.tipo);
    const livre = (q) =>
      ilha(q.x, q.z) === a.ilha &&
      !doce(q.x, q.z) &&
      apoio(q) &&
      !grupo.some((b) => dist(q, b) < raio + raioAnimal(b.tipo) + 0.14) &&
      !ativos.some((p) => p.vida && dist(q, p) < raio + 0.42);
    if (!livre(a)) {
      const [, cx, cz] = ilhas[a.ilha];
      // Busca radial local. Partidas antigas também podem ter animais fora da ilha.
      for (let j = 1; j <= 360; j++) {
        const ang = i * 1.37 + j * 2.39996,
          d = 0.37 * Math.sqrt(j);
        const q = {
          x: (j < 160 ? a.x : cx) + d * Math.cos(ang),
          z: (j < 160 ? a.z : cz) + d * Math.sin(ang),
        };
        if (livre(q)) {
          Object.assign(a, q);
          break;
        }
      }
    }
    grupo.push(a);
  }
}
function garantirIlhas(w) {
  diversidade(w);
  if (w.expedicao === ilhas.length) return;
  separar(w, 0, []);
  // Completa mapas antigos sem mudar os índices usados por clientes e NPCs.
  ilhas.forEach(([, x, z], i) => {
    const locais = w.recursos.filter((r) => ilha(r.x, r.z) === i);
    for (const tipo of ["tronco", "fibra", "pedra"]) {
      let faltam =
        (tipo === "tronco" ? 4 : 2) -
        locais.filter((r) => r.tipo === tipo).length;
      for (let j = 0; faltam > 0 && j < 180; j++) {
        const d = 6 + j * 0.07,
          q = { x: x + d * Math.cos(2.4 * j), z: z + d * Math.sin(2.4 * j) };
        if (
          agua(q.x, q.z) ||
          locais.some((r) => dist(q, r) < 1.6) ||
          w.obras.some((o) => dist(q, o) < 2)
        )
          continue;
        w.recursos.push({ ...q, tipo, golpes: 0 });
        locais.push(q);
        faltam--;
      }
    }
  });
  w.expedicao = ilhas.length;
}
function iniciar(w, t) {
  if (w.modo >= 3) return;
  if (w.ilhas) {
    w.ilhas = ilhas;
    garantirIlhas(w);
    return;
  }
  w.ilhas = ilhas;
  w.dias = t.dias;
  w.semente = t.id || 1;
  w.fauna = [];
  w.hortas = [];
  w.pactos = [];
  let n = w.semente;
  const rnd = () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  ilhas.forEach(([, x, z, r], i) => {
    for (let j = 0; j < 6; j++) {
      const a = j * 1.047;
      w.fauna.push({
        x: x + Math.sin(a) * 9,
        z: z + Math.cos(a) * 9,
        ilha: i,
        tipo: especies[i][j % especies[i].length],
      });
    }
    if (!i) return;
    for (let j = 0; j < (i === 1 ? 100 : 48); j++) {
      const a = rnd() * 6.28,
        d = 4 + rnd() * (r - 6),
        u = x + d * Math.cos(a),
        v = z + d * Math.sin(a);
      if (!agua(u, v) && Math.abs(u - x) > 1.2 && Math.abs(v - z) > 1.2)
        w.recursos.push({
          x: u,
          z: v,
          golpes: 0,
          tipo:
            j % 3 === 0
              ? "tronco"
              : j % 5 === 0
                ? "fibra"
                : j % 4 === 0
                  ? "alimento"
                  : i === 1
                    ? "tronco"
                    : i === 3
                      ? "minério"
                      : "pedra",
        });
    }
  });
  garantirIlhas(w);
}
function preparar(p) {
  p.vitais ??= { energia: 100, fome: 0, sede: 0, resistencia: 100 };
  for (const k of [
    "água",
    "peixe",
    "refeição",
    "leite",
    "semente",
    "vara",
    "rede",
    "viga",
    "remo",
    "tecido",
  ])
    p.mochila[k] ??= k === "água" ? 2 : k === "semente" ? 3 : 0;
}
function atualizar(w, now, online) {
  if (!w.ilhas) return;
  const ativos = Object.values(w.jogadores).filter((p) => online.has(p.id));
  for (const p of ativos) {
    preparar(p);
    const v = p.vitais;
    v.fome = Math.min(100, v.fome + (w.modo === 0 ? 0.78 : 0.22));
    v.sede = Math.min(
      100,
      v.sede +
        (w.modo === 0
          ? w.clima === "Sol"
            ? 0.88
            : 0.65
          : w.clima === "Sol"
            ? 0.32
            : 0.17),
    );
    v.energia = Math.max(
      0,
      v.energia - (v.sede > 75 || v.fome > 75 ? 0.85 : 0.12),
    );
    const recuperavel =
      Math.max(v.sede, v.fome) >= 95
        ? 0
        : Math.max(v.sede, v.fome) > 75
          ? 35
          : 75;
    if (!p.nadando && !p.barco && v.energia < recuperavel)
      v.energia = Math.min(recuperavel, v.energia + 4);
    v.resistencia = Math.min(v.energia, v.resistencia + 2);
  }
  for (const [i, a] of w.fauna.entries()) {
    if (a.volta > now) continue;
    const perto = ativos.find((p) => dist(p, a) < 5),
      dono = ativos.find((p) => a.dono === p.id);
    const [, x, z, r] = ilhas[a.ilha],
      ang = (i % 3) + w.passo * 0.25;
    let dx = Math.sin(ang) * 0.75,
      dz = Math.cos(ang) * 0.75;
    a.estado = w.passo % 7 < 2 ? "Pastando" : "Caminhando";
    if (dono && dist(dono, a) > 2) {
      dx = dono.x - a.x;
      dz = dono.z - a.z;
      a.estado = "Seguindo";
    } else if (perto && !a.dono) {
      const sinal = ["Onça-pintada", "Lobo", "Javali"].includes(a.tipo)
        ? -1
        : 1;
      dx = (a.x - perto.x) * sinal;
      dz = (a.z - perto.z) * sinal;
      a.estado = sinal === 1 ? "Fugindo" : "Defendendo";
      if (sinal < 0 && dist(a, perto) < 2)
        perto.vitais.energia = Math.max(0, perto.vitais.energia - 3);
    } else if (w.passo % 7 < 2) continue;
    const distancia = Math.hypot(dx, dz);
    const limite = ["Defendendo", "Seguindo"].includes(a.estado)
      ? Math.min(1.4, Math.max(0, distancia - raioAnimal(a.tipo) - 0.47))
      : 1.4;
    if (!limite) continue;
    const f = Math.max(1, distancia / limite),
      u = a.x + dx / f,
      v = a.z + dz / f;
    if (
      Math.hypot(u - x, v - z) < r - 2 &&
      !agua(u, v) &&
      apoio({ x: u, z: v }) &&
      transitavel(a, { x: u, z: v }) &&
      passagem(w, a, { x: u, z: v }, 0.29, now) === 1
    ) {
      a.x = u;
      a.z = v;
    }
  }
  separar(w, now, ativos);
  if (["Chuva", "Tempestade"].includes(w.clima) && w.passo % 8 === 0)
    for (const o of w.obras)
      if (
        o.vida > 1 &&
        (o.solo === "Areia" ||
          (w.clima === "Tempestade" && o.solo === "Solo") ||
          (barco(o) && !o.ancora))
      ) {
        o.vida--;
        if (
          barco(o) &&
          w.clima === "Tempestade" &&
          !o.ancora &&
          w.regras?.perda &&
          o.carga &&
          w.passo % 24 === 0
        ) {
          for (const k of Object.keys(o.carga))
            o.carga[k] -= Math.floor((o.carga[k] * w.regras.perda) / 100);
        }
      }
}
const receitas = {
  vara: { tronco: 1, fibra: 1 },
  rede: { fibra: 3 },
  viga: { tábua: 2 },
  remo: { tábua: 1 },
  tecido: { fibra: 2 },
};
function executar(w, p, b, now, online) {
  exigir(w.ilhas, "Apenas no arquipélago.");
  preparar(p);
  const m = p.mochila,
    v = p.vitais,
    o = w.obras[p.barco - 1],
    a = w.fauna[b.indice];
  const perto = (tipo) =>
    w.obras.some((r) => r.tipo === tipo && r.vida && dist(r, p) < 5);
  const consumir = (k, n = 1) => {
    exigir(m[k] >= n, "Falta " + k);
    m[k] -= n;
  };
  const animal = () =>
    exigir(a && !(a.volta > now) && dist(p, a) < 5, "Aproxime-se do animal.");
  const costa = margem(p.x, p.z);
  switch (b.tipo) {
    case "água":
      exigir(
        perto("Poço") ||
          perto("Reservatório") ||
          Array.from({ length: 24 }, (_, i) => i * 0.262).some((t) =>
            doce(p.x + Math.sin(t) * 2, p.z + Math.cos(t) * 2),
          ),
        "Procure uma nascente ou poço. O oceano é salgado.",
      );
      m.água++;
      break;
    case "beber":
      consumir("água");
      v.sede = Math.max(0, v.sede - 40);
      break;
    case "comer": {
      const k = ["refeição", "leite", "alimento", "frutas", "vegetais"].find(
        (k) => m[k] > 0,
      );
      exigir(k, "Procure alimento, frutas ou vegetais.");
      consumir(k);
      v.fome = Math.max(0, v.fome - (k === "refeição" ? 60 : 25));
      v.energia = Math.min(100, v.energia + 20);
      break;
    }
    case "preparar":
      exigir(
        perto("Fogueira") || perto("Casa"),
        "Aproxime-se de uma fogueira ou casa.",
      );
      consumir(m.peixe ? "peixe" : "alimento");
      m.refeição++;
      break;
    case "descansar":
      exigir(!p.barco && !p.nadando, "Volte à terra para descansar.");
      v.energia = Math.min(
        100,
        v.energia +
          (perto("Casa") || perto("Fogueira") || perto("Cama") ? 65 : 12),
      );
      v.resistencia = v.energia;
      break;
    case "lançar":
      exigir(
        !p.nadando && ((m.vara && p.equipado === "vara") || m.rede),
        "Na margem, equipe a vara ou fabrique uma rede.",
      );
      exigir(
        p.barco ||
          costa >= -3 ||
          Math.hypot(p.x + 15, p.z + 7) < 8 ||
          (Math.abs(p.x - 12) < 4 && p.z < 4 && p.z > -26),
        "Aproxime-se de uma margem.",
      );
      p.pesca = now + 2500 + Math.floor(Math.random() * 2800);
      break;
    case "puxar":
      exigir(
        !p.nadando && ((m.vara && p.equipado === "vara") || m.rede),
        "Equipe a vara ou rede.",
      );
      exigir(
        p.pesca && now >= p.pesca && now < p.pesca + 5500,
        "Recolha durante a fisgada.",
      );
      p.pesca = 0;
      m.peixe += (m.rede ? 2 : 1) + (costa > 6 ? 1 : 0);
      w.eventos.unshift(
        p.nome +
          " pescou " +
          (costa > 6
            ? "um peixe raro"
            : w.clima === "Chuva"
              ? "uma carpa"
              : "uma tilápia"),
      );
      w.eventos.length = Math.min(w.eventos.length, 16);
      break;
    case "descartar":
      exigir(typeof b.item === "string" && Object.hasOwn(m, b.item));
      consumir(b.item);
      break;
    case "desequipar":
      p.equipado = "mãos";
      break;
    case "regar": {
      const h = w.hortas.find((h) => dist(h, p) < 3 && h.pronta > now);
      exigir(h, "Procure um plantio em crescimento.");
      consumir("água");
      h.pronta = Math.max(now, h.pronta - 15000);
      break;
    }
    case "plantar":
      exigir(
        !agua(p.x, p.z) && !w.hortas.some((h) => dist(p, h) < 1.6),
        "Busque terra livre.",
      );
      consumir("semente");
      consumir("água");
      w.hortas.push({
        x: p.x,
        z: p.z,
        dono: p.id,
        pronta:
          now +
          (w.clima === "Chuva" ? 30000 : 60000) * Math.min(3, w.dias / 10),
      });
      break;
    case "colher": {
      const i = w.hortas.findIndex((h) => dist(p, h) < 3 && h.pronta <= now);
      exigir(i >= 0, "Cultivo distante ou em crescimento.");
      w.hortas.splice(i, 1);
      m.alimento += 3;
      m.semente += 2;
      break;
    }
    case "domar":
      animal();
      exigir(
        !a.dono &&
          !["Onça-pintada", "Lobo", "Javali", "Cervo"].includes(a.tipo),
        "Não domesticável.",
      );
      consumir("alimento");
      a.dono = p.id;
      break;
    case "ordenhar":
      animal();
      exigir(
        a.dono === p.id &&
          ["Cabra", "Vaca", "Ovelha"].includes(a.tipo) &&
          !(a.ordenha > now),
        "Requer animal próprio e intervalo de um minuto.",
      );
      a.ordenha = now + 60000;
      m.leite++;
      break;
    case "caçar":
      animal();
      exigir(!a.dono, "Animal protegido.");
      a.volta = now + 180000;
      m.alimento += 2;
      if (w.modo === 0) {
        m.carne++;
        m.couro++;
        if (a.tipo === "Ovelha") m.lã++;
      }
      break;
    case "ancorar":
      exigir(o?.piloto === p.id, "Apenas o piloto.");
      o.ancora = !o.ancora;
      break;
    case "guardar":
    case "buscar": {
      const deposito =
        o ||
        w.obras.find((r) => r.tipo === "Armazém" && r.vida && dist(p, r) < 4);
      exigir(
        deposito && typeof b.item === "string" && Object.hasOwn(m, b.item),
        "Procure um armazém ou barco.",
      );
      exigir(
        deposito.vida &&
          (deposito.dono === p.id ||
            (o && p.barco && !o.teste) ||
            (deposito.teste && p.ilimitado)),
        "Depósito privado.",
      );
      const carga = (deposito.carga ??= {});
      if (b.tipo === "guardar") {
        exigir(
          require("../../src/lib/estrategia").peso({
            ...carga,
            [b.item]: (carga[b.item] || 0) + 1,
          }) <=
            ((o ? frota[o.tipo][1] : 800) * (w.regras?.cargaPct || 100)) / 100,
          "Lotado.",
        );
        consumir(b.item);
        carga[b.item] = (carga[b.item] || 0) + 1;
      } else {
        exigir(carga[b.item] > 0, "Sem estoque.");
        carga[b.item]--;
        m[b.item]++;
      }
      break;
    }
    case "aliança":
      exigir(
        w.jogadores[b.alvo] && p.id !== b.alvo && online.has(b.alvo),
        "Escolha outro participante online.",
      );
      if (!w.pactos.some(([x, y]) => x === p.id && y === b.alvo))
        w.pactos.push([p.id, b.alvo]);
      break;
    default:
      exigir(false, "Ação desconhecida.");
  }
}
module.exports = {
  profunda,
  cascoLivre,
  iniciar,
  preparar,
  executar,
  atualizar,
  agua,
  barco,
  ilha,
  ilhas,
  margem,
  frota,
  receitas,
};
