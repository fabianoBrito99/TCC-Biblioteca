import { paleta } from "../../lib/oficina";
export type Pintura = { cor: number; tracos: number[][] };
export function desenhar(c: HTMLCanvasElement, arte: Pintura) {
  const ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = paleta[arte.cor];
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.lineCap = ctx.lineJoin = "round";
  const k = c.width / 100;
  for (const a of arte.tracos) {
    ctx.beginPath();
    ctx.strokeStyle = paleta[a[0]];
    ctx.lineWidth = a[1] * k;
    ctx.moveTo(a[2] * k, a[3] * k);
    ctx.lineTo(a[2] * k + 0.001, a[3] * k);
    for (let i = 4; i < a.length; i += 2) ctx.lineTo(a[i] * k, a[i + 1] * k);
    ctx.stroke();
  }
}
