'use strict';
/* ---------- Jipe ---------- */
const G = 9.81, KBS = 160000;
// Barro: MUD_PUSH multiplica a força de subir a parede da trilha quando a roda empurra barro; MUD_VISC (s/m) é a fração da
// carga que freia a roda afundada um raio inteiro, por m/s; MUD_BELLY (1/s) freia o que arrasta
const MUD_PUSH = .55, MUD_VISC = .2, MUD_BELLY = 3;
let RAD, REST, MAXC, K, CD, KAR, MASS, I, CORNERS, W, VS, veh;
