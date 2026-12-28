// Projeção ortográfica com buffer de profundidade para aparelhos sem WebGL.
import * as T from "three";
import { personagem, liberar, Visual } from "./avatar";
export function retrato(
  v: Visual,
  centro = 1,
  altura = 2.08,
  angulo = 0.23,
  N = 120,
) {
  const g = personagem(v);
  g.rotation.y = angulo;
  g.updateMatrixWorld(true);
  const rgb = new Uint8ClampedArray(N * N * 4),
    prof = new Float32Array(N * N).fill(-Infinity);
  const luz = new T.Vector3(-0.4, 0.7, 1).normalize(),
    q = new T.Vector3(),
    normal = new T.Vector3(),
    c = new T.Color();
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const { position: p, normal: n, color: cores } = o.geometry.attributes,
      index = o.geometry.index;
    const pts = [];
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      normal.fromBufferAttribute(n, i).transformDirection(o.matrixWorld);
      if (cores) c.fromBufferAttribute(cores, i);
      else c.copy(o.material.color);
      c.multiplyScalar(
        0.51 + 0.68 * Math.max(0, luz.dot(normal)),
      ).convertLinearToSRGB();
      pts.push({
        x: N * (0.5 + q.x / altura),
        y: N * (0.5 + (centro - q.y) / altura),
        z: q.z,
        r: c.r * 255,
        g: c.g * 255,
        b: c.b * 255,
      });
    }
    for (let i = 0; i < (index?.count || p.count); i += 3) {
      const a = pts[index ? index.getX(i) : i],
        b = pts[index ? index.getX(i + 1) : i + 1],
        d = pts[index ? index.getX(i + 2) : i + 2];
      const den = (b.y - d.y) * (a.x - d.x) + (d.x - b.x) * (a.y - d.y);
      if (!den) continue;
      for (
        let y = Math.max(0, Math.ceil(Math.min(a.y, b.y, d.y)));
        y <= Math.min(N - 1, Math.max(a.y, b.y, d.y));
        y++
      )
        for (
          let x = Math.max(0, Math.ceil(Math.min(a.x, b.x, d.x)));
          x <= Math.min(N - 1, Math.max(a.x, b.x, d.x));
          x++
        ) {
          const u = ((b.y - d.y) * (x - d.x) + (d.x - b.x) * (y - d.y)) / den,
            t = ((d.y - a.y) * (x - d.x) + (a.x - d.x) * (y - d.y)) / den,
            h = 1 - u - t;
          if (u < 0 || t < 0 || h < 0) continue;
          const z = u * a.z + t * b.z + h * d.z,
            k = y * N + x;
          if (z <= prof[k]) continue;
          prof[k] = z;
          rgb[k * 4] = a.r * u + b.r * t + d.r * h;
          rgb[k * 4 + 1] = a.g * u + b.g * t + d.g * h;
          rgb[k * 4 + 2] = a.b * u + b.b * t + d.b * h;
          rgb[k * 4 + 3] = 255;
        }
    }
  });
  liberar(g);
  return rgb;
}
