import { useCallback, useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";
import Input from "@/componentes/forms/input";
import Button from "@/componentes/forms/button";
import s from "./painel.module.css";
type Msg = {
  id: number;
  autor: number;
  nome: string;
  instante: number;
  mensagem: string;
  lida: number;
};
type Dados = {
  mensagens: Msg[];
  permitidos: number[];
  pendentes: { canal: number; n: number }[];
};
export default function Chat({
  id,
  ativo,
  usuario,
  leitores,
  badge,
}: {
  id: number;
  ativo: boolean;
  usuario: number;
  leitores: { id: number; nome: string }[];
  badge: (n: number) => void;
}) {
  const [canal, abrir] = useState(0),
    [texto, editar] = useState(""),
    [envio, enviar] = useState(false),
    [erro, aviso] = useState(""),
    [dados, set] = useState<Dados>({
      mensagens: [],
      permitidos: [],
      pendentes: [],
    }),
    [tick, atualizar] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const api = useCallback(
    async (body: object) => {
      const res = await fetch("/api/a6b7e9c4f/temporadas/" + id + "/conversa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const r = await res.json();
      if (!res.ok) throw Error(r.error || "Conversa indisponível");
      return r as Dados;
    },
    [id],
  );
  useEffect(() => {
    const socket = io({
      path: "/api/a6b7e9c4f/sala",
      addTrailingSlash: false,
      transports: ["polling"],
      auth: { conversas: true },
      forceNew: true,
    });
    const refresh = () => atualizar((i) => i + 1);
    socket.on("conversa", (g) => {
      if (Number(g) === id) refresh();
    });
    socket.on("connect", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 30000);
    return () => {
      clearInterval(timer);
      socket.disconnect();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [id]);
  useEffect(() => {
    let cancel = false;
    api({ canal: ativo ? canal : 0, resumo: !ativo })
      .then(async (r) => {
        if (cancel) return;
        const ultimo = r.mensagens
          .slice()
          .reverse()
          .find((m) => m.autor !== usuario);
        const lidas =
          ativo &&
          !document.hidden &&
          ultimo &&
          r.pendentes.some((x) => x.canal === canal);
        if (lidas && ultimo) r = await api({ canal, lido: ultimo.id });
        if (cancel) return;
        badge(r.pendentes.reduce((n, x) => n + Number(x.n), 0));
        set((d) => ({
          ...r,
          mensagens: r.mensagens.length
            ? [
                ...d.mensagens.filter((x) => x.id < r.mensagens[0].id),
                ...r.mensagens,
              ]
            : [],
        }));
      })
      .catch((e) => {
        if (!cancel) aviso(e.message);
      });
    return () => {
      cancel = true;
    };
  }, [id, ativo, canal, tick, usuario, badge, api]);
  const lista = dados.mensagens,
    ultimoId = lista[lista.length - 1]?.id;
  useEffect(() => {
    if (area.current) area.current.scrollTop = area.current.scrollHeight;
  }, [ultimoId, ativo]);
  if (!ativo) return null;
  const contagem = (c: number) =>
    dados.pendentes.find((p) => p.canal === c)?.n || "";
  return (
    <article>
      <h2>Conversas</h2>
      <select
        aria-label="Conversa"
        disabled={envio}
        value={canal}
        onChange={(e) => {
          abrir(Number(e.target.value));
          editar("");
          aviso("");
          set({ ...dados, mensagens: [] });
        }}
      >
        <option value={0}>Geral {contagem(0)}</option>
        {leitores
          .filter((l) => dados.permitidos.includes(l.id))
          .map((l) => (
            <option value={l.id} key={l.id}>
              Privada · {l.nome} {contagem(l.id)}
            </option>
          ))}
      </select>
      <div className={s.chat} ref={area}>
        {lista.length >= 50 && (
          <Button
            disabled={envio}
            onClick={async () => {
              enviar(true);
              try {
                const r = await api({ canal, antes: lista[0].id });
                if (!r.mensagens.length) aviso("Início da conversa");
                else
                  set((d) => ({
                    ...d,
                    mensagens: [...r.mensagens, ...d.mensagens],
                  }));
              } catch {
                aviso("Erro no histórico");
              } finally {
                enviar(false);
              }
            }}
          >
            Mensagens anteriores
          </Button>
        )}
        {lista.map((m) => (
          <div key={m.id} data-eu={m.autor === usuario}>
            <strong>{m.nome}</strong>
            <p>{m.mensagem}</p>
            <small>
              {new Date(Number(m.instante)).toLocaleString("pt-BR")}
              {m.autor === usuario ? (
                m.lida ? (
                  " · Lida"
                ) : (
                  " · Enviada"
                )
              ) : (
                <button
                  onClick={() =>
                    confirm("Denunciar mensagem?") &&
                    api({ canal, denuncia: m.id })
                      .then(() => aviso("Denúncia enviada"))
                      .catch((e) => aviso(e.message))
                  }
                >
                  Denunciar
                </button>
              )}
            </small>
          </div>
        ))}
      </div>
      {erro}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          enviar(true);
          aviso("");
          try {
            await api({ canal, mensagem: texto });
            editar("");
            atualizar((i) => i + 1);
          } catch (e) {
            aviso(String(e));
          } finally {
            enviar(false);
          }
        }}
      >
        <Input
          name="mensagem"
          label="Mensagem"
          required
          disabled={envio}
          maxLength={1800}
          value={texto}
          onChange={(e) => editar(e.target.value)}
        />
        <Button disabled={envio}>{envio ? "Enviando…" : "Enviar"}</Button>
      </form>
    </article>
  );
}
