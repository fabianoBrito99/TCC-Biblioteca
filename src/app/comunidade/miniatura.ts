// Projeção ortográfica com buffer de profundidade para aparelhos sem WebGL.
import * as T from "three";
import { personagem, liberar, Visual } from "./avatar";
export function retrato(
  v: Visual,
  centro = 1,
  altura = 2.08,
  angulo = 0.23,
  N = 120,
  textura?: {
    data: Uint8Array | Uint8ClampedArray;
    width: number;
    height: number;
  },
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
    if (!(o instanceof T.Mesh) || o.name === "lentes") return;
    const { position: p, normal: n, color: cores } = o.geometry.attributes,
      index = o.geometry.index;
    const pts = [];
    const uv = o.geometry.attributes.mapaFace;
    const { estilo, tinta } = o.userData;
    const aberta = estilo === "jaqueta" || estilo === "colete";
    const pigmento = new T.Color();
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      normal.fromBufferAttribute(n, i).transformDirection(o.matrixWorld);
      if (cores) c.fromBufferAttribute(cores, i);
      else c.copy(o.material.color);
      const luzLocal = 0.47 + 0.71 * Math.max(0, luz.dot(normal));
      if (
        uv &&
        textura &&
        uv.getZ(i) > 0.98 &&
        p.getZ(i) > 0.11 &&
        p.getY(i) > 1.607 &&
        p.getY(i) < 1.797
      ) {
        const { data, width, height } = textura;
        const x = Math.min(
          width - 1,
          Math.max(0, Math.floor(uv.getX(i) * width)),
        );
        const y = Math.min(
          height - 1,
          Math.max(0, Math.floor((1 - uv.getY(i)) * height)),
        );
        const k = (y * width + x) * 4;
        if (data[k] > 18) {
          pigmento.setRGB(
            data[k] / 255,
            data[k + 1] / 255,
            data[k + 2] / 255,
            T.SRGBColorSpace,
          );
          c.r *= 0.14 + 0.86 * T.MathUtils.clamp(pigmento.r / 0.82, 0.13, 1.5);
          c.g *= 0.14 + 0.86 * T.MathUtils.clamp(pigmento.g / 0.43, 0.13, 1.5);
          c.b *= 0.14 + 0.86 * T.MathUtils.clamp(pigmento.b / 0.235, 0.13, 1.5);
        }
      }
      c.multiplyScalar(luzLocal).convertLinearToSRGB();
      pts.push({
        x: N * (0.5 + q.x / altura),
        y: N * (0.5 + (centro - q.y) / altura),
        z: q.z,
        px: p.getX(i),
        py: p.getY(i),
        pz: p.getZ(i),
        luz: luzLocal,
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
          if (aberta && a.pz * u + b.pz * t + d.pz * h > 0.046) {
            const x = Math.abs(a.px * u + b.px * t + d.px * h),
              y = a.py * u + b.py * t + d.py * h;
            if (x < 0.115) {
              const aba =
                x - 0.037 - 0.035 * T.MathUtils.smoothstep(y, 1.32, 1.54);
              if (aba < 0) pigmento.setHex(0xe4dac7);
              else pigmento.copy(tinta);
              pigmento
                .multiplyScalar(
                  (aba > 0 && aba < 0.009 ? 0.52 : 1) *
                    (a.luz * u + b.luz * t + d.luz * h),
                )
                .convertLinearToSRGB();
              rgb[k * 4] = 255 * pigmento.r;
              rgb[k * 4 + 1] = 255 * pigmento.g;
              rgb[k * 4 + 2] = 255 * pigmento.b;
            }
          }
        }
    }
  });
  liberar(g);
  return rgb;
}
