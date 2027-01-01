import Tinta from "./Pintura";
import {
  modular,
  painel as parede,
  pintavel,
  lado as passo,
  restricao,
  ocupado,
} from "../../lib/oficina";
import { useEffect, useRef, useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiBox,
  FiCheck,
  FiChevronDown,
  FiGrid,
  FiHome,
  FiRotateCw,
  FiShoppingBag,
  FiTool,
  FiX,
} from "react-icons/fi";
import {
  GiWoodAxe,
  GiFishingPole,
  GiHammerNails,
  GiWoodPile,
  GiBrickWall,
  GiOpenPalm,
  GiStoneAxe,
  GiWaterDrop,
  GiFruitBowl,
  GiSailboat,
  GiGate,
} from "react-icons/gi";
import type { Comando, Mundo, Ponto, cena } from "./mundo";
import { avancadas, bens, oficina } from "../../lib/estrategia";
import css from "./barra.module.css";
type Motor = ReturnType<typeof cena>;
type Receita = Record<string, number>;
type Atalho = {
  id: string;
  nome: string;
  detalhe: string;
  grupo: string;
  qt?: number;
  executar: () => void;
};
const padrao = [
  "equipar:machado",
  "serrar",
  "obra:Casa",
  "obra:Muralha",
  "obra:Portão",
];
const defesa = (tipo: string) => ["Cerca", "Portão", "Muralha"].includes(tipo);
const nomes: Record<string, string[]> = {
  Piso: ["Fundação", "Assentar piso"],
  Parede: ["Base", "Alvenaria"],
  Estante: ["Base", "Alvenaria", "Prateleiras"],
  Portal: ["Base", "Arco"],
  Porta: ["Base", "Batentes", "Folhas"],
  Teto: ["Vigas", "Cobertura"],
  Casa: ["Fundação", "Estrutura", "Paredes", "Cobertura", "Casa pronta"],
  Tenda: ["Base", "Postes", "Balcão", "Tenda pronta"],
  Loja: [
    "Fundação",
    "Colunas",
    "Paredes",
    "Cobertura",
    "Balcão",
    "Toldo",
    "Loja pronta",
  ],
  Muralha: ["Base", "Pilares", "Muralha pronta"],
  Portão: ["Base", "Batentes", "Painéis", "Portão pronto"],
};
const icones: Record<string, typeof FiBox> = {
  machado: GiWoodAxe,
  picareta: GiStoneAxe,
  vara: GiFishingPole,
  Mãos: GiOpenPalm,
  Serrar: GiWoodPile,
  Casa: FiHome,
  Portão: GiGate,
  Muralha: GiBrickWall,
  Cerca: GiBrickWall,
  Beber: GiWaterDrop,
  Comer: GiFruitBowl,
  Tenda: FiShoppingBag,
  Loja: FiShoppingBag,
  Barco: GiSailboat,
  Canoa: GiSailboat,
  Encaixar: GiHammerNails,
};
export default function Barra({
  w,
  cat,
  agir,
  motor,
  bolsa,
  porto,
  projeto,
  rumo,
  escolher,
  fixo,
  alvo,
  balcao,
  refocar,
  aviso,
}: {
  w: Mundo;
  cat: { obras: Record<string, number>; receitas: Record<string, Receita> };
  agir: Comando;
  motor: React.MutableRefObject<Motor | undefined>;
  bolsa: boolean;
  porto: number;
  projeto: string;
  rumo: number;
  escolher: (nome: string, rot: number, q?: Ponto) => void;
  fixo?: Ponto;
  alvo: number;
  balcao: number;
  refocar: () => void;
  aviso: string;
}) {
  const p = w.eu,
    m = p.mochila,
    chave = "terra.atalhos.1." + p.id;
  const [slots, alterar] = useState<string[]>(() => {
    try {
      const a = JSON.parse(localStorage.getItem(chave) || "null");
      if (
        Array.isArray(a) &&
        a.length === 5 &&
        a.every((i) => typeof i === "string")
      )
        return a;
    } catch {}
    return padrao;
  });
  const [menu, abrir] = useState(""),
    [indice, editar] = useState<number>(),
    [filtro, filtrar] = useState(""),
    [nota, informar] = useState(""),
    [item, produto] = useState("tronco"),
    [qtd, quantidade] = useState(1),
    [preco, valor] = useState(3);
  const [alvoTinta, pintar] = useState(-1);
  const [ultima, marcar] = useState(-1);
  const pendente = useRef<{ q: Ponto; tipo: string; seq: number }>();
  const a = w.obras[alvo],
    fim = w.obras[ultima],
    loja = w.obras[balcao];
  const distancia = (o: Ponto) => {
    const pos = motor.current?.posicao() || p;
    return Math.hypot(pos.x - o.x, pos.z - o.z);
  };
  const completo =
    fim &&
    !fim.desmontada &&
    fim.vida &&
    fim.etapa === fim.total &&
    distancia(fim) < 5
      ? fim
      : undefined;
  const fachada = (o: typeof fim) =>
    o &&
    o.dono === p.id &&
    o.vida &&
    !o.desmontada &&
    pintavel(o.tipo) &&
    distancia(o) < 4.9;
  const alvoPintura = fachada(fim)
    ? ultima
    : w.obras.reduce(
        (i, o, j) =>
          fachada(o) && (i < 0 || distancia(o) < distancia(w.obras[i])) ? j : i,
        -1,
      );
  const emCurso =
    fim && fim.etapa < fim.total && distancia(fim) < 5 && !fim.desmontada
      ? fim
      : a;
  const construcao =
    !p.barco &&
    !p.nadando &&
    !projeto &&
    emCurso &&
    !emCurso.desmontada &&
    emCurso.etapa < emCurso.total
      ? emCurso
      : undefined;
  const painel = useRef<HTMLDivElement>(null);
  const listar = (materiais: Receita) =>
    Object.entries(materiais)
      .map(([k, n]) => n + " " + k + " (" + (m[k] || 0) + ")")
      .join(" · ");
  const basicos = avancadas as Record<string, Receita>;
  function custo(tipo: string) {
    const vela = tipo === "Veleiro";
    return [
      w.modo === 0 && basicos[tipo] ? listar(basicos[tipo]) : "",
      listar({
        tábua: cat.obras[tipo] - (vela ? 1 : 0),
        ...(vela ? { tecido: 1 } : {}),
      }),
    ]
      .filter(Boolean)
      .join(" + ");
  }
  function fechar() {
    abrir("");
    editar(undefined);
    filtrar("");
    refocar();
  }
  function mostrar(aba: string) {
    document.exitPointerLock?.();
    abrir(aba);
    filtrar("");
  }
  function construir() {
    if (projeto) {
      const q = fixo || motor.current?.ponto();
      if (!q) return;
      pendente.current = { tipo: projeto, q, seq: p.sequencia };
      agir("planta", { obra: projeto, rumo, ...q });
    } else if (construcao) {
      const i = w.obras.indexOf(construcao);
      marcar(i);
      agir("construir", { indice: i });
    } else
      informar("Escolha uma planta no catálogo ou aproxime-se de uma obra.");
  }
  useEffect(() => {
    const sol = pendente.current;
    if (sol && p.sequencia > sol.seq) {
      pendente.current = undefined;
      const i = w.obras.findIndex(
        (o) =>
          o.dono === p.id &&
          !o.desmontada &&
          o.tipo === sol.tipo &&
          Math.hypot(o.x - sol.q.x, o.z - sol.q.z) < 0.02,
      );
      if (i !== -1) {
        marcar(i);
        escolher("", rumo);
      }
    }
  }, [p.sequencia, p.id, w.obras, escolher, rumo]);
  useEffect(() => {
    if (!nota) return;
    const t = setTimeout(() => informar(""), 3200);
    return () => clearTimeout(t);
  }, [nota]);
  useEffect(() => {
    if (bolsa) abrir("");
  }, [bolsa]);
  const opcoes: Atalho[] = [];
  const acao = (nome: string, tipo: string, detalhe: string, qt?: number) =>
    opcoes.push({
      id: tipo,
      nome,
      grupo: "Ações",
      detalhe,
      qt,
      executar: () => agir(tipo),
    });
  acao("Serrar", "serrar", "1 tronco → tábuas", m.tronco);
  acao("Afiar", "afiar", "1 pedra → machado", m.pedra);
  acao(
    "Comer",
    "comer",
    "Recuperar energia",
    (m.alimento || 0) +
      (m.leite || 0) +
      (m.refeição || 0) +
      (m.frutas || 0) +
      (m.vegetais || 0),
  );
  acao("Beber", "beber", "Água potável", m.água);
  acao("Encher", "água", "Perto de água doce");
  acao("Descansar", "descansar", "Em terra firme");
  acao("Mãos", "desequipar", "Guardar ferramenta");
  for (const k of ["machado", "picareta", "vara"])
    opcoes.push({
      id: "equipar:" + k,
      nome: k,
      grupo: "Ações",
      qt: k === "vara" ? m.vara : p.ferramentas?.[k],
      detalhe: "Equipar ou guardar",
      executar: () =>
        p.equipado === k && !(k === "machado" && !p.durabilidade && m.machado)
          ? agir("desequipar")
          : agir("equipar", { item: k }),
    });
  for (const k of Object.keys(cat.obras))
    if (w.modo === 0 || !["Tenda", "Loja"].includes(k))
      opcoes.push({
        id: "obra:" + k,
        nome: k,
        grupo: "Construir",
        detalhe: custo(k),
        executar: () => {
          marcar(-1);
          escolher(k, rumo);
        },
      });
  function receitas(lista: Record<string, Receita>, tipo: string) {
    for (const [k, mat] of Object.entries(lista))
      opcoes.push({
        id: tipo + ":" + k,
        nome: k,
        detalhe: listar(mat),
        grupo: "Fabricar",
        executar: () => agir(tipo, { item: k }),
      });
  }
  receitas(cat.receitas, "fabricar");
  if (w.modo === 0) receitas(oficina, "processar");
  for (const [k, n] of Object.entries(m))
    if (n || slots.includes("item:" + k))
      opcoes.push({
        id: "item:" + k,
        nome: k,
        qt: n,
        grupo: "Itens",
        detalhe: "Fixar quantidade na barra",
        executar: () => {
          if (k === "tronco") agir("serrar");
          else if (k === "água") agir("beber");
          else if (
            ["alimento", "leite", "refeição", "frutas", "vegetais"].includes(k)
          )
            agir("comer");
          else if (["tábua", "viga", "remo"].includes(k)) construir();
          else if (k === "vara" || k === "machado")
            agir("equipar", { item: k });
          else {
            mostrar("Usos");
            filtrar(k);
          }
        },
      });
  const atalhos = slots.map((id) => opcoes.find((o) => o.id === id));
  function usar(o?: Atalho) {
    if (!o) {
      mostrar("Construir");
      return;
    }
    if (indice != null) {
      const lista = slots.slice();
      lista[indice] = o.id;
      alterar(lista);
      try {
        localStorage.setItem(chave, JSON.stringify(lista));
      } catch {}
      informar(o.nome + " · posição " + (indice + 1));
      fechar();
      return;
    }
    fechar();
    o.executar();
  }
  function portoAtual() {
    if (p.barco) agir("sair");
    else if (porto >= 0) agir("embarcar", { indice: porto });
    else informar("Aproxime-se de uma embarcação.");
  }
  function girar() {
    escolher(
      projeto,
      (rumo + Math.PI / 2) % (Math.PI * 2),
      modular(projeto) ? undefined : fixo,
    );
  }
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (
        bolsa ||
        p.sono ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("canvas[data-full=true]") ||
        !painel.current
      )
        return;
      if (
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) &&
        e.code !== "Escape"
      )
        return;
      if (
        !painel.current.parentElement?.contains(document.activeElement) &&
        !document.pointerLockElement &&
        document.activeElement !== document.body
      )
        return;
      const n = Number(e.code.replace("Digit", "")) - 1;
      let fn: (() => void) | undefined;
      if (e.code === "Escape" && (menu || projeto))
        fn = () => (menu ? fechar() : escolher("", rumo));
      else if (e.code === "KeyC")
        fn = () => (menu ? fechar() : mostrar("Construir"));
      else if (!menu) {
        if (n >= 0 && n < 5) fn = () => usar(atalhos[n]);
        if (e.code === "KeyR" && projeto) fn = girar;
        if (e.code === "KeyF") fn = construir;
        if (e.code === "KeyB") fn = portoAtual;
      }
      if (fn) {
        e.stopPropagation();
        e.preventDefault();
        if (!e.repeat) fn();
      }
    }
    document.addEventListener("keydown", tecla, true);
    return () => document.removeEventListener("keydown", tecla, true);
  });
  if (bolsa || p.sono || w.fim) return null;
  function continuar(lado: number, tipo: string) {
    const ang = fim.rumo || 0;
    escolher(tipo, ang, {
      x: fim.x + lado * (modular(tipo) ? passo : 2.58) * Math.cos(ang),
      z: fim.z - lado * (modular(tipo) ? passo : 2.58) * Math.sin(ang),
    });
  }
  // O lado do jogador determina para onde a quina dobra e qual vão cobrir.
  function centro() {
    const ang = fim.rumo || 0,
      pos = motor.current?.posicao() || p;
    const x = Math.sin(ang),
      z = Math.cos(ang),
      s = (pos.x - fim.x) * x + (pos.z - fim.z) * z < 0 ? -1 : 1;
    return { x: fim.x + (s * passo * x) / 2, z: fim.z + (s * passo * z) / 2 };
  }
  function dobrar() {
    const ang = fim.rumo || 0,
      q = centro();
    escolher("Parede", (ang + Math.PI / 2) % (2 * Math.PI), {
      x: q.x + (passo * Math.cos(ang)) / 2,
      z: q.z - (passo * Math.sin(ang)) / 2,
    });
  }
  const vao = completo && parede(completo.tipo) ? centro() : undefined;
  const podeCobrir =
    vao &&
    distancia(vao) <= 4.85 &&
    !restricao(w, p, "Teto", vao) &&
    !w.obras.some((o) => !o.desmontada && ocupado(o, "Teto", vao));
  const ofertas = w.ofertas?.filter((o) => o.tenda === balcao) || [],
    atendente = w.bots.find((b) => b.tenda === balcao && b.vida);
  const produtos = Object.keys(bens).filter((k) => m[k] > 0);
  const selecionado = produtos.includes(item) ? item : produtos[0];
  const obra = projeto || construcao?.tipo;
  const abas = ["Construir", "Ações", "Fabricar", "Itens"];
  const estoque =
    construcao?.tipo === "Veleiro" && construcao.etapa === 5
      ? "tecido"
      : construcao &&
          ["Canoa", "Jangada", "Barco", "Veleiro", "Pesqueiro"].includes(
            construcao.tipo,
          ) &&
          m.remo
        ? "remo"
        : m.viga
          ? "viga"
          : "tábua";
  return (
    <div
      ref={painel}
      className={css.raiz}
      onClick={() =>
        requestAnimationFrame(() => {
          if (
            painel.current &&
            !painel.current.querySelector("[role=dialog]") &&
            document.activeElement?.tagName === "BUTTON"
          )
            refocar();
        })
      }
    >
      {!menu && (
        <>
          <div className={css.barra} aria-label="Barra rápida">
            {atalhos.map((o, i) => {
              const Icon = (o && icones[o.nome]) || FiBox;
              return (
                <button
                  type="button"
                  key={i}
                  title={(o?.nome || "Livre") + " · " + (i + 1)}
                  aria-label={
                    "Atalho " + (i + 1) + " · " + (o?.nome || "Livre")
                  }
                  data-ativo={
                    !!o &&
                    (o.nome === projeto || o.id === "equipar:" + p.equipado)
                  }
                  onClick={() => usar(o)}
                >
                  <small>{i + 1}</small>
                  <Icon />
                  <span>{o?.nome || "+"}</span>
                  {o?.qt != null && <b>{o.qt}</b>}
                </button>
              );
            })}
            <button
              type="button"
              aria-label="Catálogo de atalhos"
              onClick={() => mostrar("Construir")}
            >
              <small>C</small>
              <FiGrid />
              <span>Catálogo</span>
            </button>
          </div>
          <div
            className={css.acao}
            data-canteiro=""
            data-em-obra={!!obra || !!completo}
            data-projeto={!!obra || !!completo || !!loja}
            data-pintavel={alvoPintura >= 0}
            aria-live="polite"
          >
            {nota && <span>{nota}</span>}
            {obra && (
              <section>
                <strong>
                  {obra} ·{" "}
                  {construcao
                    ? (nomes[obra]?.[construcao.etapa] ||
                        "Etapa " + construcao.etapa) +
                      " · " +
                      construcao.etapa +
                      "/" +
                      construcao.total
                    : "Planta"}
                </strong>
                {construcao ? (
                  <>
                    <progress value={construcao.etapa} max={construcao.total} />
                    <span>
                      {m.tronco || 0} troncos · {m.tábua || 0} tábuas ·{" "}
                      {estoque === "tábua"
                        ? "próxima tábua"
                        : (m[estoque] || 0) + " " + estoque}
                    </span>
                  </>
                ) : (
                  <span>{custo(obra)}</span>
                )}
                <div>
                  {projeto && (
                    <button onClick={girar} aria-label="Girar planta">
                      <FiRotateCw /> R
                    </button>
                  )}
                  <button onClick={() => agir("serrar")} disabled={!m.tronco}>
                    Serrar
                  </button>
                  <button className={css.ouro} onClick={construir}>
                    {projeto ? "Assentar" : "Encaixar " + estoque} · F
                  </button>
                  {projeto && (
                    <button
                      aria-label="Cancelar planta"
                      onClick={() => {
                        pendente.current = undefined;
                        escolher("", rumo);
                      }}
                    >
                      <FiX />
                    </button>
                  )}
                </div>
              </section>
            )}
            {!obra && completo && !p.barco && (
              <section>
                <strong>
                  <FiCheck /> {completo.tipo} · {completo.total}/
                  {completo.total}
                </strong>
                <div className={css.encaixes}>
                  {parede(completo.tipo) && (
                    <>
                      <button onClick={() => continuar(-1, "Parede")}>
                        <FiArrowLeft /> Parede
                      </button>
                      <button onClick={dobrar}>Quina</button>
                      {podeCobrir && (
                        <button onClick={() => escolher("Teto", 0, vao)}>
                          Cobrir
                        </button>
                      )}
                      <button onClick={() => continuar(1, "Porta")}>
                        Porta <FiArrowRight />
                      </button>
                      <button onClick={() => continuar(1, "Parede")}>
                        Parede <FiArrowRight />
                      </button>
                    </>
                  )}
                  {["Piso", "Teto"].includes(completo.tipo) && (
                    <>
                      <button onClick={() => continuar(-1, completo.tipo)}>
                        <FiArrowLeft /> Estender
                      </button>
                      {completo.tipo === "Piso" && (
                        <button
                          onClick={() => {
                            const ang = fim.rumo || 0;
                            escolher("Parede", ang, {
                              x: fim.x - 1.3 * Math.sin(ang),
                              z: fim.z - 1.3 * Math.cos(ang),
                            });
                          }}
                        >
                          Parede
                        </button>
                      )}
                      <button onClick={() => continuar(1, completo.tipo)}>
                        Estender <FiArrowRight />
                      </button>
                    </>
                  )}
                  {defesa(completo.tipo) && (
                    <>
                      <button onClick={() => continuar(-1, completo.tipo)}>
                        <FiArrowLeft /> Estender
                      </button>
                      <button onClick={() => continuar(1, "Portão")}>
                        Portão
                      </button>
                      <button onClick={() => continuar(1, completo.tipo)}>
                        Estender <FiArrowRight />
                      </button>
                    </>
                  )}
                  <button
                    aria-label="Fechar progresso"
                    onClick={() => marcar(-1)}
                  >
                    <FiX />
                  </button>
                </div>
              </section>
            )}
            {!obra && !p.barco && !p.nadando && alvoPintura >= 0 && (
              <button
                onClick={() => {
                  pintar(alvoPintura);
                  mostrar("Pintura");
                }}
              >
                Pintar · {w.obras[alvoPintura].tipo}
              </button>
            )}
            {!obra && loja && (
              <button onClick={() => mostrar("Balcão")}>
                <FiShoppingBag />
                {loja.dono === p.id ? "Gerir" : "Ver produtos"} · {loja.tipo}
              </button>
            )}
          </div>
        </>
      )}
      {menu && (
        <aside
          role="dialog"
          aria-label={
            menu === "Pintura"
              ? menu
              : menu === "Balcão"
                ? "Balcão"
                : "Catálogo rápido"
          }
          className={css.menu}
        >
          <header>
            <strong>
              {menu === "Pintura"
                ? "Pintura · " + (w.obras[alvoTinta]?.tipo || "")
                : menu === "Balcão"
                  ? (loja?.tipo || menu) + " · " + p.den + " D"
                  : indice != null
                    ? "Escolha para a posição " + (indice + 1)
                    : "Atalhos rápidos"}
            </strong>
            <button onClick={fechar} aria-label="Fechar painel">
              <FiX />
            </button>
          </header>
          {aviso && <p role="status">{aviso}</p>}
          {menu === "Pintura" ? (
            fachada(w.obras[alvoTinta]) ? (
              <Tinta
                inicial={w.obras[alvoTinta].pintura}
                salvar={(arte) => {
                  agir("pintar", { indice: alvoTinta, ...arte });
                  fechar();
                }}
              />
            ) : (
              <p>Aproxime-se da sua construção.</p>
            )
          ) : menu === "Balcão" ? (
            loja ? (
              <>
                <p>
                  {atendente
                    ? atendente.pausa
                      ? "Pausado"
                      : "Atendendo"
                    : "Sem vendedor"}{" "}
                  · {ofertas.length} lotes
                </p>
                {loja.dono === p.id && (
                  <>
                    <div>
                      {!atendente && (
                        <button
                          onClick={() =>
                            agir("recrutar", {
                              cargo: "Comerciante",
                              tenda: balcao,
                            })
                          }
                        >
                          Recrutar · 15 D
                        </button>
                      )}
                      {loja.tipo === "Tenda" ? (
                        <button
                          onClick={() =>
                            agir("ampliarTenda", { indice: balcao })
                          }
                        >
                          Ampliar para loja · 3 tábuas
                        </button>
                      ) : (
                        <button
                          disabled={loja.prateleiras === 3}
                          onClick={() => agir("prateleira", { indice: balcao })}
                        >
                          Prateleira · 12 D · {loja.prateleiras || 0}/3
                        </button>
                      )}
                    </div>
                    {selecionado && atendente && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          agir("anunciar", {
                            item: selecionado,
                            qtd,
                            preco,
                            minutos: 1440,
                            tenda: balcao,
                          });
                        }}
                      >
                        <select
                          aria-label="Produto"
                          value={selecionado}
                          onChange={(e) => produto(e.target.value)}
                        >
                          {produtos.map((k) => (
                            <option key={k} value={k}>
                              {k} ({m[k]})
                            </option>
                          ))}
                        </select>
                        <label>
                          Unidades
                          <input
                            type="number"
                            min={1}
                            max={m[selecionado]}
                            value={qtd}
                            onChange={(e) => quantidade(+e.target.value)}
                          />
                        </label>
                        <label>
                          D por unidade
                          <input
                            type="number"
                            min={1}
                            max={
                              (bens as Record<string, number[]>)[
                                selecionado
                              ][0] * w.regras.teto
                            }
                            value={preco}
                            onChange={(e) => valor(+e.target.value)}
                          />
                        </label>
                        <button className={css.ouro} type="submit">
                          Expor por 24 h
                        </button>
                      </form>
                    )}
                  </>
                )}
                {!ofertas.length && <p>Sem produtos expostos.</p>}
                {ofertas.map((o) => (
                  <div key={o.id}>
                    <strong>
                      {o.item} × {o.qtd}
                    </strong>
                    {loja.dono === p.id ? (
                      <span>{o.preco} D cada</span>
                    ) : (
                      <button
                        disabled={!o.aberta || p.den < o.preco}
                        onClick={() =>
                          agir("comprar", {
                            id: o.id,
                            preco: o.preco,
                            qtd: 1,
                            balcao: true,
                          })
                        }
                      >
                        {o.aberta ? "Comprar 1 · " + o.preco + " D" : "Fechado"}
                      </button>
                    )}
                  </div>
                ))}
              </>
            ) : (
              <p>Aproxime-se do balcão.</p>
            )
          ) : (
            <>
              <div className={css.espacos}>
                {atalhos.map((o, i) => (
                  <button
                    key={i}
                    aria-pressed={indice === i}
                    aria-label={"Editar posição " + (i + 1)}
                    onClick={() => editar(i === indice ? undefined : i)}
                  >
                    {i + 1}
                    <small>{o?.nome}</small>
                  </button>
                ))}
              </div>
              <p>
                {indice == null
                  ? "Selecione uma posição para trocar o atalho ou use uma opção abaixo."
                  : "Toque no item que deseja fixar."}
              </p>
              <div>
                {abas.map((k) => (
                  <button
                    key={k}
                    aria-pressed={k === menu}
                    onClick={() => mostrar(k)}
                  >
                    {k}
                  </button>
                ))}
              </div>
              {menu === "Construir" && (
                <p>
                  Conquiste a bandeira antes de construir em terra. Mantenha a
                  planta dentro dos seus limites. Cada módulo mede 2,6 m. Comece
                  pelo piso e alinhe paredes, portas ou estantes nas bordas.
                  Gire com R e assente com F. Duas paredes sustentam o primeiro
                  teto. Aproxime-se da fachada para pintar.
                </p>
              )}
              {menu === "Usos" ? (
                <button onClick={() => mostrar("Itens")}>
                  {filtro} · receitas <FiChevronDown />
                </button>
              ) : (
                <input
                  type="search"
                  aria-label="Buscar no catálogo"
                  placeholder="Buscar…"
                  value={filtro}
                  onChange={(e) => filtrar(e.target.value)}
                />
              )}
              <div className={css.lista}>
                {opcoes
                  .filter((o) =>
                    menu === "Usos"
                      ? ["Fabricar", "Construir"].includes(o.grupo) &&
                        o.detalhe.includes(" " + filtro + " (")
                      : o.grupo === menu &&
                        o.nome.toLowerCase().includes(filtro.toLowerCase()),
                  )
                  .map((o) => {
                    const Icon =
                      icones[o.nome] ||
                      (o.grupo === "Fabricar" ? FiTool : FiBox);
                    return (
                      <button key={o.id} onClick={() => usar(o)}>
                        <Icon />
                        <span>
                          {o.nome} {o.qt != null ? "· " + o.qt : ""}
                          <small>{o.detalhe}</small>
                        </span>
                      </button>
                    );
                  })}
              </div>
              {menu === "Usos" && (
                <p>
                  {m[filtro] || 0} em estoque. Venda no balcão ou ofereça em
                  troca na região.
                </p>
              )}
            </>
          )}
        </aside>
      )}
    </div>
  );
}
