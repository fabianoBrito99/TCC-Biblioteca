# Terra da Promessa • 30/12/2026

A versão `Mwn2csGrnUMpi9MrY-YnU` substitui `Vg__b0eKIhbr6VNhGMbOD` na [comunidade](https://app.helenaramazzotte.online/comunidade). Reabra a sala para atualizar o cliente.

## Como jogar

- A profundidade para começar a nadar é 1,14 m. Na volta, o personagem passa a andar com menos de 0,89 m. Essa diferença evita mudanças repetidas de postura na margem. Os barcos precisam de espaço para o casco inteiro. Se a posição for recusada durante a construção, gire o barco ou afaste a planta da praia.
- Aproxime-se da bandeira a pé e use **Conquistar território**. Por padrão, a captura de um terreno neutro exige uma ação, 3 troncos, 2 pedras e 60 segundos de presença. Os materiais são descontados na conclusão. Os valores podem variar por temporada. Nos territórios antigos, use **Reerguer paliçada**.
- Para tomar o território de outro jogador, inicie uma invasão no horário permitido. Uma paliçada intacta resiste a quatro golpes de machado. Neutralize também os guardas e outras defesas e leve materiais para erguer sua própria paliçada.
- Em seu território, abra **Mochila → Construção e materiais → Tenda** e encaixe 3 tábuas. No balcão, abra **Territórios e comércio → Tenda** e designe um trabalhador ou contrate um comerciante por 15 D. Em **Ofertas**, escolha a mercadoria, a quantidade e o preço unitário dentro do teto da temporada. O lote fica reservado e a venda depende do atendimento. Trocas diretas continuam disponíveis.
- As antigas feiras automáticas são removidas ao carregar a partida. O vendedor pode recuperar o estoque reservado das ofertas antigas em **Carga**, no ponto de origem.

## Validação e recuperação

Passaram 61 testes de mundo, territórios, relevo, avatar e API. No Chromium isolado, os cenários de saída da água sem energia, comércio com toque em paisagem e embarque e desembarque por proximidade chegaram ao fim. O navegador registrou uma URL inválida e cancelamentos de navegação antes de abrir o WebGL. O celular foi emulado. A compatibilidade da partida ativa foi conferida em memória. Os dois arquivos JavaScript conferidos por HTTPS coincidiram com a versão compilada.

As cópias privadas estão em `.backup-comunidade/mare/`. Confira `sha256sum -c .backup-comunidade/mare/verificar` antes da recuperação. Preserve os dados atuais e valide os fontes e a compilação de `anterior/` em ambiente isolado. Reconcilie as ofertas, remessas e tendas criadas após a publicação antes de voltar à lógica antiga de comércio. Mantenha API e cliente na mesma versão.
