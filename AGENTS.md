# Adrenamud: guia para quem mexe no código

Jogo 3D de off-road no navegador (three.js r187, fixo por import map do jsDelivr), sem etapa de build. `index.html` só tem a página, o import map e a lista de carga; o código mora em 16 pastas, uma por feature. `server.js` (servidor HTTP + WebSocket da rede local) fica na raiz.

## Regras

- Os arquivos das pastas são scripts clássicos, não módulos: o jogo precisa abrir por dois cliques em `file://`, onde módulos locais são bloqueados. Todos compartilham o escopo global do script (`const`, `let` e `function` do topo são vistos por todas as pastas).
- `index.html` tem um import map (three, postprocessing 6.39.6, n8ao 2.1.1) e um único módulo inline, que importa as bibliotecas, expõe `THREE` e `LIBS` (`Sky`, `SunLight`, `PP`, `N8AOPostPass`) como globais e carrega os scripts clássicos na ordem da lista `SCRIPTS`. Módulos locais não funcionam em `file://`; este inline e os do CDN funcionam.
- **A ordem da lista `SCRIPTS` em `index.html` é a ordem de execução.** O que roda na carga só pode usar o que veio antes; funções chamadas depois da carga podem usar qualquer arquivo. Ao criar um arquivo, inclua o arquivo na posição certa da lista.
- Cada pasta tem o seu CSS: `<pasta>/<pasta>.css` (base) e, quando existe, `<pasta>/<pasta>-tema.css` (tema "cockpit de rali"). Todos os `.css` base são ligados antes de todos os `-tema.css`, porque o tema sobrescreve o base; mantenha essa ordem ao adicionar regras.
- Cores são escritas em sRGB: `Color.setRGB`/`setHSL` com `THREE.SRGBColorSpace` e texturas de canvas por `canvasTex` (`nucleo/util.js`). Só mapas de normais ficam fora (dados, não cor).
- A névoa é aplicada no trecho `tonemapping_fragment` (o `fog_fragment` do three.js é vazio, em `render/cena.js`): um shader próprio com névoa precisa incluir `#include <tonemapping_fragment>`.
- Materiais com sombra usam `MeshStandardMaterial`; o sol é um `SunLight` em cascata no Alto (`sun`) e um `DirectionalLight` de uma sombra que segue o carro no Leve (`sunLo`), ambos em `render/graficos.js`; nenhum exige configuração por material. O céu do mapa de ambiente (`envSky`) não tem disco do sol: com ele, o ambiente iluminaria sem sombra e apagaria as sombras do Alto.
- Árvores e arbustos de um mapa são UM `BatchedMesh` (`FLORA.mesh`, material `VEG.tree`, sombra por `VEG.treeDepth`, que repete o vento) mais um `InstancedMesh` de cartões; o capim são 2 `InstancedMesh`. Meta: no máximo 30 chamadas de desenho de vegetação. Plantas novas entram em `SPECIES` (`vegetacao/especies.js`) com a mesma lista de atributos (`position`, `normal`, `uv`, `color`, `aWind`); folhas novas entram no atlas (`vegetacao/atlas.js`).
- O barro que afunda mora numa grade de 25 cm em blocos de 32 m (`MUD`, `barro/grade.js`), criada só onde uma roda deforma barro. A altura do chão é sempre `sample(x, z).h - rutAt(x, z)`: a física (`fisica/fisica.js`), a malha das trilhas (`barro/trilha.js`) e as rodas dos outros jogadores (`mudRemote`) leem a mesma grade. Dentro do quadrado da malha fina o terreno e a estrada comuns são recortados no shader (`RUTU.box`); um material de chão novo precisa do mesmo recorte. `buildAll` zera a grade (`mudReset`).
- Cada arquivo começa com `'use strict';`.
- Para testar: abra `index.html` por dois cliques e rode `npm start`; os dois caminhos precisam funcionar, sem erros no console, nos 5 mapas.

## Mapa de pastas

| Pasta | O que é dono | Principais funções e dados |
|---|---|---|
| `nucleo/` | Utilidades, loop principal, entrada, telas e partida do jogo. CSS: variáveis, tela de título, botões, cartões compartilhados | `$`, `clamp`, `lerp`, `hash`, `fbm`, `rand`, `frame`, teclado e toque (`keyMap`), `inicio.js` |
| `render/` | Renderizador three.js, cena, céu, luzes, hora do dia, pós-processamento, janela e opções gráficas | `renderer`, `scene`, `camera`, `GFX`, `TOD`, `renderFrame`, `applyTime`, `windify`, `onResize` |
| `mapas/` | Grade do mundo, definições dos 5 mapas, relevo, estrada, escadas, rampas, escolha do mapa. CSS: botões de escolha de mapa | `MAPDEFS`, `sample`, `gridH`, `surfColor`, `buildWorld`, `buildTerrain`, `buildRoad` |
| `barro/` | Chão e barro: texturas CC0 embutidas, mistura por altura, poças, barro no veículo, grade de barro que afunda (`grade.js`) e a malha fina que desenha as trilhas perto do carro (`trilha.js`) | `GROUND_B64` (`texturas.js`), `groundMix` (pesos por ponto), `makeGroundMaterial`, `makePuddleMaterial`, `mudify`, `setVehicleMud`, `MUD`, `rutAt`, `slickAt`, `mudPress`, `mudRelax`, `mudRemote`, `mudReset`, `rutUpdate` |
| `vegetacao/` | Árvores e arbustos gerados em código (10 espécies do interior gaúcho), capim em tufos que segue a câmera, vento com sombras, cartões de longe, pedras, cercas e porteira | `buildScenery`, `SPECIES`, `buildFlora`, `floraUpdate`, `grassRebuild`, `grassUpdate`, `VEG`; `trees[]` (`{x,y,z,r,sp}`) continua servindo ao guincho e às colisões |
| `veiculos/` | Formas e materiais compartilhados (caixas arredondadas, painéis com arco de roda, verniz, vidro), modelos 3D, rodas e pneus, os 18 veículos de fábrica e a troca de veículo. Os ganchos que o código usa ficam em `makeVehicle`: pivôs e giradores das rodas (`W`), volante (`wheelSpin`, `hands`), ponteiro (`needle`), `driverParts`, `bodyMat` e as âncoras de `anchors` | `roundedBoxGeo`, `sidePanelGeo`, `paintMat`, `makeWheel`, `makeVehicle`, `driverFigure`, `fenderShell`, `headlamp`, `carBody`, `hillBike`, `cageBody`, `SPECS`, `applySpec`, `switchVehicle` |
| `fisica/` | Estado do carro, parâmetros de motor e pneu, pneu, trem de força (motor, embreagem, câmbio automático com reduzida, diferenciais) e o passo de física, com giro e inércia por roda | `car`, `keys`, `physStep`, `resetCar`, `SURF`, `ptOf`, `tireForce`, `buildDriveline`, `powertrainStep`, constantes `G` e `KBS` |
| `guincho/` | Guincho em árvores e em outros jogadores, colisão com árvores e jogadores. CSS: barra de tensão | `winch`, `findTarget`, `toggleWinch`, `winchPhys`, `treeCollide`, `playerCollide`, `updateWinch` |
| `efeitos/` | Partículas (poeira, lama, respingos), torrões de barro em malha e marcas de pneu | `emit`, `updateParticles`, `emitClump`, `updateClumps`, `addMark` |
| `audio/` | Motor, respingos e cliques | `initAudio`, `updateAudio`, `splashSound`, `clickSound` |
| `camera/` | Câmera de corrida e câmera dos menus | `updateCamera`, `menuCam`, `camMode` |
| `hud/` | Velocímetro, volta, minimapa, superfície, controles de toque. CSS: todo o HUD | `lap`, `buildMap`, `drawMap`, `loadBest` |
| `garagem/` | Tela da garagem: escolha do veículo, estatísticas, navegação entre telas. CSS: garagem | `renderGarage`, `selectVehicle`, `showScreen`, `openGarage`, `startRace` |
| `oficina/` | Modificações do veículo (15 categorias), estatísticas e a tela da oficina. CSS: oficina | `MODS`, `effSpec`, `statsOf`, `addParts`, `addKit`, `rebuildVehicle`, `renderShop` |
| `bancada/` | Bancada de montagem: catálogo de peças, edição, modelos prontos, conversão em veículo jogável. CSS: bancada | `PARTS`, `partMesh`, `BUILD`, `buildSpec`, `addPart`, `renderBuild`, `loadTemplate` |
| `multijogador/` | Cliente WebSocket, jogadores remotos, mapa sincronizado. CSS: campo de nome e lista de jogadores | `MP`, `mpConnect`, `mpHandle`, `mpUpdate`, `mpApplyMap` |

## Ordem de carga

`nucleo/util` → `mapas/mundo` → `render/cena` e `render/graficos` → `barro/textura`, `barro/grade` e `barro/trilha` → `mapas/terreno` → `vegetacao/atlas`, `vento`, `especies`, `arvores`, `capim` e `cenario` → `fisica/constantes` → `fisica/parametros` → `veiculos/formas`, `veiculos/modelo`, `veiculos/especificacoes`, `veiculos/selecao` → `oficina/oficina` → `guincho/estado` → `fisica/estado`, `fisica/pneu`, `fisica/motor` → `fisica/*` → `guincho/guincho` → `audio/clique` → `efeitos/*` → `audio/audio` → `hud/volta-mapa` → `camera` → `multijogador` → `bancada/pecas` e `bancada/montagem` → `nucleo/loop` e `nucleo/entrada` → telas e ligações (`mapas/escolha`, `veiculos/troca`, `render/janela`, `render/opcoes`, `garagem`, `oficina/tela`, `bancada/tela`, `garagem/telas`) → `nucleo/inicio`. A lista exata está no fim de `index.html`.

## Dados salvos no navegador

`localStorage`: `trilha-barro-gfx` (gráficos), `trilha-barro-mods` (oficina), recordes (`trilha-barro-v2-best-*` e `trilha-barro-v2-cp-*`; a física nova invalidou os tempos antigos), projetos da bancada.

## Testes da física

`testes/` roda o jogo num Chromium real por CDP, sem renderizar: `node testes/fisica.mjs` (mapas sem reset, pneu da oficina e da bancada, 10 rodas, chaves de recorde, freio e ré, rolar e não andar sozinho, patinagem no barro, reduzida e bloqueio automáticos e forçados por Z e X, motos retas, 6 contatos), `node testes/barro.mjs` (afundar pela carga, segunda passada mais funda, roda na altura da malha, alisar devagar, atolar no Atoleiro e sair no guincho, zerar na troca de mapa), `node testes/guincho.mjs` (guincho em árvore) e `node testes/rede.mjs` (duas janelas pelo `server.js`: guincho entre jogadores e trilha do outro jogador). `baseline.mjs` e `ordem.mjs` medem velocidade máxima e ordem de subida do Morro do Desafio; `piloto.js` é o piloto automático injetado na página. Precisam do Chromium (`CHROMIUM` muda o caminho).
