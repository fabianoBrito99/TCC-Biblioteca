// Amostras locais de passos e água, com síntese de reserva. O contexto só começa com um gesto.
export function sons(el: HTMLElement) {
  let ctx: AudioContext | undefined,
    passos = 0,
    canto = 0,
    fauna = 0,
    molhado = false;
  const banco = new Map<string, AudioBuffer>();
  let passada = 0,
    ultimo = -1000;
  async function carregar(c: AudioContext) {
    for (const tipo of ["passo", "agua", "nado"]) {
      for (let i = 0; i < (tipo === "nado" ? 2 : 4); i++) {
        const nome = tipo + i;
        if (c.state === "closed") return;
        try {
          const res = await fetch("/terra/sons/" + nome + ".wav");
          if (res.ok)
            banco.set(nome, await c.decodeAudioData(await res.arrayBuffer()));
        } catch {
          /* Som sintético se o dispositivo estiver offline. */
        }
      }
    }
  }
  function pisar(tipo: string, correndo: boolean) {
    if (!ctx) return;
    const lado = passada++ % 2;
    const somLocal =
      banco.get(
        tipo + (lado + (tipo !== "nado" && Math.random() < 0.5 ? 2 : 0)),
      ) || banco.get(tipo + "0");
    if (!somLocal) {
      if (tipo === "passo") som(195, 75, 0.15, 0.16, 0, true);
      som(
        tipo === "passo" ? 1750 : 2450,
        430,
        0.12,
        tipo === "passo" ? 0.18 : 0.41,
        0,
        true,
      );
      return;
    }
    const fonte = ctx.createBufferSource(),
      ganho = ctx.createGain(),
      pan = ctx.createStereoPanner();
    fonte.buffer = somLocal;
    fonte.playbackRate.value = (correndo ? 1.04 : 0.94) + Math.random() * 0.09;
    ganho.gain.value = (tipo === "agua" ? 0.39 : 0.28) * (correndo ? 1.12 : 1);
    pan.pan.value = lado ? 0.13 : -0.13;
    fonte.connect(ganho).connect(pan).connect(ctx.destination);
    fonte.start();
  }
  function iniciar() {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      void carregar(ctx);
    }
    if (ctx.state === "suspended") void ctx.resume();
  }
  window.addEventListener("keydown", iniciar);
  el.parentElement?.addEventListener("pointerdown", iniciar, true);
  function som(
    freq: number,
    fim: number,
    volume: number,
    dur: number,
    atras = 0,
    ruido = false,
    pan = 0,
  ) {
    const c = ctx;
    if (!c || c.state !== "running" || volume <= 0) return;
    const t = c.currentTime + atras,
      ganho = c.createGain(),
      filtro = c.createBiquadFilter(),
      lado = c.createStereoPanner();
    lado.pan.value = Math.max(-1, Math.min(1, pan));
    ganho.gain.setValueAtTime(0, t);
    ganho.gain.linearRampToValueAtTime(volume, t + 0.012);
    ganho.gain.exponentialRampToValueAtTime(0.00001, t + dur);
    ganho.connect(lado).connect(c.destination);
    const fonte = ruido ? c.createBufferSource() : c.createOscillator();
    if ("buffer" in fonte) {
      const b = c.createBuffer(1, Math.ceil(dur * c.sampleRate), c.sampleRate),
        v = b.getChannelData(0);
      for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
      fonte.buffer = b;
      filtro.type = "bandpass";
      filtro.Q.value = 0.7;
      filtro.frequency.setValueAtTime(freq, t);
      filtro.frequency.exponentialRampToValueAtTime(fim, t + dur);
      fonte.connect(filtro).connect(ganho);
    } else {
      fonte.type = "triangle";
      fonte.frequency.setValueAtTime(freq, t);
      fonte.frequency.exponentialRampToValueAtTime(fim, t + dur);
      fonte.connect(ganho);
    }
    fonte.start(t);
    fonte.stop(t + dur);
  }
  return {
    montar(v: number, pronta: boolean) {
      for (const t of [0, 0.17]) {
        som(212, 82, 0.14 * v, 0.19, t);
        som(2200, 420, 0.21 * v, 0.14, t, true);
      }
      if (pronta) som(330, 90, 0.26 * v, 0.55, 0.34, true);
    },
    serrar() {
      for (let j = 0; j < 4; j++)
        som(
          j % 2 ? 1350 : 2730,
          j % 2 ? 2900 : 1080,
          0.13,
          0.31,
          j * 0.164,
          true,
        );
    },
    dano(v: number) {
      som(122, 43, 0.17 * v, 0.25);
      som(430, 120, 0.32 * v, 0.22, 0, true);
    },
    romper(v: number, fim: boolean) {
      som(470, 148, 0.28 * v, 0.46, 0, true);
      if (fim)
        for (let j = 0; j < 6; j++) {
          som(177 - j * 14, 42, 0.136 * v, 0.51, j * 0.13);
          som(1800 - j * 180, 170, 0.27 * v, 0.64, j * 0.14, true);
        }
    },
    golpe() {
      iniciar();
      som(720, 175, 0.38, 0.24, 0.19, true);
      som(162, 62, 0.135, 0.22, 0.19);
      som(2800, 790, 0.08, 0.19, 0.21, true);
    },
    queda(d: number) {
      const v = Math.max(0, 1 - d / 18);
      som(370, 96, 0.38 * v, 1.15, 0, true);
      som(1150, 240, 0.3 * v, 0.64, 1.27, true);
      som(97, 33, 0.22 * v, 0.62, 1.28);
    },
    atualizar(
      now: number,
      noite: boolean,
      dist: number,
      agua: boolean,
      nado: boolean,
      bicho: string,
      perto: number,
      pan: number,
      mata: number,
      correndo: boolean,
    ) {
      if (!ctx) return;
      if (!dist) passos = 0;
      passos += dist;
      if (
        dist > 0 &&
        ((agua && !molhado) ||
          (now - ultimo > 225 &&
            passos >= (nado ? 1.55 : correndo ? 1.54 : 1.07)))
      ) {
        pisar(nado ? "nado" : agua ? "agua" : "passo", correndo && !nado);
        ultimo = now;
        passos = 0;
      }
      molhado = agua;
      if (now > canto && mata < 22) {
        canto = now + 3400 + Math.random() * 6200;
        const v = (1 - mata / 22) * 0.025,
          l = Math.random() * 1.8 - 0.9;
        if (noite) {
          for (let j = 0; j < 6; j++)
            som(3750, 4050, v * 0.45, 0.105, j * 0.114, false, l);
          som(409, 345, v * 1.45, 0.6, 0.78, false, -l);
        } else {
          som(2150, 3600, v, 0.14, 0, false, l);
          som(3200, 2350, v, 0.22, 0.16, false, l);
          som(2700, 3950, v * 0.7, 0.11, 0.38, false, l);
        }
      }
      if (now > fauna && perto < 13) {
        fauna = now + 4100 + Math.random() * 4600;
        const v = 0.072 * (1 - perto / 13) ** 2;
        if (["Onça-pintada", "Javali", "Lobo"].includes(bicho)) {
          som(185, 75, v * 4, 0.87, 0, true, pan);
          som(93, 66, v, 0.75, 0.08, false, pan);
        } else if (bicho === "Galinha") {
          for (let j = 0; j < 3; j++)
            som(695, 332, v, 0.14, j * 0.15, false, pan);
        } else {
          const f = bicho === "Vaca" ? 120 : bicho === "Lhama" ? 188 : 311;
          for (let j = 0; j < 6; j++)
            som(f - j * 8, f + 18 - j * 9, v, 0.24, j * 0.074, false, pan);
        }
      }
    },
    fechar() {
      window.removeEventListener("keydown", iniciar);
      el.parentElement?.removeEventListener("pointerdown", iniciar, true);
      void ctx?.close();
    },
  };
}
