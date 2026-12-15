# Adrenamud

Jogo 3D de off-road que roda direto no navegador. Terra roxa, barro fundo, poças, morros de desafio e uma bancada para montar o seu veículo peça por peça.

Feito com [three.js](https://threejs.org/) (r187, carregado por CDN com import map) sem etapa de build, com o código dividido em uma pasta por feature. O servidor de rede local é Node.js puro, sem dependências.

## Como jogar

**Sozinho:** abra o `index.html` no navegador (dois cliques) ou publique no GitHub Pages.

**Multijogador na rede local:**

```bash
npm start
# ou: node server.js
```

O terminal mostra o endereço da rede, por exemplo `http://192.168.0.15:3000`. Os amigos no mesmo Wi-Fi abrem esse endereço. Na primeira vez, o Windows pede para liberar o Node no firewall: marque **Redes privadas**.

Para outra porta: `node server.js 8080`.

## Controles

| Ação | Tecla |
|---|---|
| Acelerar e frear / ré | W S ou ↑ ↓ |
| Esterçar | A D ou ← → |
| Freio de mão | Espaço |
| Reduzida (só em carros; entra sozinha no barro devagar) | Z |
| Travar diferenciais (entra sozinho no barro e ao patinar) | X |
| Trocar câmera | C |
| Voltar à estrada | R |
| Trocar veículo | V |
| Guincho: prender e soltar | G |
| Guincho: puxar (segurar) | F |
| Garagem | Esc |
| Som | M |

**Bancada de montagem:** clique numa peça e clique na bancada para colocar. Arraste para mover, Shift + arrastar muda a altura. R gira, Q e E sobem e descem, I K J L inclinam, D duplica, M liga o espelho, Ctrl+Z desfaz. Arraste o fundo, use as setas ou dois dedos no touchpad para girar a câmera.

## O que tem

- 18 veículos de fábrica, de moto de morro 1000cc a caminhão de rali 6x6
- Oficina com 15 categorias: suspensão, pneus, turbo e pressão, motor, escapamento, rodas, capô, para-choque, faróis, body kit, guincho e pintura
- Bancada de montagem livre com mais de 60 peças, até 10 rodas em qualquer lugar, modelos prontos e centro de gravidade visível
- 5 mapas: Trilha da Serra, Travessia do Vale, Atoleiro, Morro do Desafio e Morro Gigante (com checkpoints)
- Barro que afunda: a roda desce conforme o peso e o pneu, empurra barro para os lados e deixa trilhas que ficam (as dos outros jogadores também) e juntam água; no barro fundo do Atoleiro, quem para atola e sai com o guincho
- Guincho em árvores e em outros jogadores
- Hora do dia (manhã, meio-dia, entardecer) e dois níveis gráficos: Alto (sombras em cascata, oclusão ambiente N8AO, brilho, AgX) e Leve
- Multijogador na rede local com colisão entre carros e placar

## Estrutura

```
index.html       a página, o import map e a ordem de carga dos scripts e estilos
nucleo/          utilidades, loop, entrada, partida do jogo
render/          renderizador, cena, luzes, hora do dia, pós-processamento
mapas/           mundo, relevo, estrada, os 5 mapas
barro/           chão (texturas CC0 da Poly Haven, mistura por altura), poças, barro no veículo, grade de barro que afunda e malha das trilhas
vegetacao/       árvores e arbustos gerados em código, capim em tufos, vento, cercas
veiculos/        formas, modelos (carroceria, rodas, pneus) e os 18 veículos de fábrica
fisica/          estado do carro, pneu, motor, câmbio, diferenciais e passo de física
guincho/         guincho e colisões
efeitos/         partículas e marcas de pneu
audio/           motor e sons
camera/          câmera de corrida e dos menus
hud/             velocímetro, volta, minimapa, toque
garagem/         tela da garagem
oficina/         modificações do veículo
bancada/         bancada de montagem
multijogador/    cliente da rede local
server.js        servidor HTTP + WebSocket para jogar em rede local
package.json     atalho "npm start"
AGENTS.md        o que cada pasta faz e as regras de organização
```

Cada pasta tem seus scripts (JavaScript clássico, sem módulos, para abrir por dois cliques) e o seu CSS. `AGENTS.md` detalha o que cada pasta contém.

Recordes, peças da oficina, projetos da bancada e preferências ficam salvos no `localStorage` do navegador de cada jogador.

## Publicar no GitHub Pages

Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`. Em alguns minutos o jogo fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`. No GitHub Pages o jogo roda só no modo de um jogador, porque o multijogador precisa do `server.js` rodando na sua rede.
