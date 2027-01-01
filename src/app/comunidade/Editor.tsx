import { base } from "./modelos";
import { gpu } from "./gpu";
import { useEffect, useRef, useState } from "react";
import { retrato } from "./miniatura";
import * as T from "three";
import {
  FiRotateCw,
  FiZoomIn,
  FiZoomOut,
  FiSun,
  FiUser,
  FiEye,
  FiScissors,
  FiShoppingBag,
  FiStar,
  FiPause,
  FiPlay,
  FiCornerUpLeft,
} from "react-icons/fi";
import {
  materiaisFaciais,
  personagem,
  padrao,
  liberar,
  Visual,
} from "./avatar";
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
  Corpo: ["modelo", "corpo", "pele"],
  Rosto: ["rosto", "olhos", "iris", "nariz", "boca", "sobrancelha"],
  Cabelo: ["cabelo", "comprimento", "corCabelo", "barba", "corBarba"],
  Roupas: ["camisa", "calca", "traje", "sapato"],
  Extras: ["chapeu", "acessorio", "capa", "especial"],
};
const nomes: Visual = {
  acessorio: "Acessório",
  rosto: "Formato",
  corpo: "Biotipo",
  iris: "Cor dos olhos",
  corCabelo: "Cor do cabelo",
  corBarba: "Cor da barba",
  traje: "Conjunto",
  chapeu: "Chapéu",
  calca: "Calça",
  pele: "Tom de pele",
};
const biotipos: Visual = { Esguio: "Magro", Regular: "Médio", Forte: "Forte" };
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
    zoom = useRef(3.52),
    rot = useRef(0),
    auto = useRef(false),
    luz = useRef(0),
    ultimo = useRef<Visual>();
  const [girando, girar] = useState(false),
    [studio, iluminar] = useState(0);
  const [historico, hist] = useState<Visual[]>([]);
  function mudar(x: Visual) {
    hist((h) => [...h.slice(-15), v]);
    set(x);
  }
  const centroAlvo = useRef(1.715);
  function foco(proximo: boolean, detalhe = campo, item = v[detalhe]) {
    const boca = detalhe === "boca",
      colar = detalhe === "acessorio" && ["colar", "lenco"].includes(item);
    const oculos =
      detalhe === "acessorio" && ["oculos", "ouro", "brinco"].includes(item);
    const rosto =
      detalhe === "rosto" ||
      ["olhos", "iris", "nariz", "sobrancelha", "barba", "corBarba"].includes(
        detalhe,
      );
    centroAlvo.current = boca
      ? 1.675
      : colar
        ? 1.588
        : oculos
          ? 1.724
          : rosto
            ? 1.716
            : 1.705;
    aproximar(proximo);
    zoom.current = proximo
      ? boca
        ? 0.526
        : oculos
          ? 0.688
          : rosto
            ? 0.758
            : colar
              ? 1.064
              : 0.952
      : 3.52;
    pintar.current?.(v);
  }
  function pausar() {
    auto.current = false;
    girar(false);
  }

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
      let ativo = true;
      const texturas: Record<string, ImageData> = {};
      const imagens = materiaisFaciais(() => {
        if (!ativo) return;
        for (const [i, tex] of imagens.entries()) {
          if (!tex.image?.width) continue;
          const aux = document.createElement("canvas");
          aux.width = tex.image.width;
          aux.height = tex.image.height;
          const ctx = aux.getContext("2d");
          if (!ctx) continue;
          ctx.drawImage(tex.image, 0, 0);
          texturas[i ? "Feminino" : "Masculino"] = ctx.getImageData(
            0,
            0,
            aux.width,
            aux.height,
          );
        }
        if (ultimo.current) pintar.current?.(ultimo.current);
      });
      pintar.current = (x) => {
        ultimo.current = x;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const img = ctx.createImageData(300, 300);
          img.data.set(
            retrato(
              x,
              zoom.current < 2 ? centroAlvo.current : 0.97,
              zoom.current < 2 ? (zoom.current - 0.098) * 0.645 : 2.1,
              rot.current,
              300,
              texturas[x.modelo],
            ),
          );
          ctx.putImageData(img, 0, 0);
        }
      };
      return () => {
        ativo = false;
        imagens.forEach((t) => t.dispose());
        canvas.remove();
      };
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
    let vivo = true,
      quadro = 0,
      anterior = 0;
    const faces = materiaisFaciais(() => {
      if (vivo) render();
    });
    const render = () => {
      if (!g) return;
      if (r.getContext().isContextLost()) return;
      sol.color.setHex([0xfff0db, 0xffcf9d, 0xe0f2ff][luz.current]);
      sol.position.set([3, -4, 1][luz.current], 3, 5);
      contra.color.setHex([0xffdfae, 0xffe1ab, 0x98d8ff][luz.current]);
      g.rotation.y = rot.current;
      const rosto = zoom.current < 2,
        centro = rosto ? centroAlvo.current : 0.968;
      c.position.set(
        0,
        centro,
        Math.max(
          zoom.current,
          (rosto ? 0.17 : 0.27) +
            (rosto
              ? zoom.current < 0.65
                ? 0.31
                : zoom.current < 0.8
                  ? 0.42
                  : 0.625
              : 1.19) /
              c.aspect,
        ),
      );
      c.lookAt(0, centro, 0);
      r.render(scene, c);
    };
    function animar(t: number) {
      if (!vivo) return;
      if (auto.current && t - anterior > 30) {
        rot.current += Math.min(t - anterior, 60) * 0.00074;
        anterior = t;
        render();
      }
      quadro = requestAnimationFrame(animar);
    }
    quadro = requestAnimationFrame(animar);
    pintar.current = (x) => {
      if (g && ultimo.current === x) {
        render();
        return;
      }
      ultimo.current = x;
      if (g) {
        scene.remove(g);
        liberar(g);
      }
      g = personagem(x, faces);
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
      pausar();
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
      vivo = false;
      cancelAnimationFrame(quadro);
      faces.forEach((tex) => tex.dispose());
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
    <article className={s.atelie}>
      <header className={s.cabAtelie}>
        <div>
          <small>TERRA DA PROMESSA</small>
          <h2>Meu personagem</h2>
        </div>
        <button
          disabled={!historico.length}
          onClick={() => {
            set(historico[historico.length - 1]);
            hist((h) => h.slice(0, -1));
          }}
          aria-label="Desfazer"
        >
          <FiCornerUpLeft /> Desfazer
        </button>
      </header>
      <div className={s.editor}>
        <div className={s.previa}>
          {erro}
          <div className={s.palco} data-luz={studio}>
            <div ref={ref} className={s.modelo} />
            <button
              className={s.luz}
              aria-label="Mudar iluminação"
              onClick={() => {
                luz.current = (studio + 1) % 3;
                iluminar(luz.current);
                pintar.current?.(v);
              }}
            >
              <FiSun /> {["Estúdio", "Pôr do sol", "Luar"][studio]}
            </button>
            <div className={s.vistas}>
              {["Frente", "Perfil", "Costas"].map((label, i) => (
                <button
                  key={label}
                  onClick={() => {
                    pausar();
                    rot.current = (i * Math.PI) / 2;
                    pintar.current?.(v);
                  }}
                >
                  {label}
                </button>
              ))}
              <button
                aria-label="Girar"
                title="Girar 45°"
                onClick={() => {
                  pausar();
                  rot.current += Math.PI / 4;
                  pintar.current?.(v);
                }}
              >
                <FiRotateCw />
              </button>
              <button
                aria-label={girando ? "Pausar giro" : "Giro automático"}
                onClick={() => {
                  auto.current = !girando;
                  girar(!girando);
                }}
              >
                {girando ? <FiPause /> : <FiPlay />}
              </button>
              <button
                aria-label={perto ? "Afastar" : "Aproximar"}
                onClick={() => foco(!perto)}
              >
                {perto ? <FiZoomOut /> : <FiZoomIn />}
                {perto ? "Corpo" : "Rosto"}
              </button>
            </div>
          </div>
        </div>
        <div className={s.guarda}>
          <h3>Modelos iniciais · {biotipos[v.corpo]}</h3>
          <div className={s.linha}>
            {base.map((x, i) => (
              <button
                key={i}
                className={s.prototipo}
                aria-label={x.modelo + " " + (Math.floor(i / 2) + 1)}
                onClick={() => {
                  mudar(x);
                }}
              >
                <span
                  style={{
                    backgroundImage: "url(/terra/inicial-" + i + ".webp?v=3)",
                  }}
                />
                {x.modelo} <small>{biotipos[x.corpo]}</small>
              </button>
            ))}
          </div>
          <div className={s.linha}>
            {(Object.keys(categorias) as (keyof typeof categorias)[]).map(
              (k) => (
                <button
                  key={k}
                  className={s.secaoAvatar}
                  aria-pressed={cat === k}
                  onClick={() => {
                    if (k === "Rosto" || k === "Extras") {
                      pausar();
                      rot.current = 0;
                    }
                    foco(
                      k === "Rosto" || k === "Cabelo" || k === "Extras",
                      categorias[k][0],
                    );
                    aba(k);
                    escolher(categorias[k][0]);
                  }}
                >
                  {
                    {
                      Corpo: <FiUser />,
                      Rosto: <FiEye />,
                      Cabelo: <FiScissors />,
                      Roupas: <FiShoppingBag />,
                      Extras: <FiStar />,
                    }[k]
                  }
                  {k}
                </button>
              ),
            )}
          </div>
          <div className={s.linha + " " + s.opcoesAvatar}>
            {categorias[cat].map((k) => (
              <button
                key={k}
                aria-pressed={campo === k}
                onClick={() => {
                  if (cat === "Rosto" || cat === "Cabelo" || cat === "Extras") {
                    if (
                      cat === "Rosto" ||
                      ["barba", "corBarba", "acessorio"].includes(k)
                    ) {
                      pausar();
                      rot.current = 0;
                    }
                    foco(
                      !["capa", "especial"].includes(k) &&
                        !(k === "acessorio" && v[k] === "bolsa"),
                      k,
                    );
                  }
                  escolher(k);
                }}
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
                  onClick={() => {
                    if (campo === "acessorio")
                      foco(item !== "bolsa", campo, item);
                    mudar({ ...v, [campo]: item });
                  }}
                >
                  <span
                    style={{
                      backgroundImage:
                        "url(/terra/" +
                        (v.modelo === "Feminino" &&
                        [
                          "corpo",
                          "rosto",
                          "camisa",
                          "calca",
                          "traje",
                          "cabelo",
                          "boca",
                          "chapeu",
                          "acessorio",
                        ].includes(campo)
                          ? "f-"
                          : "") +
                        campo +
                        "-" +
                        encodeURIComponent(item) +
                        ".webp?v=3)",
                    }}
                  />
                  {opcao?.nome || biotipos[item] || item}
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
        <button onClick={() => mudar(padrao)}>Restaurar padrão</button>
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
