import { indiceLocal, origens } from "../../lib/estrategia";
import { local } from "./toque";
import { useRef, useState, useEffect } from "react";
import type { cena, Mundo } from "./mundo";
import { regiao, terreno } from "../../lib/relevo";
import s from "./painel.module.css";
type P = { x: number; z: number };
export default function Mapa({
  w,
  motor,
  agir,
}: {
  agir: (tipo: string, dados?: Record<string, unknown>) => void;
  w: Mundo;
  motor: React.MutableRefObject<ReturnType<typeof cena> | undefined>;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [full, set] = useState(false),
    [max, expand] = useState(false),
    [fog, nevoa] = useState(true),
    [escolha, selecionar] = useState<number>();
  const centro = useRef<P>(),
    zoom = useRef(1),
    vistos = useRef(new Set<number>()),
    dados = useRef(w),
    scale = useRef(1);
  dados.current = w;
  const dedos = useRef(new Map<number, P>()),
    moveu = useRef(false);
  useEffect(() => {
    const leve = matchMedia("(pointer: coarse)").matches;
    const passoMapa = leve ? 1.5 : 1;
    const base = document.createElement("canvas");
    base.width = 480;
    base.height = 560;
    const ctx = base.getContext("2d");
    if (!ctx) return;
    const territorios = new Map<number, Path2D>();
    const marcas = new Map<number, P>();
    dados.current.ilhas.forEach(([, a, b], id) => {
      for (let x = a - 38; x <= a + 38; x += passoMapa)
        for (let z = b - 38; z <= b + 38; z += passoMapa) {
          const { y, d, caminho } = terreno(x, z, id);
          if (d < 0) continue;
          const setor = indiceLocal(dados.current.bandeiras, id, x, z);
          if (setor >= 0) {
            if (!territorios.has(setor)) territorios.set(setor, new Path2D());
            territorios
              .get(setor)!
              .rect(x, z, passoMapa + 0.01, passoMapa + 0.01);
          }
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
          ctx.fillRect(
            (x + 45) * 2,
            (z + 45) * 2,
            passoMapa * 2,
            passoMapa * 2,
          );
        }
      marcas.set(id, { x: a, z: b });
    });
    function desenhar() {
      const c = ref.current;
      if (!c) return;
      const estado = dados.current;
      const p = motor.current?.posicao() || {
        x: estado.eu.x,
        z: estado.eu.z,
        yaw: 0,
      };
      for (const f of estado.bandeiras || [])
        if (estado.eu.vistos?.[f.id] || f.dono === estado.eu.id)
          vistos.current.add(f.ilha);
      const id = regiao(p.x, p.z);
      if (terreno(p.x, p.z, id).d >= 0) vistos.current.add(id);
      const aberto = c.dataset.full === "true",
        origem = aberto ? centro.current || { x: 76, z: 80 } : p;
      if (document.hidden) return;
      const l = c.clientWidth * 2,
        h = c.clientHeight * 2;
      if (!l || !h) return;
      if (c.width !== l || c.height !== h) {
        c.width = l;
        c.height = h;
      }
      const k = (scale.current = aberto
        ? Math.min(l / 246, h / 242) * zoom.current
        : l / 64);
      const g = c.getContext("2d");
      if (!g) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, l, h);
      const fundo = g.createRadialGradient(
        l / 2,
        h / 2,
        0,
        l / 2,
        h / 2,
        Math.max(l, h) * 0.62,
      );
      fundo.addColorStop(0, "#196779");
      fundo.addColorStop(1, "#072638");
      g.fillStyle = fundo;
      g.fillRect(0, 0, l, h);
      g.translate(l / 2 - origem.x * k, h / 2 - origem.z * k);
      if (aberto) {
        g.save();
        g.strokeStyle = "#b5e4df16";
        g.lineWidth = 1.5;
        const passo = 20 * k;
        g.beginPath();
        for (
          let x = Math.floor((origem.x * k - l / 2) / passo) * passo;
          x <= origem.x * k + l / 2;
          x += passo
        ) {
          g.moveTo(x, origem.z * k - h / 2);
          g.lineTo(x, origem.z * k + h / 2);
        }
        for (
          let z = Math.floor((origem.z * k - h / 2) / passo) * passo;
          z <= origem.z * k + h / 2;
          z += passo
        ) {
          g.moveTo(origem.x * k - l / 2, z);
          g.lineTo(origem.x * k + l / 2, z);
        }
        g.stroke();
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
          [3, 7],
          [5, 8],
          [6, 7],
          [6, 8],
        ]) {
          const a = marcas.get(i)!,
            b = marcas.get(j)!;
          g.beginPath();
          g.moveTo(a.x * k, a.z * k);
          g.lineTo(b.x * k, b.z * k);
          g.stroke();
        }
        g.restore();
      }
      g.save();
      if (aberto) {
        g.shadowBlur = 14;
        g.shadowColor = "#81fce6";
      }
      g.drawImage(base, -45 * k, -45 * k, 240 * k, 280 * k);
      g.restore();
      const aliado = (id: number | null) =>
        estado.pactos?.some(([a, b]) => a === estado.eu.id && b === id) &&
        estado.pactos.some(([b, a]) => a === estado.eu.id && b === id);
      const oculto = (i: number) =>
        !estado.eu.vistos?.[i] && estado.bandeiras?.[i]?.dono !== estado.eu.id;
      g.save();
      g.scale(k, k);
      for (const f of estado.bandeiras || []) {
        if (!aberto && Math.hypot(f.x - p.x, f.z - p.z) > 48) continue;
        const cor = oculto(f.id)
          ? "#142838"
          : f.tomada || f.invasao
            ? "#ff9216"
            : f.dono === estado.eu.id
              ? "#22f1b8"
              : aliado(f.dono)
                ? "#54baff"
                : f.dono
                  ? "#f5504a"
                  : f.estado === "NPC"
                    ? "#c289ff"
                    : "#ffe3aa";
        g.globalAlpha = oculto(f.id)
          ? c.dataset.fog === "true"
            ? 0.57
            : 0.19
          : 0.39;
        g.fillStyle = cor;
        const area = territorios.get(f.id);
        if (area) g.fill(area);
        g.globalAlpha = 1;
        if (!oculto(f.id) || Math.hypot(p.x - f.x, p.z - f.z) < 14) {
          g.fillStyle = oculto(f.id) ? "#ddd" : cor;
          g.strokeStyle = "#122534";
          g.lineWidth = 0.44;
          g.beginPath();
          g.arc(f.x, f.z, 1.32, 0, 7);
          g.fill();
          g.stroke();
        }
      }
      g.restore();
      g.font = "bold 23px system-ui";
      g.textAlign = "center";
      g.fillStyle = "white";
      for (const [i, a] of marcas) {
        const nome = dados.current.ilhas[i][0];
        if (!aberto) continue;
        const conhecida = vistos.current.has(i);
        const texto =
          nome.startsWith("Vale da") && k < 4
            ? ["Vale da Sombra", "da Morte"]
            : [nome];
        g.save();
        g.fillStyle = conhecida ? "#ffdb96" : "#fffbea";
        g.strokeStyle = "#092134";
        g.lineWidth = 5;
        g.lineJoin = "round";
        texto.forEach((linha, n) => {
          const rotulo = linha + (conhecida && n === 0 ? " ✓" : "");
          const y = a.z * k + Math.min(18 * k, 48) + 23 * n;
          g.strokeText(rotulo, a.x * k, y, 73 * k);
          g.fillText(rotulo, a.x * k, y, 73 * k);
        });
        g.restore();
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
      if (aberto && k > 5)
        for (const r of estado.recursos) {
          if (
            !r.bem ||
            r.volta ||
            oculto(indiceLocal(estado.bandeiras, regiao(r.x, r.z), r.x, r.z))
          )
            continue;
          g.font = "16px system-ui";
          g.fillStyle = "#ffe7a6";
          g.fillText(r.bem, r.x * k, r.z * k);
        }
      for (const r of estado.remessas || []) {
        g.fillStyle = "#9bffeb";
        g.fillText("▣", r.x * k, r.z * k);
      }
      const d = estado.eu.destino;
      if (d) {
        g.save();
        g.strokeStyle = "#ffd588";
        g.lineWidth = 3;
        g.setLineDash([6, 4]);
        g.beginPath();
        g.moveTo(p.x * k, p.z * k);
        g.lineTo(d.x * k, d.z * k);
        g.stroke();
        g.restore();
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
      if (aberto) return;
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
    const timer = setInterval(desenhar, leve ? 320 : 165);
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
  const atual = escolha ?? regiao(w.eu.x, w.eu.z);
  const reg = w.ilhas[atual];
  const setores = w.bandeiras?.filter((f) => f.ilha === atual) || [];
  return (
    <div className={full ? (max ? s.atlasMax : s.atlas) : s.mini}>
      {full && max && reg && (
        <aside className={s.legendaAtlas}>
          <strong>Arquipélago</strong>
          <span>
            {w.eu.dominios || 0} de {w.bandeiras?.length || 0} territórios
          </span>
          <select
            aria-label="Consultar ilha"
            value={atual}
            onChange={(e) => selecionar(Number(e.target.value))}
          >
            {w.ilhas.map(([nome], i) => (
              <option key={i} value={i}>
                {nome}
              </option>
            ))}
          </select>
          <b>{reg[0]}</b>
          <span>
            {
              setores.filter((f) => w.eu.vistos?.[f.id] || f.dono === w.eu.id)
                .length
            }{" "}
            de {setores.length} setores conhecidos
          </span>
          <small>Recursos locais</small>
          <span>{origens[atual]?.join(" · ")}</span>
          <button onClick={() => agir("marcar", { x: reg[1], z: reg[2] })}>
            Marcar ilha
          </button>
        </aside>
      )}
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
          dedos.current.set(
            e.pointerId,
            local(e.currentTarget, e.clientX, e.clientY),
          );
        }}
        onPointerMove={(e) => {
          const a = dedos.current.get(e.pointerId);
          if (!a || !full) return;
          const antes = dist(),
            b = local(e.currentTarget, e.clientX, e.clientY);
          if (Math.hypot(a.x - b.x, a.z - b.z) < 2) return;
          moveu.current = true;
          dedos.current.set(e.pointerId, b);
          if (antes) mudar(dist() / antes);
          else {
            const o = centro.current || { x: 76, z: 80 };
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
            const o = centro.current || { x: 76, z: 80 },
              b = local(e.currentTarget, e.clientX, e.clientY);
            const alvo = {
              x: o.x + (2 * b.x - e.currentTarget.clientWidth) / scale.current,
              z: o.z + (2 * b.z - e.currentTarget.clientHeight) / scale.current,
            };
            selecionar(regiao(alvo.x, alvo.z));
            agir("marcar", alvo);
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
          <button onClick={() => agir("limparDestino")}>Limpar destino</button>
          <small className={s.chavesAtlas}>
            {["Seu", "Aliado", "Rival", "NPC", "Disputa", "Desconhecido"].map(
              (nome, i) => (
                <span key={nome}>
                  <i
                    style={{
                      background: [
                        "#22f1b8",
                        "#54baff",
                        "#f5504a",
                        "#c289ff",
                        "#ff9216",
                        "#91a9ae",
                      ][i],
                    }}
                  />
                  {nome}
                </span>
              ),
            )}
          </small>
        </div>
      )}
    </div>
  );
}
