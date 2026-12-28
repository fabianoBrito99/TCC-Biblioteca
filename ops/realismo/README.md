# Terra da Promessa · revisão gráfica

## Como conferir

Em Jogos, abra uma partida de exploração. Entre em Tela cheia. O controle usa a API nativa quando aceita pelo navegador e mantém uma camada CSS de altura dinâmica quando a chamada é recusada. Use WASD, Shift, espaço e E ou joystick, arraste na cena e botões na tela. Saia da tela cheia para acessar as oficinas e os painéis completos de navegação. Câmera alterna entre primeira e terceira pessoa.

Pressione M ou toque no minimapa. O mapa é calculado a partir de src/lib/relevo.js, usado também na API e no terreno. O triângulo acompanha a direção. Um toque marca o destino. Arraste para mover e use pinça ou os controles de zoom. Centralizar volta ao jogador. A névoa cobre ilhas ainda não visitadas nesta sessão. O mapa não desenha jogadores nem NPCs. Fechar mapa retoma a renderização na mesma sala. O tempo da partida continua correndo.

## Tecnologia e validação

React 18.3.1, Three.js 0.174.0 sem React Three Fiber. Sala carrega o motor no cliente. O módulo gpu.ts tenta criar WebGL 2 no canvas efetivamente usado, verifica perda de contexto e captura a causa retornada pelo navegador quando disponível. A sala não cria outro renderer para sondagem. O editor usa a malha 3D com projeção em CPU se a GPU falhar. O mundo exige WebGL 2. Ver [renderer](https://threejs.org/docs/pages/WebGLRenderer.html), [contexto](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/getContext) e [tela cheia](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen).

Perfis Baixo, Médio e Alto ajustam densidade, resolução e distância. Automático mede intervalos de três segundos, reduz abaixo de 24 FPS e eleva acima de 49. A resolução das texturas é escolhida ao entrar para evitar manter duas cópias na GPU. As folhas usam instâncias e recorte de alfa. A vegetação rasteira é criada e removida por ilha. A superfície da água usa o leito amostrado, reflexão do céu, ondas e espuma. [Origem dos materiais](../terra-assets.md).

Em MariaDB temporário, 10 testes de integração passaram. Os testes de mundo e de relevo verificam 13 cenários combinados. Para repetir, execute node --test api/temporadas/mundo.test.js api/temporadas/relevo.test.js. O script ops/comunidades.e2e.cjs usa a configuração descrita em [Comunidades](../comunidades.md). VISTA=rio posiciona o jogador e cria uma casa e uma canoa no servidor de teste. VISTA=desembarque com TOQUE=1 usa viewport de 390 × 840. Use diretório de capturas vazio em /tmp/terra/shots para cada rodada. Os arquivos intermediários permitem retomar capturas se o navegador encerrar.

## Limites conhecidos

Sem teste em iPhone ou Android físico. Os valores de SwiftShader em servidor compartilhado não estimam FPS de celular. Não há equivalência comprovada às referências. Persistem a malha HM08 com rig simplificado, roupas em grande parte sobre a malha, fauna formada por partes, gestos limitados e ferramentas incompletas. Sem cavernas transitáveis, reflexos de objetos em tempo real, rotas automáticas ou salvamento da exploração entre sessões. As formas das ilhas variam nas margens, mas os maciços seguem uma distribuição semelhante. Não há streaming integral de malhas. As regras de água mudaram e uma construção antiga perto da margem pode exigir revisão. Não houve migração de coordenadas.

### Evidências do editor

A validação local usou Playwright, Chromium com SwiftShader e dados fictícios. No [editor](editor.png), o teste escolheu Cachos, forçou perda do contexto via WEBGL_lose_context, esperou o evento de restauração e selecionou [Degradê médio](recuperado.png). Houve reinicializações do Chromium e tentativas interrompidas antes da execução bem-sucedida. Os logs também registraram ERR_INVALID_URL e cancelamentos de pedidos de navegação, sem atribuição confirmada a um recurso específico. Não houve teste de instalação em celular real.

[Resultados de integração](integracao.txt) e [regras e relevo](regras.txt). O ambiente de teste usa um banco descartável sem rede. Uma das rodadas foi encerrada quando o processo de banco temporário terminou. A suíte foi repetida em novo processo. Nos ensaios, o navegador rodou com cota de CPU em máquina compartilhada e sem GPU física. Não há certificação de desempenho a 30 FPS.

### Recuperação

Backup privado em .backup-comunidade/realismo. site.tgz guarda o código e build anteriores, texturas e scripts. db.sql foi restaurado em banco isolado. Ambos têm SHA256SUMS. Não há alteração de esquema nesta revisão. Em caso de regressão, extraia o backup em diretório separado, confira os hashes e recupere em conjunto os fontes do terreno, API, miniaturas e .next anterior. Reinicie biblioteca-api e biblioteca-web com PM2 e verifique login, sessão, Socket.IO e os arquivos estáticos. Mantenha o banco atual para preservar novas atividades.

### Validação gráfica do mundo

Build 6h_IY5LEA5nlShM4x5D7W. Em modo vertical com toque emulado, o teste abriu [tela cheia](ilha.png), usou M, [maximizou o mapa](ilha-mapa.png), fechou, alternou para [terceira pessoa](ilha-avatar.png) e saiu da tela cheia sem sair da sala. A primeira amostra do contador incluiu a inicialização e marcou 2,1 FPS. Essa medição curta por software ficou abaixo da meta e não representa desempenho estável em GPU. As linhas tracejadas são travessias indicativas entre costas e não calculam colisões ou rotas automáticas. O editor foi testado no build imediatamente anterior à correção de flutuação dos barcos e das linhas de travessia, sem mudança no módulo de avatar.

Na [cena horizontal](rioFinal.png), em 840 × 390, a canoa foi posicionada na água e a casa na margem pela rotina de teste. A captura mostra o casco aberto, a faixa de espuma e a casa à esquerda. A primeira janela do contador indicou 0,9 FPS com renderização por software. Esse teste não navegou com passageiros. A travessia em dupla foi validada na API. Na partida vertical, o joystick levou o personagem de Z igual a 4 para 1,614 e a coleta entregou três troncos.

Após a interrupção da sessão do Chromium, o teste retomou os dados salvos, confirmou serragem e cartas e terminou com código 0. A versão foi ativada via PM2. API e web online. Nginx aprovado. Login, Socket.IO, texturas, miniaturas, manifesto, service worker e salaKids retornaram HTTP 200. A rota de comunidade sem sessão retornou 307. A inspeção de coordenadas da partida persistida não encontrou obras conflitantes ou jogadores em água sem barco.
