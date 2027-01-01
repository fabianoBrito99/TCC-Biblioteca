# Terra da Promessa · Oficina de construção

## Como testar

Em **Comunidade → Jogos**, escolha **Treino livre** para experimentar sem gastar ações. O treino é descartado ao sair. Em **Entrar na partida**, as peças e os desenhos ficam salvos na temporada. Na gestão da temporada, administradores e auxiliares podem escolher **Partida de treino · sem gravação → Terra da Promessa** e usar **Receber insumos**.

1. Escolha uma clareira plana e longe da bandeira. Serre troncos para obter tábuas. Abra o catálogo pela grade ou com **C**. Para guardar uma ação na barra, escolha a posição e depois a peça.
2. Assente um **Piso** e encaixe duas tábuas. Use **R** para girar a prévia e **F** para assentar e depois encaixar. No celular use os botões na tela. Vermelho indica impedimento. A sala reconfere a posição e os recursos.
3. Monte uma **Parede** na borda. Use as setas para estender ou **Quina** para dobrar à direita, do lado em que você está. Com duas laterais concluídas no mesmo módulo, use **Cobrir**. Para uma sala maior, repita os pisos e estenda os tetos vizinhos. Cada módulo mede 2,6 m.
4. Deixe uma entrada com **Portal** ou **Porta**. A porta de duas folhas abre por proximidade para qualquer jogador. Para defender um território, use **Muralha** e **Portão**. Uma **Estante** ocupa uma lateral inteira. Repita a peça para criar uma biblioteca.
5. Perto de uma parede ou fachada própria terminada, selecione **Pintar**. Escolha fundo, pincel e espessura. Desenhe com toque ou mouse e use **Aplicar pintura**. Cada peça aceita até 40 traços e 400 pontos. Na estante, o desenho fica no verso, deixando os livros à vista.
6. Para dormir à noite, fique no centro de um piso seu coberto pelo seu teto. Feche o progresso da obra com o X. Ao desmontar pela oficina, mire para cima no teto ou para baixo no piso e confira o nome antes de confirmar.

| Peça | Tábuas ou vigas | Valor base em D |
| --- | ---: | ---: |
| Piso | 2 | 9 |
| Parede | 2 | 12 |
| Porta | 3 | 18 |
| Portal | 2 | 12 |
| Estante | 3 | 20 |
| Teto | 2 | 14 |

## Implementação

- A grade e a validação dos desenhos ficam em `src/lib/oficina.js`. A altura segue os triângulos do cenário. A inclinação limita a subida, orienta o corpo e modifica o passo. Os apoios das patas são independentes. Consulte `src/lib/relevo.js` e `src/lib/fisica.js`.
- Em `src/app/comunidade/`, a oficina usa `Barra.tsx`, `Sala.tsx`, `Pintura.tsx`, `arte.ts`, `cabana.ts`, `barra.module.css` e `painel.module.css`. O mundo e os modelos usam `mundo.ts`, `bioma.ts`, `leve.ts`, `avatar.ts` e `fauna.ts`.
- A API usa `api/temporadas/mundo.js`, `terra.js` e `dominio.js`. Peças e traços ficam em `temporada.partida` no JSON existente. Sem migração de esquema ou novas dependências de execução.
- Testes em `api/temporadas/{reinos.test,relevo.test,test}.js` e `ops/{avatar.test,comunidades.e2e}.cjs`. O navegador de teste é Chromium com WebGL por software. Toque, orientação e perda de contexto são simulados. A taxa de quadros nesse ambiente não mede o desempenho de um iPhone.

## Recuperação

Antes de reverter, preserve a versão ativa e a partida mais recente. Confira os arquivos privados com `sha256sum -c .backup-comunidade/oficina/verificar`. Valide a recuperação em cópia isolada. Restaure os arquivos correspondentes de `comunidade`, `lib` e `temporadas` e a compilação de `anterior` como um conjunto. Separe os novos arquivos de oficina, pintura e desenho. Reinicie os dois processos da biblioteca e verifique login, sala e reconexão. O cliente anterior desconhece os seis tipos de peça. Preserve as obras novas para reconciliação antes de reabrir a sala. Restaurar diretamente a tabela antiga descartaria as jogadas posteriores à publicação.

## Validação de 31/12/2026

Versão publicada `mnIc1vnYUWFOpCgKDGiMm`. Passaram 76 testes automatizados (28 de mundo, 22 de reinos, 3 de relevo, 13 de modelos e 10 de API) e quatro cenários no Chromium. A oficina confirmou pintura salva por toque e mouse, quina e teto. Os outros cenários cobriram comércio com recuperação do contexto WebGL, atalhos em WebGL 1 e canoa no computador. Uma leitura de compatibilidade processou uma partida com dois jogadores e 20 construções sem gravar no banco.

A compilação terminou com avisos sobre imagens em outras páginas. A verificação de tipos e o lint dos arquivos de jogo passaram. Os logs do navegador registraram uma URL inválida e navegações canceladas antes da cena. Os quatro cenários chegaram ao fim. O teste por software em CPU limitada teve baixa taxa de quadros. A qualidade visual e o desempenho em aparelho físico ainda precisam de avaliação.

Após o reinício, login, manifesto e conexão da sala responderam HTTP 200. Os dois arquivos públicos de código do jogo conferiram byte a byte com a versão testada. A compilação anterior e a cópia da temporada foram preservadas no diretório privado de recuperação.
