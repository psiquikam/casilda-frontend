/**
 * Captura las pantallas del manual del módulo «Contenidos del inicio»
 * (`/gestion-contenidos`), con marcadores numerados que señalan dónde actuar.
 *
 * El módulo no tiene datos simulados: siempre consulta el backend. Para no
 * depender de QA ni de una cuenta real, este script responde las peticiones a
 * `/api-casilda/*` desde aquí, con contenidos de ejemplo. Nada se guarda.
 *
 * Requisitos: servidor de desarrollo corriendo (`npm start`) y Google Chrome.
 * En Node 20 hay que habilitar WebSocket:
 *   node --experimental-websocket tools/capturar-pantallas-contenidos.mjs [http://localhost:4200] [filtro]
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const salida = path.join(raiz, 'docs', 'manual-gestion-contenidos', 'img');
fs.mkdirSync(salida, { recursive: true });

const BASE = process.argv[2] || 'http://localhost:4200';
const FILTRO = process.argv[3] || '';
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PUERTO = 9334;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'gestor', exp: 4102444800 })}.firma`;
const sesion = {
  nombre: 'Persona Gestora (ejemplo)',
  email: 'gestor.ejemplo@example.org',
  rol: 'Gestor de contenidos',
  roles: ['GESTOR_CONTENIDO'],
  authorities: ['ROLE_GESTOR_CONTENIDO'],
  foto: null,
  token
};

/* ---------- Contenidos de ejemplo (misma forma que `ContenidoResponse`) ---------- */
const DIA = 86400000;
const iso = (dias) => new Date(Date.now() + dias * DIA).toISOString();
const auditoria = { eliminado: false, createdAt: iso(-40), createdBy: 'gestor.ejemplo', modifiedAt: iso(-2), modifiedBy: 'gestor.ejemplo' };
const item = (id, seccion, orden, titulo, contenido, imagen, enlace, inicio, fin) => ({
  id, seccion, orden, titulo, contenido, imagen, enlace, vigenciaInicio: iso(inicio), vigenciaFin: fin === null ? null : iso(fin), ...auditoria
});
const CONTENIDOS = [
  item(1, 'acciones', 0, 'Reportar una situación de violencia', 'Cuéntanos lo que ocurrió. Puedes hacerlo de forma anónima y tu relato se maneja bajo reserva.', 'assets/describe_tu_caso.svg', '/formulario-anonimo', -40, null),
  item(2, 'acciones', 1, 'Solicitud al equipo de atención', 'Contacta al equipo especializado para recibir orientación y acompañamiento psicosocial y jurídico.', 'assets/equipo_atencion.svg', '/login', -40, null),
  item(3, 'acciones', 2, 'Atención por Línea Alma', 'Línea de escucha y apoyo psicológico inmediato de la Universidad.', 'assets/linea_alma.svg', null, -40, null),
  item(4, 'acciones', 3, 'Jornada de orientación en campus', 'Del 15 al 19 de diciembre habrá puntos de orientación presencial en los bloques principales.', null, null, 8, 12),
  item(5, 'informacion', 0, '¿Qué es Casilda?', 'Es el sistema de la Universidad para prevenir, atender y hacer seguimiento a las violencias basadas en género.', 'assets/casilda-emblema-morado.svg', null, -40, null),
  item(6, 'informacion', 1, 'Estadísticas en VBG', 'Informes sobre la situación de las violencias basadas en género en la Universidad.', 'assets/estadisticas-vbg.svg', null, -40, null),
  item(7, 'informacion', 2, 'Campaña de noviembre', 'Actividades de la semana contra las violencias basadas en género.', 'assets/reportes_informes_indicadores.svg', null, -40, -7)
];
const vigente = (c) => new Date(c.vigenciaInicio) <= new Date() && (!c.vigenciaFin || new Date(c.vigenciaFin) >= new Date());

function responderApi(url, metodo) {
  const ruta = new URL(url).pathname.replace(/^.*\/api-casilda/, '');
  if (metodo !== 'GET') return { codigo: 200, cuerpo: {} };
  if (ruta === '/contenidos/home') return { codigo: 200, cuerpo: CONTENIDOS.filter(vigente) };
  if (ruta === '/contenidos') {
    return { codigo: 200, cuerpo: { content: CONTENIDOS, totalElements: CONTENIDOS.length, totalPages: 1, size: 100, number: 0 } };
  }
  const porId = ruta.match(/^\/contenidos\/(\d+)$/);
  if (porId) {
    const encontrado = CONTENIDOS.find((c) => c.id === Number(porId[1]));
    return encontrado ? { codigo: 200, cuerpo: encontrado } : { codigo: 404, cuerpo: { message: 'No existe' } };
  }
  return { codigo: 200, cuerpo: [] };
}

/* ---------- Pasos reutilizables (se ejecutan dentro de la página) ---------- */
const clicTexto = (sel, rx) => `(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>${rx}.test(x.textContent));e&&e.click()})()`;
const elegir = (id, texto) => `__h.elegir(${JSON.stringify(id)}, ${JSON.stringify(texto)})`;
const escribir = (id, v) => `__h.escribir(${JSON.stringify(id)}, ${JSON.stringify(v)})`;
const abrirMenu = `(()=>{ if(!document.getElementById('section-contenidos')) document.getElementById('toggle-contenidos')?.click() })()`;

const diligenciar = [
  escribir('editor-titulo', 'Taller: rutas de atención en la Universidad'),
  escribir('editor-contenido', 'Conoce a quién acudir y qué esperar en cada paso. Entrada libre, sin inscripción previa.'),
  elegir('editor-enlace', 'Reporte anónimo')
];

const capturas = [
  {
    archivo: '01-menu.png', ruta: '/gestion-contenidos', ancho: 1440, alto: 760, sinRecorte: true,
    pasos: [abrirMenu],
    marcas: [
      { n: 1, sel: '#toggle-contenidos' },
      { n: 2, sel: '#section-contenidos a' }
    ]
  },
  {
    archivo: '02-panel-inicio.png', ruta: '/inicio', ancho: 1440, alto: 260,
    marcas: [{ n: 1, texto: /Contenidos del inicio/, tag: 'main a' }]
  },
  {
    archivo: '03-listado.png', ruta: '/gestion-contenidos', ancho: 1440, alto: 900, completa: true,
    marcas: [
      { n: 1, sel: '.gestion__acciones .boton--secundario' },
      { n: 2, sel: '.gestion__acciones .boton--primario' },
      { n: 3, sel: '.gestion__aviso' },
      { n: 4, sel: '.gestion__filtros' },
      { n: 5, sel: 'app-zona-panel h2' },
      { n: 6, sel: 'app-contenido-item' },
      { n: 7, texto: /Agregar en esta sección/, tag: 'app-zona-panel a' }
    ]
  },
  {
    archivo: '04-tarjeta-listado.png', ruta: '/gestion-contenidos', ancho: 1440, alto: 640,
    marcas: [
      { n: 1, sel: 'app-contenido-item app-estado-vigencia' },
      { n: 2, sel: 'app-contenido-item .item__datos' },
      { n: 3, sel: 'app-contenido-item .item__auditoria' },
      { n: 4, sel: 'app-contenido-item .item__accion--editar' },
      { n: 5, sel: 'app-contenido-item .item__accion--eliminar' }
    ]
  },
  {
    archivo: '05-filtro-programados.png', ruta: '/gestion-contenidos', ancho: 1440, alto: 760,
    pasos: [clicTexto('.gestion__filtro', '/Programados/')],
    marcas: [
      { n: 1, texto: /Programados/, tag: '.gestion__filtro' },
      { n: 2, sel: 'app-contenido-item app-estado-vigencia' }
    ]
  },
  {
    archivo: '06-editor-nuevo.png', ruta: '/gestion-contenidos/nuevo?seccion=acciones', ancho: 1440, alto: 900, completa: true,
    pasos: diligenciar,
    marcas: [
      { n: 1, sel: 'fieldset.editor__grupo:nth-of-type(1) legend' },
      { n: 2, sel: 'fieldset.editor__grupo:nth-of-type(2) legend' },
      { n: 3, sel: 'fieldset.editor__grupo:nth-of-type(3) legend' },
      { n: 4, sel: 'fieldset.editor__grupo:nth-of-type(4) legend' },
      { n: 5, sel: '.editor__previa-pegajosa' },
      { n: 6, sel: '.editor__acciones button[type=submit]' }
    ]
  },
  {
    archivo: '07-editor-ubicacion.png', ruta: '/gestion-contenidos/nuevo?seccion=acciones', ancho: 1440, alto: 900, completa: true,
    pasos: diligenciar,
    marcas: [
      { n: 1, sel: '.editor__secciones' },
      { n: 2, sel: 'mat-form-field:has(#editor-enlace)' },
      { n: 3, sel: 'mat-form-field:has(#editor-orden)' },
      { n: 4, sel: 'mat-form-field:has(#editor-vigenciaInicio)' },
      { n: 5, sel: 'mat-form-field:has(#editor-vigenciaFin)' },
      { n: 6, sel: 'app-selector-imagen' }
    ]
  },
  {
    archivo: '08-editor-errores.png', ruta: '/gestion-contenidos/nuevo', ancho: 1440, alto: 900, completa: true,
    pasos: [`document.querySelector('.editor__acciones button[type=submit]')?.click()`],
    marcas: [
      { n: 1, sel: 'app-resumen-errores' },
      { n: 2, sel: 'mat-form-field:has(#editor-titulo)' }
    ]
  },
  {
    archivo: '09-editor-editar.png', ruta: '/gestion-contenidos/2', ancho: 1440, alto: 900, completa: true,
    marcas: [
      { n: 1, sel: 'app-selector-imagen .selector__botones' },
      { n: 2, sel: '.editor__previa-estado' },
      { n: 3, sel: '.editor__acciones button[type=submit]' }
    ]
  },
  {
    archivo: '10-modal-eliminar.png', ruta: '/gestion-contenidos', ancho: 1440, alto: 900,
    pasos: [`document.querySelector('.item__accion--eliminar')?.click()`]
  },
  {
    archivo: '11-modal-cambios-sin-guardar.png', ruta: '/gestion-contenidos/nuevo', ancho: 1440, alto: 900,
    pasos: [escribir('editor-titulo', 'Taller: rutas de atención'), `document.querySelector('.editor__volver')?.click()`]
  },
  {
    archivo: '12-portada.png', ruta: '/home', ancho: 1440, alto: 900, completa: true, sinRecorte: true, sinSesion: true,
    marcas: [
      { n: 1, sel: '#titulo-acciones' },
      { n: 2, sel: '.home__seccion a.tarjeta' },
      { n: 3, sel: '#titulo-informacion' },
      { n: 4, sel: '#titulo-informacion ~ ul article.tarjeta' }
    ]
  }
];

/* ---------- Código que corre dentro de la página ---------- */
const AYUDANTES = `
window.__h = {
  esperar: (ms) => new Promise((r) => setTimeout(r, ms)),
  async elegir(id, texto) {
    const el = document.getElementById(id);
    (el.querySelector('.mat-mdc-select-trigger') || el).click();
    await this.esperar(450);
    const op = [...document.querySelectorAll('mat-option')].find((o) => o.textContent.includes(texto));
    if (op) op.click();
    await this.esperar(350);
  },
  escribir(id, valor) {
    const el = document.getElementById(id);
    el.focus(); el.value = valor;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur'));
  },
  buscar(m) {
    if (m.sel) return document.querySelector(m.sel);
    if (m.texto) {
      const rx = new RegExp(m.texto.fuente, m.texto.banderas);
      return [...document.querySelectorAll(m.tag || '*')].filter((e) => rx.test(e.textContent)).sort((a, b) => a.textContent.length - b.textContent.length)[0];
    }
  },
  marcar(marcas) {
    document.getElementById('__marcas')?.remove();
    const capa = document.createElement('div');
    capa.id = '__marcas';
    capa.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483000';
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
    return faltan;
  }
};
`;

/* ---------- Chrome + CDP ---------- */
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PUERTO}`,
  `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'contenidos-'))}`, 'about:blank'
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
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendientes.has(m.id)) { pendientes.get(m.id)(m.result ?? m.error); pendientes.delete(m.id); }
  if (m.method === 'Fetch.requestPaused') {
    const { requestId, request } = m.params;
    const { codigo, cuerpo } = responderApi(request.url, request.method);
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
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api-casilda/*' }] });
// La portada pública se captura sin sesión, como la ve cualquier visitante.
await cdp('Page.addScriptToEvaluateOnNewDocument', {
  source: `if (location.pathname.startsWith('/home')) localStorage.removeItem('userSession'); else localStorage.setItem('userSession', ${JSON.stringify(JSON.stringify(sesion))});`
});

const aSerializable = (m) => ({ ...m, texto: m.texto ? { fuente: m.texto.source, banderas: m.texto.flags } : undefined });

try {
  for (const c of capturas.filter((x) => x.archivo.includes(FILTRO))) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: c.ancho, height: c.alto, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: 'about:blank' });
    await cdp('Page.navigate', { url: BASE + c.ruta });
    await dormir(3500);
    await evalJs(AYUDANTES);
    for (const paso of c.pasos ?? []) {
      const r = await evalJs(`(async()=>{ ${paso.startsWith('__h') ? 'await ' : ''}${paso} })()`);
      if (r?.exceptionDetails) console.warn('  paso con error:', paso.slice(0, 60), r.exceptionDetails.exception?.description?.split('\n')[0]);
      await dormir(700);
    }
    await dormir(800);
    if (c.completa) {
      const alto = (await evalJs('Math.max(document.body.scrollHeight, document.querySelector("mat-sidenav-content")?.scrollHeight||0, document.documentElement.scrollHeight)')).result?.value;
      await cdp('Emulation.setDeviceMetricsOverride', { width: c.ancho, height: Math.min(Math.max((alto || c.alto) + 70, c.alto), 3400), deviceScaleFactor: 1, mobile: false });
      await dormir(700);
    }
    await evalJs('window.scrollTo(0,0); document.querySelectorAll("mat-sidenav-content, .mat-drawer-content, main").forEach(e=>e.scrollTop=0)');
    await dormir(400);
    if (c.marcas?.length) {
      const rm = await evalJs(`__h.marcar(${JSON.stringify(c.marcas.map(aSerializable))})`);
      if (rm.result?.value?.length) console.warn('  marcas sin elemento:', rm.result.value.join(', '));
      await dormir(200);
    }
    // Recorte: solo el área de contenido (sin menú lateral ni cabecera); en los modales, solo el diálogo.
    let clip;
    const caja = await evalJs(`(()=>{const d=document.querySelector('mat-dialog-container'); if(!d) return null; const r=d.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height}})()`);
    if (caja.result?.value) {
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
} finally {
  ws.close();
  chrome.kill();
}
process.exit(0);
