# Terra da Promessa · mochila e defesa da bandeira

## Para quem joga

1. Entre em Terra da Promessa com as ações de leitura disponíveis. Aproxime-se de uma bandeira livre, inicie a conquista e permaneça no local até o fim da contagem. No padrão, reserve três troncos e duas pedras. Os parâmetros da temporada podem variar.
2. Abra o catálogo pela tecla C ou pelo botão na barra. Escolha a casa, confirme a planta e encaixe as tábuas com F ou pelo botão. O centro e os cantos devem ficar no terreno que você controla. Se perder o terreno, a obra para. Embarcações, píer e ponte continuam disponíveis para a travessia antes da conquista.
3. A mochila mostra a carga em kg. Começa com 40 kg na configuração padrão e a melhoria acrescenta 30 kg. Na própria bandeira, abra a mochila, selecione o item e a quantidade e use Guardar ou Retirar. Cada bandeira tem 120 kg de depósito pessoal. Retire antes de vender. A disputa bloqueia as transferências. Se perder a posse, só recupera o acesso ao retomar o terreno. O rival não recebe o estoque.
4. Leve comida e água. Aos 75% de fome ou sede aparecem atalhos. A partir de 95% em qualquer uma delas, perde-se um ponto de vida a cada 20 segundos, mesmo com escudo. Ao morrer, o personagem volta ao acampamento com oito de vida. Nas travessias, aproxime-se do casco e use B ou o botão de embarque. Para desembarcar, aproxime-se de uma praia e use o mesmo controle.
5. Abra **Mochila → Cartas de território** e marque um baú. Use E ou toque na ação próxima. Os baús duram uma coleta por vez para toda a sala e voltam em oito minutos. Cada um traz uma vara ou machado de reserva e uma carta. Equipe o machado depois que o atual quebrar para consumir a reserva.
6. Na própria bandeira, **Reforçar** instala uma carta de Reforço. O muro é opcional. O dono controla o portão. Para tomar a bandeira rival, inicie a invasão, passe pelo portão aberto ou ataque a defesa com o machado equipado e Q ou o botão da tela. Chegue a até 1,65 m da bandeira se houver defesas com uma brecha. Neutralize guardas, torres e fortalezas. Um marco reforçado exige uma carta de Batalha, consumida com os recursos ao vencer. Sem reforço bastam os recursos e as condições da temporada. Permanecem os períodos de proteção, a janela de ataque e as regras de ausência do defensor.

## Para testar como administrador

Use o treino privado, que descarta as mudanças ao sair. O tempo e as ações continuam livres. Em **Receber insumos**, confira o limite de peso e as duas cartas. Em **Controle de tempo e cenário**, ajuste fome para 95 e use **Aplicar no treino**. Confira a perda de vida e o efeito de comer. Para testar a disputa completa, use dois participantes em sala de teste durante o horário de invasão e depois da proteção inicial.

## Manutenção

- Em `src/app/comunidade/`, o novo `Provisoes.tsx` reúne o depósito e os baús. A interface também usa `Barra.tsx`, `Sala.tsx`, `Expedicao.tsx` e `painel.module.css`. A mochila, as mãos, ferramentas e remos usam `mundo.ts` e `avatar.ts`.
- Em `src/lib/`, a física, os materiais e a validação das plantas usam `fisica.js`, `estrategia.js` e `oficina.js`. A autoridade da partida continua em `api/temporadas/{mundo,dominio,terra,laboratorio}.js`. Os novos dados ficam no JSON existente em `temporada.partida`. Sem alteração de esquema ou dependências de execução.
- Testes em `api/temporadas/{mundo.test,reinos.test,test}.js` e `ops/{avatar.test,comunidades.e2e}.cjs`. O Chromium usa WebGL por software, com toque e tela deitada simulados. A taxa de quadros do servidor não representa a de um iPhone.

## Recuperação

Preserve a partida atual e os artefatos ativos antes de uma reversão. Confira `sha256sum -c .backup-comunidade/vigilia/verificar`. Em ambiente isolado, recupere os arquivos listados de `comunidade`, `lib`, `temporadas` e os dois testes de `ops` a partir dessa cópia. Separe o arquivo novo `Provisoes.tsx`. Valide o estado das partidas e os depósitos privados com o código anterior. Faça a troca da compilação pelo diretório `anterior` junto com os fontes correspondentes. Reinicie biblioteca-api e biblioteca-web e confira login, sala e reconexão. A cópia SQL é para recuperação controlada. Restaurá-la integralmente descartaria o progresso após a publicação.

## Verificação de 31/12/2026

Versão publicada `cfN83aKbcZ6Ws-HmLbJiR`. Passaram 82 testes automatizados, sendo 28 de mundo, 27 de reinos, 3 de relevo, 14 de modelos e 10 de API. Em 30 salas recém-criadas, as nove ilhas receberam três baús cada, com as duas cartas e as duas ferramentas por ilha. A recarga da partida manteve o horário de reposição.

Os quatro cenários de Chromium passaram. A primeira execução por toque revelou que uma tenda próxima ocultava as ações do marco. Após a correção, o teste aplicou o reforço e guardou e retirou material com a tenda ao lado. Também passaram o teste de abertura de baú e construção, o de atalhos em 3D econômico e o de embarque e desembarque com conferência dos dois remos. A medição verifica a posição dos cabos no embarque. Não houve inspeção visual em iPhone físico.

A checagem de tipos e o lint dos arquivos alterados passaram. A compilação registrou avisos de imagens em outras páginas. O navegador registrou uma URL inválida e requisições canceladas durante a navegação anterior à entrada na cena. Os processos da web e da API ficaram online. Login, manifesto e conexão inicial da sala responderam HTTP 200. Os três arquivos públicos de código do jogo conferiram byte a byte com a compilação testada.
