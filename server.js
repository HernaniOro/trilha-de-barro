/*
  Trilha de Barro — servidor de rede local
  Sem dependências: serve os arquivos da pasta e faz o relay WebSocket entre os jogadores.

  Uso:   node server.js            (porta 3000)
         node server.js 8080       (outra porta)
*/
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = parseInt(process.argv[2], 10) || 3000;
const ROOT = __dirname;
// acha o arquivo do jogo na pasta, com qualquer nome
function acharJogo() {
  let nomes = [];
  try { nomes = fs.readdirSync(__dirname).filter(n => n.toLowerCase().endsWith('.html')); } catch (e) { }
  if (!nomes.length) return null;
  const pref = nomes.find(n => /trilha/i.test(n) && /barro/i.test(n)) || nomes.find(n => /trilha/i.test(n));
  return pref || nomes[0];
}
const INDEX = acharJogo();
const TICK = 50;           // ms entre envios de estado (20 por segundo)
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8' };

/* ---------------- servidor HTTP ---------------- */
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/' || rel === '') {
    if (!INDEX) { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Nenhum arquivo .html do jogo foi encontrado nesta pasta.'); }
    rel = '/' + INDEX;
  }
  const file = path.join(ROOT, path.normalize(rel).replace(/^([\/\\])+/, ''));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('proibido'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('não encontrado'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

/* ---------------- WebSocket (RFC 6455, mínimo) ---------------- */
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const clients = new Set();
let nextId = 1;
let roomMap = null;

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  const c = { socket, id: String(nextId++), name: 'Piloto', veh: 0, mods: {}, state: null, buf: Buffer.alloc(0), alive: true };
  clients.add(c);
  socket.on('data', d => { c.buf = Buffer.concat([c.buf, d]); readFrames(c); });
  socket.on('error', () => drop(c));
  socket.on('close', () => drop(c));
});

function drop(c) {
  if (!clients.has(c)) return;
  clients.delete(c);
  try { c.socket.destroy(); } catch (e) { }
  broadcast({ t: 'leave', id: c.id });
  console.log('saiu:', c.name, '(' + clients.size + ' online)');
  if (!clients.size) roomMap = null;
}

function readFrames(c) {
  while (true) {
    const b = c.buf;
    if (b.length < 2) return;
    const fin = (b[0] & 0x80) !== 0, op = b[0] & 0x0f, masked = (b[1] & 0x80) !== 0;
    let len = b[1] & 0x7f, off = 2;
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
    const need = off + (masked ? 4 : 0) + len;
    if (b.length < need) return;
    let payload = b.slice(off + (masked ? 4 : 0), need);
    if (masked) {
      const m = b.slice(off, off + 4), out = Buffer.allocUnsafe(len);
      for (let i = 0; i < len; i++) out[i] = payload[i] ^ m[i & 3];
      payload = out;
    }
    c.buf = b.slice(need);
    if (op === 8) { drop(c); return; }
    if (op === 9) { send(c, payload, 0xA); continue; }
    if (op === 1 && fin) { handle(c, payload.toString('utf8')); }
  }
}

function frame(data, opcode = 1) {
  const p = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
  let head;
  if (p.length < 126) { head = Buffer.alloc(2); head[1] = p.length; }
  else if (p.length < 65536) { head = Buffer.alloc(4); head[1] = 126; head.writeUInt16BE(p.length, 2); }
  else { head = Buffer.alloc(10); head[1] = 127; head.writeBigUInt64BE(BigInt(p.length), 2); }
  head[0] = 0x80 | opcode;
  return Buffer.concat([head, p]);
}
function send(c, data, op) { try { c.socket.write(frame(data, op)); } catch (e) { drop(c); } }
function sendJSON(c, obj) { send(c, JSON.stringify(obj)); }
function broadcast(obj, except) {
  const buf = frame(JSON.stringify(obj));
  for (const c of clients) if (c !== except) { try { c.socket.write(buf); } catch (e) { drop(c); } }
}

function handle(c, txt) {
  let m; try { m = JSON.parse(txt); } catch (e) { return; }
  if (m.t === 'join') {
    c.name = String(m.name || 'Piloto').slice(0, 14);
    c.veh = m.veh | 0; c.mods = m.mods || {};
    if (!roomMap) roomMap = m.map || 'serra';
    sendJSON(c, {
      t: 'welcome', id: c.id, map: roomMap,
      players: [...clients].filter(o => o !== c).map(o => ({ id: o.id, name: o.name, veh: o.veh, mods: o.mods }))
    });
    broadcast({ t: 'join', p: { id: c.id, name: c.name, veh: c.veh, mods: c.mods } }, c);
    console.log('entrou:', c.name, '(' + clients.size + ' online, mapa ' + roomMap + ')');
  } else if (m.t === 's') {
    c.state = m.d;
    // repassa na hora: assim o intervalo entre pacotes fica igual ao do envio,
    // sem a batida do relógio do servidor somando atraso
    const buf = frame(JSON.stringify({ t: 's', l: [[c.id, ...m.d]] }));
    for (const o of clients) if (o !== c) { try { o.socket.write(buf); } catch (e) { drop(o); } }
  } else if (m.t === 'veh') {
    c.veh = m.veh | 0; c.mods = m.mods || {};
    broadcast({ t: 'veh', id: c.id, veh: c.veh, mods: c.mods }, c);
  } else if (m.t === 'wf' || m.t === 'wa') {
    // guincho entre jogadores: repassa só para o alvo
    for (const o of clients) if (o.id === m.to) { sendJSON(o, Object.assign({}, m, { id: c.id })); break; }
  } else if (m.t === 'name') {
    c.name = String(m.name || 'Piloto').slice(0, 14);
    broadcast({ t: 'name', id: c.id, name: c.name }, c);
  } else if (m.t === 'map') {
    if (m.map && m.map !== roomMap) {
      roomMap = m.map;
      broadcast({ t: 'map', map: roomMap, by: c.name }, c);
      console.log('mapa da sala:', roomMap, '(' + c.name + ')');
    }
  }
}

// rede parada: manda um pacote de vez em quando para ninguém sumir da tela
setInterval(() => {
  const list = [];
  for (const c of clients) if (c.state) list.push([c.id, ...c.state]);
  if (list.length < 1) return;
  for (const c of clients) {
    const mine = list.filter(a => a[0] !== c.id);
    if (mine.length) sendJSON(c, { t: 's', l: mine });
  }
}, 1000);

/* ---------------- sobe ---------------- */
server.listen(PORT, () => {
  const ips = [];
  for (const arr of Object.values(os.networkInterfaces())) for (const n of arr || [])
    if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
  console.log('\n  Trilha de Barro — servidor no ar');
  if (INDEX) console.log('  Servindo o jogo: ' + INDEX);
  else console.log('  ATENÇÃO: não achei nenhum arquivo .html nesta pasta. Coloque o jogo aqui e reinicie.');
  console.log('  ------------------------------------');
  console.log('  Neste computador:  http://localhost:' + PORT);
  for (const ip of ips) console.log('  Na rede local:     http://' + ip + ':' + PORT);
  console.log('\n  Deixe esta janela aberta. Ctrl+C encerra.\n');
});
