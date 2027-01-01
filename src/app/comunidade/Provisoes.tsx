import { useState } from "react";
import type { Mundo, Comando } from "./mundo";
import { bens, peso } from "../../lib/estrategia";
import styles from "./painel.module.css";

export default function Provisoes({
  w,
  base,
  perto,
  agir,
}: {
  w: Mundo;
  base: number;
  perto: boolean;
  agir: Comando;
}) {
  const [item, escolher] = useState("pedra"),
    [n, quantidade] = useState(1);
  const p = w.eu,
    f = w.bandeiras?.[base],
    estoque = p.depositos?.[base] || {},
    m = p.mochila;
  const lista = Object.keys(bens).filter((k) => m[k] || estoque[k]);
  const k = lista.includes(item) ? item : lista[0];
  const caixas = (w.suprimentos || [])
    .filter((a) => a.volta <= w.agora)
    .sort(
      (a, b) =>
        Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z),
    );
  return (
    <section className={styles.provisoes}>
      <strong>
        Bagagem · {peso(m)} / {p.maxKg} kg
      </strong>
      <progress value={peso(m)} max={p.maxKg} />
      <p>
        Fome {Math.floor(p.vitais.fome)}% · Sede {Math.floor(p.vitais.sede)}%. A
        partir de 95%, você perde vida. Leve água e comida.
      </p>
      {perto && f?.dono === p.id ? (
        <details open>
          <summary>
            Depósito · {f.nome} · {peso(estoque)} / 120 kg
          </summary>
          {k && (
            <>
              <select
                value={k}
                aria-label="Material do depósito"
                onChange={(e) => {
                  escolher(e.target.value);
                  quantidade(1);
                }}
              >
                {lista.map((a) => (
                  <option key={a} value={a}>
                    {a} · mochila {m[a] || 0} · depósito {estoque[a] || 0}
                  </option>
                ))}
              </select>
              <div>
                <input
                  aria-label="Quantidade para transferir"
                  type="number"
                  min={1}
                  value={n || ""}
                  onChange={(e) => quantidade(+e.target.value)}
                />
                <button
                  disabled={!n || !(m[k] >= n)}
                  onClick={() => agir("estocar", { base, item: k, qtd: n })}
                >
                  Guardar
                </button>
                <button
                  disabled={!n || !(estoque[k] >= n)}
                  onClick={() =>
                    agir("buscarEstoque", { base, item: k, qtd: n })
                  }
                >
                  Retirar
                </button>
              </div>
              <p>
                Retire para vender. Se perder o terreno, recupere-o para acessar
                os materiais.
              </p>
            </>
          )}
        </details>
      ) : (
        <p>Na sua bandeira, guarde materiais ou retire para vender.</p>
      )}
      <details>
        <summary>
          Cartas de território · {p.reforcos || 0} de Reforço ·{" "}
          {p.batalhas || 0} de Batalha
        </summary>
        <p>
          Instale um reforço na sua bandeira. Para tomar um marco reforçado, o
          rival precisa de uma carta de Batalha. Ela só é consumida na vitória.
          Os baús voltam em 8 minutos.
        </p>
        {["Reforço", "Batalha"].map((tipo) => {
          const a = caixas.find((q) => q.carta === tipo);
          return a ? (
            <button
              key={tipo}
              onClick={() => agir("marcar", { x: a.x, z: a.z })}
            >
              Marcar baú · {tipo} + {a.item} ·{" "}
              {Math.round(Math.hypot(a.x - p.x, a.z - p.z))} m
            </button>
          ) : null;
        })}
      </details>
    </section>
  );
}
