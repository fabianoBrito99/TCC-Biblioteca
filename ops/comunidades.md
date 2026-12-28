# Comunidades da Biblioteca
Consulte também o [manual atualizado de Terra da Promessa](terra.md) para as seis abas, o treino e as temporadas.

## Acesso e primeiras partidas

Abra [Comunidades](https://app.helenaramazzotte.online/comunidade) e faça login. O endereço anterior com /v2 redireciona para a lista. A conta precisa estar aprovada na comunidade. O administrador e o auxiliar são gestores.

1. Crie um grupo público ou privado com nome e descrição. Use uma segunda conta em outro navegador. Nas privadas, solicite ingresso e aprove pelo gerenciamento de participantes. O convite por login envia uma notificação e preserva a aprovação obrigatória.
2. Abra a engrenagem do grupo e escolha **Temporadas**. Preencha **Nova temporada**. Comece hoje e termine daqui a nove dias para obter dez dias inclusivos. Para cinquenta dias, acrescente 49. Escolha o modo. Os campos de regras e vitória são texto informativo. Os parâmetros numéricos e o modo definem a lógica automática. Uma temporada ativa ou futura por grupo. As definições ficam fixas até o fim.
3. Em **Metas → Adicionar meta**, crie uma meta individual diária de dez páginas. Mantenha cinco ações por meta, teto diário de cinco e 50 XP. Na aba **Registrar**, registre quatro páginas e depois seis. O saldo passa a duas ações e depois cinco, mais 50 XP e um pacote de três cartas. O ciclo semanal começa na segunda-feira. O personalizado usa o intervalo inteiro. O calendário segue America/Sao_Paulo.
4. O objetivo original e seu jogo continuam disponíveis. Para liberar saldo da partida, registre na meta da temporada. Em metas coletivas quem cruza o marco recebe o crédito. Para testar duas pessoas no mesmo dia, use também metas individuais. Para ações estratégicas, cada pessoa precisa de crédito de leitura no dia.
5. Use **Jogos → Entrar na partida** e abra **Cartas e recompensas**. As cartas são consumidas no uso. Ative o alvo antes das cartas direcionadas. Em Confronto, transfira até cinco cartas para o deck. Há um golpe básico quando o deck acaba.
6. Em **Configurações → Aparência**, envie a capa e a imagem do grupo em JPEG, PNG ou WebP de até 3 MB cada. O mural aproveita os comentários do grupo e aceita respostas, reflexões, recomendações e curtidas. O bloqueio filtra o mural. A moderação pode ocultar mensagens. A amizade requer adição recíproca.

## Sala e controles

- Clique no cenário, use o mouse para mirar, WASD para andar, Shift para correr, espaço para saltar, Esc para soltar o cursor. Em telas de toque arraste a cena e use os botões de movimento. Gráficos leves reduzem resolução e sombras.
- Mire no tronco inicial, pressione E três vezes com o machado, depois E para recolher. Sansão precisa de dois golpes. Use **Serrar tronco**. A picareta aumenta o rendimento de pedra e minério. As receitas informam os materiais. Afiar consome uma pedra.
- Afaste-se da árvore, mire em um espaço livre e use **Oficina → Posicionar à frente**. A planta custa uma ação. Encaixe uma tábua por vez com F ou pelo botão. Uma casa exige quatro, um barco três. Mire na água próximo à margem para instalar o barco. Depois de finalizar, embarque e conduza com WASD. Volte à terra para desembarcar.
- Selecione outro jogador próximo para transferir recursos ou contribua com a mesma obra. O estoque recebe tábuas. Aproxime-se de um viajante aliado com alimento para trocar por madeira. Para enfrentar NPCs hostis, escolha o alvo e a arma. Defesa por torres, proteção offline e danos são calculados no servidor.
- Habilite desafios ao criar a temporada. Selecione um participante, envie desafio amistoso ou competitivo e use outra conta para aceitar, recusar ou propor amistoso. O aceite exige avançar mais 100 pontos percentuais de metas até o prazo de 24 horas contado do envio. No competitivo cada lado compromete um ponto. A recompensa e a expiração são processadas ao atualizar a sala. A leitura histórica permanece preservada.

## Seis modos

| Modo | Como testar e encerrar |
| --- | --- |
| Terra da Promessa | Recolha, ajude, construa, defenda e dispute setores. O primeiro a atingir cinco vezes a meta base em pontos vence. |
| Reconstrução Cooperativa | Transfira tábuas e termine casas em grupo. Casas sem integridade deixam de contar. |
| Ninguém Fica Para Trás | Cada 100% do integrante mais atrasado avança um marco. Apoie quem ficou para trás. A meta é chegar ao número de dias. |
| Confronto de Cartas | Selecione um jogador ou NPC, inicie o duelo e alterne ataques e curas. O objetivo é acumular vitórias. |
| Dedução Social | Reúna dois jogadores. Abasteça ou sabote conforme o papel privado. Convoque o conselho e vote. O resultado também pode ser decidido pelo saldo de missões. |
| Jornada pelo Deserto | O cenário original mostra a corrida pela leitura proporcional. A chegada exige 100% por dia da temporada, com pelo menos dois corredores ou sala configurada para um. |

A meta base automática é o maior valor entre 2 e a duração em semanas arredondada para cima. **Ajustar regras do jogo** permite substituí-la. Esse ajuste não altera os marcos de leitura ou a meta da Jornada.

## Treino administrativo

Crie uma temporada, abra **Configurações → Simulações → Partida de treino** e selecione qualquer modo. Receba materiais, simule leitura, alterne clima, avance dias, teste personagens, provoque ataques ou reinicie. A sala usa uma cópia em memória, um parceiro sintético e as regras da temporada, sem gravação de resultados, notificações ou inventário. Sair ou perder a conexão descarta o treino. Para comparar durações, use **Simular em memória** com duração e dia futuro. Ele executa até 100 passos de NPCs, um por dia. O treino não substitui testes com dois leitores.

## Implementação e controle

- A página principal, o detalhe, o painel, a sala, os estilos e a cena ficam em src/app/comunidade. O arquivo v2/page.tsx só redireciona. O mural e o canvas reaproveitam src/componentes/comunidade/comentarios.tsx e src/componentes/comunidadeObjetivo/ProgressoObjetivo.tsx.
- A API principal monta api/temporadas/router.js. O diretório inclui regras, catálogo, planos, mural, simulador, motor autoritativo, Socket.IO e testes. O controlador e as rotas de comunidade foram adaptados. A listagem com painel=1 usa a sessão e uma consulta com os vínculos.
- O proxy do Next envia o token existente. As rotas autenticadas são GET /api/temporadas/:id e POST em /temporada, /meta, /progresso, /social e /simular sob esse prefixo. O Socket.IO usa long polling em /api/sala através de /api/a6b7e9c4f/sala. Compressão do Engine.IO desligada para compatibilidade com a descompactação pelo proxy.
- Dependências em package.json, api/package.json e locks npm. Three.js 0.174, tipos e Socket.IO 4.8.1. Three.js carrega apenas no cliente. Colisões próprias. Uma instância da API serializa comandos por sala. O banco recebe snapshots JSON, sem dados binários de imagens da comunidade.
- bancoDeDados/temporadas.up.sql cria temporada e vinculo_social, amplia objetivo, progressoobjetivo, comunidade e comentarios e define as views meta_temporada e registro_temporada. Versão anterior experimental incorporada sem deixar tabelas cv2. Não havia dados dessas tabelas na base ativa. Foram preservados os dados e o canvas anteriores.
- Planos gratuito, premium e igreja preparados na coluna comunidade.plano. Relatórios agregados por unidade para gestores dos planos adicionais. Sem cobrança ou vantagem em combate.
- Versão anterior publicada só tinha a rota dinâmica para identificadores. O slug v2 inexistente gerava o erro. Agora a rota estática faz o redirecionamento e o gerador de novos slugs reserva o nome.
- Ajustes de validação incluíram o ciclo de chegada com dois participantes na Jornada de um dia, compressão do polling, views do banco de teste criadas após a migration e perfil gráfico leve. O monitor de CPU permaneceu ativo.

## Verificação e recuperação

O diretório local privado .backup-comunidade está ignorado no Git. Verifique o manifesto com `sha256sum -c SHA256SUMS` dentro desse diretório. O dump foi restaurado em MariaDB sem rede. Contagens conferidas antes e depois, com 14 usuários, três grupos, cinco vínculos, quatro objetivos e 19 registros. Nenhum progresso órfão. A reversão e a reaplicação foram verificadas na cópia.

Para voltar à versão pré-consolidação, preserve primeiro o estado atual. Troque o build pelo diretório anterior guardado em .backup-comunidade/anterior, recupere os fontes e manifests correspondentes de files.tgz e reinicie somente biblioteca-api e biblioteca-web no PM2. As colunas novas são compatíveis com os defaults anteriores. Não restaure o dump sobre gravações posteriores. Se precisar desativar as views, use temporadas.down.sql somente após retirar o código que as utiliza. A reversão arquiva a tabela de temporadas e conserva os vínculos e as colunas que contêm dados. Para reativar, renomeie temporada_arquivada de volta antes de reaplicar a migration. Em incidente de dados, restaure db.sql em base separada e reconcilie as diferenças.

## Testes reproduzíveis

- `node api/temporadas/mundo.test.js` testa modos, ferramentas, cartas, tempo, defesa e desafios. `node api/temporadas/test.js` inclui integração se TEMPORADAS_TEST_SOCKET apontar para um MariaDB descartável com root por socket, sensível a maiúsculas. A suíte cria e remove seu próprio schema. Testes com clientes independentes terminam as seis partidas com resultado persistido.
- Para ops/comunidades.e2e.cjs, use o mesmo socket temporário em /tmp, um schema recuperacao com a estrutura em minúsculas, Playwright resolvível por Node e CHROMIUM_PATH apontando para Chromium com WebGL. Inicie uma cópia do build em 127.0.0.1 porta 3467 com API_BASE_URL=http://127.0.0.1:4678. O teste serve a API de comunidades nessa última porta com conta fictícia e usa respostas locais para perfil e notificações da barra de navegação.
- Em homologação, o navegador validou criação, leitura parcial e total, WebGL, movimento, golpes, coleta, tábuas e abertura de cartas. O navegador no domínio publicado verificou o login de leitor, o redirecionamento e a lista. Conta descartável removida. Nginx e processos PM2 verificados.
- Microteste local de 100 ciclos com 20 personagens e 50 NPCs, incluindo serialização, mediu cerca de 11,7 ms por ciclo e 18,2 kB por estado individual. Essa medição não inclui rede, banco nem renderização. A escala máxima de produção não foi aferida.

## Pendências e próxima atividade

O piloto ainda requer testes prolongados, balanceamento e acompanhamento de memória, latência e volume de gravações. A percepção e navegação de NPCs são básicas. Faltam narrativa extensa, independentes, votação com quórum e prazos mais completos, progressão avançada de regiões, acabamento de arte e física, cerco avançado, perfis sociais completos, privacidade granular e gestão institucional. O jogo não oferece faturamento. Não foram validados todos os aparelhos, seis jornadas completas no navegador, perda abrupta do processo em produção ou alta concorrência. Próxima atividade recomendada é acompanhar uma temporada curta com dois leitores em aparelhos distintos e medir tráfego da sala antes de ampliar os grupos.

## Publicação de 27/12/2026

Build ativo dD4vfiOHpDLoNQNIFOACr. O primeiro build consolidado ficou em .backup-comunidade/piloto e o anterior à consolidação em .backup-comunidade/anterior. Foram reiniciados apenas os processos da biblioteca. A configuração Nginx permaneceu a mesma. O login e o transporte no domínio responderam com HTTP 200. A migration foi executada uma vez na origem. O teste isolado também cobriu treino, permissão negada para membros, avanço de dia e ausência de gravação competitiva. Com Chromium via SwiftShader ocorreram encerramentos externos por SIGKILL no ambiente de teste. A execução completa foi concluída limitando o processo de teste a meio núcleo. O build passou com avisos preexistentes de imagens em conta, livraria e livraria-section, além do aviso de lockfiles na pasta isolada.

## Interface e personagens

- A aba Feed reúne o mural e a atividade da temporada. Membros abre as amizades e os bloqueios. O Chat tem um canal geral e conversas privadas entre membros aceitos sem bloqueio. A API valida o vínculo em cada consulta e o socket avisa sobre atualizações. O canal privado mostra a leitura quando a outra pessoa abre a conversa.
- Metas mostra ciclos individuais e coletivos. Gestores criam e encerram metas. Depois do primeiro registro só o título pode mudar. O encerramento conserva os registros. Registrar permite escolher a meta ativa e consultar o progresso de hoje.
- Abra a aba **Avatar**. Selecione um modelo, gire, ajuste e salve. Em partida, **Alternar câmera** mostra o próprio avatar. A aparência usa geometria modular gerada pelo cliente com Three.js, independente do papel. O catálogo de roupas fica em cosmetico. Os componentes gráficos correspondentes ficam em avatar.ts.
- A evolução usa XP acumulado de temporadas em todas as comunidades do usuário. O parâmetro xpPorNivel fica em api/temporadas/avatar.js. Os requisitos por item ficam em cosmetico. O inventário permanente armario tem uma chave por pessoa e item. A visita ao guarda-roupa ou à tela de registro processa as concessões elegíveis.
- Para benefícios mensais, o serviço de assinaturas deverá registrar a elegibilidade individual em acesso_cosmetico por usuário e mês no formato AAAA-MM. O catálogo cosmetico_mensal identifica o item. O resgate ocorre durante o mês elegível. O plano de uma comunidade não concede benefícios pessoais. Não há cobrança.
- Aplique comunidade_interface.up.sql depois de temporadas.up.sql. A cópia de segurança desta atualização fica em .backup-comunidade/interface. Para voltar, restaure o build anterior e os fontes de site.tgz, reinicie os dois processos e mantenha os campos aditivos. A migração down arquiva as sete tabelas com prefixo arquivo_ e mantém encerrado_em. Para reativação, retire o prefixo antes de reaplicar a migração.
- Execute o teste de navegador também com LARGURAS=320,360,375,390,414,768,1280 para validar as seis abas com toque, manifest, service worker e sinal standalone emulado. A execução sem essa variável percorre os fluxos com WebGL.

### Verificação de 28/12/2026

- [x] Backup de fontes, build e banco verificado por SHA-256, restauração de ensaio, reversão e reaplicação da migração. Nova cópia pre-migracao.sql imediatamente antes da alteração. Permaneceram 14 usuários, três comunidades, cinco objetivos e 22 registros. Catálogo inicial com 28 entradas.
- [x] Testes do motor e da API com dois participantes, incluindo entrega de aviso por socket, bloqueio, níveis, concessão mensal sem duplicação, validação de propriedade, persistência de aparência e separação do papel.
- [x] Chromium com toque emulado e service worker. Barra fixa e largura do documento verificadas nas seis abas em 320, 360, 375, 390, 414, 768 e 1280 px. Em sessões interrompidas pelo ambiente, a suíte retoma a etapa com um navegador novo.
- [x] Publicação, chat geral e privado, edição de avatar com recarga, simulação, criação de metas pessoal e coletiva, registro parcial e integral, WebGL, movimento, oficina e cartas no ambiente isolado.
- [x] Publicação do build xRY-MEmfM7LVhnkh89FI2. Login, manifesto, service worker, salaKids, imagem padrão e abertura de conexão Socket.IO responderam com HTTP 200. Comunidades sem autenticação respondeu com redirecionamento. Nginx validado e processos da biblioteca online.
- [ ] Validação em PWA instalada em dispositivos físicos Android e iOS, incluindo teclado virtual e área segura. Validação integral das demais telas autenticadas da biblioteca.
