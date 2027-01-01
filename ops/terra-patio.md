# Terra da Promessa • Pátio de Ararate

A atualização substitui o cercado automático por uma bandeira identificada. Entrar em uma partida antiga remove o anel e mantém a posse. Os 120 terrenos seguem as divisas entre as bandeiras mais próximas na mesma ilha. O alcance de 3,5 m serve para interagir com o marco.

## Roteiro de jogo

1. Conquiste a bandeira e confirme seu nome. Separe espaço para a casa e a tenda. Use a prévia de construção na mochila para posicionar cada trecho de muralha. Reserve espaço para o portão. Ele se abre para o dono e bloqueia invasores.
2. Perto da bandeira, abra **Mochila → Territórios e comércio → Região**. A avaliação começa em 20 D. Uma casa em bom estado acrescenta 90 D, uma tenda 55 D, um portão 30 D e cada muralha 18 D. Os danos reduzem o valor das melhorias. O vendedor escolhe o preço até o teto configurado na temporada.
3. Antes de anunciar, retire as cargas, encerre ofertas da tenda e aguarde o fim do descanso na casa. As obras permanentes concluídas do proprietário acompanham a venda. Trabalhadores, barcos e obras inacabadas ficam com o vendedor. A compra exige presença, saldo e limite de territórios disponível. O servidor confere o anúncio e as condições das obras novamente na compra.
4. No pátio em Ararate, passe pelo vão central. Teste também uma casa girada, um portão de outro jogador, um afloramento rochoso e uma travessia com a energia zerada.

## Operação

Os testes de mundo, territórios, relevo, avatar e API somam 67 casos. A validação do navegador usa Chromium com WebGL por software. O toque em paisagem é simulado. A conferência de compatibilidade das partidas salvas usa cópias em memória.

O diretório privado `.backup-comunidade/patio/` reúne o código anterior, o identificador publicado, os registros de teste, a compilação anterior e o banco pré-publicação. Confira `sha256sum -c .backup-comunidade/patio/verificar` antes de recuperar. Guarde o estado atual e valide a recuperação em ambiente separado. Ao reverter, reconcilie as vendas posteriores e os saldos. Restaure o cliente junto com a API e separe os novos arquivos `src/lib/fisica.js` e `src/app/comunidade/fauna.ts` dos fontes antigos.
