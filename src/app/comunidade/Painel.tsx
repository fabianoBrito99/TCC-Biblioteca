"use client";
import { AjustesReino } from "./Vilarejo";
import dynamic from "next/dynamic";
const Jornada = dynamic(() => import("./Jornada"), { ssr: false });
const cooperativo = "Ninguém Fica Para Trás";
const tituloModo = (m: string) =>
  m === cooperativo ? "Não Deixe Ninguém Para Trás" : m;
const Sala = dynamic(() => import("./Sala"), { ssr: false });

import { useEffect, useState, FormEvent } from "react";
import styles from "./painel.module.css";

type Meta = {
  id: number;
  titulo: string;
  coletiva: number;
  inicio: string;
  fim: string;
  periodo: string;
  total: number;
  alvo: number;
  unidade: string;
};
type Estado = {
  personagens: string[];
  cartas: string[];
  plano: {
    nome: string;
    totais?: { unidade: string; total: number; participantes: number }[];
  };
  partidas: {
    id: number;
    inicio: string;
    fim: string;
    modo: string;
    resultado: string;
  }[];
  usuario: number;
  hoje: Estado["historico"];
  atividades: {
    nome: string;
    titulo: string;
    dia: string;
    coletiva: number;
    unidade: string;
  }[];
  pacotes: number;
  jogo?: {
    gastas: number;
    mochila: Record<string, number>;
    cartas: string[];
    heroi: string;
    habilidade: string;
    missoes: number;
    jogadores: { id: number; nome: string; pontos: number }[];
    desafios: { de: number; para: number; dia: string; estado: string }[];
  };
  perfil: {
    nome: string;
    descricao: string;
    tipo: string;
    capa: string | null;
    avatar: string | null;
  };
  leitores: {
    id: number;
    nome: string;
    enviado: number;
    recebido: number;
    bloqueado: number;
  }[];
  historico: {
    titulo: string;
    dia: string;
    quantidade: number;
    unidade: string;
    xp: number;
    acoes: number;
  }[];
  gestor: boolean;
  ilimitado: boolean;
  agora: string;
  modos: string[];
  xp: number;
  acoes: number;
  metas: Meta[];
  t: null | {
    id: number;
    inicio: string;
    fim: string;
    fase: string;
    dia: number;
    dias: number;
    config: {
      jornada?: {
        nome: string;
        meta: number;
        total: number;
        semanal: boolean;
        unidade: string;
        premio: string;
      };
      modo: string;
      regras: string;
      vitoria: string;
      limite: number;
      acoes: number;
      xp: number;
      minutos: number;
    };
  };
};
const base = "/temporadas";
async function api(path: string, body?: object, method = "POST") {
  const res = await fetch(
    "/api/a6b7e9c4f" + path,
    body
      ? body instanceof FormData
        ? { method, body }
        : {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
      : { cache: "no-store" },
  );
  const value = await res.json();
  if (!res.ok)
    throw new Error(
      value.error || value.erro || value.message || "Falha ao acessar a API.",
    );
  return value;
}
const data = (s: string) => s.split("-").reverse().join("/");
const numeros = [
  ["jogadores", "Jogadores", 20, 500],
  ["npcs", "NPCs", 4, 500],
  ["minutos", "Minutos por dia", 30, 1440],
  ["limite", "Limite diário de ações", 5, 1000],
  ["acoes", "Ações por meta", 5, 100],
  ["xp", "XP ao concluir", 50, 1000000],
] as const;

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  FiHome,
  FiTarget,
  FiBookOpen,
  FiMessageCircle,
  FiSettings,
  FiUsers,
  FiMap,
  FiCompass,
  FiTool,
  FiHeart,
  FiLayers,
  FiEye,
  FiArrowLeft,
} from "react-icons/fi";
import { IoGameControllerOutline } from "react-icons/io5";
import Input from "@/componentes/forms/input";
import Button from "@/componentes/forms/button";
import type { Guarda } from "./Editor";
import Chat from "./Chat";
const Editor = dynamic(() => import("./Editor"), { ssr: false });
import { FiUser } from "react-icons/fi";
const abas = [
  ["feed", "Feed", FiHome],
  ["metas", "Metas", FiTarget],
  ["registrar", "Registrar", FiBookOpen],
  ["jogos", "Jogos", IoGameControllerOutline],
  ["avatar", "Avatar", FiUser],
  ["chat", "Chat", FiMessageCircle],
] as const;
const modos = [
  ["Explore territórios e defenda sua equipe.", FiMap],
  ["Colete materiais para erguer a cidade.", FiTool],
  [
    "Abra trilhas e construa pontes com sua equipe. Todos precisam chegar ao Monte da Promessa.",
    FiHeart,
  ],
  ["Monte sua estratégia com cartas.", FiLayers],
  ["Investigue em quem confiar.", FiEye],
  ["Avance pela rota com suas leituras.", FiCompass],
] as const;
type Slots = Record<
  | "mural"
  | "ranking"
  | "indicadores"
  | "gestao"
  | "membros"
  | "registro"
  | "classica"
  | "nova",
  React.ReactNode
>;
export default function Painel(props: Slots & { id: number }) {
  const { id } = props,
    q = useSearchParams(),
    router = useRouter(),
    aba = q.get("aba") || "feed",
    sec = q.get("secao"),
    jogar = aba === "jogos" && (sec === "partida" || sec === "livre");
  const [guarda, armario] = useState<Guarda>(),
    [n, badge] = useState(0);
  const [estado, setEstado] = useState<Estado>();
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [unidade, setUnidade] = useState("páginas");
  const t = estado?.t;
  const [sim, setSim] = useState("");
  const [modoNovo, modoSelecionado] = useState("");
  const [reviver, reviverFinal] = useState(0);
  const coop = modoNovo === cooperativo;
  const [treino, setTreino] = useState("");
  const path = base + "/" + id;
  async function carregar() {
    setEstado(await api(path));
  }
  async function executar(fn: () => Promise<void>) {
    setOcupado(true);
    setAviso("");
    try {
      await fn();
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Erro ao carregar.");
    } finally {
      setOcupado(false);
    }
  }
  useEffect(() => {
    setAviso("");
    setTreino("");
    window.scrollTo({ top: 0, behavior: "instant" });
    if (["registrar", "avatar", "jogos"].includes(aba))
      api(path + "/avatar")
        .then(armario)
        .catch((e) => setAviso(e.message));
    let ativo = true;
    api(path)
      .then((r) => {
        if (ativo) setEstado(r);
      })
      .catch((e) => {
        if (ativo) setAviso(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [path, aba, sec]);
  function enviar(url: string, meta?: number) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const fields = new FormData(form);
      const body: Record<string, unknown> = Object.fromEntries(fields);
      for (const input of form.querySelectorAll("input")) {
        if (input.type === "number") body[input.name] = input.valueAsNumber;
        if (input.type === "checkbox") body[input.name] = input.checked;
      }
      if (url.endsWith("/temporada")) {
        body.fases = String(body.fases).split(",").map(Number);
        body.personagens = fields.getAll("personagens");
        body.baralho = fields.getAll("baralho").map(Number);
        if (coop) {
          for (const campo of ["personagens", "baralho"]) delete body[campo];
          Object.assign(body, {
            fases: [15, 25, 30, 20, 10],
            npcs: 0,
            limite: 5,
            acoes: 1,
            vitoria:
              "Todos chegam ao Monte da Promessa com a meta individual cumprida.",
          });
        }
      }
      if (url.endsWith("/meta")) body.temporada = t?.id;
      if (meta) {
        body.meta = meta;
        body.chave = form.dataset.chave ||= crypto.randomUUID();
      }
      void executar(async () => {
        const r = await api(url, url.endsWith("/imagem") ? fields : body);
        if (url.endsWith("/simular")) {
          setSim(
            "Dia " +
              r.dia +
              " de " +
              r.dias +
              " · " +
              r.fase +
              " · " +
              r.bots +
              " NPCs · " +
              r.vida +
              " vida · " +
              r.estoque +
              " tábuas · alvo base " +
              r.alvo,
          );
          return;
        }
        delete form.dataset.chave;
        form.reset();
        setUnidade("páginas");
        await carregar();
        if (meta) armario(await api(path + "/avatar"));
        if (url.endsWith("/meta") || url.endsWith("/gerir-meta"))
          router.push("?aba=metas");
        setAviso(
          meta
            ? "Registrado! +" + r.acoes + " ações e +" + r.xp + " XP."
            : "Dados salvos.",
        );
      });
    };
  }

  if (!estado) return <p role="status">{aviso || "Carregando…"}</p>;
  const { perfil: f, gestor, jogo: j, usuario } = estado,
    metas = estado.metas || [],
    ativas = metas.filter((m) => m.inicio <= estado.agora && m.total < m.alvo),
    m = ativas.find((x) => x.id === Number(q.get("meta"))) || ativas[0],
    editar = metas.find((x) => x.id === Number(sec));
  const historico = (
    <>
      {" "}
      <article>
        <h3>Meu histórico · últimos 30 registros de temporada</h3>
        {estado.historico.map((h, i) => (
          <p key={i}>
            {data(h.dia)} · {h.titulo} · {h.quantidade} {h.unidade} · {h.acoes}{" "}
            ações · {h.xp} XP
          </p>
        ))}
      </article>
    </>
  );
  const temporada = t && (
    <article>
      <small>
        {data(t.inicio)} – {data(t.fim)} · {t.dias} dias
      </small>
      <h2>{t.config.jornada?.nome || tituloModo(t.config.modo)}</h2>
      {t.config.jornada ? (
        <>
          <p>{t.config.regras}</p>
          <p>
            {t.config.jornada.meta} {t.config.jornada.unidade} por{" "}
            {t.config.jornada.semanal ? "semana" : "dia"} · meta individual de{" "}
            {t.config.jornada.total} · {t.config.minutos} min/dia
          </p>
          <p>Prêmio coletivo · {t.config.jornada.premio}</p>
          <Link href="?aba=registrar">Registrar leitura ou estudo</Link>
        </>
      ) : (
        <>
          <p>
            {estado.ilimitado ? (
              "Administrador · tempo e ações ilimitados"
            ) : (
              <>
                {t.config.minutos} minutos por dia ·{" "}
                {estado.acoes === 0
                  ? "Explore sem ações. Registre leitura para interagir."
                  : "Leitura registrada."}
              </>
            )}
          </p>
          <p>{t.dia > 0 ? "Dia " + t.dia + " · " + t.fase : "Agendada"}</p>
          <p>{t.config.regras}</p>
          <p>Vitória · {t.config.vitoria}</p>
          <strong>
            {estado.ilimitado
              ? "∞"
              : Math.max(0, estado.acoes - (j?.gastas || 0))}{" "}
            ações disponíveis · {estado.xp} XP
          </strong>
          <p>
            Hoje você ganhou {estado.acoes} de até {t.config.limite} ações e
            usou {j?.gastas || 0}. Cada meta libera até {t.config.acoes} ações
            proporcionais e {t.config.xp} XP ao concluir. Em grupo, quem cruza o
            marco recebe o prêmio.
          </p>
        </>
      )}
    </article>
  );
  return (
    <section className={styles.painel}>
      {!jogar && (
        <>
          <div className={styles.topo}>
            <Link href={aba === "feed" ? "/comunidade" : "?aba=feed"}>
              <FiArrowLeft />
              {aba === "feed" ? "Comunidades" : f.nome}
            </Link>
            <Link href="?aba=membros">
              <FiUsers />
              {estado.leitores.length
                ? estado.leitores.length + 1 + " membros"
                : "1 membro"}
            </Link>
            {gestor && (
              <Link aria-label="Configurações" href="?aba=gestao">
                <FiSettings />
              </Link>
            )}
          </div>
          <nav aria-label="Comunidade" className={styles.nav}>
            {abas.map(([k, nome, Icon]) => (
              <Link
                key={k}
                href={"?aba=" + k}
                aria-current={aba === k ? "page" : undefined}
              >
                <Icon />
                {nome}
                {k === "chat" && n > 0 && <b>{n}</b>}
              </Link>
            ))}
          </nav>
        </>
      )}
      <div role="status">{ocupado ? "Carregando…" : aviso}</div>
      <Chat
        id={id}
        ativo={aba === "chat"}
        usuario={usuario}
        leitores={estado.leitores}
        badge={badge}
      />
      {aba === "feed" && (
        <>
          <article className={styles.capa}>
            <div
              style={
                f.capa
                  ? { backgroundImage: "url(" + JSON.stringify(f.capa) + ")" }
                  : {}
              }
            />
            <span
              style={
                f.avatar
                  ? { backgroundImage: "url(" + JSON.stringify(f.avatar) + ")" }
                  : {}
              }
            >
              {!f.avatar && <FiBookOpen />}
            </span>
            <h2>{f.nome}</h2>
            <p>{f.descricao}</p>
          </article>
          {props.mural}
          <article>
            <h3>Atividades recentes</h3>
            {t && (
              <p>
                {t.dia > 0 ? "Temporada iniciada" : "Próxima temporada"} ·{" "}
                {t.config.modo} · {data(t.inicio)}
              </p>
            )}
            {estado.atividades.map((a, i) => (
              <p key={i}>
                {data(a.dia)} ·{" "}
                {a.coletiva
                  ? "A comunidade atingiu a meta com " + a.nome
                  : a.nome + " concluiu a meta"}{" "}
                “{a.titulo}”.{" "}
                {a.unidade === "livros concluídos" &&
                  "Leitura de livro concluída. "}
                {a.nome} ganhou um pacote de cartas.
              </p>
            ))}
          </article>
        </>
      )}
      {aba === "membros" && (
        <>
          {props.membros}{" "}
          <article>
            <h3>Leitores e amizades</h3>
            {estado.leitores.map((l) => (
              <p key={l.id}>
                {l.nome} ·{" "}
                {l.enviado
                  ? l.recebido
                    ? "Amigos"
                    : "Pedido enviado"
                  : l.recebido
                    ? "Convite recebido"
                    : ""}
                {[
                  ...(!l.enviado && !l.bloqueado ? ["amigo"] : []),
                  l.bloqueado ? "desbloquear" : "bloqueio",
                ].map((tipo) => (
                  <Button
                    key={tipo}
                    onClick={() =>
                      executar(async () => {
                        await api(path + "/social", { tipo, usuario: l.id });
                        await carregar();
                      })
                    }
                  >
                    {tipo === "amigo"
                      ? "Adicionar"
                      : tipo === "bloqueio"
                        ? "Bloquear"
                        : "Desbloquear"}
                  </Button>
                ))}
              </p>
            ))}
          </article>
        </>
      )}
      {aba === "gestao" && gestor && (
        <>
          <h2>Configurações</h2>
          <div className={styles.linha}>
            {[
              "Informações e privacidade",
              "Aparência",
              "Membros e permissões",
              "Convites",
              "Objetivos",
              "Temporadas",
              "Simulações",
            ].map((x, i) => (
              <Link
                aria-current={sec === String(i) ? "page" : undefined}
                key={i}
                href={"?aba=gestao&secao=" + i}
              >
                {x}
              </Link>
            ))}
          </div>
          {(!sec || sec === "0") && (
            <article>
              {" "}
              <p>Plano {estado.plano.nome}</p>
              {estado.plano.totais?.map((item) => (
                <p key={item.unidade}>
                  {item.total} {item.unidade} · {item.participantes}{" "}
                  participantes
                </p>
              ))}
              <form onSubmit={enviar(path + "/informacoes")}>
                <Input
                  required
                  name="nome"
                  label="Nome"
                  defaultValue={f.nome}
                />
                <Input
                  name="descricao"
                  label="Descrição"
                  defaultValue={f.descricao}
                />
                <label>
                  Visibilidade
                  <select name="tipo" defaultValue={f.tipo}>
                    <option value="publica">Pública</option>
                    <option value="privada">Privada</option>
                  </select>
                </label>
                <Button>Salvar informações</Button>
              </form>
            </article>
          )}
          {sec === "1" &&
            ["capa", "avatar"].map((x) => (
              <article key={x}>
                <h3>{x === "capa" ? "Capa" : "Perfil da comunidade"}</h3>
                <form onSubmit={enviar(path + "/imagem")}>
                  <input name="campo" type="hidden" value={x} />
                  <input
                    required
                    type="file"
                    name="imagem"
                    accept="image/jpeg,image/png,image/webp"
                  />
                  <Button>Enviar imagem</Button>
                </form>
              </article>
            ))}
          {sec === "2" && props.gestao}
          {sec === "3" && (
            <article>
              {" "}
              <form onSubmit={enviar(path + "/social")}>
                <input type="hidden" name="tipo" value="convite" />
                <label>
                  Login do leitor
                  <input required name="login" />
                </label>
                <Button>Enviar convite</Button>
              </form>
            </article>
          )}
          {sec === "4" && (
            <>
              <Link href="?aba=metas">Gerenciar metas de temporada</Link>
              {props.classica}
              {props.nova}
            </>
          )}
          {sec === "5" && (
            <>
              {temporada}{" "}
              {!t &&
                (estado.gestor ? (
                  <article>
                    <h2>Nova temporada</h2>
                    <p>
                      Escolha as regras da partida. Confira antes de salvar. A
                      temporada é fixa até o fim.
                    </p>
                    <form onSubmit={enviar(path + "/temporada")}>
                      <label>
                        Início
                        <input
                          type="date"
                          name="inicio"
                          min={estado.agora}
                          required
                          defaultValue={estado.agora}
                        />
                      </label>
                      <label>
                        Fim inclusive
                        <input
                          type="date"
                          name="fim"
                          min={estado.agora}
                          required
                        />
                      </label>
                      <label>
                        Modo
                        <select
                          name="modo"
                          onChange={(e) => modoSelecionado(e.target.value)}
                        >
                          {estado.modos.map((m) => (
                            <option key={m} value={m}>
                              {tituloModo(m)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Dificuldade
                        <select name="dificuldade">
                          <option>Normal</option>
                          <option>Fácil</option>
                          <option>Difícil</option>
                        </select>
                      </label>
                      {coop ? (
                        <>
                          <label>
                            Nome da jornada
                            <input
                              name="nomeJ"
                              required
                              maxLength={80}
                              defaultValue="Não Deixe Ninguém Para Trás"
                            />
                          </label>
                          <label>
                            Descrição
                            <textarea
                              name="regras"
                              required
                              maxLength={1000}
                              defaultValue="Cada leitura abre caminho. Encontrem os companheiros e atravessem juntos."
                            />
                          </label>
                          <label>
                            Objetivo
                            <select name="unidadeJ">
                              {[
                                "páginas",
                                "capítulos",
                                "livros",
                                "minutos",
                                "horas",
                              ].map((u) => (
                                <option key={u}>{u}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Frequência
                            <select name="periodicidade">
                              <option>diária</option>
                              <option>semanal</option>
                            </select>
                          </label>
                          {(
                            [
                              ["metaJ", "Quantidade por meta", 5],
                              [
                                "totalJ",
                                "Meta total · em branco usa a duração",
                                0,
                              ],
                              [
                                "intensidade",
                                "Intensidade dos obstáculos (1 a 3)",
                                2,
                              ],
                              ["provisaoJ", "Provisões por crédito", 1],
                              ["bancoJ", "Créditos antecipados acumuláveis", 3],
                              ["extraJ", "Recuperações por dia", 2],
                              ["janelaJ", "Prazo de recuperação em ciclos", 7],
                              ["limiteJ", "Máximo de créditos por ciclo", 3],
                            ] as const
                          ).map(([name, label, v]) => (
                            <label key={name}>
                              {label}
                              <input
                                name={name}
                                type="number"
                                min="1"
                                max={name === "intensidade" ? 3 : undefined}
                                required={!!v}
                                defaultValue={v || undefined}
                              />
                            </label>
                          ))}
                          <label>
                            <input
                              type="checkbox"
                              name="recuperar"
                              defaultChecked
                            />
                            Recuperar metas com leitura adicional
                          </label>
                          <label>
                            <input type="checkbox" name="partilhar" />
                            Compartilhar áreas exploradas com o grupo da ilha
                          </label>
                          <label>
                            Título coletivo
                            <input
                              required
                              maxLength={80}
                              name="premioJ"
                              defaultValue="Ninguém Ficou Para Trás"
                            />
                          </label>
                          <p>
                            O número de jogadores define as vagas obrigatórias.
                            São necessários pelo menos dois. A duração inclui o
                            primeiro e o último dia.
                          </p>
                        </>
                      ) : (
                        <AjustesReino />
                      )}
                      {numeros
                        .filter(
                          ([k]) =>
                            !coop || ["jogadores", "minutos", "xp"].includes(k),
                        )
                        .map(([name, label, n, max]) => (
                          <label key={name}>
                            {label}
                            <input
                              type="number"
                              required
                              name={name}
                              min={
                                name === "npcs"
                                  ? 0
                                  : coop && name === "jogadores"
                                    ? 2
                                    : 1
                              }
                              max={max}
                              defaultValue={
                                coop && name === "jogadores" ? 5 : n
                              }
                            />
                          </label>
                        ))}
                      {!coop && (
                        <>
                          <label>
                            Fases em % (exploração, construção, expansão,
                            disputas, final)
                            <input
                              name="fases"
                              required
                              defaultValue="15,25,30,20,10"
                            />
                          </label>
                          <label>
                            Regras, combate e eventos
                            <textarea name="regras" required maxLength={1000} />
                          </label>
                          <label>
                            Objetivo e vitória
                            <textarea name="vitoria" required maxLength={500} />
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              name="offline"
                              defaultChecked
                            />{" "}
                            Proteção offline
                          </label>
                          <label>
                            <input type="checkbox" name="desafios" /> Desafios
                          </label>
                          <label>
                            <input type="checkbox" name="infiltrados" />{" "}
                            Infiltrados
                          </label>
                          <details>
                            <summary>Ajustar regras do jogo</summary>
                            <label>
                              Troncos por árvore
                              <input
                                name="troncos"
                                type="number"
                                min={1}
                                max={10}
                                defaultValue={3}
                              />
                            </label>
                            <label>
                              Tábuas por tronco
                              <input
                                name="tabuas"
                                type="number"
                                min={1}
                                max={10}
                                defaultValue={3}
                              />
                            </label>
                            <label>
                              Intervalo do clima em ciclos de 4 s
                              <input
                                name="evento"
                                type="number"
                                min={1}
                                max={120}
                                defaultValue={12}
                              />
                            </label>
                            <label>
                              Meta base opcional (casas, vitórias, suprimentos
                              ou grupos de 5 pontos)
                              <input
                                name="alvoFinal"
                                type="number"
                                min={1}
                                max={1000}
                              />
                            </label>
                            <h3>Personagens disponíveis</h3>
                            {estado.personagens.map((n) => (
                              <div key={n}>
                                <label>
                                  <input
                                    type="checkbox"
                                    defaultChecked
                                    name="personagens"
                                    value={n}
                                  />{" "}
                                  {n}
                                </label>
                              </div>
                            ))}
                            <h3>Cartas nos pacotes</h3>
                            {estado.cartas.map((n, i) => (
                              <div key={n}>
                                <label>
                                  <input
                                    type="checkbox"
                                    defaultChecked
                                    name="baralho"
                                    value={i}
                                  />{" "}
                                  {n}
                                </label>
                              </div>
                            ))}
                          </details>
                        </>
                      )}
                      <Button>Salvar temporada</Button>
                    </form>
                  </article>
                ) : (
                  <p>Aguardando a próxima temporada.</p>
                ))}
            </>
          )}
          {sec === "6" && (
            <article>
              <h3>Simulações privadas</h3>
              {!t && "Crie uma temporada para simular."}{" "}
              {t && (
                <>
                  <form onSubmit={enviar(path + "/simular")}>
                    <label>
                      Duração
                      <input
                        name="dias"
                        type="number"
                        min={1}
                        max={3650}
                        defaultValue={t.dias}
                        required
                      />
                    </label>
                    <label>
                      Dia futuro
                      <input
                        name="dia"
                        type="number"
                        min={1}
                        defaultValue={1}
                        required
                      />
                    </label>
                    <Button>Simular em memória</Button>
                  </form>
                  <p>{sim}</p>
                  <label>
                    Partida de treino · sem gravação
                    <select
                      disabled={jogar}
                      value={treino}
                      onChange={(e) => setTreino(e.target.value)}
                    >
                      <option value="">Escolha um modo para testar</option>
                      {estado.modos.map((m) => (
                        <option key={m} value={m}>
                          {tituloModo(m)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {treino === cooperativo ? (
                    <Jornada id={t.id} treino sair={() => setTreino("")} />
                  ) : (
                    treino && (
                      <Sala
                        key={treino}
                        id={t.id}
                        treino={treino}
                        sair={() => setTreino("")}
                      />
                    )
                  )}
                  <small>
                    Um passo dos NPCs por dia, até 100 passos. A simulação não
                    modifica a temporada.
                  </small>
                </>
              )}
            </article>
          )}
        </>
      )}
      {aba === "metas" &&
        (gestor && t && sec === "nova" ? (
          <article>
            <h2>Adicionar meta</h2>{" "}
            <form onSubmit={enviar(path + "/meta")}>
              <label>
                Título
                <input required name="titulo" maxLength={100} />
              </label>
              <label>
                Quantidade
                <input
                  required
                  type="number"
                  min="1"
                  max="1000000"
                  name="alvo"
                />
              </label>
              <label>
                Unidade
                <select
                  name="unidade"
                  value={unidade}
                  onChange={(e) => setUnidade(e.target.value)}
                >
                  {[
                    "páginas",
                    "capítulos",
                    "livros concluídos",
                    "minutos de estudo",
                    "horas de estudo",
                    "personalizada",
                  ].map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
              {unidade === "personalizada" && (
                <label>
                  Nome da unidade
                  <input name="unidade" required maxLength={40} />
                </label>
              )}
              <label>
                Ciclo
                <select name="periodo">
                  {["diário", "semanal", "mensal", "personalizado"].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label>
                Início
                <input
                  required
                  type="date"
                  name="inicio"
                  min={t.inicio}
                  max={t.fim}
                  defaultValue={t.dia > 0 ? estado.agora : t.inicio}
                />
              </label>
              <label>
                Fim
                <input
                  required
                  type="date"
                  name="fim"
                  min={t.inicio}
                  max={t.fim}
                  defaultValue={t.fim}
                />
              </label>
              <label>
                <input type="checkbox" name="coletiva" /> Meta coletiva
              </label>
              <Button>Criar meta</Button>
            </form>
          </article>
        ) : gestor && editar ? (
          <article>
            <h2>Editar meta</h2>
            <p>Depois do primeiro registro só é possível mudar o título.</p>
            <form onSubmit={enviar(path + "/gerir-meta")}>
              <input
                type="number"
                name="meta"
                hidden
                readOnly
                value={editar.id}
              />
              <Input
                label="Título"
                name="titulo"
                defaultValue={editar.titulo}
              />
              <Input
                label="Quantidade"
                name="alvo"
                type="number"
                defaultValue={editar.alvo}
              />
              <Button>Salvar alterações</Button>
            </form>
            <Button
              onClick={() =>
                confirm("Encerrar esta meta?") &&
                executar(async () => {
                  await api(path + "/gerir-meta", {
                    meta: editar.id,
                    encerrar: true,
                  });
                  await carregar();
                  router.replace("?aba=metas");
                })
              }
            >
              Encerrar meta
            </Button>
          </article>
        ) : (
          <>
            {gestor && t && (
              <Link href="?aba=metas&secao=nova">Adicionar meta</Link>
            )}
            {["Minhas metas", "Metas da comunidade"].map((nome, i) => (
              <section key={nome}>
                <h2>{nome}</h2>
                {!metas.some((x) => Number(x.coletiva) === i) && (
                  <p>Sem metas de temporada nesta seção.</p>
                )}
                {metas
                  .filter((x) => Number(x.coletiva) === i)
                  .map((m) => (
                    <article key={m.id}>
                      <h3>{m.titulo}</h3>
                      <small>
                        {m.periodo} · {data(m.inicio)} – {data(m.fim)}
                      </small>
                      <p>
                        {m.total} de {m.alvo} {m.unidade} ·{" "}
                        {Math.min(100, Math.floor((m.total * 100) / m.alvo))}%
                      </p>
                      <progress value={m.total} max={m.alvo} />
                      <p>
                        Até {t?.config.acoes} ações · {t?.config.xp} XP
                      </p>
                      <div className={styles.linha}>
                        {m.inicio > estado.agora ? (
                          "Agendada"
                        ) : m.total >= m.alvo ? (
                          "Meta concluída!"
                        ) : (
                          <Link href={"?aba=registrar&meta=" + m.id}>
                            Registrar progresso
                          </Link>
                        )}
                        {gestor && (
                          <Link href={"?aba=metas&secao=" + m.id}>Editar</Link>
                        )}
                      </div>
                    </article>
                  ))}
              </section>
            ))}
            {props.classica}
            {["recebidos", "enviados"].map((nome, i) => {
              const lista = j?.desafios.filter(
                (d) => (i ? d.de : d.para) === usuario,
              );
              return (
                <article key={nome}>
                  <h3>Desafios {nome}</h3>
                  {lista?.length
                    ? lista.map((d, k) => (
                        <p key={k}>
                          {d.dia} ·{" "}
                          {
                            j?.jogadores.find(
                              (p) => p.id === (i ? d.para : d.de),
                            )?.nome
                          }{" "}
                          · {d.estado}
                        </p>
                      ))
                    : "Nenhum desafio."}
                </article>
              );
            })}
            {historico}
            {props.indicadores}
          </>
        ))}
      {aba === "registrar" && (
        <>
          <article>
            <h2>Registrar leitura ou estudo</h2>
            <small>
              Uma leitura conta para todas as metas compatíveis. O prêmio segue
              a meta selecionada.
            </small>
            {m ? (
              <>
                <select
                  aria-label="Meta ativa"
                  value={m.id}
                  onChange={(e) =>
                    router.replace("?aba=registrar&meta=" + e.target.value)
                  }
                >
                  {ativas.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.titulo}
                    </option>
                  ))}
                </select>
                <p>
                  Faltam {m.alvo - m.total} {m.unidade}
                </p>
                <form key={m.id} onSubmit={enviar(path + "/progresso", m.id)}>
                  <Input
                    required
                    label={"Adicionar " + m.unidade}
                    name="quantidade"
                    type="number"
                    min={1}
                    max={1000000}
                    onChange={(e) => {
                      if (e.target.form) delete e.target.form.dataset.chave;
                    }}
                  />
                  <Button disabled={ocupado}>Registrar</Button>
                </form>
              </>
            ) : (
              <Link href="?aba=metas">Ver metas</Link>
            )}
            <p>Hoje · sequência de {guarda?.sequencia ?? "…"} dias</p>
            {estado.hoje.map((h, i) => (
              <p key={i}>
                {h.titulo} · +{h.quantidade} {h.unidade} · +{h.acoes} ações · +
                {h.xp} XP
              </p>
            ))}
            {t && (
              <p>
                {estado.pacotes} pacotes disponíveis · {j?.cartas.join(", ")}
              </p>
            )}
          </article>
          {!m && props.registro}
          {historico}
        </>
      )}
      {(aba === "jogos" || aba === "avatar") &&
        (jogar ? (
          <div className={styles.partida}>
            <Link href="?aba=jogos">← Voltar aos jogos</Link>
            {t &&
              t.dia > 0 &&
              (t.config.jornada && sec === "partida" ? (
                <Jornada id={t.id} sair={() => router.replace("?aba=jogos")} />
              ) : (
                <Sala
                  id={t.id}
                  treino={sec === "livre" ? "livre" : undefined}
                  sair={() => router.replace("?aba=jogos")}
                />
              ))}
          </div>
        ) : sec === "editor" || aba === "avatar" ? (
          <>
            <Link href="?aba=jogos">← Jogos</Link>
            {guarda && (
              <Editor
                guarda={guarda}
                salvar={(visual) =>
                  executar(async () => {
                    armario(await api(path + "/avatar", { visual }));
                    setAviso("Personagem salvo.");
                  })
                }
              />
            )}
          </>
        ) : (
          <>
            <div className={styles.linha}>
              <Link href="?aba=avatar">Meu personagem e guarda-roupa</Link>
              <span>Nível {guarda?.progresso.nivel}</span>
            </div>
            {temporada}
            {t && t.dia > 0 && (
              <Link href="?aba=jogos&secao=livre">
                Treino livre · sem consumir ações ou ganhar prêmios
              </Link>
            )}
            <h2>Modos de jogo</h2>
            <div className={styles.grid}>
              {[5, 0, 1, 2, 3, 4].map((i) => {
                const [desc, Icon] = modos[i],
                  nome = estado.modos[i];
                return (
                  <article key={i}>
                    <Icon className={styles.selo} />
                    <h3>{tituloModo(nome)}</h3>
                    <p>{desc}</p>
                    {t?.config.modo === nome ? (
                      t.dia > 0 ? (
                        <Button
                          onClick={() =>
                            router.push("?aba=jogos&secao=partida")
                          }
                        >
                          Entrar na partida
                        </Button>
                      ) : (
                        "Agendada"
                      )
                    ) : (
                      <small>Fora de temporada</small>
                    )}
                  </article>
                );
              })}
            </div>
            {j && (
              <article>
                <h3>Inventário · {j.heroi}</h3>
                <p>
                  {j.habilidade} · {j.missoes.toString(2).split("1").length - 1}{" "}
                  missões
                </p>
                {Object.entries(j.mochila).map(([k, v]) => (
                  <span key={k}>
                    {k} × {v}{" "}
                  </span>
                ))}
                <h3>Coleção · {estado.pacotes} pacotes</h3>
                {j.cartas.join(", ")}
                <h3>Ranking da partida</h3>
                {[...j.jogadores]
                  .sort((a, b) => b.pontos - a.pontos)
                  .map((p) => (
                    <p key={p.id}>
                      {p.nome} · {p.pontos}
                    </p>
                  ))}
              </article>
            )}
            {estado.partidas.length > 0 && (
              <article>
                <h3>Temporadas anteriores</h3>
                {estado.partidas.map((p) => (
                  <p key={p.id}>
                    {data(p.inicio)} a {data(p.fim)} · {p.modo} ·{" "}
                    {p.resultado || "Encerrada por prazo"}
                    {p.resultado === "Ninguém ficou para trás" && (
                      <button onClick={() => reviverFinal(p.id)}>
                        Rever cerimônia
                      </button>
                    )}
                  </p>
                ))}
              </article>
            )}
            {reviver > 0 && (
              <Jornada
                id={reviver}
                arquivo={path}
                sair={() => reviverFinal(0)}
              />
            )}
            {!t?.config.jornada && (
              <div className={styles.ranking}>{props.ranking}</div>
            )}
          </>
        ))}
    </section>
  );
}
