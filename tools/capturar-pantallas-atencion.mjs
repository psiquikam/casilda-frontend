/**
 * Captura las pantallas del manual del módulo «Equipo de Atención»
 * (`/solicitud-acompanamiento`, `/consulta`, `/mis-asignaciones`, `/cita`,
 * `/registro-atencion` y `/registro-caso`), con marcadores numerados.
 *
 * El módulo consulta siempre el backend. Para no depender de QA ni crear
 * registros reales, este script responde él mismo todas las peticiones a
 * `/api-casilda/*` con personas y casos evidentemente ficticios. Nada se guarda
 * y ninguna petición sale hacia el servidor.
 *
 * Requisitos: servidor de desarrollo corriendo (`npm start`) y Google Chrome.
 * En Node 20 hay que habilitar WebSocket:
 *   node --experimental-websocket tools/capturar-pantallas-atencion.mjs [http://localhost:4200] [filtro]
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { responderApi } from './capturas-atencion/api-simulada.mjs';
import './capturas-atencion/api-casos.mjs';
import { capturas } from './capturas-atencion/capturas.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const salida = path.join(raiz, 'docs', 'manual-equipo-atencion', 'img');
fs.mkdirSync(salida, { recursive: true });

const BASE = process.argv[2] || 'http://localhost:4200';
const FILTRO = process.argv[3] || '';
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PUERTO = 9335;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'coordinacion', exp: 4102444800 })}.firma`;
const sesion = (roles, nombre, rol) => ({
  nombre,
  email: 'persona.ejemplo@example.org',
  rol,
  roles,
  authorities: roles.map((r) => `ROLE_${r}`),
  foto: null,
  token
});
const SESIONES = {
  ADMIN: sesion(['ADMIN'], 'Persona Coordinadora (ejemplo)', 'Administrador'),
  REVISOR: sesion(['REVISOR'], 'Persona Revisora (ejemplo)', 'Revisor')
};

/* ---------- Código que corre dentro de la página ---------- */
const AYUDANTES = `
window.__h = {
  esperar: (ms) => new Promise((r) => setTimeout(r, ms)),
  el(ref) { return /[.#\[ >:]/.test(ref) ? document.querySelector(ref) : document.getElementById(ref); },
  clic(ref) { const e = this.el(ref); if (!e) throw new Error('sin elemento: ' + ref); e.click(); },
  clicTexto(sel, patron) {
    const rx = new RegExp(patron, 'i');
    const e = [...document.querySelectorAll(sel)].filter((x) => rx.test(x.textContent)).sort((a, b) => a.textContent.length - b.textContent.length)[0];
    if (!e) throw new Error('sin texto: ' + patron); e.click();
  },
  async elegir(ref, texto) {
    const el = this.el(ref);
    if (!el) throw new Error('sin select: ' + ref);
    (el.querySelector('.mat-mdc-select-trigger') || el).click();
    await this.esperar(450);
    const op = [...document.querySelectorAll('mat-option')].find((o) => o.textContent.includes(texto));
    if (!op) { document.body.click(); throw new Error('sin opción: ' + texto); }
    op.click();
    await this.esperar(350);
  },
  escribir(ref, valor) {
    const el = this.el(ref);
    if (!el) throw new Error('sin campo: ' + ref);
    el.focus(); el.value = valor;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur'));
  },
  ver(ref) { const e = this.el(ref); if (!e) throw new Error('sin elemento: ' + ref); e.scrollIntoView({ block: 'start' }); },
  buscar(m) {
    if (m.sel) return (m.i ? document.querySelectorAll(m.sel)[m.i] : document.querySelector(m.sel));
    if (m.texto) {
      const rx = new RegExp(m.texto.fuente, m.texto.banderas);
      return [...document.querySelectorAll(m.tag || '*')].filter((e) => rx.test(e.textContent)).sort((a, b) => a.textContent.length - b.textContent.length)[0];
    }
  },
  marcar(marcas) {
    document.getElementById('__marcas')?.remove();
    const capa = document.createElement('div');
    capa.id = '__marcas';
    // Los diálogos de Material viven en la capa superior del navegador (popover): la capa de marcas también, para quedar encima.
    capa.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;z-index:2147483000';
    const faltan = [];
    for (const m of marcas) {
      const el = this.buscar(m);
      if (!el) { faltan.push(m.n); continue; }
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) { faltan.push(m.n); continue; }
      const caja = document.createElement('div');
      caja.style.cssText = 'position:fixed;left:' + (r.left - 4) + 'px;top:' + (r.top - 4) + 'px;width:' + (r.width + 8) + 'px;height:' + (r.height + 8) + 'px;border:2px solid #d9480f;border-radius:8px;box-sizing:border-box;background:rgba(217,72,15,.06)';
      const n = document.createElement('div');
      n.textContent = m.n;
      n.style.cssText = 'position:fixed;left:' + (r.left - 18) + 'px;top:' + (r.top - 18) + 'px;width:26px;height:26px;border-radius:50%;background:#d9480f;color:#fff;font:700 14px/26px Inter,Arial,sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.35);border:2px solid #fff';
      capa.append(caja, n);
    }
    document.body.append(capa);
    try { capa.popover = 'manual'; capa.showPopover(); } catch { /* navegador sin popover: queda por z-index */ }
    return faltan;
  }
};
`;

/* ---------- Chrome + CDP ---------- */
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PUERTO}`,
  `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'atencion-'))}`, 'about:blank'
], { stdio: 'ignore' });

async function conectar() {
  for (let i = 0; i < 40; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json();
      const pag = lista.find((t) => t.type === 'page');
      if (pag) return pag.webSocketDebuggerUrl;
    } catch { /* aún no responde */ }
    await dormir(250);
  }
  throw new Error('No se pudo conectar con Chrome');
}

const ws = new WebSocket(await conectar());
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pendientes = new Map();
const sinSimular = new Set();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendientes.has(m.id)) { pendientes.get(m.id)(m.result ?? m.error); pendientes.delete(m.id); }
  if (m.method === 'Fetch.requestPaused') {
    const { requestId, request } = m.params;
    const { codigo, cuerpo, desconocida } = responderApi(request.url, request.method);
    if (desconocida) sinSimular.add(`${request.method} ${new URL(request.url).pathname}`);
    ws.send(JSON.stringify({
      id: ++id, method: 'Fetch.fulfillRequest',
      params: {
        requestId, responseCode: codigo,
        responseHeaders: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }],
        body: Buffer.from(JSON.stringify(cuerpo)).toString('base64')
      }
    }));
  }
};
const cdp = (method, params = {}) => new Promise((res) => { const n = ++id; pendientes.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
const evalJs = (expression) => cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });

await cdp('Page.enable');
// Toda petición a la API se responde aquí: ninguna llega al proxy ni a QA.
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api-casilda/*' }] });

const aSerializable = (m) => ({ ...m, texto: m.texto ? { fuente: m.texto.source, banderas: m.texto.flags } : undefined });
let guionSesion = null;

try {
  for (const c of capturas.filter((x) => x.archivo.includes(FILTRO))) {
    if (guionSesion) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: guionSesion });
    const s = SESIONES[c.rol || 'ADMIN'];
    guionSesion = (await cdp('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('userSession', ${JSON.stringify(JSON.stringify(s))});`
    })).identifier;

    await cdp('Emulation.setDeviceMetricsOverride', { width: c.ancho, height: c.alto, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: 'about:blank' });
    await cdp('Page.navigate', { url: BASE + c.ruta });
    await dormir(c.espera ?? 3500);
    await evalJs(AYUDANTES);
    for (const paso of c.pasos ?? []) {
      const r = await evalJs(`(async()=>{ ${paso.startsWith('__h') ? 'await ' : ''}${paso} })()`);
      if (r?.exceptionDetails) console.warn(`  [${c.archivo}] paso con error:`, paso.slice(0, 70), '→', r.exceptionDetails.exception?.description?.split('\n')[0]);
      await dormir(650);
    }
    await dormir(800);
    if (c.completa) {
      const alto = (await evalJs('Math.max(document.body.scrollHeight, document.querySelector("mat-sidenav-content")?.scrollHeight||0, document.documentElement.scrollHeight)')).result?.value;
      await cdp('Emulation.setDeviceMetricsOverride', { width: c.ancho, height: Math.min(Math.max((alto || c.alto) + 70, c.alto), 3400), deviceScaleFactor: 1, mobile: false });
      await dormir(700);
    }
    if (c.ver) {
      await evalJs(`__h.ver(${JSON.stringify(c.ver)})`);
    } else {
      await evalJs('window.scrollTo(0,0); document.querySelectorAll("mat-sidenav-content, .mat-drawer-content, main").forEach(e=>e.scrollTop=0)');
    }
    await dormir(450);
    if (c.marcas?.length) {
      const rm = await evalJs(`__h.marcar(${JSON.stringify(c.marcas.map(aSerializable))})`);
      if (rm.result?.value?.length) console.warn(`  [${c.archivo}] marcas sin elemento:`, rm.result.value.join(', '));
      await dormir(200);
    }
    // Recorte: solo el área de contenido (sin menú lateral ni cabecera); en los modales, solo el diálogo.
    let clip;
    const caja = await evalJs(`(()=>{const l=[...document.querySelectorAll('mat-dialog-container')]; const d=l[l.length-1]; if(!d) return null; const r=d.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height}})()`);
    if (caja.result?.value && !c.sinRecorteModal) {
      const { x, y, w, h } = caja.result.value;
      clip = { x: Math.max(0, x - 28), y: Math.max(0, y - 28), width: w + 56, height: h + 56, scale: 1 };
    } else if (!c.sinRecorte) {
      const alto = (await evalJs('window.innerHeight')).result?.value ?? c.alto;
      clip = { x: 262, y: 64, width: c.ancho - 262, height: alto - 64, scale: 1 };
    }
    const r = await cdp('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) });
    fs.writeFileSync(path.join(salida, c.archivo), Buffer.from(r.data, 'base64'));
    console.log(`OK ${c.ruta} -> ${c.archivo}`);
  }
  if (sinSimular.size) console.warn('Peticiones sin respuesta simulada (se respondió vacío):\n  ' + [...sinSimular].sort().join('\n  '));
} finally {
  ws.close();
  chrome.kill();
}
process.exit(0);
