import { gpu } from "./gpu";
import { useEffect, useRef, useState } from "react";
import { retrato } from "./miniatura";
import * as T from "three";
import { personagem, padrao, liberar, Visual } from "./avatar";
import Button from "@/componentes/forms/button";
import s from "./painel.module.css";
type Item = {
  item: string;
  nome: string;
  categoria: string;
  regra: string;
  requisito: number;
  mes: string;
  recebido?: string;
};
export type Guarda = {
  opcoes: Record<string, string[]>;
  itens: Item[];
  visual?: Visual;
  progresso: { nivel: number; xp: number };
  sequencia: number;
  xpPorNivel: number;
};
const categorias = {
  Corpo: ["modelo", "corpo", "rosto", "pele"],
  Rosto: ["olhos", "iris", "nariz", "boca", "sobrancelha"],
  Cabelo: ["cabelo", "comprimento", "corCabelo", "barba", "corBarba"],
  Roupas: ["camisa", "calca", "traje", "sapato"],
  Extras: ["chapeu", "acessorio", "capa", "especial"],
};
const nomes: Visual = {
  iris: "Cor dos olhos",
  corCabelo: "Cor do cabelo",
  corBarba: "Cor da barba",
  traje: "Conjunto",
  chapeu: "Chapéu",
  calca: "Calça",
  pele: "Tom de pele",
};
const base = [
  padrao,
  {
    ...padrao,
    modelo: "Feminino",
    cabelo: "coque",
    comprimento: "Médio",
    camisa: "lilas",
    pele: "Canela",
  },
  {
    ...padrao,
    pele: "Ébano",
    cabelo: "cachos",
    barba: "curta",
    acessorio: "oculos",
  },
  {
    ...padrao,
    modelo: "Feminino",
    corCabelo: "Ruivo",
    comprimento: "Longo",
    pele: "Marfim",
    calca: "areia",
  },
];
function requisito(i: Item) {
  return i.regra === "nivel"
    ? "Nível " + i.requisito
    : i.regra === "mensal"
      ? "Premium · " + i.mes
      : i.regra === "metas"
        ? i.requisito + " metas"
        : i.regra === "sequencia"
          ? i.requisito + " dias seguidos"
          : "Concluir temporada";
}
export default function Editor({
  guarda,
  salvar,
}: {
  guarda: Guarda;
  salvar: (v: Visual) => void;
}) {
  const [v, set] = useState(guarda.visual || padrao),
    [cat, aba] = useState<keyof typeof categorias>("Corpo");
  const ref = useRef<HTMLDivElement>(null),
    pintar = useRef<(x: Visual) => void>(),
    zoom = useRef(3.65),
    rot = useRef(0);
  const [campo, escolher] = useState("modelo");
  const [perto, aproximar] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => {
    const el = ref.current!;
    let r: T.WebGLRenderer;
    try {
      r = gpu(true);
    } catch (error) {
      setErro("Prévia por software · " + String(error));
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 300;
      el.appendChild(canvas);
      pintar.current = (x) => {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const img = ctx.createImageData(300, 300);
          img.data.set(
            retrato(
              x,
              zoom.current < 2 ? 1.69 : 1,
              zoom.current < 2 ? 0.59 : 2.1,
              rot.current,
              300,
            ),
          );
          ctx.putImageData(img, 0, 0);
        }
      };
      return () => canvas.remove();
      return;
    }
    r.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      setErro("Contexto gráfico interrompido. Aguardando recuperação…");
    });
    r.domElement.addEventListener("webglcontextrestored", () => {
      setErro("");
      render();
    });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    el.appendChild(r.domElement);
    const c = new T.PerspectiveCamera(36, 1, 0.1, 20),
      scene = new T.Scene(),
      sol = new T.DirectionalLight(0xfff5ec, 2.15);
    sol.position.set(3, 5, 4);
    const contra = new T.DirectionalLight(0xffdfae, 2.7);
    contra.position.set(-3, 3, -3);
    scene.add(contra, sol, new T.HemisphereLight(0xffffff, 0xd2daff, 1.95));
    let g: T.Group | undefined;
    const render = () => {
      if (!g) return;
      g.rotation.y = rot.current;
      c.position.set(0, zoom.current < 2.8 ? 1.695 : 0.99, zoom.current);
      r.render(scene, c);
    };
    pintar.current = (x) => {
      if (g) {
        scene.remove(g);
        liberar(g);
      }
      g = personagem(x);
      scene.add(g);
      render();
    };
    const resize = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      r.setSize(w, h);
      c.aspect = w / h;
      c.updateProjectionMatrix();
      render();
    });
    resize.observe(el);
    let inicio = 0;
    el.onpointerdown = (e) => {
      inicio = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (el.hasPointerCapture(e.pointerId)) {
        rot.current += (e.clientX - inicio) * 0.018;
        inicio = e.clientX;
        render();
      }
    };
    return () => {
      resize.disconnect();
      el.onpointermove = el.onpointerdown = null;
      if (g) liberar(g);
      r.dispose();
      r.forceContextLoss();
      r.domElement.remove();
    };
  }, []);
  useEffect(() => {
    pintar.current?.(v);
  }, [v]);
  const bloqueado = guarda.itens.find(
    (i) => !i.recebido && v[i.categoria] === i.item,
  );
  return (
    <article>
      <div className={s.editor}>
        <div className={s.previa}>
          {erro}
          <div ref={ref} className={s.modelo} />
          <div className={s.linha}>
            <button
              onClick={() => {
                rot.current += Math.PI / 3;
                pintar.current?.(v);
              }}
            >
              Girar
            </button>
            <button
              onClick={() => {
                aproximar(!perto);
                zoom.current = zoom.current > 3 ? 0.94 : 3.65;
                pintar.current?.(v);
              }}
            >
              {!perto ? "Aproximar" : "Afastar"}
            </button>
          </div>
        </div>
        <div>
          <h3>Modelos iniciais</h3>
          <div className={s.linha}>
            {base.map((x, i) => (
              <button key={i} onClick={() => set(x)}>
                {x.modelo} {Math.floor(i / 2) + 1}
              </button>
            ))}
          </div>
          <div className={s.linha}>
            {(Object.keys(categorias) as (keyof typeof categorias)[]).map(
              (k) => (
                <button
                  key={k}
                  aria-pressed={cat === k}
                  onClick={() => {
                    aba(k);
                    escolher(categorias[k][0]);
                  }}
                >
                  {k}
                </button>
              ),
            )}
          </div>
          <div className={s.linha}>
            {categorias[cat].map((k) => (
              <button
                key={k}
                aria-pressed={campo === k}
                onClick={() => escolher(k)}
              >
                {nomes[k] || k[0].toUpperCase() + k.slice(1)}
              </button>
            ))}
          </div>
          <div className={s.amostras}>
            {(
              guarda.opcoes[campo] ||
              guarda.itens
                .filter((i) => i.categoria === campo)
                .map((i) => i.item)
            ).map((item) => {
              const opcao = guarda.itens.find((i) => i.item === item);
              return (
                <button
                  key={item}
                  data-campo={campo}
                  aria-pressed={v[campo] === item}
                  onClick={() => set({ ...v, [campo]: item })}
                >
                  <span
                    style={{
                      backgroundImage:
                        "url(/terra/" +
                        campo +
                        "-" +
                        encodeURIComponent(item) +
                        ".webp)",
                    }}
                  />
                  {opcao?.nome || item}
                  {opcao && !opcao.recebido && (
                    <small>{requisito(opcao)}</small>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className={s.salvar}>
        {bloqueado && (
          <small>
            Experimentando {bloqueado.nome} · {requisito(bloqueado)}
          </small>
        )}
        <button onClick={() => set(padrao)}>Restaurar padrão</button>
        <Button disabled={!!bloqueado} onClick={() => salvar(v)}>
          Salvar personagem
        </Button>
      </div>
      <h3>Guarda-roupa · nível {guarda.progresso.nivel}</h3>
      <p>
        {guarda.progresso.xp} XP · {guarda.xpPorNivel} XP por nível
      </p>
      {guarda.itens
        .filter((i) => i.regra !== "inicial")
        .map((i) => (
          <p key={i.item}>
            {i.nome} ·{" "}
            {i.recebido
              ? "Recebido em " +
                i.recebido.slice(0, 10).split("-").reverse().join("/")
              : requisito(i)}
          </p>
        ))}
    </article>
  );
}
