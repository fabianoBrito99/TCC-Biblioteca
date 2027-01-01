# Terra da Promessa • Publicação de 30/12/2026

A versão principal publicada tem o identificador `Vg__b0eKIhbr6VNhGMbOD`. A versão anterior era `jzshY5ypZXjozG9mVKE0A`. O acesso continua pela [comunidade](https://app.helenaramazzotte.online/comunidade).

## Travessia e exploração

O personagem passa da caminhada ao nado quando entra em água profunda. O corpo fica horizontal, o machado vai para as costas e as mãos ficam livres para as braçadas. A câmera em terceira pessoa acompanha a linha da água. Também foram ajustadas a orientação e a exibição de outros nadadores. Na água rasa, o personagem anda.

A travessia consome 2,65 pontos de energia por metro. A velocidade normal é de 1,95 m/s e cai para 0,95 m/s quando a energia acaba. O esgotamento permite continuar até a praia. Jonas e a carta de travessia têm benefícios de resistência. O limite de alto-mar continua fora do arquipélago. Derrota, desembarque voluntário e correção de uma posição inválida continuam podendo alterar a posição do personagem.

O mapa usa o relevo e os marcos do jogo. Ararate, Cedros, Sicar, Rocha, Vale, Farol, Dunas, Vale da Sombra da Morte e Ruínas têm, respectivamente, 14, 18, 16, 12, 20, 10, 12, 8 e 10 territórios. O mapa mostra o contorno das ilhas e permite marcar destinos. O jogador descobre os setores ao explorá-los. A névoa é um recurso visual. O servidor ainda envia parte das informações do mundo inteiro ao cliente.

[Ver nado no computador](resultados/reinos/nado.jpg) · [Ver mapa em paisagem](resultados/reinos/mapa.jpg) · [Ver ofertas no celular](resultados/reinos/comercio.jpg)

As imagens são capturas do jogo executado em Chromium local com dados descartáveis. A captura do nado é da aproximação à costa de Cedros.

## Regras e recursos

- A leitura gera experiência, progresso, pacotes e ações conforme a meta e os limites da temporada. Caminhar, nadar, colher, construir e negociar não consomem uma ação a cada interação. O administrador mantém tempo e ações livres. Os requisitos de materiais e o cansaço continuam valendo.
- Para um marco neutro, o padrão é gastar três troncos, duas pedras e uma ação. A captura leva 60 segundos e exige presença na área. Resistência ativa pausa a contagem. Afastamento, derrota ou desconexão do atacante interrompem a captura. A capacidade territorial cresce com progresso e missões.
- A invasão custa uma ação e abre uma janela de cinco minutos. O atacante precisa superar as defesas e concluir a captura. Pertences, depósitos e casas continuam com seus proprietários. A proteção offline vem ativada por padrão. O gestor pode configurar horários, prazo de proteção e limites de dano e perda de carga.
- Cada território pode ter coleta livre, para aliados, por taxa, por autorização, proibida ou voltada ao comércio. As licenças têm prazo e saldo. Os eventos de defesa e as transações aparecem no diário.
- Há feiras com estoque e caixa por ilha, preços sensíveis à escassez e ao clima, compra e venda em denários, troca presencial e anúncios com reserva. Cancelamento ou vencimento libera uma retirada no local do lote. O frete contratado admite até 200 kg e é interrompido por tempestades. As remessas ficam separadas do estoque disponível.
- A mochila começa com limite padrão de 40 kg. Há baú, armazém, carrinho, jangada, canoa, barco, pesqueiro e veleiro. As canoas prontas de teste são reservadas ao administrador. A oficina mostra insumos para fabricar e reforçar estruturas. A casa reforçada consome três cedros, dois granitos, duas argilas, um ferro e duas fibras.
- Há 15 profissões. O trabalhador pode receber uma base, função, depósito e pausa. A produção usa ciclos, energia, disponibilidade de recursos e espaço de carga. Guardas patrulham e atacam invasores. Os ciclos avançam com a sala em execução. Não há processamento contínuo com a sala vazia.
- O Vale da Sombra da Morte tem avisos de perigo, impacto na área sinalizada e recompensa individual no santuário. Foram ampliadas as cartas de exploração e os objetivos de expansão, dominação total, dominação pontuada, domínio econômico e sobrevivência. Nos objetivos que dependem do prazo, o histórico apura a partida encerrada no primeiro acesso após o último dia. Os demais modos continuam disponíveis.

## Como conferir

**Leitor.** Abra uma comunidade da qual seja membro aprovado, com temporada ativa. Registre leitura suficiente para liberar uma ação. Em Jogos, entre em Terra da Promessa. Caminhe da costa leste de Ararate para Cedros. Continue mesmo com energia zero. No computador, V alterna a câmera e M abre o mapa. No celular, toque no minimapa e em Maximizar. Marque Rocha para localizar ferro.

Na mochila, abra Territórios e comércio. Em Região, verifique o marco e a política. Em Feira, aproxime-se do feirante para comprar. Em Ofertas, publique um lote e use outra conta para comprá-lo. Confira a retirada em Carga. Em Oficina, consulte as receitas. No marco neutro, inicie a captura e aguarde dentro da área. Construa um armazém, guarde troncos e alimento e, em Vilarejo, recrute um carpinteiro. Confira o depósito após os ciclos. Saia e entre de novo para conferir a persistência.

**Gestor ou administrador.** Em gestão, abra Partida de treino e escolha Terra da Promessa. Use o painel de simulação para definir 50 dias, avançar o calendário, mudar tempo e recursos, simular produção, comércio, conquista, ataque offline e tempestade. O treino é isolado da classificação oficial. Para testar a disputa com dois leitores, use uma comunidade de teste e duas sessões distintas. Conteste o mesmo marco, saia do raio com um dos jogadores e confira a propriedade após a contagem.

## Código, banco e dependências

- Novos arquivos de código e testes em `api/temporadas/economia.js`, `api/temporadas/reinos.test.js`, `src/lib/estrategia.js` e `src/app/comunidade/Vilarejo.tsx`.
- Arquivos alterados em `api/temporadas/` — `catalogo.js`, `dominio.js`, `laboratorio.js`, `mundo.js`, `mundo.test.js`, `regras.js`, `router.js`, `tempo.js`, `terra.js` e `test.js`.
- Alterações em `src/lib/ilhas.json`, `src/lib/relevo.js`, `ops/comunidades.e2e.cjs` e nos arquivos `Mapa.tsx`, `Painel.tsx`, `Sala.tsx`, `avatar.ts`, `mundo.ts` e `painel.module.css` de `src/app/comunidade/`. Este relatório e três JPEGs estão em `ops/`.
- Sem alteração de esquema SQL ou dependência permanente. As regras e o estado usam o JSON de `temporada.config` e `temporada.partida`. Treinos usam a auditoria existente. As ações da sala usam sequência, fila, transação, bloqueio da linha e revisão. O estado antigo é ampliado quando a sala é carregada. Não foi executada uma migração em massa.
- Playwright, Chromium e Prettier foram usados apenas no ambiente temporário de validação.

## Validação

Foram aprovados 55 testes automatizados sem falha nem salto. Foram 25 de mundo, 13 de territórios e economia, dois de relevo, cinco de avatar e dez na suíte de API com MariaDB e Socket.IO. TypeScript, compilação Next.js, verificação dos arquivos alterados e validação do Nginx passaram. A compilação avisou sobre a raiz da cópia isolada e sobre imagens em outras telas.

| Cenário | Evidência e alcance |
|---|---|
| 1. Expansão | Dois marcos, construção em etapas e leitura do estado salvo. |
| 2. Dependência | Compra de ferro em Rocha, processamento, compra de cedro e conclusão de veleiro. O teste posiciona o jogador nas feiras. |
| 3 e 4. Comércio | Reserva, troca, entrega, retirada parcial e dois compradores reais via Socket.IO disputando uma unidade. Apenas um pagamento ao vendedor. |
| 5. Navegação | Construção, carga, passageiro, âncora, travessia e reconexão em testes complementares. |
| 6 a 8. NPCs, invasão e defesa | Carpinteiro, depósito, guarda, captura contestada, transferência e bloqueio de agressão após o defensor desconectar. Algumas defesas foram preparadas diretamente nos testes. |
| 9. Vale | Aviso, desvio, dano único e segunda tentativa de recompensa recusada. |
| 10. Persistência | Reconexão por socket e leitura em memória da partida ativa de sete ilhas, preservando coordenadas, obras, proprietários centrais e quantidades anteriores. |
| 11. Navegador | Desktop com WebGL, postura horizontal, ferramenta guardada e desembarque salvo com energia zero. Emulação de toque em 840 × 390 com oferta, cancelamento, retirada e mapa ampliado. O servidor percorreu os 12 canais vizinhos nos dois sentidos com energia zero. |
| 12. Administração | Simulação até o dia 50, recursos, produção, disputa, clima e restrição ao leitor. |
| 13. Leitura | Repetição simultânea da mesma chave, metas, XP e ações sem crédito duplicado. Jornada pelo Deserto foi exercitada em sua própria temporada. |
| 14. Disputa simultânea | Dois clientes iniciaram a tomada no mesmo marco. Uma disputa ficou pausada e um único registro de conquista foi persistido após a saída de um rival. |

O navegador registrou uma URL inválida e cancelamentos de navegação antes de abrir o WebGL. As duas execuções chegaram ao fim com o contexto gráfico ativo. Em produção, os dois arquivos JavaScript conferidos por HTTPS foram idênticos à candidata. Login, manifesto, service worker, abertura da sala e catálogo local com origem permitida retornaram HTTP 200. A comunidade sem sessão respondeu 307. API e web ficaram online no PM2.

## Limitações e recuperação

A conferência autenticada ocorreu em ambiente isolado. Não houve partida real entre duas pessoas em produção, teste em telefone físico, validação completa de PWA instalada, carga com centenas de jogadores ou ensaio de restauração total. O fluxo de toque não cobriu toda a sequência de coleta, construção, compra e reconexão num único aparelho. A leitura alimenta a temporada correspondente, sem espelhamento entre temporadas distintas. Frete segue uma rota direta simulada, sem contratação de um jogador como transportador. NPCs usam rotinas simples, sem navegação avançada por obstáculos. As animações e o terreno continuam estilizados. A regra de alto-mar restringe a saída para longe das ilhas. A sala foi validada com uma instância da API.

A cópia privada está em `.backup-comunidade/reinos/`. Ela inclui o código anterior, a compilação anterior em `anterior/`, dois dumps, registros dos testes e o arquivo `verificar`. O diretório fica fora da área pública.

1. Antes de reverter, interrompa novas jogadas e salve uma cópia atual do banco e do código. Na raiz do projeto, confira `sha256sum -c .backup-comunidade/reinos/verificar`.
2. Restaure em ambiente isolado os arquivos alterados das cópias `temporadas/`, `comunidade/`, `lib/` e `comunidades.e2e.cjs`. Separe os quatro novos arquivos de código desta entrega. Valide a compilação anterior com o banco copiado.
3. A versão anterior trabalhava com sete ilhas. Se já houver partidas ampliadas, preserve o estado novo e reconcilie os registros afetados antes de voltar ao código antigo. Não sobrescreva o banco ativo com um dump antigo. Para recuperação pontual, importe `pre-publicacao.sql` em banco separado e identifique a partida a recuperar.
4. Com a compatibilidade validada, guarde a compilação atual, recoloque `anterior/` como `.next`, restaure os fontes conferidos e reinicie apenas `biblioteca-api` e `biblioteca-web` no PM2. Verifique login, sala, comunidade, catálogo e reconexão antes de reabrir.
