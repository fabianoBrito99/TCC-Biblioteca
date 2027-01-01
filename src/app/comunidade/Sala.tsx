"use client";
import {
  GiBackpack,
  GiOpenPalm,
  GiWoodAxe,
  GiWoodPile,
  GiFishingHook,
  GiAxeSwing,
  GiJumpAcross,
  GiHammerNails,
  GiSprint,
  GiFishingPole,
} from "react-icons/gi";
import {
  FiMinimize,
  FiMaximize,
  FiCamera,
  FiX,
  FiHeart,
  FiZap,
  FiAnchor,
} from "react-icons/fi";
import Provisoes from "./Provisoes";
import Barra from "./Barra";
import { coberto } from "../../lib/oficina";
import { regiao, terreno } from "../../lib/relevo";
import { local as posicao } from "./toque";
import { Vilarejo } from "./Vilarejo";
import { indiceLocal, peso } from "../../lib/estrategia";
import Mapa from "./Mapa";
import { Laboratorio, Expedicao } from "./Expedicao";
import ProgressoObjetivo from "@/componentes/comunidadeObjetivo/ProgressoObjetivo";
import { io, Socket } from "socket.io-client";
import { useEffect, useState, useRef, useMemo } from "react";
import type { Mundo, Comando, cena, Ponto } from "./mundo";
import styles from "./painel.module.css";
type Catalogo = {
  herois: Record<string, string>;
  cartas: [string, string, number, number][];
  obras: Record<string, number>;
  receitas: Record<string, Record<string, number>>;
  armas: Record<string, number[]>;
  config: {
    modo: string;
    minutos: number;
    desafios: boolean;
    infiltrados: boolean;
  };
  dias: number;
};
export default function Sala({
  id,
  sair,
  treino,
}: {
  id: number;
  treino?: string;
  sair: () => void;
}) {
  const [w, set] = useState<Mundo>(),
    [cat, catalogo] = useState<Catalogo>(),
    [aviso, mensagem] = useState("Conectando…");
  const [alvo, selecionar] = useState(""),
    [obra, planta] = useState("Casa");
  const [rumo, girar] = useState(0);
  const [fixo, fixar] = useState<Ponto>();
  const [canteiro, selecionarObra] = useState(-1),
    [balcao, selecionarLoja] = useState(-1);
  const [leve, modoLeve] = useState(false);
  const [qualidade, definirQualidade] = useState(-1);
  const nivel = useRef(-1);
  const vista = useRef<{ yaw: number; pitch: number; terceira: boolean }>();
  const plantaAtual = useRef<{ tipo: string; rumo: number; fixo?: Ponto }>({
    tipo: "",
    rumo: 0,
  });
  const [carregando, carregar] = useState(true);
  function escolher(nome: string, angulo: number, q?: Ponto) {
    fixar(q);
    girar(angulo);
    if (nome) planta(nome);
    previsualizar(!!nome);
  }
  const [prever, previsualizar] = useState(false);
  const local = useRef<HTMLDivElement>(null),
    socket = useRef<Socket>(),
    motor = useRef<ReturnType<typeof cena>>();
  const quadro = useRef<HTMLDivElement>(null),
    [tela, expandir] = useState(false),
    [tentativa, repetir] = useState(0),
    [falha, erro] = useState("");
  const [bolsa, abrir] = useState(false),
    teclas = ["KeyA", "KeyD", "KeyW", "KeyS"];
  useEffect(() => {
    if (!tela) return;
    function volta() {
      if (!document.fullscreenElement) expandir(false);
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.fullscreenElement) expandir(false);
    }
    document.addEventListener("fullscreenchange", volta);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("fullscreenchange", volta);
      document.removeEventListener("keydown", esc);
      try {
        screen.orientation?.unlock?.();
      } catch {}
      motor.current?.tecla("ShiftLeft", false);
    };
  }, [tela]);
  async function ampliar() {
    abrir(false);
    if (tela) {
      expandir(false);
      if (document.fullscreenElement)
        await document.exitFullscreen().catch(() => {});
      return;
    }
    expandir(true);
    try {
      await quadro.current?.requestFullscreen?.();
    } catch {}
    if (matchMedia("(pointer:coarse)").matches && quadro.current) {
      const o = screen.orientation as ScreenOrientation & {
        lock?: (s: string) => Promise<void>;
      };
      try {
        await o?.lock?.("landscape");
      } catch {
        /* O contêiner CSS já ocupa a tela deitada. */
      }
    }
  }
  const atual = useRef<Mundo>();
  const recebido = useRef(0);
  const [guia, orientar] = useState({
    ilha: -1,
    metros: 0,
    perto: false,
    recurso: -1,
    caixa: -1,
    segundos: 0,
  });
  useEffect(() => {
    const s = io({
      path: "/api/a6b7e9c4f/sala",
      addTrailingSlash: false,
      transports: ["polling"],
      auth: { temporada: id, treino },
      forceNew: true,
    });
    socket.current = s;
    s.on("folego", (nadando: boolean, energia: number) =>
      set((anterior) =>
        anterior
          ? {
              ...anterior,
              eu: {
                ...anterior.eu,
                nadando,
                vitais: { ...anterior.eu.vitais, energia },
              },
            }
          : anterior,
      ),
    );
    s.on("aviso", mensagem)
      .on("connect_error", () => mensagem("Falha na conexão com a sala."))
      .on("disconnect", (motivo) => {
        if (motivo !== "io server disconnect") mensagem("Reconectando…");
      });
    s.on("catalogo", (c) => {
      catalogo(c);
      mensagem("");
    });
    s.on("estado", (estado: Mundo) => {
      recebido.current = performance.now();
      atual.current = estado;
      set(estado);
    });
    return () => {
      s.close();
    };
  }, [id, treino]);
  const agir: Comando = (tipo, dados = {}) => {
    const s = socket.current;
    if (s?.connected && atual.current) {
      mensagem("");
      s.emit("acao", { tipo, ...dados, seq: atual.current.eu.sequencia + 1 });
    }
  };
  useEffect(() => {
    plantaAtual.current = { tipo: prever ? obra : "", rumo, fixo };
    motor.current?.prever(prever ? obra : "", rumo, fixo);
  }, [prever, obra, rumo, fixo]);
  const pronto = !!cat;
  const mostrar = !!w && ![3, 4, 5].includes(w.modo);
  useEffect(() => {
    if (!mostrar || !pronto) return;
    let ativo = true;
    const el = local.current;
    carregar(true);
    erro("");
    let checar: number;
    function falhou() {
      if (!ativo) return;
      if (!leve) {
        modoLeve(true);
        return;
      }
      carregar(false);
      clearInterval(checar);
      erro(
        "O navegador não conseguiu iniciar o 3D. Feche outras abas e tente novamente. A sala precisa de WebGL.",
      );
    }
    // Uma conexão lenta não é uma falha da GPU. Espere pelo primeiro quadro.
    Promise.all([import("./mundo"), leve ? import("./leve") : null])
      .then(([{ cena }, alternativo]) => {
        if (!ativo || !el || !atual.current || !socket.current) return;
        motor.current = cena(
          el,
          atual.current,
          socket.current,
          agir,
          falhou,
          alternativo?.renderizadorEconomico,
          leve ? -1 : nivel.current,
          vista.current,
        );
        const q = plantaAtual.current;
        motor.current.prever(q.tipo, q.rumo, q.fixo);
        checar = window.setInterval(() => {
          if (el.querySelector('canvas[data-pronto="1"]')) {
            carregar(false);
            clearInterval(checar);
          }
        }, 200);
      })
      .catch((e) => {
        if (!ativo) return;
        console.warn("Inicialização 3D", e);
        if (e?.name === "ChunkLoadError") {
          carregar(false);
          erro(
            "A conexão foi interrompida ao baixar o cenário. Tente novamente.",
          );
        } else falhou();
      });
    return () => {
      ativo = false;
      clearInterval(checar);
      if (motor.current) vista.current = motor.current.vista();
      motor.current?.fechar();
      motor.current = undefined;
      el?.replaceChildren();
    };
  }, [mostrar, pronto, tentativa, leve]);
  const corredores = useMemo(
    () =>
      w?.modo === 5 && cat
        ? w.jogadores.map((j) => ({
            nome_login: j.nome,
            paginas_lidas: Math.min(j.avanco, cat.dias * 100),
            total_paginas: cat.dias * 100,
          }))
        : undefined,
    [w, cat],
  );
  const p = w?.eu;
  const [foco, mirar] = useState<ReturnType<ReturnType<typeof cena>["foco"]>>();
  const [interior, entrarCasa] = useState(-1);
  const fases = [
    "Fundação",
    "Estrutura",
    "Paredes",
    "Telhado",
    "Cabana pronta",
  ];
  const casa = w?.obras
    .map((o, i) => ({ ...o, i }))
    .filter(
      (o) =>
        p &&
        o.tipo === "Casa" &&
        o.dono === p.id &&
        !o.desmontada &&
        Math.hypot(o.x - p.x, o.z - p.z) < 5,
    )
    .sort((a, b) => a.etapa - b.etapa)[0];
  const [porto, setPorto] = useState(-1);
  useEffect(() => {
    if (!mostrar) return;
    const timer = setInterval(() => {
      const estado = atual.current,
        pos = motor.current?.posicao();
      if (estado && pos) {
        const ilha = regiao(pos.x, pos.z),
          f =
            estado.bandeiras?.[
              indiceLocal(estado.bandeiras, ilha, pos.x, pos.z)
            ];
        const d = f ? Math.hypot(f.x - pos.x, f.z - pos.z) : 0;
        const proximo = {
          ilha: f?.id ?? -1,
          metros: Math.ceil(d),
          perto: !!f && d <= f.raio && terreno(pos.x, pos.z, ilha).d >= 0,
          recurso: motor.current?.recurso() ?? -1,
          caixa: motor.current?.caixa() ?? -1,
          segundos: f?.tomada
            ? Math.max(
                0,
                Math.ceil(
                  (f.tomada.ate -
                    estado.agora -
                    performance.now() +
                    recebido.current) /
                    1000,
                ),
              )
            : 0,
        };
        orientar((prev) =>
          JSON.stringify(prev) === JSON.stringify(proximo) ? prev : proximo,
        );
      }
      const alvo = motor.current?.foco();
      mirar((prev) =>
        JSON.stringify(prev) === JSON.stringify(alvo) ? prev : alvo,
      );
      entrarCasa(
        estado && pos
          ? estado.obras.findIndex(
              (o) =>
                coberto(estado, estado.eu, o) &&
                o.vida > 0 &&
                o.dono === estado.eu.id &&
                Math.hypot(o.x - pos.x, o.z - pos.z) < 1,
            )
          : -1,
      );
      const proximas =
        estado && pos && !estado.eu.barco
          ? estado.obras
              .map((o, i) => ({
                o,
                i,
                d: Math.hypot(o.x - pos.x, o.z - pos.z),
              }))
              .filter((a) => !a.o.desmontada && a.d < 4.9)
              .sort((a, b) => a.d - b.d)
          : [];
      const foco = motor.current?.obra();
      const incompletas = proximas.filter((a) => a.o.etapa < a.o.total);
      selecionarObra(
        (incompletas.find((a) => a.i === foco) || incompletas[0])?.i ?? -1,
      );
      selecionarLoja(
        proximas.find((a) => a.o.vida && ["Tenda", "Loja"].includes(a.o.tipo))
          ?.i ?? -1,
      );
      if (!estado || !pos || estado.eu.barco) {
        setPorto(-1);
        return;
      }
      let melhor = -1,
        d = 4.55;
      estado.obras.forEach((o, i) => {
        if (
          !o.vida ||
          o.desmontada ||
          (o.teste && !estado.eu.ilimitado) ||
          !["Canoa", "Pesqueiro", "Jangada", "Barco", "Veleiro"].includes(
            o.tipo,
          )
        )
          return;
        const distancia = Math.hypot(o.x - pos.x, o.z - pos.z);
        if (distancia < d) {
          d = distancia;
          melhor = i;
        }
      });
      setPorto(melhor);
    }, 240);
    return () => clearInterval(timer);
  }, [mostrar]);
  const marco = w?.bandeiras?.[guia.ilha];
  const dono = w?.jogadores.find((j) => j.id === marco?.dono);
  const aliado =
    dono &&
    w?.pactos.some(([a, b]) => a === dono.id && b === p?.id) &&
    w.pactos.some(([a, b]) => b === dono.id && a === p?.id);
  const tomada = marco?.tomada;
  const bau = w?.suprimentos?.[guia.caixa];
  const coleta = w?.recursos[guia.recurso];
  const alerta = w?.bandeiras?.find((f) => f.dono === p?.id && f.tomada);
  const pessoas = w
    ? [...w.jogadores, ...w.bots].filter((a) => a.id !== p?.id)
    : [];
  const alvoId = pessoas.find((a) => String(a.id) === alvo)?.id;
  const duelo = w?.duelos.find((d) => p && d.ids.includes(p.id) && !d.fim);
  const simbolos = [
    "M6 32 16 14 29 12 40 32Z",
    "M24 6 39 12V24Q37 36 24 42Q11 36 9 24V12Z",
    "M12 38H36L32 20H16ZM24 15Q33 12 24 4Q15 12 24 15",
    "M7 18H41M24 7V39M7 30H41",
    "M7 20H20L38 9V39L20 28H7Z",
    "M24 39Q-2 21 11 12Q17 8 24 15Q31 8 37 12Q50 21 24 39",
    "M24 14Q15 8 6 10V36Q16 34 24 39Q32 34 42 36V10Q33 8 24 14V39",
    "M6 24Q24 48 42 24ZM15 16 18 14M26 11 29 9M31 19 34 17",
    "M7 29 41 29 33 39H15ZM24 25V6L36 25Z",
    "M7 26 17 15 32 31 41 22M7 35 17 24 32 40 41 31",
    "M7 38H41V18L24 6 7 18ZM19 38V25H29V38",
    "M6 40V10H14V17H20V10H28V17H34V10H42V40Z",
    "M33 7Q8 26 39 34Q25 47 12 34Q0 14 33 7",
  ];
  const nome = (id: number | string) =>
    p?.id === id ? "Você" : pessoas.find((a) => a.id === id)?.nome;
  return (
    <section className={styles.sala}>
      <button onClick={sair}>Sair da sala</button>
      <span role="status">{aviso}</span>
      {p && cat && w && (
        <>
          <h2>{cat.config.modo}</h2>
          {treino === "livre" && (
            <strong>
              Treino livre · as alterações são descartadas ao sair.
            </strong>
          )}
          {treino && treino !== "livre" && (
            <article>
              <strong>
                Treino privado · dia {w.diaTreino}/{cat.dias}
              </strong>
              <Laboratorio w={w} agir={agir} />
              <p>
                Escolha o parceiro de treino para testar entregas e desafios. A
                sala é descartada ao sair ou perder a conexão.
              </p>
              {Object.entries({
                dia: "Próximo dia",
                material: "Receber insumos",
                recompensa: "Simular leitura",
                chuva: "Alternar clima",
                ataque: "Ataque de NPC",
                desconectar: w.parceiroOnline
                  ? "Desconectar parceiro"
                  : "Reconectar parceiro",
                reiniciar: "Reiniciar treino",
              }).map(([tipo, texto]) => (
                <button key={tipo} onClick={() => agir(tipo)}>
                  {texto}
                </button>
              ))}
              <label>
                Testar personagem
                <select
                  value={p.heroi}
                  onChange={(e) => agir("personagem", { nome: e.target.value })}
                >
                  {Object.keys(cat.herois).map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </label>
            </article>
          )}
          {mostrar && (
            <small>
              {w.fase} · {w.clima} · {w.agua ? "Maré alta" : "Maré baixa"}
            </small>
          )}
          {w.fim && <h3>{w.fim}</h3>}
          <p>
            {p.nome} · {p.heroi} · {cat.herois[p.heroi]}
          </p>
          <strong>
            {p.ilimitado
              ? "∞ Tempo e ações livres"
              : p.acoes -
                p.gastas +
                " ações · " +
                Math.ceil(cat.config.minutos - p.tempo / 60) +
                " min"}{" "}
            · {p.vida} vida · {p.escudo} escudo
          </strong>
          {mostrar && (
            <>
              <p>
                {
                  [
                    (treino ? "Treino livre · " : "") +
                      (w.regras?.objetivo || "Expansão") +
                      " · " +
                      (w.regras?.objetivo === "Expansão"
                        ? "Mantenha um território e alcance " +
                          w.alvo * 5 +
                          " pontos. "
                        : "") +
                      "Procure a bandeira e instale um marco a pé. Mantenha a posição por " +
                      w.regras?.captura +
                      " s. Para invadir, neutralize os guardas e defesas. Consulte as licenças e as tendas na mochila.",
                    "Reconstruam " + w.alvo + " casas juntos.",
                    "Marco " +
                      w.marco +
                      " de " +
                      cat.dias +
                      " · avancem juntos a cada 100% de leitura.",
                  ][w.modo]
                }
              </p>
              {w.regras && (
                <p>
                  {p.dominios || 0}/{p.maxTerras} territórios · {p.den} D ·{" "}
                  {peso(p.mochila)} kg · {p.nota} de desenvolvimento
                </p>
              )}
              <div
                ref={quadro}
                className={tela ? styles.imersivo : styles.quadro}
              >
                <div className={styles.campoJogo}>
                  {carregando && !falha && (
                    <div className={styles.modoLeve} role="status">
                      {leve
                        ? "Iniciando 3D econômico…"
                        : "Preparando cenário 3D…"}
                      {!leve && (
                        <button onClick={() => modoLeve(true)}>
                          Usar 3D econômico
                        </button>
                      )}
                    </div>
                  )}
                  {marco && !bolsa && !p.sono && (
                    <div
                      className={styles.territorio}
                      data-dono={
                        dono?.id === p.id ? "eu" : dono ? "rival" : "livre"
                      }
                    >
                      <strong>
                        ⚑ {marco.nome} ·{" "}
                        {dono?.id === p.id
                          ? "Seu território"
                          : dono?.nome || marco.estado}{" "}
                        · {guia.metros} m
                      </strong>
                      {marco.reforco && (
                        <span>
                          {dono?.id === p.id
                            ? "Reforço ativo"
                            : "Reforçado · requer 1 carta de Batalha"}
                        </span>
                      )}
                      {guia.perto &&
                        dono?.id === p.id &&
                        !marco.reforco &&
                        !tomada &&
                        !marco.invasao &&
                        !marco.venda &&
                        (p.reforcos ? (
                          <button
                            onClick={() =>
                              agir("destacarReforco", { base: marco.id })
                            }
                          >
                            Reforçar · {p.reforcos}{" "}
                            {p.reforcos === 1 ? "carta" : "cartas"}
                          </button>
                        ) : (
                          <span>Reforço nos baús · veja Cartas na mochila</span>
                        ))}
                      {alerta && alerta !== marco && (
                        <span>Defenda {alerta.nome}!</span>
                      )}
                      {p.nadando && (
                        <span>
                          {p.vitais.energia <= 0
                            ? "Cansado · nade devagar até a margem"
                            : "Nadando · " +
                              Math.ceil(p.vitais.energia) +
                              "% de energia"}
                        </span>
                      )}
                      {w.perigo &&
                        Math.hypot(w.perigo.x - p.x, w.perigo.z - p.z) < 8 && (
                          <span role="alert">
                            {w.perigo.tipo} · Saia do círculo!
                          </span>
                        )}
                      {tomada &&
                        tomada.id !== p.id &&
                        guia.perto &&
                        !tomada.rival && (
                          <button onClick={() => agir("conquistar")}>
                            Contestar
                          </button>
                        )}
                      {guia.perto &&
                        !tomada &&
                        dono?.id === p.id &&
                        !marco.invasao &&
                        !prever && (
                          <button onClick={() => abrir(true)}>
                            {marco.melhorias
                              ? "Gerir terreno · " + marco.valor + " D"
                              : "Depósito e defesas"}
                          </button>
                        )}
                      {tomada ? (
                        <span>
                          {tomada.id === p.id
                            ? "Conquistando"
                            : w.jogadores.find((j) => j.id === tomada.id)
                                ?.nome + " na bandeira"}{" "}
                          ·{" "}
                          {tomada.pausada
                            ? "Em disputa"
                            : guia.segundos
                              ? guia.segundos + " s"
                              : "Confirmando…"}
                        </span>
                      ) : (
                        guia.perto &&
                        !p.barco &&
                        dono?.id !== p.id &&
                        !w.fim &&
                        (aliado || marco.protegida ? (
                          <span>
                            {aliado ? "Ilha aliada" : "Território protegido"}
                          </span>
                        ) : (dono || marco.estado === "NPC") &&
                          marco.invasao?.id !== p.id ? (
                          <button onClick={() => agir("invadir")}>
                            Invadir · G
                          </button>
                        ) : (
                          <button onClick={() => agir("conquistar")}>
                            Conquistar território · G · {w.regras.madeiraMarco}{" "}
                            troncos + {w.regras.pedraMarco} pedras
                          </button>
                        ))
                      )}
                    </div>
                  )}
                  {p.sono && (
                    <div className={styles.sono} role="status">
                      <strong>Descansando na cabana</strong>
                      <span>
                        Você recupera energia em 8 segundos. Um ataque
                        interrompe o sono.
                      </span>
                      <button onClick={() => agir("acordar")}>
                        Acordar agora
                      </button>
                    </div>
                  )}
                  {!bolsa &&
                    !p.sono &&
                    porto < 0 &&
                    !p.barco &&
                    !prever &&
                    canteiro < 0 &&
                    balcao < 0 && (
                      <div className={styles.acaoLocal}>
                        {bau && bau.volta <= w.agora && !p.nadando && (
                          <button
                            onClick={() =>
                              agir("abrirCaixa", { indice: guia.caixa })
                            }
                          >
                            Abrir baú · {bau.item} + {bau.carta} · E
                          </button>
                        )}
                        {!bau &&
                          coleta &&
                          !coleta.volta &&
                          interior < 0 &&
                          !foco && (
                            <span>
                              {coleta.tipo === "tronco" && coleta.golpes < 3
                                ? p.equipado !== "machado"
                                  ? "Equipe o machado"
                                  : !p.durabilidade
                                    ? "Afie o machado com pedra"
                                    : "Cortar madeira · " +
                                      (coleta.golpes === 2.5
                                        ? 3
                                        : coleta.golpes) +
                                      "/4 · E" +
                                      (coleta.bem ? " · " + coleta.bem : "")
                                : "Coletar " +
                                  (coleta.bem || coleta.tipo) +
                                  " · E"}
                            </span>
                          )}
                        {interior >= 0 && (
                          <button
                            disabled={!w.noite}
                            onClick={() => agir("dormir", { indice: interior })}
                          >
                            {w.noite ? "Dormir · 8 s" : "Durma aqui à noite"}
                          </button>
                        )}
                        {foco && (
                          <span>
                            {foco.nome} ·{" "}
                            {foco.etapa !== undefined &&
                            foco.etapa !== foco.total
                              ? (foco.nome === "Casa"
                                  ? fases[foco.etapa] + " · "
                                  : "") +
                                foco.etapa +
                                "/" +
                                foco.total
                              : foco.vida
                                ? foco.vida + " ♥"
                                : "Em ruínas"}
                          </span>
                        )}
                        {foco?.indice !== undefined &&
                          foco.vida > 0 &&
                          w.obras[foco.indice]?.tipo === "Portão" &&
                          w.obras[foco.indice].dono === p.id && (
                            <button
                              onClick={() =>
                                agir("portao", {
                                  indice: foco.indice,
                                  aberto: !w.obras[foco.indice!].aberto,
                                })
                              }
                            >
                              {w.obras[foco.indice].aberto
                                ? "Fechar portão"
                                : "Abrir portão para todos"}
                            </button>
                          )}
                        {foco?.atacavel && (
                          <button
                            aria-label="Atacar alvo"
                            onClick={() => motor.current?.atacar()}
                          >
                            <GiAxeSwing />{" "}
                            {foco.indice != null && p.equipado === "machado"
                              ? "Machado"
                              : "Atacar"}{" "}
                            · Q
                          </button>
                        )}
                        {foco?.indice !== undefined &&
                          foco.etapa === foco.total &&
                          foco.vida < 10 &&
                          !w.obras[foco.indice]?.teste && (
                            <button
                              onClick={() =>
                                agir("reparar", { indice: foco.indice })
                              }
                            >
                              Reparar · 1 tábua
                            </button>
                          )}
                      </div>
                    )}
                  {!bolsa &&
                    (p.barco > 0 ||
                      (!prever &&
                        canteiro < 0 &&
                        balcao < 0 &&
                        porto >= 0 &&
                        w.obras[porto])) && (
                      <button
                        className={styles.embarque}
                        title="Entrar ou sair do barco · B"
                        onClick={() =>
                          p.barco
                            ? agir("sair")
                            : agir("embarcar", { indice: porto })
                        }
                      >
                        <FiAnchor />{" "}
                        {p.barco
                          ? "Desembarcar"
                          : "Entrar · " + w.obras[porto].tipo}{" "}
                        <kbd aria-hidden="true">B</kbd>
                      </button>
                    )}
                  <div className={styles.cena} ref={local} />
                  <div className={styles.toque}>
                    <button
                      className={styles.joy}
                      aria-label="Joystick"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }}
                      onPointerMove={(e) => {
                        const el = e.currentTarget;
                        if (!el.hasPointerCapture(e.pointerId)) return;
                        const q = posicao(el, e.clientX, e.clientY),
                          x = q.x - el.clientWidth / 2,
                          y = q.z - el.clientHeight / 2,
                          k = Math.max(1, Math.hypot(x, y) / 29);
                        el.style.setProperty("--dx", x / k + "px");
                        el.style.setProperty("--dy", y / k + "px");
                        teclas.forEach((t, i) =>
                          motor.current?.tecla(
                            t,
                            [x < -10, x > 10, y < -10, y > 10][i],
                          ),
                        );
                      }}
                      onLostPointerCapture={(e) => {
                        e.currentTarget.style.removeProperty("--dx");
                        e.currentTarget.style.removeProperty("--dy");
                        teclas.forEach((t) => motor.current?.tecla(t, false));
                      }}
                    >
                      <span />
                    </button>
                    <button
                      aria-label="Correr"
                      title="Segure para correr"
                      className={styles.correr}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        motor.current?.tecla("ShiftLeft", true);
                      }}
                      onLostPointerCapture={() =>
                        motor.current?.tecla("ShiftLeft", false)
                      }
                    >
                      <GiSprint />
                    </button>
                    <button
                      aria-label="Saltar"
                      title="Saltar"
                      className={styles.salto}
                      onClick={() => motor.current?.pular()}
                    >
                      <GiJumpAcross />
                    </button>
                    <button
                      aria-label="Coletar"
                      title="Coletar"
                      className={styles.coleta}
                      onClick={() => motor.current?.coletar()}
                    >
                      {p.equipado === "mãos" ? (
                        <GiOpenPalm />
                      ) : p.equipado === "machado" ? (
                        <GiWoodAxe />
                      ) : (
                        <GiAxeSwing />
                      )}
                    </button>
                    <button
                      aria-label="Mochila"
                      title="Mochila"
                      aria-expanded={bolsa}
                      className={styles.mochila}
                      onClick={() => abrir(!bolsa)}
                    >
                      <GiBackpack />
                    </button>
                    <button
                      aria-label="Encaixar"
                      title="Encaixar"
                      className={styles.martelo}
                      onClick={() =>
                        agir("construir", {
                          indice:
                            canteiro >= 0 ? canteiro : motor.current?.obra(),
                        })
                      }
                    >
                      <GiHammerNails />
                    </button>
                    {p.barco ? (
                      <button
                        className={styles.pesca}
                        aria-label="Ancorar ou soltar"
                        onClick={() => agir("ancorar")}
                      >
                        <FiAnchor />
                      </button>
                    ) : (
                      <button
                        aria-label="Pescar"
                        title="Pescar"
                        className={styles.pesca}
                        onClick={() =>
                          agir(
                            p.pesca && p.pesca + 5500 > w.agora
                              ? "puxar"
                              : "lançar",
                          )
                        }
                      >
                        {!!p.pesca &&
                        p.pesca <= w.agora &&
                        p.pesca + 5500 > w.agora ? (
                          <GiFishingHook color="#ffd378" />
                        ) : (
                          <GiFishingPole />
                        )}
                      </button>
                    )}
                  </div>
                  <Barra
                    key={p.id}
                    w={w}
                    cat={cat}
                    agir={agir}
                    motor={motor}
                    bolsa={bolsa}
                    porto={porto}
                    projeto={prever ? obra : ""}
                    rumo={rumo}
                    escolher={escolher}
                    fixo={fixo}
                    alvo={canteiro}
                    balcao={balcao}
                    aviso={aviso}
                    refocar={() =>
                      local.current
                        ?.querySelector("canvas")
                        ?.focus({ preventScroll: true })
                    }
                  />
                  {tela && (
                    <div className={styles.medidores}>
                      <span>
                        <FiHeart />
                        {p.vida}
                      </span>
                      <span>
                        <FiZap />
                        {Math.round(p.vitais.energia)}%{" "}
                        {p.nadando &&
                          (p.vitais.energia <= 0
                            ? "Nado lento"
                            : "Nado · " +
                              Math.floor(p.vitais.energia / 2.65) +
                              " m até cansar")}
                      </span>
                      <span>
                        {p.ilimitado ? "∞ ADM" : p.acoes - p.gastas + " ações"}
                      </span>
                      <span>{w.noite ? "Noite" : "Dia"}</span>
                      <progress max="100" value={p.vitais.resistencia} />
                      {w.modo === 0 && (
                        <span
                          className={styles.carga}
                          data-risco={
                            Math.max(p.vitais.fome, p.vitais.sede) >= 75
                          }
                        >
                          <GiBackpack /> {peso(p.mochila)}/{p.maxKg} kg
                          {p.vitais.fome >= 75 && (
                            <button onClick={() => agir("comer")}>
                              Comer · fome {Math.floor(p.vitais.fome)}%
                            </button>
                          )}
                          {p.vitais.sede >= 75 && (
                            <button onClick={() => agir("beber")}>
                              Beber · sede {Math.floor(p.vitais.sede)}%
                            </button>
                          )}
                        </span>
                      )}
                    </div>
                  )}
                  {tela && aviso && (
                    <div role="status" className={styles.recado}>
                      {aviso}
                    </div>
                  )}
                  {bolsa && (
                    <div
                      className={styles.itensJogo}
                      role="dialog"
                      aria-label="Inventário"
                    >
                      <header>
                        <GiBackpack /> Mochila{" "}
                        <button
                          aria-label="Fechar mochila"
                          onClick={() => abrir(false)}
                        >
                          <FiX />
                        </button>
                      </header>
                      {aviso && <p role="status">{aviso}</p>}
                      {w.modo === 0 && (
                        <Provisoes
                          w={w}
                          base={guia.ilha}
                          perto={guia.perto}
                          agir={agir}
                        />
                      )}
                      <Vilarejo
                        w={w}
                        agir={agir}
                        gestao={!!treino && treino !== "livre"}
                      />
                      <div>
                        {Object.entries(p.mochila)
                          .filter(([, v]) => v > 0)
                          .map(([k, v]) => (
                            <span key={k}>
                              {k} <b>×{v}</b>
                            </span>
                          ))}
                      </div>
                      <p>
                        {Object.values(p.mochila).reduce((a, b) => a + b, 0)}{" "}
                        unidades · {p.equipado}
                      </p>
                      <div>
                        {Object.entries({
                          comer: "Comer",
                          beber: "Beber",
                          descansar: "Descansar",
                          serrar: "Serrar",
                          afiar: "Afiar",
                          [p.barco ? "sair" : "embarcar"]: p.barco
                            ? "Desembarcar"
                            : "Embarcar",
                        }).map(([id, nome]) => (
                          <button
                            key={id}
                            onClick={() =>
                              agir(id, { indice: motor.current?.obra() })
                            }
                          >
                            {nome}
                          </button>
                        ))}
                      </div>
                      <div>
                        <button onClick={() => agir("desequipar")}>
                          <GiOpenPalm /> Mãos livres
                        </button>
                        {["machado", "picareta", "vara"].map((item) => (
                          <button
                            key={item}
                            disabled={
                              item === "vara"
                                ? !p.mochila.vara
                                : !p.ferramentas?.[item]
                            }
                            onClick={() => agir("equipar", { item })}
                          >
                            {item === "vara" ? (
                              <GiFishingPole />
                            ) : (
                              <GiAxeSwing />
                            )}{" "}
                            {item}
                          </button>
                        ))}
                      </div>
                      <details open className={styles.guiaCasa}>
                        <summary>
                          Minha primeira cabana ·{" "}
                          {casa ? fases[casa.etapa] : "Preparar o terreno"}
                        </summary>
                        <p>
                          {w.noite ? "Noite" : "Dia"} · {p.mochila.tronco}{" "}
                          troncos · {p.mochila.tábua} tábuas · {p.mochila.viga}{" "}
                          vigas
                        </p>
                        <ol>
                          <li>
                            Equipe o machado, mire numa árvore e use Coletar até
                            cair. Colete outra vez para guardar a madeira.
                          </li>
                          <li>
                            Serre os troncos até ter quatro tábuas. Uma viga
                            também serve para cada encaixe.
                          </li>
                          <li>
                            Mire num trecho plano e livre. Posicione a fundação
                            a alguns passos de você. A porta fica ao sul com a
                            planta em 0°.
                          </li>
                        </ol>
                        <button
                          disabled={!p.mochila.tronco}
                          onClick={() => agir("serrar")}
                        >
                          Serrar 1 tronco
                        </button>
                        {!casa && (
                          <button
                            onClick={() =>
                              agir("planta", {
                                obra: "Casa",
                                rumo,
                                ...motor.current?.ponto(),
                              })
                            }
                          >
                            Assentar fundação
                          </button>
                        )}
                        <ol className={styles.etapasCasa}>
                          {fases.map((nome, j) => (
                            <li
                              key={nome}
                              aria-current={
                                j === (casa ? casa.etapa + 1 : 0)
                                  ? "step"
                                  : undefined
                              }
                            >
                              {casa && casa.etapa >= j ? "✓ " : j + 1 + ". "}
                              {nome}
                            </li>
                          ))}
                        </ol>
                        {casa && casa.etapa < casa.total && (
                          <button
                            disabled={!p.mochila.tábua && !p.mochila.viga}
                            onClick={() =>
                              agir("construir", { indice: casa.i })
                            }
                          >
                            Encaixar {p.mochila.viga ? "viga" : "tábua"} ·{" "}
                            {fases[casa.etapa + 1]}
                          </button>
                        )}
                        <p>
                          Use o martelo ou F mirando na obra para encaixar uma
                          peça por vez. Entre pela porta à noite e escolha
                          Dormir. O descanso de 8 s restaura energia e até 2 de
                          vida.
                        </p>
                        <p>
                          Para defender a casa, selecione Muralha ou Portão
                          abaixo. Encaixe 2 peças por muro e 3 no portão. O dono
                          pode abrir o portão para todos. Entre por uma abertura
                          e chegue perto da bandeira ou use Q com o machado para
                          derrubar o muro. Ataques e construção não consomem
                          ações estratégicas.
                        </p>
                      </details>
                      <details open>
                        <summary>
                          <GiWoodPile /> Construção e materiais
                        </summary>
                        <p>
                          Equipe o machado, golpeie a árvore até cair e colete
                          de novo. Use Serrar para fazer tábuas. Recolha fibra
                          nas plantas e pedra nas rochas. Para vender, selecione
                          Tenda, assente a base em seu território e encaixe três
                          tábuas. Depois abra Territórios e comércio e escolha
                          Tenda.
                        </p>
                        <select
                          aria-label="Projeto"
                          value={obra}
                          onChange={(e) => planta(e.target.value)}
                        >
                          {Object.entries(cat.obras).map(([k, n]) => (
                            <option key={k} value={k}>
                              {k} · {n} etapas
                            </option>
                          ))}
                        </select>
                        <p>
                          {obra} ·{" "}
                          {cat.obras[obra] - (obra === "Veleiro" ? 1 : 0)}{" "}
                          tábuas ou vigas{" "}
                          {obra === "Veleiro" ? " + 1 tecido" : ""} · Você tem{" "}
                          {p.mochila.tábua} tábuas e {p.mochila.viga} vigas.
                          Mire no terreno livre e use o martelo uma vez por
                          etapa. Barcos, pontes e píeres vão na água.
                        </p>
                        <button
                          onClick={() =>
                            girar((rumo + Math.PI / 2) % (Math.PI * 2))
                          }
                        >
                          Girar · {Math.round((rumo * 180) / Math.PI)}°
                        </button>
                        <button
                          onClick={() =>
                            agir("planta", {
                              obra,
                              rumo,
                              ...motor.current?.ponto(),
                            })
                          }
                        >
                          Posicionar {obra}
                        </button>
                        <button
                          onClick={() => {
                            fixar(undefined);
                            previsualizar(!prever);
                            abrir(false);
                          }}
                        >
                          {prever ? "Ocultar prévia" : "Ver posição no chão"}
                        </button>
                      </details>
                      <details open>
                        <summary>
                          <GiFishingPole /> Pesca e oficina
                        </summary>
                        <p>
                          Fabrique uma vara com um tronco e uma fibra. Na
                          margem, toque na vara e puxe quando aparecer o anzol
                          dourado.
                        </p>
                        {Object.entries(cat.receitas).map(([item, custo]) => (
                          <button
                            key={item}
                            disabled={Object.entries(custo).some(
                              ([k, v]) => !(p.mochila[k] >= v),
                            )}
                            onClick={() => agir("fabricar", { item })}
                          >
                            {item} ·{" "}
                            {Object.entries(custo)
                              .map(
                                ([k, v]) =>
                                  k + " " + (p.mochila[k] || 0) + "/" + v,
                              )
                              .join(" + ")}
                          </button>
                        ))}
                      </details>
                      <p>
                        Nadar consome 3,2% de energia por metro. Ao esgotar,
                        você volta à margem. Descanse em terra.
                      </p>
                      {p.ilimitado && (
                        <p>
                          Canoas de teste · Mire na canoa e embarque.{" "}
                          {w.obras
                            .filter((o) => o.teste && o.vida)
                            .sort(
                              (a, b) =>
                                Math.hypot(a.x - p.x, a.z - p.z) -
                                Math.hypot(b.x - p.x, b.z - p.z),
                            )
                            .slice(0, 1)
                            .map(
                              (o) =>
                                "Mais próxima a " +
                                Math.round(Math.hypot(o.x - p.x, o.z - p.z)) +
                                " m · " +
                                Math.round(o.x - p.x) +
                                " leste / " +
                                Math.round(o.z - p.z) +
                                " sul",
                            )}
                        </p>
                      )}
                      <small>{aviso}</small>
                    </div>
                  )}
                  <div className={styles.hud}>
                    <button
                      aria-label={tela ? "Sair da tela cheia" : "Tela cheia"}
                      title="Tela cheia"
                      onClick={ampliar}
                    >
                      {tela ? <FiMinimize /> : <FiMaximize />}
                    </button>
                    <select
                      aria-label="Qualidade gráfica"
                      value={leve ? 3 : qualidade}
                      onChange={(e) => {
                        const q = Number(e.target.value);
                        if (q === 3) {
                          modoLeve(true);
                          return;
                        }
                        nivel.current = q;
                        definirQualidade(q);
                        if (leve) modoLeve(false);
                        else motor.current?.qualidade(q);
                      }}
                    >
                      {[
                        "Auto 3D",
                        "Baixo",
                        "Médio",
                        "Alto",
                        "3D econômico",
                      ].map((q, i) => (
                        <option key={q} value={i - 1}>
                          {q}
                        </option>
                      ))}
                    </select>
                    {tela && (
                      <button
                        aria-label="Câmera"
                        title="Alternar câmera · V"
                        onClick={() => motor.current?.camera()}
                      >
                        <FiCamera />
                      </button>
                    )}
                  </div>
                  <Mapa motor={motor} w={w} agir={agir} />
                  {falha && (
                    <div className={styles.erroGpu}>
                      {falha}
                      <button
                        onClick={() => {
                          erro("");
                          modoLeve(false);
                          repetir((t) => t + 1);
                        }}
                      >
                        Tentar novamente
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {falha && (
                <Vilarejo
                  w={w}
                  agir={agir}
                  gestao={!!treino && treino !== "livre"}
                />
              )}
              <Expedicao
                w={w}
                agir={agir}
                alvo={alvoId}
                animal={() => motor.current?.animal()}
              />
              <button onClick={() => motor.current?.camera()}>
                Alternar câmera
              </button>
              <p />
              <small>
                Clique na cena para mirar. WASD para andar, Shift para correr,
                espaço para saltar e Esc para liberar o cursor. Mire perto da
                árvore e pressione E até tombar. Pressione E novamente para
                recolher.
              </small>
              <p>
                Missões · colha um recurso, ajude um vizinho, conclua uma obra e
                defenda a aldeia. Cada missão rende um pacote.
              </p>
              <p>
                {Object.entries(p.mochila)
                  .map(([k, v]) => k + " × " + v)
                  .join(" · ")}{" "}
                · Machado {p.durabilidade}/20
              </p>
              <button onClick={() => motor.current?.coletar()}>Coletar</button>
              <details>
                <summary>
                  Equipamento · {p.equipado} · {p.ferramentas?.flechas} flechas
                  · {p.ferramentas?.corda} cordas
                </summary>
                {["machado", "picareta"].map((item) => (
                  <button
                    key={item}
                    disabled={!p.ferramentas?.[item]}
                    onClick={() => agir("equipar", { item })}
                  >
                    Equipar {item} · {p.ferramentas?.[item] || 0}/20
                  </button>
                ))}
                <p>
                  A picareta rende duas unidades extras por rocha. Um escudo
                  absorve quatro pontos de dano.
                </p>
                {Object.entries(cat.receitas || {}).map(([item, custo]) => (
                  <button key={item} onClick={() => agir("fabricar", { item })}>
                    Fabricar {item} ·{" "}
                    {Object.entries(custo)
                      .map(([k, v]) => v + " " + k)
                      .join(" + ")}
                  </button>
                ))}
              </details>
              <button onClick={() => agir("afiar")}>Afiar · 1 pedra</button>
              <button onClick={() => agir("serrar")}>Serrar tronco</button>
              <button onClick={() => agir("depositar")}>Depositar tábua</button>
              <button onClick={() => agir("retirar")}>
                Retirar do estoque ({w.estoque})
              </button>
              <details>
                <summary>Oficina · construções</summary>
                <button
                  onClick={() => girar((rumo + Math.PI / 2) % (Math.PI * 2))}
                >
                  Girar planta · {Math.round((rumo * 180) / Math.PI)}°
                </button>
                <button
                  onClick={() => {
                    const indice = motor.current?.obra() ?? -1;
                    const alvo = w.obras[indice];
                    if (!alvo || alvo.dono !== p.id) {
                      alert("Mire em uma construção sua.");
                      return;
                    }
                    if (confirm("Desmontar " + alvo.tipo + "?"))
                      agir("desmontar", { indice });
                  }}
                >
                  Desmontar
                </button>
                <p>
                  Vigas substituem tábuas. Nos barcos você também pode usar
                  remos. O veleiro exige tecido na etapa final. A entrada da
                  casa fica ao sul quando a planta está em 0°. Para selecionar
                  peças empilhadas, mire para cima no teto ou para baixo no
                  piso.
                </p>
                <select
                  aria-label="Estrutura"
                  value={obra}
                  onChange={(e) => planta(e.target.value)}
                >
                  {Object.entries(cat.obras).map(([k, v]) => (
                    <option value={k} key={k}>
                      {k} · {v} tábuas
                    </option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    agir("planta", { obra, rumo, ...motor.current?.ponto() })
                  }
                >
                  Posicionar à frente
                </button>
                <button
                  onClick={() =>
                    agir("construir", {
                      indice: canteiro >= 0 ? canteiro : motor.current?.obra(),
                    })
                  }
                >
                  Encaixar tábua (F)
                </button>
                {w.modo === 0 && (
                  <button
                    onClick={() =>
                      agir("atacar", {
                        arma: "cajado",
                        indice: motor.current?.obra(),
                      })
                    }
                  >
                    Atacar obra rival
                  </button>
                )}
                <button
                  onClick={() =>
                    agir("reparar", { indice: motor.current?.obra() })
                  }
                >
                  Reparar
                </button>
                <button
                  onClick={() =>
                    agir(p.barco ? "sair" : "embarcar", {
                      indice: motor.current?.obra(),
                    })
                  }
                >
                  {p.barco ? "Desembarcar" : "Embarcar"}
                </button>
                {w.obras.map(
                  (o, i) =>
                    !o.desmontada &&
                    (!o.teste || p.ilimitado) && (
                      <p key={i}>
                        {o.tipo} · {o.etapa}/{o.total} · {o.solo} · integridade{" "}
                        {o.vida}/10
                      </p>
                    ),
                )}
              </details>
            </>
          )}
          <label>
            Interagir com
            <select value={alvo} onChange={(e) => selecionar(e.target.value)}>
              <option value="">Escolha uma pessoa</option>
              {pessoas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} {a.hostil ? "· hostil" : ""} {a.acao} {a.vida} ♥
                </option>
              ))}
            </select>
          </label>
          {mostrar && alvoId && (
            <>
              {typeof alvoId === "number" ? (
                Object.keys(p.mochila).map((item) => (
                  <button
                    key={item}
                    onClick={() => agir("entregar", { item, alvo: alvoId })}
                  >
                    Dar {item}
                  </button>
                ))
              ) : (
                <button onClick={() => agir("trocar", { alvo: alvoId })}>
                  Trocar alimento por madeira
                </button>
              )}
              {Object.keys(cat.armas).map((arma) => (
                <button
                  key={arma}
                  onClick={() => agir("atacar", { arma, alvo: alvoId })}
                >
                  Usar {arma}
                </button>
              ))}
              {w.modo === 2 && (
                <button onClick={() => agir("apoiar", { alvo: alvoId })}>
                  Apoiar +10% · 1 ação
                </button>
              )}
            </>
          )}
          {(w.modo === 4 || (w.modo === 0 && cat.config.infiltrados)) && (
            <article>
              <h3>Conselho · {p.papel}</h3>
              <p>
                Convide outro leitor. Saldo de suprimentos {w.missoes}.
                Guardiões precisam de +{w.alvo}, infiltrados de −{w.alvo}. O
                conselho decide por maioria.
              </p>
              <button onClick={() => agir("missao")}>Abastecer</button>
              <button onClick={() => agir("investigar", { alvo: alvoId })}>
                Investigar alvo · 1 ação
              </button>
              {p.relato && <p>{p.relato}</p>}
              {p.papel === "Independente" && (
                <p>
                  Missão privada · alcance 300% de leitura e investigue um
                  participante.
                </p>
              )}
              {p.papel === "Infiltrado" && (
                <button onClick={() => agir("sabotar")}>Sabotar</button>
              )}
              <button
                onClick={() =>
                  w.reuniao ? agir("votar", { alvo: alvoId }) : agir("conselho")
                }
              >
                {w.reuniao
                  ? "Votar na pessoa selecionada"
                  : "Convocar conselho"}
              </button>
              {p.pista && <p>Inicial do suspeito · {p.pista}</p>}
            </article>
          )}
          {w.modo === 3 && (
            <article>
              <h3>Arena · vença {w.alvo} partidas</h3>
              {duelo ? (
                <>
                  <p>
                    {duelo.ids
                      .map((id, i) => nome(id) + " " + duelo.vida[i] + " ♥")
                      .join(" × ")}{" "}
                    · Vez de {nome(duelo.ids[duelo.vez])}
                  </p>
                  {duelo.ids[duelo.vez] === p.id &&
                    [-1, ...p.deck].map((c, i) => (
                      <button
                        key={i}
                        onClick={() => agir("jogar", { carta: c })}
                      >
                        {c === -1 ? "Golpe básico" : cat.cartas[c][0]}
                      </button>
                    ))}
                </>
              ) : (
                <button onClick={() => agir("duelo", { alvo: alvoId })}>
                  Iniciar duelo · 1 ação
                </button>
              )}
            </article>
          )}
          <details open={w.modo === 3}>
            <summary>Cartas e recompensas · {p.pacotes} pacotes</summary>
            <button disabled={!p.pacotes} onClick={() => agir("abrir")}>
              Abrir pacote
            </button>
            <div className={styles.grid}>
              {p.cartas.map((c, i) => (
                <article key={i}>
                  <svg
                    className={styles.selo}
                    viewBox="0 0 48 48"
                    aria-hidden="true"
                  >
                    <path
                      d={simbolos[c]}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                  <strong>{cat.cartas[c][0]}</strong>
                  <p>{cat.cartas[c][1]}</p>
                  <small>
                    {[2, 6, 8, 10].includes(c) ? "Rara" : "Comum"} · uso único ·{" "}
                    {c === 8 ? "90 segundos" : "efeito imediato"}
                  </small>
                  {w.modo === 3 ? (
                    <button onClick={() => agir("deck", { carta: c })}>
                      Deck · ataque {cat.cartas[c][2]} / cura {cat.cartas[c][3]}
                    </button>
                  ) : (
                    <button
                      onClick={() => agir("usar", { carta: c, alvo: alvoId })}
                    >
                      Usar carta
                    </button>
                  )}
                </article>
              ))}
            </div>
          </details>
          {cat.config.desafios && (
            <details>
              <summary>Desafios de leitura</summary>
              <p>
                Avance mais 100% até o prazo para receber um pacote. No
                competitivo cada pessoa compromete 1 ponto. Quem desafia vence
                se o prazo expirar após o aceite.
              </p>
              {[0, 1].map((aposta) => (
                <button
                  key={aposta}
                  onClick={() => agir("desafiar", { alvo: alvoId, aposta })}
                >
                  {aposta ? "Competitivo" : "Amistoso"} · 24 h
                </button>
              ))}
              {w.desafios.map((d) => (
                <p key={d.indice}>
                  {nome(d.de)} → {nome(d.para)} · {d.estado} · {d.aposta} ponto
                  · {new Date(d.ate).toLocaleString("pt-BR")}
                  {d.para === p.id &&
                    d.estado === "pendente" &&
                    ["aceitar", "recusar", ...(d.aposta ? ["propor"] : [])].map(
                      (tipo) => (
                        <button
                          key={tipo}
                          onClick={() => agir(tipo, { indice: d.indice })}
                        >
                          {tipo === "propor" ? "Propor amistoso" : tipo}
                        </button>
                      ),
                    )}
                </p>
              ))}
            </details>
          )}
          {corredores && (
            <ProgressoObjetivo
              idObjetivo={0}
              tipoMeta="paginas"
              usuarioAtual={p.nome}
              progressoAtualizado={false}
              paginasInseridas={0}
              corredores={corredores}
            />
          )}
          <h3>
            {w.modo === 5
              ? "Jornada · 100% por dia de temporada"
              : "Classificação"}
          </h3>
          {[...w.jogadores]
            .sort((a, b) =>
              w.modo === 3
                ? b.vitorias - a.vitorias
                : w.modo === 5
                  ? b.avanco - a.avanco
                  : w.modo === 0
                    ? (b.placar || 0) - (a.placar || 0)
                    : b.pontos -
                      a.pontos +
                      2 * ((b.dominios || 0) - (a.dominios || 0)),
            )
            .map((j, i) => (
              <div key={j.id}>
                {i + 1}. {j.nome} {j.papel} · {j.avanco}% ·{" "}
                {w.modo === 0
                  ? j.placar || 0
                  : j.pontos + 2 * (j.dominios || 0)}{" "}
                pontos{" "}
                {w.modo === 0 && "· " + (j.dominios || 0) + " territórios"} ·{" "}
                {j.vitorias} vitórias
              </div>
            ))}
          <details>
            <summary>Diário da partida</summary>
            {w.eventos.map((e, i) => (
              <p key={i}>{e}</p>
            ))}
          </details>
        </>
      )}
    </section>
  );
}
