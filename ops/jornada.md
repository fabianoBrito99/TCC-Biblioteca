# Não Deixe Ninguém Para Trás

## Como começar

Em uma comunidade com temporada ativa ou agendada, abra **Configurações → Simulações** e escolha **Não Deixe Ninguém Para Trás** na partida de treino. No jogo, abra **Simular**. Para testar o transporte, escolha **Bosque**, corte a madeira três vezes e use **Levar tora**. Para alterar o tamanho do grupo e a duração, selecione **Reiniciar**. Escolha **Ponte pronta** e depois **Ver arquipélago** em WebGL 2. O mapa dos jogadores continua limitado às áreas descobertas. O treino é privado, registra as operações administrativas e não distribui títulos reais.

Para uma partida oficial, crie uma nova temporada cooperativa com as datas, o número de vagas obrigatórias, a unidade de leitura ou estudo, a quantidade por ciclo e o título do grupo. A contagem de dias inclui as duas datas. A comunidade pode ter uma temporada ativa ou agendada de cada vez. A partida usa as vagas pela ordem de entrada. As temporadas preexistentes conservam o motor original.

Use **Registrar** uma vez para a atividade e entre por **Jogos → Entrar na partida**. A mochila detalha o saldo. Antes de ler no período, há até cinco minutos de exploração por dia. O registro no ciclo libera o limite diário configurado. O tempo é contado no servidor enquanto a sala está conectada. Para interromper a contagem, saia da sala.

## Da floresta ao monte

1. Use WASD ou o controle virtual. Arraste para olhar em volta. A bússola mostra a orientação, X (leste) e N (norte). Procure duas bandeiras ao norte. Use **Equipe → Compartilhar coordenadas** para informar sua posição atual ao grupo. Corra com Shift. Use E, F, espaço ou o botão contextual. Se ele indicar uma ferramenta, a primeira ação a equipa.
2. Comece com foice e facão. Abra uma trilha para liberar o kit. A mata cortada deixa lenha e pode render fruta. Outra pessoa pode concluir o serviço. O mapa mantém as áreas exploradas e as sinalizações descobertas.
3. Confirme a chegada entre as bandeiras. A madeira fica a sudeste do marco, perto de uma árvore com toras ao lado. Abra uma trilha até a bancada a oeste antes de transportar. Três golpes de machado fazem uma tora cair no chão e descontam um crédito. Corte mais para formar uma pilha, ou leve uma tora por vez nas costas. Ao carregar, o avatar anda devagar e guarda a ferramenta. Largue a tora perto da bancada, serre e recolha a tábua. Largue a tábua entre as bandeiras e instale com o martelo. Um companheiro pode continuar qualquer uma dessas etapas. Não há outro desconto pela mesma peça.
4. Abra **Acampamento** para ver a oficina, montar abrigo, baú e fogueira com lenha ou compartilhar materiais. Encha o estoque de água na margem, pesque com a vara e cozinhe na fogueira. Na mochila, coma, beba e descanse. Jogadores offline não perdem saúde.
5. Em **Equipe**, sinalize pedidos de ajuda, acompanhe chegadas ou ofereça materiais e ferramentas de perto. É possível voltar pelas pontes já liberadas. Uma pessoa não pode fazer a leitura de outra.
6. O servidor libera a travessia quando todas as rotas da etapa estiverem construídas e todos os integrantes tiverem confirmado presença no marco. A chegada fica registrada mesmo após desconexão. A equipe pode jogar em horários diferentes. Não há barco, atalho a nado, combate ou vitória individual.
7. No Monte da Promessa, cada participante deve confirmar a chegada com a meta total cumprida, ao menos um crédito de leitura obtido e participação na obra, trilha, partilha ou auxílio. A última confirmação libera os títulos coletivos e individuais. Veja os detalhes por nome na cerimônia e reveja o resultado em **Temporadas anteriores**.

## Regras e persistência

- A dificuldade usa aproximadamente 64%, 79% ou 90% das contribuições teóricas. Por exemplo, cinco leitores em 30 dias com meta diária têm capacidade para 150 créditos. Em dificuldade normal, a obra exige 118 instalações divididas entre quatro pontes. Cada temporada tem de uma a cinco etapas de construção, seguidas do monte. As novas partidas usam uma rota comum, com uma única ponte por etapa e ilhas de 98 unidades de diâmetro nominal em vez de 44. Partidas salvas preservam a geometria e as rotas originais. A madeira estrutural anteriormente guardada vai para o chão perto de seu dono ou do baú.
- O banco conserva metas antecipadas até a capacidade configurada e guarda a fração incompleta. Leitura adicional pode cobrir ciclos perdidos dentro da janela e dos limites definidos na criação. Para evitar desperdício, confira o banco antes de antecipar grandes volumes. Leituras acima do teto não acumulam créditos indefinidamente. A meta automática comporta o maior valor entre a meta total e a soma das metas dos ciclos. Metas adicionais da mesma unidade também podem receber registros.
- Uma saída definitiva exige administrador participante, confirmação e justificativa em **Equipe**. A decisão fica registrada na partida. A mochila de quem sai é depositada no acampamento e o mutirão ajusta o rendimento das próximas peças sem apagar obras. Há um mínimo de duas vagas. Atraso não gera exclusão automática.
- Não há migração de esquema. A configuração fica em `temporada.config.jornada`, a simulação oficial, os saldos, a cerimônia e os títulos em `temporada.partida`. A meta usa `objetivo` e as leituras originais usam `registro_temporada`. As projeções de uma mesma leitura não geram saldo extra. O treino usa `auditoria_treino` e a partida de teste expira com a conexão.
- O servidor usa bloqueio por temporada, revisão de partida e sequência de ações. Posições e tempo são gravados periodicamente e ao sair normalmente. Uma queda abrupta pode perder os últimos segundos de deslocamento desde a última gravação.

## Escopo visual e compatibilidade

A cena é 3D procedural, com texturas locais, vegetação em planos, câmera em terceira pessoa e as malhas personalizadas do editor para os companheiros. O arquipélago do treino é uma miniatura em relevo. O clima reduz visibilidade e velocidade. O terreno tem passagens rochosas e obstáculos removíveis. Não há simulação geológica de desmoronamento, sistema subterrâneo extenso nem destruição de pontes. As animações de trabalho reaproveitam gestos. Em grupos grandes, o jogo limita quantos vizinhos renderiza por vez e a cerimônia apresenta os personagens em grupos de até dez.

Em **Ajustes** do jogo, ajuste a qualidade. Em caso de perda do contexto, a cena pode recorrer ao renderizador econômico em 3D. Sem WebGL, a interface mantém a consulta ao progresso. A sala exige conexão de rede. A simulação por toque em Chromium não valida desempenho ou instalação no Safari de um iPhone físico.

## Validação da versão anterior em 1º de janeiro de 2027

Publicada a compilação `QZii-9_Qzbbgra0ZxGzCh` após 91 testes automatizados com zero falhas e zero ignorados. Foram 9 de jornada, 10 de API com banco temporário, 14 de avatares, 28 de mundo, 27 de reinos e 3 de relevo. A simulação de jogo percorreu jornadas de 10, 30 e 50 dias com dez participantes em duas rotas, alimentação de registros diários simulados e execução das ações desde os pontos iniciais até o santuário. A prova de 500 vagas verificou apenas a distribuição no mapa. Não foi um teste de carga.

No Chromium com renderização por software, passaram a entrada com corte persistido em WebGL 2, o treino com vista aérea, as duas fases da ponte e a cerimônia isolada, além do modo econômico forçado sem WebGL 2 com toque em paisagem e retrato, manifesto e service worker ativos. As primeiras tentativas perderam o contexto gráfico. A revisão final reduziu a carga e foi testada com afinidade de um núcleo no ambiente virtual. Tipos e lint passaram. Permaneceram avisos de compatibilidade CSS para alinhamento, imagens em outras páginas e requisições canceladas ou com URL inválida na navegação de teste antes da cena.

Após a publicação, os processos da API e do site ficaram online. Login, manifesto e abertura do transporte de sala responderam HTTP 200. Os dois pacotes públicos da interface conferiram byte a byte com a compilação testada. As contas, os registros e as temporadas usados nos cenários eram descartáveis e isolados.
