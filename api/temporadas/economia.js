const { exigir, inteiro } = require("./regras");
const terra = require("./terra");
const {
  local,
  aliados,
  registrar,
  limite,
  politicas,
  cancelar,
} = require("./dominio");
const {
  avancadas,
  origens,
  bens,
  peso,
  oficina,
  capacidades,
  profissoes,
} = require("../../src/lib/estrategia");
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const somar = (m, k, n) => (m[k] = (m[k] || 0) + n);
function retirar(m, k, n) {
  exigir(Object.hasOwn(bens, k) && (m[k] || 0) >= n, "Falta " + k + " × " + n);
  m[k] -= n;
}
function consumir(m, custo) {
  for (const [k, n] of Object.entries(custo))
    exigir(m[k] >= n, "Falta " + k + " × " + n);
  for (const [k, n] of Object.entries(custo)) m[k] -= n;
}
function pagar(p, n, para, now, motivo) {
  exigir(
    Number.isSafeInteger(n) &&
      n >= 0 &&
      p.den <= Number.MAX_SAFE_INTEGER &&
      p.den >= n,
    "Denários insuficientes.",
  );
  p.den -= n;
  registrar(p, now, motivo + " · −" + n + " D");
  if (para) {
    para.den += n;
    registrar(para, now, motivo + " · +" + n + " D");
  }
}
function iniciar(w) {
  if (w.modo !== 0 || w.comercioLocal) return;
  w.comercioLocal = true;
  if (w.feiras) {
    // Reservas antigas continuam recuperáveis pelo vendedor no ponto de origem.
    w.bots = w.bots.filter((a) => !a.feira);
    delete w.feiras;
    for (const o of w.ofertas.filter((o) => !o.troca)) {
      const p = w.jogadores[o.vendedor];
      enviar(w, p, p, o, o, o.item, o.qtd, false, Date.now());
    }
    w.ofertas = w.ofertas.filter((o) => o.troca);
    return;
  }
  w.santuario = { x: -5, z: 141 };
  w.ofertas = [];
  w.remessas = [];
  w.contador = 0;
  w.ilhas.forEach(([, x, z], i) => {
    for (const [j, k] of origens[i].entries()) {
      for (let n = 0; n < (bens[k][0] >= 16 ? 3 : 7); n++) {
        for (let a = 0; a < 50; a++) {
          const ang = 2.4 * (n * 13 + j * 5 + a) + i,
            r = 5 + ((a * 3 + n * 7 + j * 11) % 20);
          const q = {
            x: +(x + r * Math.sin(ang)).toFixed(2),
            z: +(z + r * Math.cos(ang)).toFixed(2),
          };
          if (terra.agua(q.x, q.z) || w.recursos.some((b) => dist(b, q) < 1.28))
            continue;
          const madeira = ["cedro", "pinheiro", "carvalho"].includes(k);
          w.recursos.push({
            ...q,
            tipo: madeira ? "tronco" : k,
            bem: k,
            golpes: 0,
          });
          break;
        }
      }
    }
  });
  for (const f of w.bandeiras)
    if (f.estado === "NPC")
      w.bots.push({
        id: "bn" + f.id,
        nome: "Sentinela",
        profissao: "Guarda",
        base: f.id,
        x: f.x + 1,
        z: f.z,
        vida: 6,
        nativo: true,
        acao: "Vigília",
      });
}
function preparar(w, p) {
  if (w.modo !== 0) return;
  iniciar(w);
  const c = w.regras,
    m = p.mochila;
  if (p.den == null) {
    p.den = c.denarios;
    p.vistos = {};
    p.licencas = {};
    p.diario = [];
    m.água = Math.max(m.água || 0, c.provisoes);
    m.alimento = Math.max(m.alimento || 0, c.provisoes);
    m.tronco = Math.max(m.tronco || 0, c.kit);
    m.pedra = Math.max(m.pedra || 0, c.kit);
    registrar(p, Date.now(), "Provisões iniciais · +" + p.den + " D");
  }
  for (const k of Object.keys(bens)) m[k] ??= 0;
  p.maxTerras = limite(w, p);
  p.maxKg = c.mochilaKg + (p.ampliada ? 30 : 0);
  const f = local(w, p);
  if (f) p.vistos[f.id] = true;
}
function capacidade(w, o) {
  return ((capacidades[o.tipo] || 0) * w.regras.cargaPct) / 100;
}
function espacoLoja(w, p, o) {
  exigir(
    w.modo === 0 && local(w, o)?.dono === p.id,
    "Construa a loja em território seu.",
  );
  const raio = 2.7,
    c = Math.cos(o.rumo || 0),
    s = Math.sin(o.rumo || 0);
  for (const x of [-2.35, 0, 2.35])
    for (const z of [-1.8, 0, 1.8]) {
      const q = { x: o.x + x * c + z * s, z: o.z - x * s + z * c };
      exigir(
        !terra.agua(q.x, q.z) && local(w, q)?.dono === p.id,
        "Reserve 5 × 4 m de terra firme dentro do seu território.",
      );
    }
  exigir(
    w.obras.every(
      (a) =>
        a === o ||
        a.desmontada ||
        (a.teste && !p.ilimitado) ||
        dist(a, o) > (a.tipo === "Loja" ? 5.5 : 4.15),
    ) &&
      w.recursos.every(
        (r) => r.tipo !== "tronco" || r.golpes >= 3 || dist(r, o) > raio,
      ) &&
      w.bandeiras.every((f) => dist(f, o) > raio) &&
      (Math.abs(o.x) > 5.6 || o.z < 4.1 || o.z > 12.3) &&
      !(
        require("../../src/lib/fisica").penedos[terra.ilha(o.x, o.z)] || []
      ).some((r) => dist(o, r) < raio + r.h),
    "Libere espaço ao redor da loja, longe do pátio, das rochas e da bandeira.",
  );
}
function atendente(w, i) {
  const t = w.obras[i];
  if (
    !["Tenda", "Loja"].includes(t?.tipo) ||
    !t.vida ||
    t.desmontada ||
    local(w, t)?.dono !== t.dono
  )
    return;
  return w.bots.find(
    (a) =>
      a.vida &&
      !a.pausa &&
      a.profissao === "Comerciante" &&
      a.tenda === i &&
      a.senhor === t.dono &&
      dist(a, t) < 1.3,
  );
}
function posto(w, p, i, a) {
  const t = w.obras[i];
  exigir(
    Number.isInteger(i) &&
      ["Tenda", "Loja"].includes(t?.tipo) &&
      t.vida &&
      t.dono === p.id &&
      local(w, t)?.dono === p.id &&
      dist(t, p) < 5,
    "Aproxime-se de uma tenda concluída em seu território.",
  );
  exigir(
    !w.bots.some((b) => b !== a && b.vida && b.tenda === i),
    "A tenda já tem um comerciante.",
  );
  Object.assign(a, {
    tenda: i,
    profissao: "Comerciante",
    base: local(w, t).id,
    pausa: false,
    x: t.x,
    z: t.z,
    acao: "Atendendo na tenda",
  });
}
function enviar(w, p, q, origem, destino, item, n, frete, now) {
  const pesoTotal = bens[item][1] * n;
  exigir(!frete || pesoTotal <= 200, "Frete máximo de 200 kg.");
  const id = ++w.contador;
  const pacote = {
    id,
    dono: q.id,
    item,
    n,
    x: origem.x,
    z: origem.z,
    ate: now,
    frete: !!frete,
    destino: { x: destino.x, z: destino.z },
  };
  w.remessas.push(pacote);
  registrar(q, now, "Remessa " + id + " · " + n + " " + item + " de " + p.nome);
}
function executar(w, p, b, now, online) {
  exigir(w.modo === 0, "Disponível em Terra da Promessa.");
  const m = p.mochila,
    f = local(w, p),
    k = b.item;
  const validar = () =>
    exigir(
      typeof k === "string" && Object.hasOwn(bens, k),
      "Produto inválido.",
    );
  const n = () => inteiro(b.qtd, 1000);
  const outro = w.jogadores[b.alvo];
  const obra = w.obras[b.indice];
  const perto = () =>
    exigir(
      obra?.vida && obra.dono === p.id && dist(obra, p) < 5,
      "Aproxime-se de uma obra sua.",
    );
  const casa = () => exigir(f?.dono === p.id, "Vá a um território seu.");
  const venda = w.ofertas.find((o) => o.id === b.id);
  const deposito = () => {
    perto();
    exigir(capacidades[obra.tipo] && !obra.teste, "Depósito inválido.");
    return (obra.carga ??= {});
  };
  switch (b.tipo) {
    case "limparDestino":
      delete p.destino;
      break;
    case "marcar": {
      exigir(
        Number.isFinite(b.x) &&
          Number.isFinite(b.z) &&
          Math.hypot(b.x, b.z) < 320,
      );
      p.destino = { x: b.x, z: b.z };
      break;
    }
    case "politica":
      casa();
      exigir(politicas.includes(b.valor));
      f.politica = b.valor;
      f.taxa = inteiro(b.preco, 500);
      registrar(p, now, f.nome + " · " + b.valor);
      break;
    case "partilhar":
      casa();
      exigir(
        outro && aliados(w, p.id, outro.id),
        "Aliança recíproca necessária.",
      );
      f.equipe = outro.id;
      f.estado = "Equipe";
      f.politica = "Aliados";
      break;
    case "autorizar":
      casa();
      exigir(outro && outro !== p && f.politica === "Autorização");
      outro.licencas[f.id] = { dono: p.id, saldo: n(), ate: now + 900000 };
      registrar(outro, now, "Licença · " + f.nome);
      break;
    case "licenca":
      exigir(f?.politica === "Taxa" && f.dono !== p.id);
      pagar(p, f.taxa, w.jogadores[f.dono], now, "Licença · " + f.nome);
      p.licencas[f.id] = { dono: f.dono, saldo: 20, ate: now + 900000 };
      break;
    case "processar":
      validar();
      exigir(Object.hasOwn(oficina, k));
      consumir(m, oficina[k]);
      somar(m, k, k === "prego" ? 6 : 1);
      break;
    case "ampliar":
      exigir(!p.ampliada);
      consumir(m, { tecido: 2, corda: 1 });
      p.ampliada = true;
      p.maxKg += 30;
      break;
    case "guardarLote":
    case "retirarLote": {
      validar();
      const a = deposito(),
        guardar = b.tipo === "guardarLote",
        q = n();
      if (guardar)
        exigir(
          peso(a) + q * bens[k][1] <= capacidade(w, obra),
          "Depósito cheio.",
        );
      retirar(guardar ? m : a, k, q);
      somar(guardar ? a : m, k, q);
      registrar(p, now, b.tipo + " · " + q + " " + k);
      break;
    }
    case "puxarCarro":
      perto();
      exigir(obra.tipo === "Carrinho");
      p.carro = p.carro === b.indice + 1 ? 0 : b.indice + 1;
      break;
    case "ampliarTenda":
      perto();
      exigir(
        obra.tipo === "Tenda" && !obra.desmontada,
        "Selecione uma tenda pronta.",
      );
      espacoLoja(w, p, obra);
      consumir(m, { tábua: 3 });
      Object.assign(obra, { tipo: "Loja", etapa: 6, total: 6, prateleiras: 0 });
      registrar(p, now, "Tenda ampliada para loja");
      break;
    case "prateleira":
      perto();
      exigir(
        obra.tipo === "Loja" &&
          !obra.desmontada &&
          local(w, obra)?.dono === p.id,
        "Aproxime-se da sua loja.",
      );
      exigir(
        (obra.prateleiras || 0) < 3,
        "As três prateleiras já estão instaladas.",
      );
      pagar(p, 12, null, now, "Prateleira");
      obra.prateleiras = (obra.prateleiras || 0) + 1;
      break;
    case "atender": {
      const a = w.bots.find(
        (a) => a.id === b.id && a.senhor === p.id && a.vida,
      );
      exigir(a, "Escolha um trabalhador seu.");
      posto(w, p, b.tenda, a);
      break;
    }
    case "reprecificar": {
      exigir(
        venda && !venda.troca && venda.vendedor === p.id && dist(p, venda) < 5,
        "Aproxime-se da sua tenda.",
      );
      venda.preco = inteiro(b.preco, bens[venda.item][0] * w.regras.teto);
      registrar(
        p,
        now,
        "Novo preço · " + venda.item + " · " + venda.preco + " D",
      );
      break;
    }
    case "anunciar": {
      validar();
      exigir(
        f && w.ofertas.filter((o) => o.vendedor === p.id).length < 12,
        "Apenas em terra, até 12 anúncios.",
      );
      const q = n(),
        troca = b.troca;
      if (troca)
        exigir(
          typeof troca === "string" &&
            Object.hasOwn(bens, troca) &&
            troca !== k,
        );
      const t = troca ? p : w.obras[b.tenda];
      if (!troca)
        exigir(
          Number.isInteger(b.tenda) &&
            t?.dono === p.id &&
            dist(p, t) < 5 &&
            atendente(w, b.tenda),
          "Construa uma tenda e coloque um comerciante no balcão.",
        );
      if (!troca) {
        exigir(
          w.ofertas.filter((a) => a.tenda === b.tenda).length <
            (t.tipo === "Loja" ? 3 + 3 * (t.prateleiras || 0) : 2),
          t.tipo === "Loja"
            ? "Balcão cheio. Compre uma prateleira para mais 3 produtos."
            : "Tenda cheia. Amplie para loja.",
        );
      }
      const valor = inteiro(b.preco, troca ? 1000 : bens[k][0] * w.regras.teto);
      const prazo = inteiro(b.minutos, 1440);
      const fonte = b.indice !== undefined ? deposito() : m;
      retirar(fonte, k, q);
      w.ofertas.push({
        id: ++w.contador,
        x: t.x,
        z: t.z,
        tenda: troca ? undefined : b.tenda,
        ilha: local(w, t).ilha,
        item: k,
        qtd: q,
        preco: valor,
        troca: troca || null,
        ate: now + prazo * 60000,
        vendedor: p.id,
        entrega: !!b.entrega,
      });
      registrar(p, now, "Reserva · " + q + " " + k);
      break;
    }
    case "cancelarOferta":
      exigir(venda && venda.vendedor === p.id);
      enviar(w, p, p, venda, venda, venda.item, venda.qtd, false, now);
      w.ofertas.splice(w.ofertas.indexOf(venda), 1);
      break;
    case "comprar": {
      exigir(
        venda && venda.ate > now && venda.vendedor !== p.id,
        "Oferta indisponível.",
      );
      const vendedor = w.jogadores[venda.vendedor],
        q = n();
      exigir(q <= venda.qtd, "Quantidade insuficiente.");
      if (venda.troca) {
        exigir(
          dist(p, venda) <= 4 &&
            dist(p, vendedor) < 4 &&
            online.has(vendedor.id) &&
            q === venda.qtd,
          "Troca presencial do lote completo.",
        );
        retirar(m, venda.troca, venda.preco);
        somar(vendedor.mochila, venda.troca, venda.preco);
        somar(m, venda.item, q);
        exigir(
          peso(vendedor.mochila) <= vendedor.maxKg,
          "Mochila do vendedor cheia.",
        );
        registrar(
          vendedor,
          now,
          "Troca por " + venda.preco + " " + venda.troca,
        );
        registrar(p, now, "Troca · " + q + " " + venda.item);
      } else {
        exigir(atendente(w, venda.tenda), "Tenda fechada.");
        exigir(
          b.preco === venda.preco,
          "Preço alterado. Confira o lote antes de comprar.",
        );
        const frete = b.frete === true;
        exigir(
          !frete || (venda.entrega && f),
          "Entrega exige destino em terra e consentimento do vendedor.",
        );
        const valor = q * venda.preco,
          taxa = frete
            ? Math.ceil(
                (Math.ceil(dist(p, venda) / 5) + 2) *
                  (p.sabedoria > now ? 0.9 : 1),
              )
            : 0;
        exigir(p.den >= valor + taxa, "Saldo insuficiente com frete.");
        if (b.balcao === true) {
          exigir(!frete && dist(p, venda) < 5, "Aproxime-se do balcão.");
          exigir(
            peso(m) + bens[venda.item][1] * q <= p.maxKg,
            "Sem espaço na mochila.",
          );
          somar(m, venda.item, q);
        } else enviar(w, vendedor, p, venda, p, venda.item, q, frete, now);
        pagar(p, valor, vendedor, now, q + " " + venda.item);
        if (taxa) pagar(p, taxa, null, now, "Frete");
        vendedor.vendas = (vendedor.vendas || 0) + valor;
      }
      venda.qtd -= q;
      if (!venda.qtd) w.ofertas.splice(w.ofertas.indexOf(venda), 1);
      break;
    }
    case "retirarCompra": {
      const i = w.remessas.findIndex((o) => o.id === b.id && o.dono === p.id);
      const pacote = w.remessas[i];
      exigir(
        pacote && !pacote.frete && dist(p, pacote) < 4,
        "Aproxime-se do lote entregue.",
      );
      const q = n();
      exigir(q <= pacote.n);
      somar(m, pacote.item, q);
      pacote.n -= q;
      if (!pacote.n) w.remessas.splice(i, 1);
      registrar(p, now, "Retirada · " + q + " " + pacote.item);
      break;
    }
    case "reforcar": {
      perto();
      exigir(!obra.fundacao && !terra.barco(obra));
      consumir(
        m,
        obra.tipo === "Casa" ? avancadas.Reforço : { granito: 2, argila: 1 },
      );
      obra.fundacao = true;
      obra.solo = "Rocha";
      obra.maxVida = (obra.maxVida || 10) + 8;
      obra.vida += 8;
      break;
    }
    case "recrutar": {
      if (b.cargo !== "Comerciante") casa();
      exigir(
        profissoes.includes(b.cargo) &&
          w.bots.filter((a) => a.senhor === p.id).length < 20,
      );
      pagar(p, 15, null, now, "Recrutamento · " + b.cargo);
      const novo = {
        id: "bt" + ++w.contador,
        nome: b.cargo + " " + w.contador,
        profissao: b.cargo,
        base: f?.id,
        senhor: p.id,
        vida: 8,
        x: (f?.x ?? p.x) + (w.contador % 3) - 1,
        z: (f?.z ?? p.z) + 1,
        energia: 6,
        nivel: 1,
        acao: "A postos",
      };
      if (b.cargo === "Comerciante") posto(w, p, b.tenda, novo);
      w.bots.push(novo);
      break;
    }
    case "tarefa": {
      const a = w.bots.find(
        (a) => a.id === b.id && a.senhor === p.id && a.vida,
      );
      exigir(
        a && profissoes.includes(b.cargo) && w.bandeiras[b.base]?.dono === p.id,
        "Escolha um trabalhador e território próprios.",
      );
      if (b.cargo === "Comerciante") {
        exigir(
          a.profissao === "Comerciante" && a.tenda != null,
          "Use a aba Tenda para designar um vendedor.",
        );
        a.pausa = !!b.pausa;
        break;
      }
      delete a.tenda;
      validar();
      if (b.indice !== undefined) deposito();
      Object.assign(a, {
        profissao: b.cargo,
        base: b.base,
        item: k,
        deposito: b.indice,
        pausa: !!b.pausa,
      });
      break;
    }
    case "santuario": {
      exigir(
        f?.ilha === 7 &&
          dist(p, w.santuario) < 3 &&
          p.vistos[w.bandeiras[7].id],
        "Passe pelo marco central e visite o santuário.",
      );
      exigir(!p.reliquia, "Recompensa já retirada.");
      p.reliquia = true;
      m.cristal++;
      p.cartas.push(13);
      p.den += 30;
      registrar(p, now, "Santuário · cristal, carta e 30 D");
      break;
    }
    default:
      return false;
  }
  return true;
}
function andar(a, q, passo) {
  const d = dist(a, q);
  if (d < 0.8) return true;
  const t = Math.min(1, passo / d);
  a.x += (q.x - a.x) * t;
  a.z += (q.z - a.z) * t;
  a.navegando = terra.agua(a.x, a.z);
  return d <= passo;
}
function trabalhar(w, a, now, online, ferir) {
  const f = w.bandeiras[a.base],
    p = w.jogadores[a.senhor];
  if (!a.vida || !f || a.pausa || (p && f.dono !== p.id)) {
    a.acao = "Em repouso";
    return;
  }
  if (["Guarda", "Guerreiro"].includes(a.profissao)) {
    const rival = w.jogadores[f.invasao?.id] || w.jogadores[f.tomada?.id];
    if (rival && online.has(rival.id) && dist(rival, f) < 9) {
      a.acao = "Defendendo";
      if (andar(a, rival, 2)) {
        ferir(rival, a.profissao === "Guerreiro" || p?.vigilia > now ? 2 : 1);
        cancelar(w, rival.id);
        registrar(p, now, "Defesa em " + f.nome);
      }
    } else {
      a.acao = "Patrulhando";
      andar(
        a,
        {
          x: f.x + 2 * Math.sin(w.passo * 0.5),
          z: f.z + 2 * Math.cos(w.passo * 0.5),
        },
        1,
      );
    }
    return;
  }
  if (a.profissao === "Comerciante") {
    a.acao =
      atendente(w, a.tenda) === a ? "Atendendo na tenda" : "Precisa de tenda";
    return;
  }
  if (!p || a.proximo > now) return;
  const o =
    w.obras[a.deposito] ||
    w.obras.find(
      (o) =>
        o.dono === p.id && o.tipo === "Armazém" && o.vida && local(w, o) === f,
    );
  if (!o?.vida || o.dono !== p.id || !capacidades[o.tipo]) {
    a.acao = "Precisa de depósito";
    return;
  }
  const m = (o.carga ??= {});
  if (a.produto) {
    a.acao = "Transportando " + a.produto;
    if (andar(a, o, 4) && peso(m) + bens[a.produto][1] <= capacidade(w, o)) {
      somar(m, a.produto, 1);
      delete a.produto;
      a.proximo = now + 20000;
      a.energia--;
      p.produzido = (p.produzido || 0) + 1;
      a.nivel = 1 + Math.floor((a.ciclos = (a.ciclos || 0) + 1) / 10);
    }
    return;
  }
  if (a.energia <= 0) {
    a.acao = "Precisa de alimento";
    if (andar(a, o, 3) && m.alimento) {
      m.alimento--;
      a.energia = 6;
      a.proximo = now + 16000;
    }
    return;
  }

  let tarefa = a.profissao,
    q = f,
    produto;
  const recursos = w.recursos.filter(
    (r) => !r.volta && !r.golpes && local(w, r) === f,
  );
  if (["Lenhador", "Minerador", "Explorador"].includes(tarefa)) {
    const compativeis = recursos.filter((r) =>
      tarefa === "Lenhador"
        ? r.tipo === "tronco"
        : tarefa === "Minerador"
          ? [
              "granito",
              "ferro",
              "pedra",
              "minério",
              "cobre",
              "ouro",
              "cristal",
              "prata",
            ].includes(r.tipo)
          : r.tipo !== "tronco",
    );
    q = compativeis.find((r) => (r.bem || r.tipo) === a.item) || compativeis[0];
    produto = q?.bem || q?.tipo;
  } else if (tarefa === "Pastor") {
    q = w.fauna.find(
      (r) => r.ilha === f.ilha && r.dono === p.id && !(r.volta > now),
    );
    produto =
      q?.tipo === "Galinha" ? "ovo" : q?.tipo === "Ovelha" ? "lã" : "leite";
  } else if (tarefa === "Pescador") {
    const [, x, z, r] = w.ilhas[f.ilha];
    q = { x, z: z + r };
    produto = "peixe";
  } else if (tarefa === "Agricultor") {
    produto = f.ilha === 4 ? "vegetais" : "alimento";
  } else if (tarefa === "Construtor")
    q = w.obras.find(
      (b) =>
        b.dono === p.id &&
        !b.desmontada &&
        b.etapa < b.total &&
        local(w, b) === f,
    );
  else if (tarefa === "Navegador") {
    q = w.obras.find(
      (b) =>
        b.tipo === "Armazém" &&
        b.vida &&
        b.dono === p.id &&
        b !== o &&
        local(w, b) === f,
    );
  } else q = o;
  if (!q) {
    a.acao = "Sem alvo disponível";
    return;
  }
  a.acao = tarefa + " em atividade";
  if (!andar(a, q, 3)) return;
  if (produto) {
    if (q.tipo && q.golpes !== undefined) q.volta = now + 120000;
    a.produto = produto;
    return;
  }
  const receitas = {
    Carpinteiro: ["tronco", "tábua"],
    Ferreiro: ["ferro", "barra"],
    Curandeiro: ["ervas", null],
    Administrador: ["trigo", "refeição"],
  };
  if (receitas[tarefa]) {
    const [de, para] = receitas[tarefa];
    if (
      !m[de] ||
      (!para && (!online.has(p.id) || dist(a, p) > 6 || p.vida >= 10))
    ) {
      a.acao = "Aguardando insumos ou paciente";
      return;
    }
    m[de]--;
    if (para) {
      // O ciclo e a energia só são cobrados na entrega ao depósito.
      a.produto = para;
      return;
    } else p.vida++;
  } else if (tarefa === "Construtor") {
    if (!m.tábua || (q.tipo === "Veleiro" && q.etapa === 5)) return;
    m.tábua--;
    if (++q.etapa === q.total) q.vida = q.maxVida || 10;
  } else if (tarefa === "Navegador") {
    if (!q.carga?.[a.item]) return;
    q.carga[a.item]--;
    a.produto = a.item;
    return;
  }
  a.proximo = now + 30000;
  a.energia--;
}
function atualizar(w, now, online, ferir, log) {
  if (!w.comercioLocal) return;
  if (w.escombros?.ate <= now) delete w.escombros;
  for (const o of w.ofertas.filter((o) => o.ate <= now)) {
    const p = w.jogadores[o.vendedor];
    enviar(w, p, p, o, o, o.item, o.qtd, false, now);
  }
  w.ofertas = w.ofertas.filter((o) => o.ate > now);
  for (const r of w.remessas)
    if (r.frete && w.clima !== "Tempestade") {
      if (andar(r, r.destino, 6)) {
        r.frete = false;
        registrar(w.jogadores[r.dono], now, "Entrega disponível · " + r.item);
      }
    }
  for (const a of w.bots) if (a.profissao) trabalhar(w, a, now, online, ferir);
  for (const p of Object.values(w.jogadores)) {
    if (!online.has(p.id)) continue;
    const f = local(w, p);
    if (f) p.vistos[f.id] = true;
    if (f?.ilha === 7 && !w.perigo && !(w.proximoRisco > now)) {
      const trilha = require("../../src/lib/relevo").encosta(p.x, p.z);
      if (!trilha.length) continue;
      w.perigo = {
        trilha,
        x: p.x,
        z: p.z,
        id: ++w.contador,
        ate: now + (p.coragem > now ? 14000 : 8000),
        tipo: "Desmoronamento",
      };
      log(w, w.perigo.tipo + " no vale. Afaste-se do círculo vermelho!");
    }
  }
  const e = w.perigo;
  if (e && now >= e.ate) {
    delete w.perigo;
    w.proximoRisco = now + 24000;
    if (now - e.ate > 9000) return;
    for (const p of Object.values(w.jogadores))
      if (online.has(p.id) && dist(p, e) < 3) {
        ferir(p, p.coragem > now ? 1 : 3);
        p.vitais.energia = Math.max(0, p.vitais.energia - 12);
        cancelar(w, p.id);
        registrar(p, now, e.tipo + " no vale");
      }
    for (const o of w.obras)
      if (o.vida && dist(o, e) < 4) ferir(o, o.fundacao ? 1 : 3);
    if (e.tipo !== "Enxurrada") w.escombros = { ...e, ate: now + 18000 };
  }
}
function placar(w, p) {
  const v = w.regras.pesos,
    obras = w.obras.filter((o) => o.dono === p.id && o.vida && !o.teste);
  const fatores = [
    p.dominios,
    obras.length,
    (p.vendas || 0) / 20,
    w.bots.filter((a) => a.vida && a.senhor === p.id).length,
    ((p.produzido || 0) + obras.reduce((s, o) => s + peso(o.carga), 0)) / 10,
    (p.missoes || 0).toString(2).split("1").length - 1,
    obras.filter((o) => o.fundacao || o.tipo === "Torre").length,
  ];
  p.nota = Math.round(
    Object.values(v).reduce((s, n, i) => s + n * Math.sqrt(fatores[i]), 0),
  );
}
module.exports = {
  espacoLoja,
  iniciar,
  preparar,
  executar,
  atualizar,
  vendedor: atendente,
  placar,
  consumir,
  capacidade,
};
