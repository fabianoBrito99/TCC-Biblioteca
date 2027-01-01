import * as T from "three";
import type { Visual } from "./avatar";

const { PI, sin, cos, abs, atan2, hypot } = Math;
const suave = T.MathUtils.smoothstep;
const origem = new T.Vector3(0, 1.75, 0.057);
const passos = 80,
  arco = 0.05,
  aneis = 52;
const cache = new Map<string, Float32Array>();

// Amostra a própria superfície da cabeça. Cada meridiano só testa as faces que cruzam seu plano.
export function superficie(v: Visual, geo: T.BufferGeometry) {
  const chave = v.modelo + "-" + v.rosto;
  const raios = cache.get(chave) ?? new Float32Array(passos * aneis);
  if (!cache.has(chave)) {
    const p = geo.attributes.position,
      idx = geo.index!.array;
    const pontos = new Map<number, T.Vector3>();
    function ponto(i: number) {
      if (!pontos.has(i))
        pontos.set(i, new T.Vector3().fromBufferAttribute(p, i).sub(origem));
      return pontos.get(i)!;
    }
    const faces: T.Vector3[][] = [];
    for (let i = 0; i < idx.length; i += 3) {
      if (p.getY(idx[i]) < 1.627) continue;
      faces.push([ponto(idx[i]), ponto(idx[i + 1]), ponto(idx[i + 2])]);
    }
    const raio = new T.Ray(),
      q = new T.Vector3();
    for (let j = 0; j < passos; j++) {
      const t = (2 * PI * (j + 0.003)) / passos,
        normal = new T.Vector3(cos(t), 0, -sin(t));
      const candidatas = faces.filter(([a, b, c]) => {
        const x = normal.dot(a),
          y = normal.dot(b),
          z = normal.dot(c);
        return Math.min(x, y, z) <= 0 && Math.max(x, y, z) >= 0;
      });
      for (let i = 0; i < aneis; i++) {
        const k = i * passos + j;
        raio.direction.setFromSphericalCoords(1, Math.max(0.0001, i * arco), t);
        let r = Infinity;
        for (const [a, b, c] of candidatas) {
          if (raio.intersectTriangle(a, b, c, false, q))
            r = Math.min(r, q.length());
        }
        raios[k] = r > 0.07 && r < 0.155 ? r : i ? raios[k - passos] : 0.12;
      }
    }
    cache.set(chave, raios);
  }
  return (t: number, a: number, d: number) => {
    const j = T.MathUtils.euclideanModulo((t * passos) / (2 * PI), passos),
      i = Math.min(aneis - 1.001, Math.abs(a) / arco);
    const x = Math.floor(j),
      y = Math.floor(i);
    const r = (k: number) =>
      T.MathUtils.lerp(
        raios[k * passos + x],
        raios[k * passos + ((x + 1) % passos)],
        j - x,
      );
    return new T.Vector3()
      .setFromSphericalCoords(T.MathUtils.lerp(r(y), r(y + 1), i - y) + d, a, t)
      .add(origem);
  };
}

export function raiz(t: number) {
  // Entradas, costeletas, recorte das orelhas e nuca.
  const a = abs(atan2(sin(t), cos(t)));
  return (
    1.163 -
    0.051 * suave(a, 0, 0.38) +
    0.124 * suave(a, 0.46, 0.81) +
    0.244 * suave(a, 0.81, 1.04) +
    0.27 * suave(a, 1.03, 1.19) -
    0.27 * suave(a, 1.2, 1.46) +
    0.54 * suave(a, 1.71, 2.05) +
    0.39 * suave(a, 2, 2.85) +
    0.016 * cos(8 * t) +
    0.009 * sin(17 * t)
  );
}
export function transicao(tipo: string) {
  return ["baixo", "medio", "alto", "militar", "crespo"].indexOf(tipo);
}
export function topo(tipo: string, t: number) {
  const i = transicao(tipo);
  if (i < 0) return raiz(t);
  const limite = [1.49, 1.28, 1.08, 1.07, 1.21][i];
  return Math.min(
    raiz(t),
    limite + 0.21 * suave(-cos(t), 0, 1) + 0.048 * sin(3 * t),
  );
}
export function densidade(tipo: string, x: number, y: number, z: number) {
  if (y < 1.647) return 0;
  const t = atan2(x, z - 0.057),
    a = atan2(hypot(x, z - 0.057), y - 1.75);
  const limite = raiz(t);
  const i = transicao(tipo);
  if (i < 0)
    return suave(limite - a, -0.026, 0.09) * (tipo === "raspado" ? 0.66 : 0.92);
  const b = topo(tipo, t);
  const u =
    suave(limite - a, -0.019, 0.101) *
    suave(b - a, -(i === 3 ? 0.63 : 0.55), 0.17);
  return Math.min(1, u * 1.18);
}
