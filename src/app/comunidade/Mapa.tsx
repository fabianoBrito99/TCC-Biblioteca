import { useRef, useState, useEffect } from "react";
import type { cena, Mundo } from "./mundo";
import { regiao, terreno } from "../../lib/relevo";
import s from "./painel.module.css";
type P = { x: number; z: number };
export default function Mapa({
  w,
  motor,
}: {
  w: Mundo;
  motor: React.MutableRefObject<ReturnType<typeof cena> | undefined>;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [full, set] = useState(false),
    [max, expand] = useState(false),
    [fog, nevoa] = useState(false);
  const centro = useRef<P>(),
    destino = useRef<P>(),
    zoom = useRef(1),
    vistos = useRef(new Set<number>()),
    dados = useRef(w),
    scale = useRef(1);
  dados.current = w;
  const dedos = useRef(new Map<number, P>()),
    moveu = useRef(false);
  useEffect(() => {
    const base = document.createElement("canvas");
    base.width = 480;
    base.height = 560;
    const ctx = base.getContext("2d")!;
    const marcas = new Map<number, P>();
    dados.current.ilhas.forEach(([, a, b], id) => {
      for (let x = a - 38; x <= a + 38; x += 0.5)
        for (let z = b - 38; z <= b + 38; z += 0.5) {
          const { y, d, caminho } = terreno(x, z, id);
          if (d < 0) continue;
          ctx.fillStyle =
            d < 1.8
              ? "#f4d7a2"
              : y > 5
                ? "#796b56"
                : caminho < 1
                  ? "#e5c485"
                  : y > 2
                    ? "#526949"
                    : "#84a461";
          ctx.fillRect((x + 45) * 2, (z + 45) * 2, 1, 1);
        }
      marcas.set(id, { x: a, z: b });
    });
    function desenhar() {
      const c = ref.current;
      if (!c) return;
      const p = motor.current?.posicao();
      if (!p) return;
      const id = regiao(p.x, p.z);
      if (terreno(p.x, p.z, id).d >= 0) vistos.current.add(id);
      const aberto = c.dataset.full === "true",
        origem = aberto ? centro.current || { x: 72, z: 88 } : p;
      const l = (c.width = c.clientWidth * 2),
        h = (c.height = c.clientHeight * 2);
      const k = (scale.current = aberto
        ? Math.min(l / 250, h / 275) * zoom.current
        : l / 64);
      const g = c.getContext("2d")!;
      g.fillStyle = "#144b60";
      g.fillRect(0, 0, l, h);
      g.translate(l / 2 - origem.x * k, h / 2 - origem.z * k);
      if (aberto) {
        g.save();
        g.strokeStyle = "#a4e9ed99";
        g.lineWidth = 2;
        g.setLineDash([7, 7]);
        for (const [i, j] of [
          [0, 1],
          [1, 2],
          [0, 3],
          [1, 4],
          [2, 5],
          [3, 4],
          [4, 5],
          [4, 6],
        ]) {
          const a = marcas.get(i)!,
            b = marcas.get(j)!;
          if (
            c.dataset.fog === "true" &&
            (!vistos.current.has(i) || !vistos.current.has(j))
          )
            continue;
          g.beginPath();
          g.moveTo(a.x * k, a.z * k);
          g.lineTo(b.x * k, b.z * k);
          g.stroke();
        }
        g.restore();
      }
      g.drawImage(base, -45 * k, -45 * k, 240 * k, 280 * k);
      g.font = "bold 23px system-ui";
      g.textAlign = "center";
      g.fillStyle = "white";
      for (const [i, a] of marcas) {
        const nome = dados.current.ilhas[i][0];
        if (c.dataset.fog === "true" && !vistos.current.has(i)) {
          g.fillStyle = "#183e50";
          g.beginPath();
          g.arc(a.x * k, a.z * k, 36 * k, 0, 7);
          g.fill();
          continue;
        }
        if (aberto) {
          g.fillStyle = "white";
          g.shadowBlur = 5;
          g.shadowColor = "#000";
          g.fillText(
            nome + (vistos.current.has(i) ? " ✓" : ""),
            a.x * k,
            a.z * k,
          );
          g.fillText(
            dados.current.territorios?.[nome] || "",
            a.x * k,
            a.z * k + 26,
          );
        }
      }
      for (const o of dados.current.obras)
        if (
          o.vida &&
          !o.desmontada &&
          vistos.current.has(regiao(o.x, o.z)) &&
          !["Canoa", "Barco", "Veleiro", "Jangada"].includes(o.tipo)
        ) {
          g.fillStyle = "#592d14";
          g.fillText(o.tipo === "Píer" ? "⚓" : "▪", o.x * k, o.z * k);
        }
      const d = destino.current;
      if (d) {
        g.fillStyle = "#ffad52";
        g.fillText("⚑", d.x * k, d.z * k);
      }
      g.translate(p.x * k, p.z * k);
      g.rotate(-p.yaw);
      g.beginPath();
      g.moveTo(0, -17);
      g.lineTo(12, 13);
      g.lineTo(0, 8);
      g.lineTo(-12, 13);
      g.closePath();
      g.fillStyle = "#fd6937";
      g.fill();
      g.strokeStyle = "white";
      g.lineWidth = 3;
      g.stroke();
      g.resetTransform();
      g.fillStyle = "white";
      g.fillText(
        terreno(p.x, p.z, id).d < 0 ? "Canal" : dados.current.ilhas[id][0],
        l / 2,
        h - 10,
      );
    }
    function tecla(e: KeyboardEvent) {
      if (
        e.code === "KeyM" &&
        !e.repeat &&
        !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName)
      ) {
        document.exitPointerLock?.();
        set((f) => !f);
      }
    }
    window.addEventListener("keydown", tecla);
    const timer = setInterval(desenhar, 130);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", tecla);
    };
  }, [motor]);
  const mudar = (a: number) =>
    (zoom.current = Math.min(12, Math.max(0.7, zoom.current * a)));
  const dist = () => {
    const [a, b] = Array.from(dedos.current.values());
    return b ? Math.hypot(a.x - b.x, a.z - b.z) : 0;
  };
  return (
    <div className={full ? (max ? s.atlasMax : s.atlas) : s.mini}>
      <canvas
        ref={ref}
        aria-label="Mapa do arquipélago"
        data-full={full}
        data-fog={fog}
        onWheel={(e) => {
          if (full) mudar(e.deltaY > 0 ? 0.82 : 1.2);
        }}
        onPointerDown={(e) => {
          moveu.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
          dedos.current.set(e.pointerId, { x: e.clientX, z: e.clientY });
        }}
        onPointerMove={(e) => {
          const a = dedos.current.get(e.pointerId);
          if (!a || !full) return;
          const antes = dist(),
            b = { x: e.clientX, z: e.clientY };
          if (Math.hypot(a.x - b.x, a.z - b.z) < 2) return;
          moveu.current = true;
          dedos.current.set(e.pointerId, b);
          if (antes) mudar(dist() / antes);
          else {
            const o = centro.current || { x: 72, z: 88 };
            centro.current = {
              x: o.x + (2 * (a.x - b.x)) / scale.current,
              z: o.z + (2 * (a.z - b.z)) / scale.current,
            };
          }
        }}
        onPointerCancel={() => dedos.current.clear()}
        onPointerUp={(e) => {
          dedos.current.delete(e.pointerId);
          if (!full) set(true);
          else if (!moveu.current) {
            const o = centro.current || { x: 72, z: 88 },
              b = e.currentTarget.getBoundingClientRect();
            destino.current = {
              x: o.x + (2 * (e.clientX - b.x) - b.width) / scale.current,
              z: o.z + (2 * (e.clientY - b.y) - b.height) / scale.current,
            };
          }
        }}
      />
      {full && (
        <div>
          <button onClick={() => set(false)}>Fechar mapa</button>
          <button onClick={() => expand(!max)}>
            {max ? "Reduzir" : "Maximizar"}
          </button>
          <button onClick={() => mudar(1.5)}>+</button>
          <button onClick={() => mudar(0.67)}>−</button>
          <button
            onClick={() => {
              centro.current = motor.current?.posicao();
              zoom.current = 3;
            }}
          >
            Centralizar
          </button>
          <button onClick={() => nevoa(!fog)}>
            Névoa {fog ? "ativa" : "inativa"}
          </button>
          <button onClick={() => (destino.current = undefined)}>
            Limpar destino
          </button>
          <small>
            Tracejado · travessias entre ilhas. Toque para marcar · ⚓ Píer · ✓
            Explorada
          </small>
        </div>
      )}
    </div>
  );
}
