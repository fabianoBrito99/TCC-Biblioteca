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
