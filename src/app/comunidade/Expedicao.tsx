import { useState, useEffect } from "react";
import { peso } from "../../lib/estrategia";
import type { Mundo, Comando } from "./mundo";
import Button from "@/componentes/forms/button";
import Input from "@/componentes/forms/input";
import s from "./painel.module.css";
export function Laboratorio({ w, agir }: { w: Mundo; agir: Comando }) {
  return (
    <details>
      <summary>Controle de tempo e cenário</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          agir("dia", {
            dias:
              Number(new FormData(e.currentTarget).get("destino")) -
              Number(w.diaTreino),
          });
        }}
      >
        <Input
          type="number"
          name="destino"
          min={Number(w.diaTreino) + 1}
          required
          label="Avançar até o dia"
        />
        <Button>Avançar</Button>
      </form>
      {[3, 7, 15, 3650].map((dias) => (
        <Button key={dias} onClick={() => agir("dia", { dias })}>
          {dias === 3650 ? "Até o fim" : "+" + dias + " dias"}
        </Button>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const b = Object.fromEntries(new FormData(e.currentTarget));
          agir(
            "ajustes",
            Object.fromEntries(
              Object.entries(b).map(([k, x]) => [
                k,
                ["papel", "clima", "dificuldade"].includes(k) ? x : Number(x),
              ]),
            ),
          );
        }}
      >
        {(
          [
            ["npcs", "Viajantes", w.bots.length, 100],
            ["minutos", "Minutos (0 para 24h)", 0, 1440],
            ["acoes", "Ações", 100, 1000],
            ["fome", "Fome", 0, 100],
            ["sede", "Sede", 0, 100],
            ["agua", "Maré", 0, 1],
            ["velocidade", "Velocidade do céu", 5, 60],
            ["xp", "XP de teste", 0, 1000000],
          ] as const
        ).map(([nome, label, n, max]) => (
          <Input
            key={nome}
            type="number"
            label={label}
            name={nome}
            defaultValue={n}
            min={0}
            max={max}
            required
            step={nome === "agua" ? 0.05 : 1}
          />
        ))}
        <label>
          Região
          <select name="local">
            {w.ilhas?.map(([nome], i) => (
              <option key={nome} value={i}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Papel
          <select name="papel">
            <option>Guardião</option>
            <option>Infiltrado</option>
          </select>
        </label>
        <label>
          Clima
          <select name="clima">
            {["Sol", "Chuva", "Neblina", "Tempestade"].map((k) => (
              <option key={k}>{k}</option>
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
        <Button>Aplicar no treino</Button>
      </form>
      <p>{w.xpTeste || 0} XP de teste · sem impacto no perfil</p>
    </details>
  );
}
export function Expedicao({
  w,
  agir,
  animal,
  alvo,
}: {
  w: Mundo;
  agir: Comando;
  animal: () => number | undefined;
  alvo?: string | number;
}) {
  const p = w.eu,
    [item, trocar] = useState("alimento"),
    [hora, tempo] = useState(w.agora);
  useEffect(() => {
    const inicio = performance.now();
    tempo(w.agora);
    if (!p.pesca) return;
    const t = setInterval(
      () => tempo(w.agora + performance.now() - inicio),
      150,
    );
    return () => clearInterval(t);
  }, [w.agora, p.pesca]);
  const n = w.obras[p.barco - 1],
    tempoPesca = (p.pesca || 0) - hora;
  const perto = w.ilhas.find(
    ([, x, z, r]) => Math.hypot(x - p.x, z - p.z) < r + 1,
  );
  return (
    <article>
      <strong>
        {perto?.[0] || "Canal"} · {Math.round(p.x)}, {Math.round(p.z)}
      </strong>
      {!p.ilimitado && !p.acoes && (
        <p>
          Exploração livre. Registre leitura para liberar a coleta e a
          construção.
        </p>
      )}
      <p>
        Mochila · {Object.values(p.mochila).reduce((a, b) => a + b, 0)} unidades{" "}
        {w.modo === 0
          ? `· ${peso(p.mochila)}/${p.maxKg} kg`
          : w.diaTreino
            ? ""
            : "de 160"}
      </p>
      <div className={s.vitais}>
        {Object.entries(p.vitais).map(([k, v]) => (
          <label key={k}>
            {k} {Math.round(v)}
            <progress max={100} value={v} />
          </label>
        ))}
      </div>
      <details>
        <summary>Carta náutica · sete ilhas</summary>
        <svg viewBox="-44 -42 245 240" className={s.mapa}>
          {w.ilhas.map(([nome, x, z, r, cor]) => (
            <g key={nome}>
              <circle
                cx={x}
                cy={z}
                r={r}
                fill={"#" + cor.toString(16).padStart(6, "0")}
              />
              <circle cx={x - 6} cy={z + 5} r="2" fill="#4882ff" />
              <text x={x} y={z - 6} fontSize="8" textAnchor="middle">
                {nome}
              </text>
            </g>
          ))}
          {w.obras.map((o, i) => (
            <rect key={i} x={o.x} y={o.z} width="4" height="4" fill="#383d58" />
          ))}
          <circle cx={p.x} cy={p.z} r="3" fill="#e63f3f" stroke="white" />
        </svg>
        <p>
          Você está em vermelho. Busque água nos pontos azuis. O norte fica
          acima. Cada ilha tem cardumes ao sul. Posicione barcos na água a
          partir da praia.
        </p>
      </details>
      <details open>
        <summary>Sobrevivência e pesca</summary>
        {Object.entries({
          água: "Encher cantil",
          beber: "Beber",
          comer: "Comer",
          preparar: "Cozinhar",
          descansar: "Descansar",
          plantar: "Semear",
          regar: "Regar",
          colher: "Colher",
        }).map(([k, l]) => (
          <button key={k} onClick={() => agir(k)}>
            {l}
          </button>
        ))}
        {tempoPesca > 0 ? (
          <strong>Aguarde a fisgada · {Math.ceil(tempoPesca / 1000)} s</strong>
        ) : tempoPesca > -5500 && p.pesca ? (
          <Button onClick={() => agir("puxar")}>Puxe agora!</Button>
        ) : (
          <Button onClick={() => agir("lançar")}>Lançar linha ou rede</Button>
        )}
        <p>
          Fabrique uma vara com tronco e fibra. Cozinhe peixes junto à fogueira.
          Para plantar, use água e sementes.
        </p>
        {["domar", "ordenhar", "caçar"].map((tipo) => (
          <button key={tipo} onClick={() => agir(tipo, { indice: animal() })}>
            {tipo} na mira
          </button>
        ))}
        {w.fauna
          .filter(
            (a) =>
              Math.hypot(p.x - a.x, p.z - a.z) < 6 && !(Number(a.volta) > hora),
          )
          .map((a, i) => (
            <small key={i}>
              {a.tipo} · {a.estado}{" "}
            </small>
          ))}
      </details>
      {n && (
        <>
          <p>
            {n.tipo} · {n.ancora ? "Ancorado" : "Em curso"} ·{" "}
            {n.piloto === p.id ? "Piloto" : "Passageiro"}
          </p>
          <button onClick={() => agir("ancorar")}>
            {n.ancora ? "Levantar âncora" : "Ancorar"}
          </button>
          <button onClick={() => agir("assumir")}>Assumir leme</button>
          <button onClick={() => agir("sair")}>Desembarcar</button>
        </>
      )}
      <details>
        <summary>Armazém e porão</summary>
        <select
          aria-label="Carga"
          value={item}
          onChange={(e) => trocar(e.target.value)}
        >
          {Object.keys(p.mochila).map((k) => (
            <option key={k} value={k}>
              {k} · {p.mochila[k]}
            </option>
          ))}
        </select>
        <button onClick={() => agir("guardar", { item })}>Guardar</button>
        <button onClick={() => agir("buscar", { item })}>Retirar</button>
        <button onClick={() => agir("descartar", { item })}>
          Descartar uma unidade
        </button>
        <button onClick={() => agir("desequipar")}>Guardar ferramenta</button>
        {w.obras.map(
          (o, i) =>
            o.carga && (
              <p key={i}>
                {o.tipo} {i + 1} ·{" "}
                {Object.entries(o.carga)
                  .map(([k, n]) => k + " × " + n)
                  .join(", ")}
              </p>
            ),
        )}
      </details>
      {w.modo === 0 && (
        <>
          <button onClick={() => agir("aliança", { alvo })}>
            Propor ou aceitar aliança com o alvo
          </button>
          {w.pactos
            .filter(([a, b]) => a === p.id || b === p.id)
            .map(([a, b]) => (
              <p key={a + "-" + b}>
                {w.jogadores.find((x) => x.id === a)?.nome} →{" "}
                {w.jogadores.find((x) => x.id === b)?.nome}
              </p>
            ))}
        </>
      )}
    </article>
  );
}
