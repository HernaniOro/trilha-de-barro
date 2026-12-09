// Controla o Chromium por CDP (sem dependências) para rodar o jogo e medir a física.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function abrir(url, { porta = 9400 + Math.floor(Math.random() * 400) } = {}) {
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'trilha-cdp-'));
  const proc = spawn(process.env.CHROMIUM || '/usr/bin/chromium', ['--headless=new', '--no-sandbox', '--disable-gpu-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', `--remote-debugging-port=${porta}`, `--user-data-dir=${dir}`, '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
  let alvos;
  for (let i = 0; i < 100; i++) {
    try { alvos = await (await fetch(`http://127.0.0.1:${porta}/json`)).json(); if (alvos.some(t => t.type === 'page')) break; } catch (e) { }
    await new Promise(r => setTimeout(r, 100));
  }
  const ws = new WebSocket(alvos.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(), erros = [];
  ws.addEventListener('message', m => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { const [ok, ko] = pend.get(d.id); pend.delete(d.id); d.error ? ko(new Error(d.error.message)) : ok(d.result); }
    else if (d.method === 'Runtime.exceptionThrown') erros.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') erros.push(d.params.args.map(a => a.value ?? a.description).join(' '));
  });
  const cmd = (method, params = {}) => new Promise((ok, ko) => { const i = ++id; pend.set(i, [ok, ko]); ws.send(JSON.stringify({ id: i, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable');
  const api = {
    erros,
    async eval(expr) {
      const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 600000 });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async foto(arquivo) {
      const r = await cmd('Page.captureScreenshot', { format: 'png' });
      (await import('node:fs')).writeFileSync(arquivo, Buffer.from(r.data, 'base64'));
    },
    async fechar() { try { ws.close(); } catch (e) { } proc.kill('SIGKILL'); await new Promise(r => setTimeout(r, 200)); rmSync(dir, { recursive: true, force: true }); }
  };
  await cmd('Page.navigate', { url });
  for (let i = 0; i < 300; i++) {
    try { if (await api.eval("typeof $ === 'function' && !!$('toGarage') && !$('toGarage').disabled")) break; } catch (e) { }
    await new Promise(r => setTimeout(r, 200));
  }
  return api;
}
