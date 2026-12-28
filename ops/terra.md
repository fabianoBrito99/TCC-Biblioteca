# Terra da Promessa · acompanhamento
Veja a [revisão gráfica e as novas capturas](realismo/README.md).
- [x] 1. AUTONOMIA DE EXECUÇÃO
- [x] 2. ARQUITETURA EXISTENTE
- [ ] 3. REFERÊNCIAS VISUAIS E RECURSOS 3D
- [x] 4. IDENTIDADE VISUAL DO APLICATIVO
- [ ] 5. CONCEITO COMPLETO DO MUNDO
- [ ] 6. MAPA PRINCIPAL — ARQUIPÉLAGO TERRA DA PROMESSA
- [ ] 7. GERAÇÃO E PERSISTÊNCIA DO MAPA
- [ ] 8. INÍCIO DA PARTIDA — A ARCA
- [ ] 9. LIBERDADE ESTRATÉGICA
- [ ] 10. MOVIMENTAÇÃO EM PRIMEIRA PESSOA
- [ ] 11. SOBREVIVÊNCIA
- [ ] 12. ANIMAIS E ECOSSISTEMA
- [ ] 13. SISTEMA COMPLETO DE PESCA
- [x] 14. COLETA MANUAL DE RECURSOS
- [ ] 15. INVENTÁRIO E FABRICAÇÃO
- [ ] 16. CONSTRUÇÃO MANUAL DE ESTRUTURAS
- [x] 17. FUNDAÇÃO SOBRE A ROCHA E SOBRE A AREIA
- [ ] 18. EMBARCAÇÕES E NAVEGAÇÃO
- [ ] 19. AGRICULTURA E DOMESTICAÇÃO
- [ ] 20. CLIMA, ÁGUA E CICLO DO MUNDO
- [ ] 21. PERSONAGENS HUMANOS DE QUALIDADE
- [x] 22. ABA AVATAR E EDITOR VISUAL
- [ ] 23. CATÁLOGO INICIAL DE CABELOS
- [ ] 24. BARBAS E ROSTOS
- [ ] 25. CATÁLOGO INICIAL DE ROUPAS E SKINS
- [ ] 26. NPCs E PERSONAGENS ESTRATÉGICOS
- [ ] 27. COMBATE, DEFESA E TERRITÓRIOS
- [ ] 28. CARTAS, MISSÕES E INFILTRADOS
- [x] 29. INTEGRAR OS SEIS MODOS DE JOGO
- [ ] 30. SISTEMA ÚNICO DE REGISTRO DE LEITURA E ESTUDO
- [ ] 31. TEMPO DE JOGO E ACESSO AO MUNDO
- [ ] 32. PAINEL ADMINISTRATIVO DE TESTES
- [ ] 33. MULTIPLAYER FUNCIONAL
- [ ] 34. CORRIGIR WEBGL E COMPATIBILIDADE MOBILE
- [ ] 35. OTIMIZAÇÃO GRÁFICA
- [ ] 36. REDE SOCIAL, METAS E CHAT
- [ ] 37. TEMPORADAS PERSONALIZÁVEIS
- [x] 38. BANCO DE DADOS E ARMAZENAMENTO
- [ ] 39. CRITÉRIOS OBRIGATÓRIOS DE ACEITAÇÃO
- [ ] 40. EXECUÇÃO CONTÍNUA E CONTROLE DE PROGRESSO
- [ ] 41. PUBLICAÇÃO E RELATÓRIO FINAL

## Diário
Backup em .backup-comunidade/terra com hashes e restauração local. Migração terra.up.sql testada na cópia, 62 itens. A tabela contribuicao_leitura projeta uma leitura em metas compatíveis sem replicar o histórico. Só a meta escolhida gera prêmio. Mundo persistido na partida JSON. Regras de sobrevivência, frota e distribuição com semente em terra.js. Validação integrada detalhada abaixo.

## Relatório de 28 de dezembro de 2026

Os itens abertos incluem recursos parciais e cenários sem validação completa. A marcação registra o atendimento do bloco inteiro. Veja o [manifesto de recursos e licenças](terra-assets.md) e as [capturas de testes locais](terra-capturas/).

### Roteiro para participantes

1. Acesse [Comunidades](https://app.helenaramazzotte.online/comunidade), autentique-se e crie um grupo ou entre em um grupo que aceite sua conta. Use Feed e Chat para combinar uma sessão.
2. Abra Avatar, selecione o corpo e personalize rosto, cabelo, roupas e acessórios pelas miniaturas. Gire e aproxime a prévia, salve e recarregue. A malha humana e as miniaturas são locais. A prévia tem alternativa em CPU. A partida 3D exige WebGL 2.
3. Em Metas, confira a unidade, o prazo e o ciclo. Em Registrar, selecione a meta e informe apenas o avanço novo. Experimente 4 e depois 6 páginas numa meta de 10. Uma segunda meta compatível de 15 deve mostrar 10. A recompensa é da meta selecionada. Unidades diferentes não se convertem automaticamente.
4. Em Jogos, entre na partida ou use Treino livre durante uma temporada ativa. Explorar consome tempo. Leitura libera ações estratégicas. Confira a cota no topo da sala. O treino não transfere recursos à classificação oficial.
5. Na arca, clique na cena, mire com o mouse e use WASD ou arraste o joystick e a área de visão no celular. Alterne a câmera para conferir a aparência. Se houver lentidão, escolha Gráficos leves. Mire o tronco próximo, equipe o machado e use E ou Coletar repetidamente até recolher a madeira. Use Serrar tronco e confira as tábuas. O rendimento depende da configuração e do herói.
6. Em Oficina, escolha a construção, ajuste a orientação e confirme as peças com os materiais exigidos. Use F para construir. Confira a fundação e repare danos depois de tempestades. Guarde ou compartilhe o excedente. Na margem, fabrique equipamento de pesca, lance e aguarde a indicação para fisgar. Prepare alimentos, hidrate-se, cultive e descanse.
7. Para testar em dupla, use duas contas aceitas na mesma temporada. Construa um barco de vários lugares à margem, embarque com os dois jogadores, guarde carga e navegue para leste de Ararate até Cedros. Ancore, desembarque, reconecte e confira o inventário e a posição de ambos. Abra pacotes em Cartas e recompensas e confira custos e alvos antes de usar cartas.

### Manual de gestão

Use Gestão com conta de gestor. Configure início, término, modo, distribuição das fases, personagens, regras de vitória, NPCs, dificuldade e limites de ações e tempo. Crie uma meta no período da temporada. Teste grupos independentes para comparar os seis modos sem substituir uma disputa. Terra da Promessa usa exploração e construção, Reconstrução Cooperativa usa entregas coletivas e Ninguém Fica Para Trás exige acompanhar o grupo. Confronto de Cartas usa duelos, Dedução Social usa votação e Jornada pelo Deserto usa corrida. Os três últimos têm interfaces próprias.

Em Simulações, use a cópia de treino. Avance 1, 3, 7 ou 15 dias ou escolha um dia de destino. Confira mudanças de fase, experimente clima, água, fome, recursos, teletransporte e cartas. Compare o saldo oficial antes e depois. A auditoria de treino guarda operação, usuário, temporada e horário. Evite usar a temporada oficial para ensaios.

### Evidências e limites

- 11 testes de regras em `node api/temporadas/mundo.test.js` e 10 testes integrados em `TEMPORADAS_TEST_SOCKET=/caminho/do/socket node api/temporadas/test.js`. Use MariaDB descartável. Incluem os seis modos, navegação com passageiro e reconexão, pesca, plantio, reparo, combate, permissões e recompensas. A API de teste usa usuários fictícios.
- Sete ilhas, recursos distribuídos por semente, animais e frota são persistidos no JSON da temporada. O servidor valida ações. Os clientes recebem estados completos, sem transmissão incremental por região. Não houve ensaio de 500 jogadores nem validação em aparelhos físicos.
- O relevo é simples. A maré muda o nível visual sem abrir rotas reais. Animais estilizados, gestos, rig humano, roupas e navegação de NPCs têm simplificações. A captura vai para estoque genérico de peixe. A construção naval agrupa etapas. Bots distinguíveis no protocolo limitam o sigilo em dedução. Faltam revisão de todas as combinações de roupa e animações naturais de ações.
- A análise das capturas identificou água atravessando o terreno. Reduzimos a amplitude e limitamos a altura da superfície. O teste de serragem passou a verificar a presença de troncos e a produção de tábuas, pois o rendimento varia. Próxima validação manual em aparelhos físicos com duas contas, começando por travessia, perda de conexão e retorno à temporada.

### Recuperação

O diretório privado `.backup-comunidade/terra` contém site.tgz e db.sql. Verifique SHA256SUMS antes de restaurar. Extraia primeiro em diretório isolado e valide em banco separado. A migração aditiva bancoDeDados/terra.up.sql foi exercitada em cópia restaurada, inclusive arquivamento e reativação. Em regressão, interrompa gravações, preserve dados novos e restaure em conjunto a API anterior, fontes correspondentes e build anterior pelo PM2. Mantenha as tabelas aditivas para preservar progresso. Apenas se precisar desativá-las, verifique se os nomes de arquivo estão livres e use terra.down.sql após reverter o código. Para reativar, renomeie arquivo_contribuicao_leitura e arquivo_auditoria_treino aos nomes originais antes de reaplicar a migração. Nunca sobrescreva produção com o dump antigo sem conciliar registros posteriores.

### Validação gráfica e de integração

O build mP6OipHI3wrBRJqSuMGlQ passou pela compilação Next.js 15.5.2, lint com avisos e checagem de tipos. O teste local usa Playwright e Chromium com SwiftShader, servidor Next em 3467, API em 4678 e MariaDB sem rede. Perfil e notificações usam respostas fictícias. As sessões interrompidas foram repetidas. O primeiro ensaio de toque registrou mudança de Z de 4 para 1,84, três troncos, serragem e pacote de cartas. No build com mar corrigido o teclado registrou posição Z de 3,568, coleta, serragem e três cartas após reconexão. No teste responsivo, manifest e service worker foram carregados e as seis abas passaram em sete larguras. O indicador standalone foi emulado. Isso não cobre execução offline ou instalação no iOS.

[Feed](terra-capturas/feed.png) · [Editor](terra-capturas/editor.png) · [Primeira pessoa](terra-capturas/mundo.png) · [Terceira pessoa](terra-capturas/camera.png) · [Personagens](terra-capturas/tripulacao.png)

### Publicação e resultados finais

Em 28/12/2026 foi publicado o build mP6OipHI3wrBRJqSuMGlQ. A cópia anterior xRY-MEmfM7LVhnkh89FI2 está em anterior/ dentro do backup privado. pre.sql é o dump imediatamente anterior à migração. Os três arquivos de recuperação passaram no SHA-256. Contagens preservadas de 14 usuários, 3 comunidades, 6 metas e 27 registros de progresso. Catálogo ampliado de 28 para 62 itens.

No build publicado, o [teste de toque](terra-capturas/toque.png) repetiu o movimento de 4 até 1,84, obteve três troncos e validou serragem e cartas. O fluxo social registrou sucesso em grupo, feed, chat, avatar, treino, metas e registro. O processo encerrou com código 143 depois da última asserção registrada. Não houve término limpo dessa execução. Os testes de navegador ocorreram em cópia local. Os arquivos de evidência em resultados/ resumem as execuções.

Nginx aprovado. API e web online no PM2. HTTPS retornou 200 para login, salaKids, handshake Socket.IO, madeira, miniatura de cabelo, manifesto e service worker. Sem autenticação, /comunidade retornou 307 e abriu login com retorno à comunidade. A consulta local de livros sem Origin retornou 500 por bloqueio de origem. Com a origem do aplicativo retornou 200. A política de origem foi mantida. Não houve validação completa de empréstimos, devoluções, demais operações da biblioteca ou sessão autenticada em produção nesta publicação.
