"use client";
import { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";
import {
  FiMap,
  FiUsers,
  FiMaximize,
  FiMinimize,
  FiX,
  FiCompass,
  FiHeart,
  FiDroplet,
  FiZap,
  FiSettings,
  FiSunrise,
  FiFlag,
  FiCheck,
  FiBox,
} from "react-icons/fi";
import {
  GiBackpack,
  GiSickle,
  GiMachete,
  GiWoodAxe,
  GiSpade,
  GiHandSaw,
  GiHammerNails,
  GiFishingPole,
  GiAppleSeeds,
  GiWoodPile,
} from "react-icons/gi";
import * as G from "../../lib/travessia";
import { caminhada } from "./caminhada";
import { personagem, materiaisFaciais, liberar } from "./avatar";
import { renderizadorEconomico } from "./leve";
import { gpu } from "./gpu";
import * as T from "three";
import s from "./jornada.module.css";
const icones = [
  GiSickle,
  GiMachete,
  GiWoodAxe,
  GiSpade,
  GiHandSaw,
  GiHammerNails,
  GiFishingPole,
];
const paineis = {
  Mapa: FiMap,
  Equipe: FiUsers,
  Mochila: GiBackpack,
  Acampamento: FiBox,
  Ajustes: FiSettings,
};
const setas = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
function rosa(a) {
  return ((Math.round((a * 4) / Math.PI) % 8) + 8) % 8;
}
function tempo(n) {
  return Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
}
function Foto({ grupo }) {
  const [pagina, virar] = useState(0),
    paginas = Math.ceil(grupo.length / 10);
  return (
    <>
      <Retrato grupo={grupo} pagina={pagina} />
      {paginas > 1 && (
        <button onClick={() => virar((pagina + 1) % paginas)}>
          Ver próximo grupo · {pagina + 1}/{paginas}
        </button>
      )}
    </>
  );
}
function Retrato({ grupo, pagina }) {
  const el = useRef(null);
  useEffect(() => {
    let r;
    try {
      r = gpu(true);
    } catch {
      try {
        r = renderizadorEconomico();
      } catch {
        return;
      }
    }
    const cena = new T.Scene(),
      cam = new T.PerspectiveCamera(32, 2.6, 0.1, 42),
      faces = materiaisFaciais();
    if (!r.isWebGLRenderer) {
      cena.background = new T.Color(0x292e2a);
      cena.fog = new T.Fog(0x292e2a, 25, 42);
    }
    const sol = new T.DirectionalLight(0xffdfac, 2.1);
    sol.position.set(3, 6, 3);
    cena.add(sol, new T.HemisphereLight(0xfff8ed, 0x829e92, 2));
    const participantes = grupo.slice(pagina * 10, pagina * 10 + 10);
    const cols = Math.min(6, participantes.length),
      filas = Math.ceil(participantes.length / cols);
    participantes.forEach((p, k) => {
      const g = personagem(p.visual || undefined, faces, true);
      g.position.set(
        ((k % cols) -
          (Math.min(cols, participantes.length - Math.floor(k / cols) * cols) -
            1) /
            2) *
          0.68,
        Math.floor(k / cols) * 0.7,
        -Math.floor(k / cols) * 0.8,
      );
      cena.add(g);
    });
    const h = 0.9 + (filas - 1) * 0.3;
    cam.position.set(
      0,
      h + 0.12,
      Math.max(3.65 + (filas - 1) * 1.5, cols * 0.62),
    );
    cam.lookAt(0, h, 0);
    r.setSize(960, 370, false);
    el.current.append(r.domElement);
    // A foto é estática. Renderize na montagem e após o carregamento dos rostos.
    let quadros = 0;
    r.setAnimationLoop(() => {
      r.render(cena, cam);
      if ((faces.every((t) => t.image) && quadros > 1) || quadros > 18) {
        r.domElement.dataset.retrato = "1";
        r.setAnimationLoop(null);
      }
      quadros++;
    });
    return () => {
      r.setAnimationLoop(null);
      liberar(cena);
      faces.forEach((t) => t.dispose());
      r.dispose();
      r.forceContextLoss();
      r.domElement.remove();
    };
  }, [grupo, pagina]);
  return <div className={s.foto} ref={el} />;
}
function Final({ f, sair, treino, reiniciar }) {
  const sum = (k) => f.grupo.reduce((t, p) => t + p[k], 0);
  return (
    <div className={s.final}>
      <FiSunrise size={34} />
      <small>{treino ? "Ensaio · sem recompensa real" : f.nome}</small>
      <h2>Ninguém ficou para trás</h2>
      <Foto grupo={f.grupo} />
      <strong>Monte da Promessa · {f.premio}</strong>
      <p>{f.nomes.join(" → ")}</p>
      <p>
        {sum("total")} {f.unidade}{" "}
        {f.unidade === "minutos" &&
          " · " + (sum("total") / 60).toFixed(1) + " h"}{" "}
        · {f.pontes} pontes · {sum("metros")} m · {sum("trilhas")} obstáculos ·{" "}
        {sum("partilhas")} partilhas
      </p>
      {f.grupo.map((a) => (
        <details key={a.id}>
          <summary>
            {a.nome} · {a.total} {f.unidade} · {a.instaladas} peças · {a.ajudas}{" "}
            ajudas
          </summary>
          {a.titulos.join(" · ")}
        </details>
      ))}
      <p>Um ampara o outro na queda. Cada pessoa faz parte do mesmo corpo.</p>
      <small>Eclesiastes 4:9–10 · Gálatas 6:2 · Romanos 12:4–5</small>
      <div>
        {treino && <button onClick={reiniciar}>Reiniciar treino</button>}
        <button onClick={sair}>Voltar aos jogos</button>
      </div>
    </div>
  );
}
function Carta({ w, pos }) {
  const p = w.eu,
    m = w.mapa;
  return (
    <>
      <p>Norte ↑ · áreas escuras ainda não exploradas</p>
      <svg
        className={s.map}
        viewBox={[-39, pos.z - 43, 78, 86].join(" ")}
        aria-label="Áreas exploradas"
      >
        {Object.keys(p.vistos).map((k) => {
          const [u, v] = k.split("/").map(Number),
            x = u * 3,
            z = v * 3;
          const q = G.celula(m, p.rota, x, z),
            t = G.relevo(m, x, z);
          return (
            <rect
              key={k}
              x={x - 1.5}
              y={z - 1.5}
              width="3.05"
              height="3.05"
              rx=".3"
              fill={
                t.borda < 0 || t.riacho
                  ? "#358399"
                  : q && w.trilhas[q.id]
                    ? "#d9b67f"
                    : t.y > 2
                      ? "#817660"
                      : "#47644b"
              }
            />
          );
        })}
        {w.placas.map((a, k) => (
          <circle key={k} cx={a.x} cy={a.z} r=".8" fill="#f58e54">
            <title>
              {a.nome} · {a.item}
            </title>
          </circle>
        ))}
        {w.jogadores
          .filter((a) => a.x != null && a.id !== p.id)
          .map((a) => (
            <circle key={a.id} cx={a.x} cy={a.z} r=".95" fill="#81ecd2" />
          ))}
        <path
          d="M0 -2.1L1.4 1.4 0 .85 -1.4 1.4Z"
          fill="#ffe1a4"
          transform={`translate(${pos.x} ${pos.z}) rotate(${(-pos.yaw * 180) / Math.PI})`}
        />
      </svg>
      <small>
        Areia · trilha aberta　 Verde · mata　 Azul · água　 Laranja · sinais
      </small>
    </>
  );
}
export default function Jornada({ id, treino = false, sair, arquivo = "" }) {
  const [w, set] = useState(null),
    [fim, encerrar] = useState(null),
    [aviso, msg] = useState(""),
    [erro, falha] = useState(""),
    [menu, abrir] = useState(""),
    [tela, expandir] = useState(false),
    [qual, qualidade] = useState("Móvel"),
    [tentativa, tentar] = useState(0),
    [pos, olhar] = useState({ x: 0, z: 0, yaw: 0 }),
    [qtd, q] = useState(5),
    [dias, dd] = useState(30),
    [n, nn] = useState(5);
  const jogo = useRef(null),
    raiz = useRef(null),
    motor = useRef(null),
    socket = useRef(null),
    ctrl = useRef({ mx: 0, my: 0, pausa: false }),
    atual = useRef(null);
  const pronto = !!w && !fim;
  const sairSala = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    sair();
  };
  useEffect(() => {
    if (arquivo) {
      fetch("/api/a6b7e9c4f" + arquivo + "/cerimonia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ temporada: id }),
      })
        .then((a) => a.json())
        .then((a) => (a.grupo ? encerrar(a) : msg(a.error)))
        .catch(() => msg("Não foi possível recuperar a cerimônia."));
      return;
    }
    const a = io({
      path: "/api/a6b7e9c4f/sala",
      addTrailingSlash: false,
      transports: ["polling"],
      auth: {
        temporada: id,
        treino: treino ? "Ninguém Fica Para Trás" : undefined,
      },
      forceNew: true,
    });
    socket.current = a;
    a.on("estado", (v) => {
      if (!v.jornada) return;
      if (
        !atual.current ||
        atual.current.eu.retorno !== v.eu.retorno ||
        G.dist(v.eu, ctrl.current.pos || v.eu) > 5
      )
        motor.current?.mover(v.eu.x, v.eu.z);
      atual.current = v;
      motor.current?.estado(v);
      set(v);
      encerrar((antes) =>
        v.cerimonia
          ? antes?.quando === v.cerimonia.quando
            ? antes
            : v.cerimonia
          : null,
      );
    })
      .on("corrigir", (v) => motor.current?.mover(v.x, v.z))
      .on("aviso", msg)
      .on("connect_error", () => msg("Aguardando conexão com a sala…"))
      .on("movimento", (v) => {
        const p = atual.current?.jogadores.find((a) => a.id === v.id);
        if (p) Object.assign(p, v);
      })
      .on("disconnect", () =>
        msg("Conexão interrompida. Volte aos jogos para reconectar."),
      );
    return () => {
      a.disconnect();
      atual.current = null;
    };
  }, [id, treino, arquivo]);
  useEffect(() => {
    if (!pronto) return;
    const c = ctrl.current;
    falha("");
    try {
      const a = caminhada(
        jogo.current,
        atual.current,
        qual,
        c,
        (x, z) => socket.current.emit("posicao", { x, z }),
        (v) => {
          c.pos = v;
          olhar(v);
        },
        (e) => {
          if (e !== "restaurado") abrir("");
          if (e === "restaurado") tentar((k) => k + 1);
          else if (e.startsWith("Contexto gráfico") && qual !== "Econômico")
            qualidade("Econômico");
          else falha(e);
        },
      );
      motor.current = a;
      return () => {
        a.fechar();
        motor.current = null;
      };
    } catch (e) {
      falha(e.message);
    }
  }, [pronto, qual, tentativa]);
  useEffect(() => {
    if (!aviso) return;
    const a = setTimeout(() => msg(""), 4400);
    return () => clearTimeout(a);
  }, [aviso]);
  useEffect(() => {
    const voltar = () => expandir(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", voltar);
    return () => {
      document.removeEventListener("fullscreenchange", voltar);
      screen.orientation?.unlock?.();
    };
  }, []);
  async function ampliar() {
    if (tela) {
      expandir(false);
      screen.orientation?.unlock?.();
      if (document.fullscreenElement) await document.exitFullscreen();
      return;
    }
    expandir(true);
    try {
      await raiz.current.requestFullscreen();
      if (navigator.maxTouchPoints) await screen.orientation.lock("landscape");
    } catch {}
  }
  const enviar = (tipo, dados = {}) => {
    if (!socket.current?.connected) {
      msg("Sem conexão com a sala.");
      return;
    }
    socket.current.emit("acao", {
      tipo,
      seq: atual.current.eu.sequencia + 1,
      ...dados,
    });
    if (!["equipar", "ensaio", "aviso"].includes(tipo))
      motor.current?.animar(tipo);
  };
  const simular = (op) => {
    enviar("ensaio", { op, qtd, dias, n });
    abrir("");
  };
  const fechar = () => abrir("");
  const c = ctrl.current;
  c.pausa = !!menu || !!erro;
  c.aerea = treino && menu === "Arquipélago";
  let conteudo;
  if (fim)
    conteudo = (
      <Final
        f={fim}
        sair={sairSala}
        treino={treino}
        reiniciar={() => simular("Reiniciar")}
      />
    );
  else if (!w)
    conteudo = (
      <div className={s.espera}>
        {aviso || "Preparando a jornada…"}
        <button onClick={sair}>Voltar</button>
      </div>
    );
  else {
    const p = w.eu,
      m = w.mapa,
      i = G.trecho(m, pos.z),
      final = i === m.etapas,
      local = G.destino(m, i),
      j = G.lote(m, i, p.rota),
      ponte = w.pontes[j],
      a = pos.alvo,
      bag = p.mochila;
    const perto = (k, d = 4) => G.dist(pos, G.ponto(m, i, k)) < d;
    const alvo = G.dist(pos, local),
      reunidos = w.jogadores.filter((a) => a.chegou[i]).length,
      qt = G.nomes[final ? 5 : i],
      ponto = w.posto || {},
      outros = w.jogadores.filter((a) => a.id !== p.id),
      pilhas = w.pilhas
        .filter((a) => G.dist(a, pos) <= 2.6)
        .sort((a, b) => G.dist(a, pos) - G.dist(b, pos)),
      tora = pilhas.find(
        (a) =>
          a.item === "tronco" && G.dist(a, G.ponto(m, i, "bancada")) <= 2.5,
      ),
      tabua = pilhas.find((a) => a.item === "tábua" && G.dist(a, local) <= 2.5);
    const precisa =
      a &&
      (p.trilhas || p.etapa
        ? a.ferramenta
        : a.tipo === "Capim"
          ? "Foice"
          : "Facão");
    const equipar = (item) => enviar("equipar", { item });
    const fazer = (nome, tipo, dados, item) => ({
      nome: item && item !== p.ferramenta ? "Equipar " + item : nome,
      fn: () =>
        item && item !== p.ferramenta ? equipar(item) : enviar(tipo, dados),
    });
    const batalha = a
      ? fazer(
          a.tipo + " · " + (w.golpes[a.id] || 0) + "/" + a.total,
          "cortar",
          { yaw: pos.yaw, id: a.id },
          precisa,
        )
      : null;
    const acoes = [];
    if (p.carga) acoes.push(fazer("Largar " + p.carga, "soltar"));
    else {
      if (alvo < 3 && !p.chegou[i])
        acoes.push(
          fazer(final ? "Chegar ao Monte" : "Confirmar chegada", "reunir"),
        );
      if (!final) {
        if (alvo <= 2.5 && ponte.feitas < ponte.total && tabua)
          acoes.push(
            fazer(
              "Instalar " + G.trabalhos[ponte.feitas % 7],
              "instalar",
              { ponte: j, encaixe: ponte.feitas, pilha: tabua.id },
              "Martelo",
            ),
          );
        if (perto("bancada", 2.5) && tora)
          acoes.push(
            fazer("Serrar tora", "serrar", { pilha: tora.id }, "Serrote"),
          );
        if (perto("bosque") && ponte.feitas < ponte.total)
          acoes.push(
            fazer(
              "Cortar madeira · " + w.madeira + "/3",
              "madeira",
              {},
              "Machado",
            ),
          );
      }
      for (const item of ["tábua", "tronco"]) {
        const pilha = pilhas.find((a) => a.item === item);
        if (pilha)
          acoes.push(
            fazer(
              "Levar " + (item === "tronco" ? "tora" : item) + " ×" + pilha.n,
              "pegar",
              { pilha: pilha.id },
            ),
          );
      }
      if (batalha) acoes.push(batalha);
    }
    c.usar = () => acoes[0]?.fn();
    const dica = p.carga
      ? p.carga === "tronco"
        ? "Largue a tora junto à bancada"
        : "Largue a tábua junto às bandeiras"
      : final
        ? "Encontre o santuário"
        : perto("bosque")
          ? "Deixe as toras aqui ou leve uma por vez"
          : perto("bancada")
            ? "Serre a tora no chão e recolha a tábua"
            : alvo < 7
              ? ponte.liberada
                ? "Travessia livre"
                : ponte.feitas === ponte.total
                  ? "Ajude quem ainda está a caminho"
                  : "Procure a madeira a sudeste e a bancada a oeste"
              : "Explore o norte · procure duas bandeiras";
    const mover = (e) => {
      const b = e.currentTarget.getBoundingClientRect(),
        x = ((e.clientX - b.left) / b.width) * 2 - 1,
        z = ((e.clientY - b.top) / b.height) * 2 - 1,
        t = Math.max(1, Math.hypot(x, z));
      c.mx = x / t;
      c.my = z / t;
      e.currentTarget.firstChild.style.transform =
        "translate(" + c.mx * 29 + "px," + c.my * 29 + "px)";
    };
    const parar = (e) => {
      c.mx = c.my = 0;
      e.currentTarget.firstChild.style.transform = "";
    };
    const titulo = menu === "Mapa" ? "Carta de exploração" : menu;
    const botao = (label, tipo, item, extra = {}) => (
      <button
        key={tipo + item}
        onClick={() => enviar(tipo, { item, ...extra })}
      >
        {label}
      </button>
    );
    conteudo = (
      <>
        <div ref={jogo} className={s.cena} />
        {c.aerea && !erro ? (
          <div className={s.aerea}>
            <div>
              <strong>Monte da Promessa</strong>
              <p>
                {m.rotas} {m.rotas === 1 ? "rota" : "rotas"} ·{" "}
                {m.rotas * m.etapas + 1} ilhas · treino
              </p>
            </div>
            <button onClick={fechar}>Voltar à trilha</button>
          </div>
        ) : (
          <>
            <div className={s.sombra} />
            <section className={s.objetivo}>
              <small>
                ETAPA {i + 1} / {m.etapas + 1}　·　{w.clima}
              </small>
              <strong>{qt}</strong>
              {ponte && (
                <>
                  <div className={s.linha}>
                    <span>
                      Ponte · {ponte.feitas}/{ponte.total}
                    </span>
                    <span>{ponte.liberada ? "Livre" : "Bloqueada"}</span>
                  </div>
                  <progress value={ponte.feitas} max={ponte.total} />
                </>
              )}
              <button onClick={() => abrir("Equipe")}>
                <FiUsers /> {reunidos}/{w.vagas} reunidos
              </button>
            </section>
            <div className={s.bussola}>
              <span>
                {" "}
                {["N", "NE", "L", "SE", "S", "SO", "O", "NO"][rosa(-pos.yaw)]}
                　·　
                {Math.round((360 - (((pos.yaw * 180) / Math.PI) % 360)) % 360)}°
              </span>
              <b>
                X {Math.round(pos.x)} · N {Math.round(-pos.z)}
              </b>
            </div>
            <div className={s.ferramentas}>
              {Object.entries(paineis).map(([k, Icon]) => (
                <button
                  key={k}
                  onClick={() => abrir(k)}
                  aria-label={k}
                  title={k}
                >
                  <Icon />
                </button>
              ))}
              <button aria-label="Tela cheia" onClick={ampliar}>
                {tela ? <FiMinimize /> : <FiMaximize />}
              </button>
            </div>
            <div className={s.indicadores}>
              <span>
                <FiHeart />
                {Math.ceil(p.vida)}
              </span>
              <span>
                <GiAppleSeeds />
                {Math.floor(p.fome)}
              </span>
              <span>
                <FiDroplet />
                {Math.floor(p.sede)}
              </span>
              <span>
                <FiZap />
                {Math.floor(p.energia)}
              </span>
              <span>
                <FiCompass />
                {p.creditos} · {tempo(p.restante)}
              </span>
            </div>
            <div className={s.mira} />
            <div
              className={s.andar}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                mover(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) mover(e);
              }}
              onPointerUp={parar}
              onPointerCancel={parar}
            >
              <span />
            </div>
            <div className={s.rodape}>
              <p>{dica}</p>
              <div>
                {G.ferramentas.map((item, k) => {
                  const Icon = icones[k];
                  return (
                    <button
                      aria-label={item}
                      title={item}
                      key={item}
                      data-ativa={p.ferramenta === item}
                      disabled={
                        p.carga ||
                        (k > 1 &&
                          !p.trilhas &&
                          !p.chegou[0] &&
                          !p.etapa &&
                          item !== p.emprestada)
                      }
                      onClick={() => equipar(item)}
                    >
                      <Icon />
                    </button>
                  );
                })}
              </div>
              <small>
                {p.carga ? "Nas costas · " + p.carga : p.ferramenta}
              </small>
            </div>
            <div className={s.interagir}>
              {acoes.slice(0, 4).map(({ nome, fn }, k) => (
                <button key={k} onClick={fn}>
                  {k === 0 && <kbd>E</kbd>}
                  {nome}
                </button>
              ))}
              {!acoes.length && (
                <button onClick={() => abrir("Mochila")}>
                  <GiBackpack /> Provisões
                </button>
              )}
            </div>
            {treino && (
              <button
                className={s.ensaio}
                onClick={() => abrir("Treino privado")}
              >
                Simular
              </button>
            )}
            {erro && !menu && (
              <div className={s.erro}>
                <strong>Não foi possível exibir a floresta</strong>
                <p>{erro}</p>
                <button
                  onClick={() => {
                    qualidade("Econômico");
                    tentar((t) => t + 1);
                  }}
                >
                  Recuperar 3D
                </button>
                <button onClick={() => abrir("Equipe")}>Ver progresso</button>
              </div>
            )}
            {menu && (
              <div
                role="dialog"
                aria-label={titulo}
                className={menu === "Mapa" ? s.carta : s.painel}
              >
                <header>
                  <strong>{titulo}</strong>
                  <button aria-label="Fechar" onClick={fechar}>
                    <FiX />
                  </button>
                </header>
                {menu === "Mapa" && <Carta w={w} pos={pos} />}
                {menu === "Mochila" && (
                  <>
                    <h3>{p.creditos} créditos de jornada</h3>
                    <p>
                      {p.total} / {w.jornada.total} {w.jornada.unidade} ·{" "}
                      {p.fracao}/{w.jornada.meta} na próxima meta ·{" "}
                      {p.guardados} antecipados
                    </p>
                    <p>
                      {p.ganhos} liberados · {p.usos} usados · {p.coletas}{" "}
                      coletas
                    </p>
                    <p>
                      Saúde {p.vida} · Fome {Math.floor(p.fome)} · Sede{" "}
                      {Math.floor(p.sede)} · Energia {Math.floor(p.energia)}
                    </p>
                    {G.materiais.map((k) => (
                      <span key={k}>
                        {k} ×{bag[k] || 0}　
                      </span>
                    ))}
                    <div>
                      {botao("Comer fruta", "comer", "fruta")}
                      {botao("Refeição", "comer", "refeição")}
                      {botao("Beber", "beber")}
                      {botao("Encher cantil", "encher")}
                      {botao("Pescar", "pescar")}
                      {botao("Descansar", "descansar")}
                    </div>
                    <p>
                      Pesque com a vara na margem. Corte mato para achar frutas
                      e lenha. O descanso e as provisões não gastam créditos.
                    </p>
                  </>
                )}
                {menu === "Acampamento" && (
                  <>
                    <h3>
                      <GiWoodPile /> Oficina da ponte
                    </h3>
                    <p>
                      1 · Abra um trecho para receber as ferramentas. Na
                      clareira, procure a árvore de corte a sudeste.
                    </p>
                    <p>
                      2 · Dê três golpes com o machado. O crédito é descontado
                      apenas quando o tronco fica pronto.
                    </p>
                    <p>
                      3 · Abra caminho até a bancada antes de transportar. Leve
                      uma tora nas costas, largue junto à bancada e use o
                      serrote. Pegue a tábua, solte entre as bandeiras e use o
                      martelo. Qualquer companheiro pode buscar peças deixadas
                      no chão.
                    </p>
                    {ponte && (
                      <p>
                        Seu trecho ·{" "}
                        {Object.entries(ponte.autores)
                          .map(
                            ([id, n]) =>
                              (w.jogadores.find((p) => p.id === +id)?.nome ||
                                "Participante") +
                              " ×" +
                              n,
                          )
                          .join(" · ") || "Aguardando a primeira peça"}
                      </p>
                    )}
                    {!final && (
                      <>
                        {["abrigo", "fogo", "bau"].map((k) => (
                          <button
                            key={k}
                            disabled={!!ponto[k === "bau" ? "bauPronto" : k]}
                            onClick={() => enviar("construir", { item: k })}
                          >
                            {k === "bau" ? "Baú" : k} · 1 lenha
                          </button>
                        ))}
                        {botao("Cozinhar peixe", "cozinhar")}
                        {botao("Descansar", "descansar")}
                        {ponto.bauPronto &&
                          G.materiais.map((k) => (
                            <div key={k}>
                              {k} · mochila {bag[k] || 0} · baú{" "}
                              {ponto.bau[k] || 0}
                              {botao("Guardar", "guardar", k)}
                              {botao("Retirar", "retirar", k)}
                            </div>
                          ))}
                        {ponto.historico?.slice(0, 10).map((t, k) => (
                          <p key={k}>{t}</p>
                        ))}
                      </>
                    )}
                  </>
                )}
                {menu === "Equipe" && (
                  <>
                    <strong>
                      {reunidos} / {w.vagas} no ponto de encontro
                    </strong>
                    <p>
                      A ponte só abre com todas as peças e chegadas registradas.
                      Quem já chegou pode voltar para ajudar.
                    </p>
                    {[
                      "Preciso de ajuda",
                      "Estou a caminho",
                      "Obstáculo à frente",
                      "Vamos juntos",
                      "Trilha aberta",
                    ].map((a) => botao(a, "aviso", a))}
                    <button onClick={() => enviar("coordenadas")}>
                      Compartilhar coordenadas
                    </button>
                    {w.jogadores.map((a) => (
                      <article key={a.id}>
                        <b>
                          {a.chegou[i] ? <FiCheck /> : <FiFlag />} {a.nome}
                        </b>{" "}
                        · etapa {a.etapa + 1}{" "}
                        {a.pedido
                          ? " · pediu ajuda " +
                            (a.direcao != null
                              ? setas[rosa((a.direcao * Math.PI) / 4 + pos.yaw)]
                              : "")
                          : ""}
                        <p>
                          {a.total} {w.jornada.unidade} · {a.trilhas} trilhas ·{" "}
                          {a.instaladas} peças · {a.ajudas} ajudas
                        </p>
                        {a.id !== p.id &&
                          a.x != null &&
                          G.dist(pos, a) < 4 &&
                          [...G.materiais, p.ferramenta].map((k) =>
                            botao("Oferecer " + k, "ajudar", k, { alvo: a.id }),
                          )}
                      </article>
                    ))}
                    {!treino && p.ilimitado && w.vagas > 2 && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const f = new FormData(e.currentTarget);
                          if (
                            confirm("Registrar a saída definitiva desta vaga?")
                          )
                            enviar("saidaFormal", {
                              alvo: Number(f.get("alvo")),
                              motivo: f.get("motivo"),
                            });
                        }}
                      >
                        <h3>Desistência formal</h3>
                        <select name="alvo">
                          {outros.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.nome}
                            </option>
                          ))}
                          {w.vagas > w.jogadores.length && (
                            <option value={0}>Vaga não preenchida</option>
                          )}
                        </select>
                        <input
                          required
                          placeholder="Motivo da desistência"
                          name="motivo"
                          maxLength={150}
                        />
                        <button>Registrar saída</button>
                      </form>
                    )}
                    {w.eventos.map((a, k) => (
                      <p key={k}>{a}</p>
                    ))}
                  </>
                )}
                {menu === "Ajustes" && (
                  <>
                    <p>
                      WASD ou controle esquerdo para caminhar. Shift para
                      correr. Arraste a câmera para mirar. E ou toque na ação
                      para trabalhar. A primeira trilha libera o kit de
                      ferramentas.
                    </p>
                    <p>
                      {pos.motor} · {qual}
                    </p>
                    {["Alto", "Móvel", "Econômico"].map((k) => (
                      <button
                        onClick={() => {
                          qualidade(k);
                          fechar();
                        }}
                        key={k}
                      >
                        {k}
                      </button>
                    ))}
                    <button onClick={sairSala}>Sair da sala</button>
                  </>
                )}
                {menu === "Treino privado" && treino && (
                  <>
                    <p>
                      Ensaio sem prêmios reais · dia {p.dia} · {w.vagas}{" "}
                      participantes. Reinicie para aplicar duração e vagas.
                    </p>
                    {pos.motor === "webgl2" && (
                      <button onClick={() => abrir("Arquipélago")}>
                        Ver arquipélago
                      </button>
                    )}
                    {[
                      ["Dias", dias, dd, 3650],
                      ["Participantes", n, nn, 40],
                      ["Quantidade", qtd, q, 3650],
                    ].map(([a, b, f, max]) => (
                      <label key={a}>
                        {a}
                        <input
                          type="number"
                          min={a === "Participantes" ? 2 : 1}
                          max={max}
                          value={b}
                          onChange={(e) => f(+e.target.value)}
                        />
                      </label>
                    ))}
                    {[
                      "Reiniciar",
                      "Dia",
                      "Créditos",
                      "Tempo",
                      "Leitura",
                      "Atraso",
                      "Reunir equipe",
                      "Bosque",
                      "Clareira",
                      "Ponte parcial",
                      "Ponte pronta",
                      "Partilha",
                      "Tempestade",
                      "Chegada",
                    ].map((k) => (
                      <button key={k} onClick={() => simular(k)}>
                        {k}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </>
        )}
        {aviso && (
          <p role="status" className={s.aviso}>
            {aviso}
          </p>
        )}
      </>
    );
  }
  return (
    <section
      className={s.jogo}
      ref={raiz}
      data-cheia={tela}
      aria-label="Não Deixe Ninguém Para Trás"
    >
      {conteudo}
    </section>
  );
}
