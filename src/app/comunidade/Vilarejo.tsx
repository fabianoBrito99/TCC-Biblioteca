import { useState } from "react";
import type { Mundo, Comando, Ponto } from "./mundo";
import {
  origens,
  bens,
  peso,
  capacidades,
  oficina,
  profissoes,
  politicas,
  avancadas,
  vitorias,
  ajustes,
  pesos,
  indiceLocal,
} from "../../lib/estrategia";
import { regiao } from "../../lib/relevo";
import s from "./painel.module.css";
const rotulos: Record<string, string> = {
  denarios: "Denários iniciais",
  provisoes: "Água e alimentos",
  kit: "Troncos e pedras",
  limiteTerras: "Territórios iniciais",
  madeiraMarco: "Troncos por marco",
  pedraMarco: "Pedras por marco",
  captura: "Captura em segundos",
  protecao: "Proteção em minutos",
  intervalo: "Trégua em minutos",
  inicioAtaque: "Invasões a partir de (hora de Brasília)",
  fimAtaque: "Invasões até",
  teto: "Preço máximo × referência",
  mochilaKg: "Mochila em kg",
  cargaPct: "Capacidade de carga (%)",
  danoOffline: "Dano offline máximo (%)",
  perda: "Perda de carga na tempestade (%)",
};
export function AjustesReino() {
  return (
    <details>
      <summary>Terra da Promessa · economia e conquista</summary>
      <label>
        Condição de vitória
        <select name="objetivo">
          {vitorias.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      {Object.entries(ajustes).map(([k, [v, min, max]]) => (
        <label key={k}>
          {rotulos[k]}
          <input
            type="number"
            required
            name={k}
            defaultValue={v}
            min={min}
            max={max}
          />
        </label>
      ))}
      <p>Peso na dominação pontuada</p>
      {Object.entries(pesos).map(([k, v]) => (
        <label key={k}>
          {k}
          <input
            type="number"
            name={"peso_" + k}
            min={0}
            max={100}
            defaultValue={v}
          />
        </label>
      ))}
    </details>
  );
}
const lista = Object.keys(bens).sort();
const nome = (q: Ponto) => Math.round(q.x) + ", " + Math.round(q.z);
const materiais = (o: Record<string, number>) =>
  Object.entries(o || {})
    .filter(([, n]) => n)
    .map(([k, n]) => n + " " + k)
    .join(" · ") || "Vazio";
const produto = (k: string) => (bens as Record<string, number[]>)[k];
const capacidade = (k: string) =>
  (capacidades as Record<string, number>)[k] || 0;
export function Vilarejo({
  w,
  agir,
  gestao,
}: {
  w: Mundo;
  agir: Comando;
  gestao: boolean;
}) {
  const [precoTerra, definirPreco] = useState<number | undefined>();
  const [item, selecione] = useState("tronco"),
    [qtd, quantidade] = useState(1),
    [preco, valor] = useState(3),
    [troca, trocar] = useState(""),
    [minutos, validade] = useState(60),
    [entrega, entregar] = useState(true);
  const [cargo, profissao] = useState("Lenhador"),
    [alvo, escolher] = useState(0),
    [indice, deposito] = useState(-1),
    [base, territorio] = useState(-1),
    [pagina, abrir] = useState("Região"),
    [politica, politicar] = useState("Livre"),
    [objetivo, modo] = useState("Expansão");
  if (!w.regras || !w.ofertas || !w.bandeiras) return null;
  const p = w.eu,
    eu = p.id,
    d = (o: Ponto) => Math.hypot(o.x - p.x, o.z - p.z),
    ilha = regiao(p.x, p.z),
    f = w.bandeiras[indiceLocal(w.bandeiras, ilha, p.x, p.z)],
    minhas = w.bandeiras.filter((t) => t.dono === eu),
    tendas = w.obras
      .map((o, i) => ({ ...o, i }))
      .filter(
        (o) => ["Tenda", "Loja"].includes(o.tipo) && o.vida && !o.desmontada,
      ),
    tenda = tendas
      .filter((o) => o.dono === eu && d(o) < 5)
      .sort((a, b) => d(a) - d(b))[0],
    atendente =
      tenda &&
      w.bots.find(
        (a) =>
          a.senhor === eu &&
          a.vida &&
          a.tenda === tenda.i &&
          a.profissao === "Comerciante",
      ),
    stats = produto(item),
    l = p.licencas?.[f?.id];
  const armazens = w.obras
    .map((o, i) => ({ ...o, i }))
    .filter((o) => o.dono === eu && o.vida && capacidade(o.tipo) && d(o) < 5);
  const ar = armazens.find((o) => o.i === indice);
  const lote = { item, qtd, indice: ar?.i };
  const botao = (
    texto: string,
    tipo: string,
    dados: Record<string, unknown> = {},
    bloqueado = false,
  ) => (
    <button
      type="button"
      disabled={bloqueado}
      onClick={() => agir(tipo, dados)}
    >
      {texto}
    </button>
  );
  const localizacao = (o: Ponto) => (
    <button type="button" onClick={() => agir("marcar", { x: o.x, z: o.z })}>
      ⚑ {nome(o)} · {Math.ceil(d(o))} m
    </button>
  );
  const vila = (
    <select
      aria-label="Depósito"
      value={indice}
      onChange={(e) => deposito(+e.target.value)}
    >
      <option value={-1}>Minha mochila</option>
      {armazens.map((o) => (
        <option key={o.i} value={o.i}>
          {o.tipo} · {o.i + 1}
        </option>
      ))}
    </select>
  );
  const parceiro = (
    <select
      aria-label="Participante"
      value={alvo}
      onChange={(e) => escolher(+e.target.value)}
    >
      <option value={0}>Escolha alguém</option>
      {w.jogadores
        .filter((a) => a.id !== eu)
        .map((a) => (
          <option key={a.id} value={a.id}>
            {a.nome}
          </option>
        ))}
    </select>
  );
  const custo = (
    <label>
      Denários ou quantidade pedida
      <input
        type="number"
        min={1}
        max={1000}
        value={preco}
        onChange={(e) => valor(+e.target.value)}
      />
    </label>
  );
  const painel = [
    "Região",
    "Tenda",
    "Ofertas",
    "Carga",
    "Oficina",
    "Vilarejo",
    "Diário",
    ...(gestao ? ["Simular"] : []),
  ];
  return (
    <details className={s.vila}>
      <summary>
        Territórios e comércio · {p.den} D · {peso(p.mochila)}/{p.maxKg} kg
      </summary>
      <nav>
        {painel.map((k) => (
          <button
            type="button"
            key={k}
            aria-pressed={pagina === k}
            onClick={() => abrir(k)}
          >
            {k}
          </button>
        ))}
      </nav>
      <div>
        <label>
          Produto
          <select value={item} onChange={(e) => selecione(e.target.value)}>
            {lista.map((k) => (
              <option key={k} value={k}>
                {k} · {p.mochila[k] || 0}
              </option>
            ))}
          </select>
        </label>
        <label>
          Quantidade
          <input
            type="number"
            value={qtd}
            min={1}
            max={1000}
            onChange={(e) => quantidade(+e.target.value)}
          />
        </label>
      </div>
      <small>
        {stats[1]} kg/un · {stats[0]} D de referência ·{" "}
        {stats[0] >= 15 ? "Raro" : "Comum"} ·{" "}
        {origens
          .map((r, i) => (r.includes(item) ? w.ilhas[i][0] : null))
          .filter(Boolean)
          .join(", ") || "Produção ou coleta local"}
      </small>
      {pagina === "Região" && f && (
        <>
          <h4>
            {f.nome} · {w.territorios?.[f.nome] || f.estado}
          </h4>
          <p>
            Marco {localizacao(f)} · Coleta {f.politica} · {minhas.length}/
            {p.maxTerras} territórios · {p.nota} pontos de desenvolvimento
          </p>
          <p>
            O marco custa {w.regras.madeiraMarco} troncos, {w.regras.pedraMarco}{" "}
            pedras e uma ação. A bandeira recebe seu nome. O terreno vai até a
            divisa com a próxima bandeira. Invasões duram cinco minutos e exigem
            derrubar as defesas e vencer os guardas.
          </p>
          {f.dono != null && (
            <>
              <h4>
                Terreno · {f.valor} D de referência · {f.melhorias} melhorias
              </h4>
              {f.dono === eu && (
                <p>
                  Na mochila, abra Construção e materiais. Posicione cada
                  Muralha na divisa e reserve um vão para o Portão. Deixe a
                  entrada da casa e o balcão livres. Casa, tenda e defesas
                  concluídas aumentam o valor. Danos reduzem a avaliação.
                </p>
              )}
              {(f.dono === eu || f.venda) && (
                <p>
                  A venda transfere o terreno e suas construções permanentes
                  concluídas. Trabalhadores ficam com o vendedor. Esvazie as
                  cargas e encerre ofertas da tenda antes da venda.
                </p>
              )}
              {f.venda && <strong>À venda · {f.venda.preco} D</strong>}
              {d(f) > f.raio ? (
                <p>Aproxime-se da bandeira para negociar.</p>
              ) : f.dono === eu ? (
                <>
                  <label>
                    Preço do terreno em D · máximo{" "}
                    {(f.valor || 0) * w.regras.teto}
                    <input
                      type="number"
                      min={1}
                      max={(f.valor || 0) * w.regras.teto}
                      value={precoTerra ?? f.venda?.preco ?? f.valor ?? 20}
                      onChange={(e) => definirPreco(+e.target.value)}
                    />
                  </label>
                  {botao(
                    f.venda
                      ? "Atualizar anúncio"
                      : "Anunciar terreno e construções",
                    "ofertarTerra",
                    {
                      base: f.id,
                      preco: precoTerra ?? f.venda?.preco ?? f.valor ?? 20,
                    },
                  )}
                  {f.venda &&
                    botao("Retirar anúncio", "retirarTerra", { base: f.id })}
                </>
              ) : (
                f.venda && (
                  <button
                    type="button"
                    onClick={() => {
                      const oferta = f.venda;
                      if (
                        oferta &&
                        window.confirm(
                          "Comprar " + f.nome + " por " + oferta.preco + " D?",
                        )
                      )
                        agir("comprarTerra", {
                          base: f.id,
                          id: oferta.id,
                          preco: oferta.preco,
                        });
                    }}
                  >
                    Comprar terreno · {f.venda.preco} D
                  </button>
                )
              )}
            </>
          )}
          {w.bandeiras
            .filter((t) => t.venda && t !== f)
            .map((t) => (
              <div key={t.id}>
                {localizacao(t)} · {t.venda?.preco} D · {t.melhorias} melhorias
              </div>
            ))}

          {f.protecao && f.protecao > w.agora ? (
            <p>
              Proteção por mais {Math.ceil((f.protecao - w.agora) / 60000)} min
            </p>
          ) : null}
          {f.dono === eu ? (
            <>
              <select
                aria-label="Política"
                value={politica}
                onChange={(e) => politicar(e.target.value)}
              >
                {politicas.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              {custo}
              {botao("Aplicar política", "politica", {
                valor: politica,
                preco,
              })}
              {parceiro}
              {botao("Autorizar por 15 min", "autorizar", { alvo, qtd })}
              {botao("Compartilhar com aliado", "partilhar", { alvo })}
            </>
          ) : (
            f.politica === "Taxa" &&
            botao("Licença · 20 unidades por " + f.taxa + " D", "licenca")
          )}
          {l && l.ate > w.agora && (
            <p>
              {l.saldo} unidades autorizadas ·{" "}
              {Math.ceil((l.ate - w.agora) / 60000)} min
            </p>
          )}
          <h4>Seus territórios</h4>
          {minhas.map((a) => (
            <p key={a.id}>
              {a.nome} · {a.invasao ? "Sob ataque" : a.politica}{" "}
              {localizacao(a)}
            </p>
          ))}
          <h4>Rotas de exploração</h4>
          {w.ilhas.map(([nomeIlha, x, z], i) => (
            <p key={i}>
              <b>{nomeIlha}</b> · {origens[i].join(", ")}{" "}
              {localizacao({ x, z })}
            </p>
          ))}
          {w.santuario && ilha === 7 && (
            <p>
              Passe pelo marco central e visite o santuário{" "}
              {localizacao(w.santuario)}
              {botao("Abrir o baú", "santuario")}
            </p>
          )}
        </>
      )}
      {pagina === "Tenda" && (
        <>
          <h4>Seu ponto de venda</h4>
          <ol>
            <li>
              Conquiste um território. Em Construção e materiais, escolha Tenda
              e encaixe 3 tábuas.
            </li>
            <li>Aproxime-se do balcão e recrute ou designe um comerciante.</li>
            <li>
              Em Ofertas, escolha o produto e o preço por unidade. Cada lote usa
              seu próprio estoque.
            </li>
          </ol>
          {tenda && (
            <>
              <p>
                {tenda.tipo} {tenda.i + 1} ·{" "}
                {atendente
                  ? atendente.pausa
                    ? "Pausada"
                    : "Aberta"
                  : "Sem vendedor"}
              </p>
              {tenda.tipo === "Tenda"
                ? botao("Ampliar para loja · 3 tábuas", "ampliarTenda", {
                    indice: tenda.i,
                  })
                : botao(
                    "Prateleira · 12 D · " + (tenda.prateleiras || 0) + "/3",
                    "prateleira",
                    { indice: tenda.i },
                    (tenda.prateleiras || 0) >= 3,
                  )}
              {!atendente && (
                <>
                  {botao("Recrutar comerciante · 15 D", "recrutar", {
                    cargo: "Comerciante",
                    tenda: tenda.i,
                  })}
                  {w.bots
                    .filter((a) => a.senhor === eu && a.vida && a.tenda == null)
                    .map((a) => (
                      <span key={a.id}>
                        {botao("Designar " + a.nome, "atender", {
                          id: a.id,
                          tenda: tenda.i,
                        })}
                      </span>
                    ))}
                </>
              )}
              {atendente &&
                botao(
                  atendente.pausa
                    ? "Retomar atendimento"
                    : "Pausar atendimento",
                  "tarefa",
                  {
                    id: atendente.id,
                    base: atendente.base,
                    cargo: "Comerciante",
                    pausa: !atendente.pausa,
                  },
                )}
            </>
          )}
          <h4>Tendas da região</h4>
          {tendas
            .filter((o) => regiao(o.x, o.z) === ilha)
            .map((o) => (
              <p key={o.i}>
                {w.jogadores.find((j) => j.id === o.dono)?.nome} ·{" "}
                {
                  w.ofertas.filter(
                    (l) => l.aberta && l.x === o.x && l.z === o.z,
                  ).length
                }{" "}
                lotes {localizacao(o)}
              </p>
            ))}
          <button type="button" onClick={() => abrir("Ofertas")}>
            Ver ofertas
          </button>
        </>
      )}
      {pagina === "Ofertas" && (
        <>
          <h4>Reservar lote para venda ou troca</h4>
          {vila}
          {custo}
          <label>
            Receber
            <select value={troca} onChange={(e) => trocar(e.target.value)}>
              <option value="">Denários por unidade</option>
              {lista.map((k) => (
                <option key={k} value={k}>
                  {k} pelo lote
                </option>
              ))}
            </select>
          </label>
          <label>
            Validade em minutos
            <input
              type="number"
              value={minutos}
              min={1}
              max={1440}
              onChange={(e) => validade(+e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={entrega}
              onChange={(e) => entregar(e.target.checked)}
            />{" "}
            Aceito entrega por frete
          </label>
          {!troca && (
            <p>
              {!atendente || atendente.pausa
                ? "Aproxime-se da sua tenda com comerciante ativo para vender. A troca presencial continua livre."
                : "Tenda " +
                  (tenda.i + 1) +
                  " · máximo de " +
                  stats[0] * w.regras.teto +
                  " D por unidade"}
            </p>
          )}
          {botao(
            "Publicar lote",
            "anunciar",
            {
              tenda: tenda?.i,
              ...lote,
              preco,
              troca,
              minutos,
              entrega,
            },
            !troca && (!atendente || atendente.pausa),
          )}
          <h4>Mercado regional · {w.ofertas.length} ofertas</h4>
          {w.ofertas.map((o) => (
            <article key={o.id}>
              <b>
                {o.item} ×{o.qtd} · {w.ilhas[o.ilha][0]}
              </b>{" "}
              · {w.jogadores.find((a) => a.id === o.vendedor)?.nome} ·{" "}
              {Math.ceil((o.ate - w.agora) / 60000)} min {localizacao(o)}
              <p>
                {o.troca
                  ? "Troca presencial por " + o.preco + " " + o.troca
                  : o.preco + " D/un"}
              </p>
              {!o.aberta && <p>Tenda fechada</p>}
              {o.vendedor === eu &&
                !o.troca &&
                d(o) < 5 &&
                botao("Alterar para " + preco + " D/un", "reprecificar", {
                  id: o.id,
                  preco,
                })}
              {o.vendedor === eu ? (
                botao("Cancelar e separar para retirada", "cancelarOferta", {
                  id: o.id,
                })
              ) : !o.aberta ? null : o.troca ? (
                botao("Aceitar troca", "comprar", { id: o.id, qtd: o.qtd })
              ) : (
                <>
                  {botao(
                    "Retirar no local · " + qtd * o.preco + " D",
                    "comprar",
                    { id: o.id, qtd, preco: o.preco },
                  )}
                  {o.entrega &&
                    botao(
                      "Receber aqui · " +
                        (qtd * o.preco +
                          Math.ceil(
                            (2 + Math.ceil(d(o) / 5)) *
                              ((p.sabedoria || 0) > w.agora ? 0.9 : 1),
                          )) +
                        " D",
                      "comprar",
                      { id: o.id, qtd, frete: true, preco: o.preco },
                    )}
                </>
              )}
            </article>
          ))}
          <p>
            Retire suas compras e lotes cancelados em Carga. Tempestades
            suspendem o frete.
          </p>
        </>
      )}
      {pagina === "Carga" && (
        <>
          {w.remessas.map((o) => (
            <article key={o.id}>
              <b>
                {o.n} {o.item}
              </b>{" "}
              · {o.frete ? "Em trânsito" : "Disponível"} {localizacao(o)}
              {botao(
                "Retirar " + qtd,
                "retirarCompra",
                { id: o.id, qtd },
                o.frete || d(o) >= 4,
              )}
            </article>
          ))}
          <p>Aproxime-se de um baú, armazém, carrinho ou barco próprio.</p>
          {vila}
          {ar && (
            <>
              <p>
                {materiais(ar.carga || {})} · {peso(ar.carga)}/
                {(capacidade(ar.tipo) * w.regras.cargaPct) / 100} kg
              </p>
              {botao("Guardar", "guardarLote", lote)}
              {botao("Retirar", "retirarLote", lote)}
              {ar.tipo === "Carrinho" &&
                botao("Puxar ou soltar", "puxarCarro", { indice })}
            </>
          )}
          {botao("Ampliar mochila · 2 tecidos e 1 corda", "ampliar")}
        </>
      )}
      {pagina === "Oficina" && (
        <>
          {Object.entries(oficina).map(([k, c]) => (
            <article key={k}>
              {botao("Produzir " + k, "processar", { item: k })}
              {materiais(c)}
            </article>
          ))}
          <h4>Materiais adicionais para assentar a base</h4>
          {Object.entries(avancadas).map(([k, c]) => (
            <p key={k}>
              {k === "Reforço" ? "Reforço da casa" : k} · {materiais(c)}
            </p>
          ))}
          <p>Outras fundações de rocha · 2 granitos e 1 argila</p>
          {w.obras.map(
            (a, i) =>
              a.dono === eu &&
              a.vida > 0 &&
              !a.fundacao &&
              !["Jangada", "Barco", "Pesqueiro", "Veleiro", "Canoa"].includes(
                a.tipo,
              ) &&
              d(a) < 5 && (
                <span key={i}>
                  {botao("Reforçar " + a.tipo, "reforcar", { indice: i })}
                </span>
              ),
          )}
        </>
      )}
      {pagina === "Vilarejo" && (
        <>
          <p>
            Recrute em terra própria. Construa um armazém e deposite alimentos.
            Cada seis ciclos de produção consomem uma unidade. Selecione o
            produto, o depósito e o território de trabalho.
          </p>
          <select
            aria-label="Profissão"
            value={cargo}
            onChange={(e) => profissao(e.target.value)}
          >
            {profissoes.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {cargo === "Comerciante" ? (
            <button onClick={() => abrir("Tenda")}>Escolher tenda</button>
          ) : (
            botao("Recrutar · 15 D", "recrutar", { cargo })
          )}
          <select
            aria-label="Território"
            value={base}
            onChange={(e) => territorio(+e.target.value)}
          >
            <option value={-1}>Região atual</option>
            {minhas.map((a) => (
              <option value={a.id} key={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
          {vila}
          {w.bots
            .filter((a) => a.senhor === eu)
            .map((a) => (
              <article key={a.id}>
                <b>
                  {a.nome} · {a.profissao}
                </b>{" "}
                · {a.vida} ♥ · energia {a.energia}/6 · {a.acao}
                {cargo === "Comerciante" ? (
                  <button onClick={() => abrir("Tenda")}>
                    Designar na tenda
                  </button>
                ) : (
                  botao("Atribuir", "tarefa", {
                    ...lote,
                    id: a.id,
                    cargo,
                    base: base < 0 ? f.id : base,
                  })
                )}
                {botao("Pausar", "tarefa", {
                  id: a.id,
                  cargo: a.profissao,
                  base: a.base,
                  item,
                  pausa: true,
                })}
              </article>
            ))}
        </>
      )}
      {pagina === "Diário" && (
        <>
          <p>
            Vendas {p.vendas || 0} D · Produção {p.produzido || 0}
          </p>
          {p.diario.map((a, i) => (
            <p key={i}>
              {new Date(a.hora).toLocaleTimeString("pt-BR")} · {a.msg}
            </p>
          ))}
        </>
      )}
      {pagina === "Simular" && gestao && (
        <>
          <p>
            Laboratório isolado. Quantidade define dias, denários e materiais.
            Preço define o teto do mercado.
          </p>
          {custo}
          <select value={objetivo} onChange={(e) => modo(e.target.value)}>
            {vitorias.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {[
            "Recursos",
            "Temporada",
            "Objetivo",
            "Comércio",
            "Produção",
            "Conquista",
            "Invasão",
            "Ataque offline",
            "Tempestade",
            "Desmoronamento",
            "Cartas",
          ].map((op) => (
            <span key={op}>
              {botao(op, "simularReino", { op, objetivo, item, qtd, preco })}
            </span>
          ))}
          <p>{w.resultadoTeste || "Objetivo em andamento"}</p>
        </>
      )}
    </details>
  );
}
