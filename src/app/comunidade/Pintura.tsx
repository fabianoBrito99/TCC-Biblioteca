import { useEffect, useState, useRef } from "react";
import { local } from "./toque";
import { paleta } from "../../lib/oficina";
import { desenhar, type Pintura } from "./arte";
import css from "./barra.module.css";

export default function Tinta({
  inicial,
  salvar,
}: {
  inicial?: Pintura;
  salvar: (arte: Pintura) => void;
}) {
  const [cor, fundo] = useState(inicial?.cor ?? 0),
    [pincel, tinta] = useState(7),
    [largura, ponta] = useState(5);
  const [tracos, alterar] = useState(inicial?.tracos || []);
  const ref = useRef<HTMLCanvasElement>(null),
    dedo = useRef<number | undefined>(undefined);
  const pontos = tracos.reduce((n, a) => n + a.length / 2 - 1, 0);
  useEffect(() => {
    if (ref.current) desenhar(ref.current, { cor, tracos });
  }, [cor, tracos]);
  function riscar(e: React.PointerEvent<HTMLCanvasElement>, inicio = false) {
    const c = e.currentTarget;
    if (dedo.current !== e.pointerId || pontos >= 400) return;
    const pos = local(c, e.clientX, e.clientY);
    const n = (x: number) =>
      Math.max(0, Math.min(100, Math.round((x * 100) / c.clientWidth)));
    const x = n(pos.x),
      y = n(pos.z);
    alterar((antes) => {
      if (antes.reduce((n, a) => n + a.length / 2 - 1, 0) >= 400) return antes;
      if (inicio)
        return antes.length < 40 ? [...antes, [pincel, largura, x, y]] : antes;
      const a = antes[antes.length - 1];
      if (!a || Math.hypot(a[a.length - 2] - x, a[a.length - 1] - y) < 1.4)
        return antes;
      return [...antes.slice(0, -1), [...a, x, y]];
    });
  }
  return (
    <section className={css.pintura}>
      <p>
        Escolha a tinta da peça e desenhe seu símbolo com o dedo ou o mouse.
      </p>
      <div>
        <canvas
          aria-label="Desenhar símbolo"
          width={256}
          height={256}
          ref={ref}
          onPointerDown={(e) => {
            if (dedo.current != null || tracos.length >= 40) return;
            dedo.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            riscar(e, true);
          }}
          onPointerMove={(e) => riscar(e)}
          onLostPointerCapture={() => {
            dedo.current = undefined;
          }}
        />
        <section>
          {["Fundo", "Pincel"].map((k, j) => (
            <section key={k}>
              <p>{k}</p>
              <div className={css.tintas}>
                {paleta.map((tom, i) => (
                  <button
                    key={i}
                    style={{ background: tom }}
                    aria-label={k + " " + (i + 1)}
                    aria-pressed={i === (j ? pincel : cor)}
                    onClick={() => (j ? tinta(i) : fundo(i))}
                  />
                ))}
              </div>
            </section>
          ))}
        </section>
      </div>
      <div>
        {[2, 5, 10].map((v, i) => (
          <button aria-pressed={v === largura} onClick={() => ponta(v)} key={i}>
            {["Fino", "Médio", "Grosso"][i]}
          </button>
        ))}
      </div>
      <p>
        {tracos.length}/40 traços · {pontos}/400 pontos
      </p>
      <div>
        <button
          disabled={!tracos.length}
          onClick={() => alterar(tracos.slice(0, -1))}
        >
          Desfazer
        </button>
        <button onClick={() => alterar([])}>Limpar</button>
        <button className={css.ouro} onClick={() => salvar({ cor, tracos })}>
          Aplicar pintura
        </button>
      </div>
    </section>
  );
}
