"use client";
import Mapa from "./Mapa";
import { Laboratorio, Expedicao } from "./Expedicao";
import ProgressoObjetivo from "@/componentes/comunidadeObjetivo/ProgressoObjetivo";
import { io, Socket } from "socket.io-client";
import { useEffect, useState, useRef, useMemo } from "react";
import type { Mundo, Comando, cena } from "./mundo";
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
  const local = useRef<HTMLDivElement>(null),
    socket = useRef<Socket>(),
    motor = useRef<ReturnType<typeof cena>>();
  const quadro = useRef<HTMLDivElement>(null),
    [tela, expandir] = useState(false),
    [tentativa, repetir] = useState(0),
    [falha, erro] = useState("");
  useEffect(() => {
    function volta() {
      if (!document.fullscreenElement) expandir(false);
    }
    document.addEventListener("fullscreenchange", volta);
    return () => document.removeEventListener("fullscreenchange", volta);
  }, []);
  function ampliar() {
    if (tela) {
      if (document.fullscreenElement) void document.exitFullscreen();
      expandir(false);
    } else {
      expandir(true);
      quadro.current?.requestFullscreen?.().catch(() => {});
    }
  }
  const atual = useRef<Mundo>();
  useEffect(() => {
    const s = io({
      path: "/api/a6b7e9c4f/sala",
      addTrailingSlash: false,
      transports: ["polling"],
      auth: { temporada: id, treino },
      forceNew: true,
    });
    socket.current = s;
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
  const mostrar = !!w && ![3, 4, 5].includes(w.modo);
  useEffect(() => {
    if (!mostrar) return;
    let ativo = true;
    import("./mundo")
      .then(({ cena }) => {
        if (ativo && local.current && atual.current && socket.current)
          motor.current = cena(
            local.current,
            atual.current,
            socket.current,
            agir,
          );
      })
      .catch((e) => {
        console.error("Falha ao abrir o cenário", e);
        erro(String(e));
      });
    return () => {
      ativo = false;
      motor.current?.fechar();
    };
  }, [mostrar, tentativa, !!cat]);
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
            {p.acoes - p.gastas} ações ·{" "}
            {Math.ceil(cat.config.minutos - p.tempo / 60)} min · {p.vida} vida ·{" "}
            {p.escudo} escudo
          </strong>
          {mostrar && (
            <>
              <p>
                {
                  [
                    "Conquiste " +
                      w.alvo * 5 +
                      " pontos construindo e cumprindo missões.",
                    "Reconstruam " + w.alvo + " casas juntos.",
                    "Marco " +
                      w.marco +
                      " de " +
                      cat.dias +
                      " · avancem juntos a cada 100% de leitura.",
                  ][w.modo]
                }
              </p>
              {Object.entries(w.territorios || {}).map(([local, dono]) => (
                <small key={local}>
                  {local} · {dono}{" "}
                </small>
              ))}
              <div
                ref={quadro}
                className={tela ? styles.imersivo : styles.quadro}
              >
                <div className={styles.cena} ref={local} />
                <div className={styles.toque}>
                  <button
                    className={styles.joy}
                    aria-label="Joystick"
                    onPointerDown={(e) =>
                      e.currentTarget.setPointerCapture(e.pointerId)
                    }
                    onPointerMove={(e) => {
                      if (!e.currentTarget.hasPointerCapture(e.pointerId))
                        return;
                      const b = e.currentTarget.getBoundingClientRect(),
                        x = e.clientX - b.left - b.width / 2,
                        y = e.clientY - b.top - b.height / 2;
                      ["KeyA", "KeyD", "KeyW", "KeyS"].forEach((k, i) =>
                        motor.current?.tecla(
                          k,
                          [x < -9, x > 9, y < -9, y > 9][i],
                        ),
                      );
                    }}
                    onLostPointerCapture={() =>
                      ["KeyA", "KeyD", "KeyW", "KeyS"].forEach((k) =>
                        motor.current?.tecla(k, false),
                      )
                    }
                  >
                    ✥
                  </button>
                  <button onClick={() => motor.current?.pular()}>Saltar</button>
                  <button onClick={() => motor.current?.coletar()}>
                    Coletar
                  </button>
                  <button
                    onClick={() =>
                      alert(
                        Object.entries(w.eu.mochila)
                          .map(([k, v]) => k + " × " + v)
                          .join(", "),
                      )
                    }
                  >
                    Mochila
                  </button>
                  <button
                    onClick={() =>
                      agir("construir", { indice: motor.current?.obra() })
                    }
                  >
                    Encaixar
                  </button>
                </div>
                <div className={styles.hud}>
                  <button onClick={ampliar}>
                    {tela ? "Sair da tela cheia" : "Tela cheia"}
                  </button>
                  <select
                    aria-label="Qualidade gráfica"
                    defaultValue="-1"
                    onChange={(e) =>
                      motor.current?.qualidade(Number(e.target.value))
                    }
                  >
                    {["Automático", "Baixo", "Médio", "Alto"].map((q, i) => (
                      <option key={q} value={i - 1}>
                        {q}
                      </option>
                    ))}
                  </select>
                  {tela && (
                    <button onClick={() => motor.current?.camera()}>
                      Câmera
                    </button>
                  )}
                </div>
                <Mapa motor={motor} w={w} />
                {falha && (
                  <div className={styles.erroGpu}>
                    {falha}
                    <button
                      onClick={() => {
                        erro("");
                        repetir((t) => t + 1);
                      }}
                    >
                      Tentar novamente
                    </button>
                  </div>
                )}
              </div>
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
                  onClick={() =>
                    confirm("Desmontar a sua construção?") &&
                    agir("desmontar", { indice: motor.current?.obra() })
                  }
                >
                  Desmontar
                </button>
                <p>
                  Vigas substituem tábuas. Nos barcos você também pode usar
                  remos. O veleiro exige tecido na etapa final. A entrada da
                  casa fica ao sul quando a planta está em 0°.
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
                  Posicionar à frente · 1 ação
                </button>
                <button
                  onClick={() =>
                    agir("construir", { indice: motor.current?.obra() })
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
                    Atacar obra rival · 1 ação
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
                    !o.desmontada && (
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
                  Usar {arma} · 1 ação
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
                  : b.pontos - a.pontos,
            )
            .map((j, i) => (
              <div key={j.id}>
                {i + 1}. {j.nome} {j.papel} · {j.avanco}% · {j.pontos} pontos ·{" "}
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
