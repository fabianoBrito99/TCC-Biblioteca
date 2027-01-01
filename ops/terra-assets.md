# Manifesto gráfico de Terra da Promessa

| Recurso | Autoria e origem | Licença e uso |
|---|---|---|
| hm08.json | Data Collection AB, Joel Palmius e Jonas Hauquier, [MakeHuman HM08](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj) | CC0 explicitada no cabeçalho do OBJ. ops/humano.py extrai a topologia do grupo body. Pose, materiais, vestuário e rig ajustados no cliente. Incluído no JS da biblioteca. |
| madeira.jpg | Rob Tuytel, [Wooden Rough Planks](https://polyhaven.com/a/wooden_rough_planks) | CC0. Difusa 1K para o convés, cascos e construções. |
| public/terra/*.webp | Renderização local em ops/miniaturas.cjs usando a malha acima e os materiais do jogo | Derivados de base CC0 com criação própria. Miniaturas do editor. |
| Geometria de ilhas, flora, construções, animais, acessórios e frota | Implementação própria em mundo.ts e avatar.ts | Fontes do projeto. Sem redistribuição de pacotes externos de personagens ou animações. |

As texturas e miniaturas ficam sob /terra/. O código da malha e do gerador é entregue pelos chunks de Next.js por meio do Nginx. Não há download de terceiros durante uma partida.
8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c  /tmp/terra/base.obj
b88237a8776bf699af773958375dde98a95a417be889cd1b7d78f5b12f76a850  public/terra/madeira.jpg
22dd6fed434013621704c378a3d60cda67f7b1798b5cae47738b7c4e0f57de9f  src/app/comunidade/hm08.json

## Atualização de relevo e vegetação

- Materiais CC0 do Poly Haven conforme [licença](https://polyhaven.com/license). [Grass Path 2](https://polyhaven.com/a/grass_path_2), [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) e [Sandy Gravel](https://polyhaven.com/a/sandy_gravel) a 768 px. Céu [Kloofendal 48d Partly Cloudy Puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) convertido da imagem panorâmica tonemapped para WebP 2048. Não é iluminação HDR.
- public/terra/bioma/0 a 3.webp são recortes com alfa de uma textura de vegetação original gerada por IA para este projeto. Aplicação em ramos, folhas curvas, arbustos e gramíneas instanciados em 3D. A textura não é captura do jogo.
- Malha HM08 anterior preservada. Novos feixes de cabelo em curvas indexadas, trama de roupa no shader e miniaturas recalculadas. Sem dependências de Mixamo ou de recursos de outros jogos.
- [Bark Willow 02](https://polyhaven.com/a/bark_willow_02) e Rocky Terrain 02, CC0. Mapas de normal OpenGL e mapas compactados com oclusão no canal vermelho e rugosidade no verde, a 512 ou 256 px. O perfil leve também reduz a panorâmica a 1024 e as texturas de vegetação e solo a 384 px.

### Rostos do editor e da partida

- A malha HM08 usa os ajustes de rosto adulto masculino e feminino da [biblioteca MakeHuman](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets/macrodetails), CC0. O script `ops/rostos.cjs` extrai os deslocamentos e coordenadas UV para `rostos.json`.
- Os dois WebP de rosto usam recortes das texturas Bronze de Toigo, CC0, dos pacotes [Skins 01](https://static.makehumancommunity.org/assets/assetpacks/skins01.html) e [Skins 02](https://static.makehumancommunity.org/assets/assetpacks/skins02.html). Para regenerar, use `node ops/rostos.cjs DIRETORIO` com base.obj, male.target, female.target, 01.png (feminino) e 02.png (masculino).

## Biotipos, rostos e guarda-roupa

- A geometria em `anatomia.json` e `formatos.json` deriva da HM08, dos [morfos de cabeça e corpo](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets) e dos [pesos do esqueleto](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/rigs/default_weights.mhw) do MakeHuman. Os arquivos usados indicam CC0.
- Dos [pacotes CC0 da comunidade](https://static.makehumancommunity.org/assets/assetpacks.html), foram usados `t_shirt_basic_tucked`, `sweater_fisherman`, `pants_wool`, `bob_blunt` e `bob_blunt_bangs` de MRT, `crude_male_shirt` de MakeHuman com edição de Elvaerwyn e `hair_05` de culturalibre. Os três cabelos ficam em `penteados.json`. As mechas dos demais cortes, os calçados fechados e os acabamentos são gerados no cliente.
- Para regenerar os dados, rode `python3 ops/anatomia.py DIRETORIO` na raiz do projeto. Coloque nesse diretório os arquivos de alvos de `macrodetails` e `head` citados no script, `default_weights.mhw` e os pacotes CC0 originais renomeados para `shirts01.zip`, `pants01.zip` e `hair01.zip`. O gerador confere a licença dos arquivos usados e grava posições e índices em inteiros de 16 bits, little-endian.
- O gerador `node ops/miniaturas.cjs` recebe por entrada padrão um objeto JSON com listas por categoria, incluindo os sete nomes de `formatos.json` em `rosto`. Ele produz automaticamente os seis modelos iniciais e as variações femininas. Use `PASTA_MINIATURAS` para conferir as imagens antes de substituir o catálogo. As duas texturas de pele originais não fazem parte da saída.
- Validação local com `node ops/avatar.test.cjs`. O cenário `VISTA=atelie` de `ops/comunidades.e2e.cjs` testa persistência e restauração do contexto WebGL com banco descartável e sem capturas.

## Acabamento do avatar

- `couro.ts` mede os raios da cabeça HM08 por meridiano e guarda o resultado por modelo e formato. A linha de implantação orienta as mechas e a pigmentação da pele. A construção não usa download de texturas em tempo de jogo.
- `expressoes.ts` usa os índices das duas fileiras internas dos lábios da HM08. Se a topologia mudar, remapeie essas fileiras e valide os marcadores em `ops/avatar.test.cjs`.
- Armações, lentes, brincos, chapéu, lenço e colar são geometrias próprias de `acessorios.ts`. A projeção de software omite apenas o vidro transparente dos óculos.
- As miniaturas femininas incluem também boca, chapéu e acessórios. O cenário `VISTA=detalhes` em `ops/comunidades.e2e.cjs` verifica as opções em vários ângulos, o estado WebGL e o salvamento no banco de teste sem gerar capturas.

### Travessia e disputa de ilhas

A câmera começa em terceira pessoa. Use V ou o botão da câmera para alternar. A tecla E coleta o recurso à frente. Com o machado, a mira favorece troncos alinhados com o jogador. As dez amostras mono em `public/terra/sons` são efeitos originais de passos secos, água rasa e braçadas. O navegador as carrega após o primeiro gesto.

Em Terra da Promessa, cada ilha tem um círculo de 3,5 m. A coleta é livre em todas as ilhas, respeitando distância, ferramentas e barreiras. A pé no círculo, use G ou Conquistar. A tomada dura 12 segundos, com mais 4 por torre do defensor na ilha, até 20. O servidor interrompe a tomada quando o jogador sai, sofre um ataque, desconecta ou encontra um rival no círculo. Alianças recíprocas e a configuração de proteção offline são respeitadas.

Cada bandeira controlada acrescenta dois pontos ao placar enquanto estiver em poder do jogador. A transferência muda o bônus e preserva o dono das construções. Para a vitória territorial, alcance a meta exibida com pelo menos uma bandeira. O treino permite continuar após atingir a meta.

A autoridade sobre bandeiras fica em `api/temporadas/dominio.js`. O estado fica no JSON da partida. Ao carregar uma partida antiga, a ilha conserva o dono quando o nome identifica um único jogador. A reposição inicial de recursos acrescenta entradas sem renumerar as anteriores. Testes em `api/temporadas/mundo.test.js` e `api/temporadas/test.js`. O cenário de navegador `MUNDO=1 VISTA=ilhas` cobre câmera, coleta e carregamento dos efeitos sem criar capturas.
