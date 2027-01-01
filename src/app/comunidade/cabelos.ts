import { superficie, topo, transicao } from "./couro";
import * as T from "three";
import { ler } from "./modelagem";
import penteados from "./penteados.json";
import type { Visual } from "./avatar";

const { sin, cos, PI } = Math;
const tau = 2 * PI;
export function cabelo(
  v: Visual,
  tom: number,
  cabeca: T.BufferGeometry,
  movel = false,
) {
  const tipo = v.cabelo,
    pigmento = new T.Color(tom);
  const volume =
    v.comprimento === "Longo" ? 1.3 : v.comprimento === "Médio" ? 1.14 : 1;
  const textura: number[] = [],
    pontos: number[] = [],
    indices: number[] = [],
    cores: number[] = [];
  let s = 153;
  function rnd() {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  }
  function vertice(
    x: number,
    y: number,
    z: number,
    luz: number,
    u = x * 51 + z * 37,
    h = y * 6,
  ) {
    // A copa cobre o topo, o cabelo continua visível sob a aba.
    if (v.chapeu === "sol" && y > 1.776) {
      const k = T.MathUtils.smoothstep(y, 1.776, 1.798),
        r = Math.hypot(x / 0.099, (z - 0.057) / 0.122);
      const escala = 1 - k * (1 - 1 / Math.max(1, r));
      x *= escala;
      z = 0.057 + (z - 0.057) * escala;
      y = Math.min(y, 1.859);
    }
    textura.push(u, h);
    pontos.push(x, y, z);
    cores.push(pigmento.r * luz, pigmento.g * luz, pigmento.b * luz);
  }
  const setores = movel ? 48 : 96;
  function unir(n: number, j: number) {
    const a = pontos.length / 3 - 1,
      b = j === n - 1 ? a - n + 1 : a + 1;
    if (n === setores) indices.push(a - n, a, b, b, b - n, a - n);
    else indices.push(a - n, b, a, b, a - n, b - n);
  }
  const modelo =
    tipo === "chanel"
      ? penteados.bob
      : tipo === "franja"
        ? penteados.franja
        : tipo === "topete"
          ? penteados.topete
          : null;
  if (modelo) {
    const a = ler(modelo.pos);
    for (let i = 0; i < a.length; i += 3) {
      const x = a[i] * 0.000112,
        h = (a[i + 1] + 8170) * 0.000112,
        z = a[i + 2] * 0.000112;
      const queda =
        tipo === "topete" ? 0 : Math.max(0, 1.758 - h) * (volume - 1) * 1.9;
      vertice(
        x * 1.036,
        h + 0.004 - queda + 0.028 * (volume - 1),
        0.065 + (z - 0.065) * 1.04,
        0.84 + 0.12 * sin(x * 358 + z * 202 + h * 31),
        Math.atan2(x, z - 0.062) * 1.43 + 0.24 * sin(21 * h),
        h,
      );
    }
    indices.push(...ler(modelo.i));
  }
  // Tubos afilados ao longo da curva da mecha, com normal transportada de anel a anel.
  function mecha(
    caminho: (u: number) => T.Vector3,
    raio: number,
    passos = 14,
    lados = 5,
    ponta = 1,
  ) {
    // A câmera de jogo não resolve cilindros de poucos milímetros.
    if (movel) {
      passos = Math.min(passos, 9);
      lados = 3;
      raio *= 1.15;
    }
    const luz = 0.59 + rnd() * 0.74,
      normal = new T.Vector3(1, 0, 0);
    let a = caminho(0);
    for (let i = 0; i <= passos; i++) {
      const u = i / passos,
        b = caminho(Math.min(1, u + 1 / passos));
      const t =
        i === passos
          ? a
              .clone()
              .sub(caminho(u - 1 / passos))
              .normalize()
          : b.clone().sub(a).normalize();
      const eixo = new T.Vector3().crossVectors(t, normal).normalize();
      normal.crossVectors(eixo, t).normalize();
      const r =
        raio * (1 - 0.97 * ponta * u ** 5) * (0.82 + 0.18 * sin(u * PI));
      for (let j = 0; j < lados; j++) {
        const q = (tau * j) / lados,
          p = a
            .clone()
            .addScaledVector(normal, r * cos(q))
            .addScaledVector(eixo, r * sin(q));
        vertice(
          p.x,
          p.y,
          p.z,
          luz * (0.9 + 0.15 * cos(q)) * (0.7 + 0.3 * sin(PI * u)),
          (j / lados) * 0.39 + luz,
          u,
        );
        if (i) unir(lados, j);
      }
      a = b;
    }
  }

  if (!modelo) {
    const crânio = superficie(v, cabeca),
      fade = transicao(tipo) >= 0;
    const afro = tipo === "afro",
      crespo = tipo === "crespo",
      cachos = tipo === "cachos";
    const ondulado = tipo === "ondas",
      tranca = tipo === "trancas",
      solto = tipo === "longo" || ondulado;
    const coque = tipo === "coque",
      preso = coque || tipo === "rabo",
      militar = tipo === "militar";
    const cheio = afro || crespo || cachos;
    const suave = T.MathUtils.smoothstep;
    function couro(t: number, u: number, extra = 0) {
      const a = topo(tipo, t) * u;
      const ondulacao =
        (sin(t * 14 + u * 7) +
          0.55 * cos(t * 23 - u * 13) +
          0.52 * sin(t * 9 + u * 26)) *
        Math.min(1, u * 6);
      const volumeBase = afro
        ? 0.039
        : cachos
          ? 0.024
          : crespo
            ? 0.016
            : militar
              ? 0.0025
              : fade
                ? 0.009
                : preso
                  ? 0.004
                  : solto
                    ? 0.012
                    : 0.008;
      const textura = cheio ? 0.0034 : militar ? 0.0002 : 0.0008;
      const borda = suave(u, fade ? 0.56 : 0.77, 1);
      const d =
        (volumeBase * volume + textura * ondulacao) * (1 - borda) -
        0.002 * borda;
      return crânio(t, a, d + extra);
    }
    const aneis = movel ? 18 : 32;
    for (let i = 0; i <= aneis; i++)
      for (let j = 0; j < setores; j++) {
        const t = (tau * j) / setores,
          u = i / aneis,
          p = couro(t, u);
        const f = sin(t * 21 + u * 2) + 0.47 * sin(t * 39 - u * 7);
        vertice(
          p.x,
          p.y,
          p.z,
          (cheio ? 0.53 : militar ? 0.89 : 0.72) +
            (militar ? 0.022 : 0.085) * f * Math.min(1, 4 * u),
          t * 2 + 0.33 * u,
          u,
        );
        if (i) unir(setores, j);
      }
    if (cheio) {
      // Espirais distribuídas por área da cabeça, incluindo toda a nuca.
      const raio = cachos ? 0.0074 : afro ? 0.0049 : 0.0037;
      const n = movel
        ? afro
          ? 148
          : cachos
            ? 135
            : 88
        : afro
          ? 1080
          : cachos
            ? 825
            : 492;
      const eixo = new T.Vector3(0, 1.75, 0.057);
      for (let i = 0; i < n; i++) {
        const t = i * 2.3999632;
        // O incremento irracional evita alinhar as raízes em colunas.
        const limite = topo(tipo, t),
          u =
            Math.acos(
              1 - ((i * 0.754877666 + 0.012 * rnd()) % 1) * (1 - cos(limite)),
            ) / limite;
        const p = couro(t, u),
          normal = p.clone().sub(eixo).normalize();
        const tangente = new T.Vector3(cos(t), 0, -sin(t));
        const lateral = new T.Vector3().crossVectors(normal, tangente);
        const fase = rnd() * tau,
          r = raio * (0.64 + 0.63 * rnd()) * (1 - 0.65 * suave(u, 0.85, 1));
        const ond = 9 + rnd() * 8,
          queda = (0.4 + u) * (cachos ? 2.25 : 1.21) * volume;
        mecha(
          (k) => {
            const a = fase + k * ond,
              extensao = r * (0.48 + 0.59 * sin(k * 2.4));
            const q = p
              .clone()
              .addScaledVector(normal, r * (-0.38 + 1.66 * sin(k * 2.42)))
              .addScaledVector(tangente, extensao * cos(a))
              .addScaledVector(lateral, extensao * sin(a));
            q.y -= k * queda * r;
            return q;
          },
          r * 0.61,
          12,
          3,
        );
      }
    } else if (preso) {
      const alto = coque && v.chapeu !== "sol";
      const alvo = alto ? 0.61 : coque ? 1.73 : 1.18;
      const centro = couro(PI, alvo / topo(tipo, PI), 0.021);
      // Os fios acompanham a calota até o elástico, inclusive por trás das orelhas.
      for (let i = 0; i < 138; i++) {
        const t = (tau * i) / 138;
        const x = sin(t) * topo(tipo, t),
          y = cos(t) * topo(tipo, t);
        const faixa = (rnd() - 0.5) * 0.14;
        mecha(
          (k) => {
            const a = x * (1 - k) + faixa * k,
              b = y * (1 - k) - alvo * k;
            const ang = Math.atan2(a, b);
            return couro(
              ang,
              Math.hypot(a, b) / topo(tipo, ang),
              0.0006 + 0.003 * sin(k * PI) + 0.01 * k ** 6,
            );
          },
          0.0039 + rnd() * 0.0021,
          20,
        );
      }
      if (coque) {
        const r = 0.045 * volume;
        // Nucleo preenchido e mechas entrelaçadas sem o furo de um toro.
        for (let i = 0; i <= 24; i++)
          for (let j = 0; j < setores; j++) {
            const t = (tau * j) / setores,
              a = (i * PI) / 24;
            const p = new T.Vector3()
              .setFromSphericalCoords(
                r * (0.91 + 0.023 * sin(9 * t + 4 * a)),
                a,
                t,
              )
              .add(centro);
            vertice(
              p.x,
              p.y,
              p.z,
              0.68 + 0.12 * sin(t * 14 + a * 8),
              t * 2 + a,
              a,
            );
            if (i) unir(setores, j);
          }
        for (let i = 0; i < 78; i++) {
          const ang = (i * tau) / 78;
          mecha(
            (k) => {
              const t = ang + k * 3.5,
                a = PI * (0.986 - 0.941 * k);
              return new T.Vector3()
                .setFromSphericalCoords(
                  r * (0.965 + 0.04 * sin(5 * t + 3 * ang)),
                  a,
                  t,
                )
                .add(centro);
            },
            0.0055 * volume,
            18,
          );
        }
      } else {
        for (let i = 0; i < 75; i++) {
          const ang = i * 2.39996,
            r = 0.026 * Math.sqrt(rnd()),
            queda = (0.212 + rnd() * 0.087) * volume;
          mecha(
            (k) => {
              const a = ang + k * 2;
              return new T.Vector3(
                centro.x + r * sin(a) + 0.013 * sin(k * 6),
                centro.y +
                  0.026 * sin(k * PI) -
                  queda * k ** 1.48 +
                  r * cos(a) * 0.63,
                centro.z + r * cos(a) - 0.072 * k - 0.048 * sin(k * PI),
              );
            },
            0.0067,
            17,
          );
        }
      }
    } else if (solto || tranca) {
      // Comprimento medido a partir da risca. As camadas se abrem sobre os ombros.
      const n = tranca ? 32 : 135;
      for (let i = 0; i < n; i++) {
        const t = 0.822 + ((tau - 1.644) * (i + 0.5)) / n,
          l = t > PI ? -1 : 1;
        const a = t > PI ? t - tau : t,
          fase = rnd() * tau;
        const fim =
          1.76 - (0.214 + 0.034 * rnd()) * volume - (cos(t) > 0.48 ? 0.047 : 0);
        const variante = rnd(),
          ang = 1.32 + variante * 0.14;
        const p = crânio(t, ang, 0.017);
        for (let j = 0; j < (tranca ? 3 : 1); j++) {
          mecha(
            (k) => {
              const u = Math.min(1, k / 0.42),
                b = Math.max(0, (k - 0.42) / 0.58);
              const az = a + (l * 0.31 - a) * (1 - u) ** 2;
              const q = crânio(
                az,
                ang * u,
                0.011 + 0.008 * sin(u * 2.1) + variante * 0.003,
              );
              if (b > 0) {
                const curva = ondulado
                  ? 0.016 * sin(11 * b + 3 * t)
                  : 0.003 * sin(6 * b + fase);
                const r = 0.103 + 0.016 * variante + curva;
                const ombros = suave(b * (p.y - fim), 0.127, 0.23);
                const altura = p.y - b * (p.y - fim);
                const solto = 0.052 + 0.122 * cos(t);
                const z =
                  T.MathUtils.lerp(
                    solto,
                    cos(t) > 0.48
                      ? 0.155 + 0.034 * suave(-altura, -1.49, -1.375)
                      : -0.116 + 0.024 * cos(t),
                    ombros,
                  ) +
                  0.012 * sin(fase) * b;
                q.set(
                  T.MathUtils.lerp(p.x, r * sin(t), suave(b, 0, 0.34)),
                  T.MathUtils.lerp(p.y, fim, b),
                  T.MathUtils.lerp(p.z, z, suave(b, 0, 0.49)),
                );
              }
              if (tranca) {
                const f = k * 89 + (j * tau) / 3;
                q.x += 0.0045 * cos(f);
                q.z += 0.0045 * sin(f);
              }
              return q;
            },
            tranca ? 0.0047 : 0.0096,
            tranca ? 52 : 26,
            5,
            tranca ? 0.66 : 0.49,
          );
        }
      }
    } else if (militar) {
      // Fios curtos aparados ao longo da linha de implantação.
      for (let i = 0; i < (movel ? 60 : 910); i++) {
        const t = i * 2.39996,
          u = Math.sqrt(rnd()) * 0.93;
        const comp = (0.0012 + rnd() * 0.0017) * (1 - u * 0.56);
        mecha(
          (k) => couro(t + 0.036 * k, u - 0.014 * k, comp * (k - 0.18)),
          0.00056,
          3,
          3,
        );
      }
    } else {
      const lateral = tipo === "lateral",
        pixie = tipo === "pixie";
      const n = movel ? 62 : fade ? 220 : 156;
      for (let i = 0; i < n; i++) {
        const t = (tau * (i + 0.24 * rnd())) / n;
        const frente = suave(cos(t), 0.03, 0.95),
          variacao = rnd();
        const raio = (fade ? 0.00264 : 0.0053) * (0.65 + 0.62 * variacao);
        const fim = fade ? 0.5 + rnd() * 0.44 : 0.951 + rnd() * 0.065;
        mecha(
          (k) => {
            const u = k * fim;
            const a =
              t +
              (1 - u) * (lateral ? 1.04 : pixie ? 0.49 : 0.27) +
              0.044 * sin(10 * k + variacao * 4);
            const q = couro(a, u, (fade ? 0.001 : 0.002) * sin(k * PI));
            const ond = frente * sin(k * PI) * volume;
            q.x -= ond * (lateral ? 0.032 : pixie ? 0.015 : 0.011);
            q.y += ond * (lateral ? 0.012 : pixie ? 0.007 : 0.007);
            q.z += ond * (lateral ? 0.008 : 0.005);
            if (!fade) {
              q.y -=
                frente *
                k ** 5 *
                (pixie
                  ? 0.021 * variacao + 0.01
                  : lateral
                    ? 0.009
                    : 0.011 + 0.012 * variacao);
              q.x +=
                frente * k ** 4 * (pixie ? 0.012 : lateral ? 0.016 : -0.011);
              q.z += 0.007 * frente * k ** 4;
            }
            return q;
          },
          raio,
          14,
        );
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("uv", new T.Float32BufferAttribute(textura, 2));
  geo.setAttribute("position", new T.Float32BufferAttribute(pontos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.695,
  });
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 fio;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfio=uv;",
      );
    s.fragmentShader =
      "varying vec2 fio;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      float f=fio.x*208.+1.6*sin(fio.y*10.+fio.x*7.);
      float finos=.12*sin(f)+.11*cos(f*2.23)+.09*sin(f*.47+fio.y);
      diffuseColor.rgb*=.94+finos*(1.-smoothstep(1.,6.,fwidth(f)));
    `,
      );
  };
  const malha = new T.Mesh(geo, material);
  malha.castShadow = true;
  malha.name = "cabelo";
  return malha;
}
