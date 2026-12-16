/**
 * Lista de capturas del manual de Equipo de Atención.
 * Cada entrada: archivo, ruta inicial, tamaño, pasos (código que corre en la
 * página) y marcas numeradas ({ n, sel | texto(+tag), i? }).
 */
const J = JSON.stringify;
const clic = (ref) => `__h.clic(${J(ref)})`;
const clicTexto = (sel, patron) => `__h.clicTexto(${J(sel)}, ${J(patron)})`;
const elegir = (ref, texto) => `__h.elegir(${J(ref)}, ${J(texto)})`;
const escribir = (ref, v) => `__h.escribir(${J(ref)}, ${J(v)})`;
const esperar = (ms) => `__h.esperar(${ms})`;
const pestana = (patron) => clicTexto('[role=tab]', patron);
const abrirMenu = `(()=>{ if(!document.getElementById('section-atencion')) document.getElementById('toggle-atencion')?.click() })()`;

const W = 1440;
/** Las bandejas tienen muchas columnas: con menos ancho la de «Acciones» queda fuera de la vista. */
const ANCHA = 1760;

/* ---------- Solicitud de acompañamiento ---------- */
const radio = (grupo, valor) => clic(`${grupo} mat-radio-button[value="${valor}"] input`);
const solicitudDirecta = [
  radio('#acomp-tipoReporte', 'directa'),
  radio('#acomp-medioSolicitud', 'presencial'),
  elegir('acomp-tipoDocumento', 'Cédula de ciudadanía'),
  escribir('acomp-numeroDocumento', '1000000001'),
  clic('button[aria-label="Buscar por documento a la persona que requiere atención"]'),
  esperar(900),
  elegir('acomp-identidadGenero', 'Mujer'),
  elegir('acomp-vinculoUniversidad', 'Estudiante de pregrado')
];
const hechos = [
  radio('mat-radio-group[formcontrolname="tipoLugar"]', 'interno'),
  elegir('acomp-sedeCampus', 'Ciudad Universitaria'),
  escribir('acomp-facultad', 'Facultad de ejemplo'),
  escribir('acomp-bloque', 'Bloque 00'),
  escribir('acomp-espacio', 'Aula 000'),
  escribir('acomp-descripcionHechos', 'Texto de ejemplo: la persona solicita orientación y acompañamiento por una situación ocurrida en un espacio académico.')
];
const agresor = [
  escribir('acomp-agresorPrimerNombre', 'Persona'),
  escribir('acomp-agresorPrimerApellido', 'Señalada'),
  elegir('acomp-agresorVinculoUniversidad', 'Docente'),
  elegir('acomp-agresorVinculoVictima', 'Docente')
];

/* ---------- Primera atención (se entra desde la cita 20) ---------- */
const abrirPrimeraAtencion = [clic('button[aria-label^="Abrir el registro de primera atención para la cita 20"]'), esperar(3500)];
// El formulario crea su propio <input type="file"> y lo abre: aquí se le entrega un PDF de ejemplo en vez de abrir el explorador.
const cargarConsentimiento = `(()=>{
  const original = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    if (this.type !== 'file') return original.call(this);
    const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(2048)], 'consentimiento-ejemplo.pdf', { type: 'application/pdf' }));
    this.files = dt.files; this.dispatchEvent(new Event('change', { bubbles: true }));
  };
  document.querySelector('.button-container button.action-btn').click();
  HTMLInputElement.prototype.click = original;
})()`;
const registroAtencion = [pestana('Registro de atención'), esperar(500), elegir('mat-select[formcontrolname="tipoServicio"]', 'Dupla psicojurídica'), elegir('mat-select[formcontrolname="lugarEntrevista"]', 'Oficina de Casilda'), cargarConsentimiento, esperar(600)];
const documentacion = [pestana('Documentación del caso'), esperar(500), clic('mat-radio-group[formcontrolname="violenciaGenero"] mat-radio-button input'), esperar(500), elegir('mat-select[formcontrolname="queForma"]', 'Presencial'), elegir('mat-select[formcontrolname="ambitoOcurrencia"]', 'Académico')];

export const capturas = [
  {
    archivo: '01-menu.png', ruta: '/inicio', ancho: W, alto: 700, sinRecorte: true,
    pasos: [abrirMenu],
    marcas: [
      { n: 1, sel: '#toggle-atencion' },
      { n: 2, sel: '#section-atencion a', i: 0 },
      { n: 3, sel: '#section-atencion a', i: 1 },
      { n: 4, sel: '#section-atencion a', i: 2 },
      { n: 5, sel: '#section-atencion a', i: 3 },
      { n: 6, sel: '#section-atencion a', i: 4 }
    ]
  },

  /* Solicitud */
  {
    archivo: '02-solicitud-inicio.png', ruta: '/solicitud-acompanamiento', ancho: W, alto: 620,
    marcas: [{ n: 1, sel: '.top-selectors-grid .profile-selector', i: 0 }, { n: 2, sel: '.top-selectors-grid .profile-selector', i: 1 }]
  },
  {
    archivo: '03-solicitud-solicitante.png', ruta: '/solicitud-acompanamiento', ancho: W, alto: 1050,
    pasos: solicitudDirecta, ver: '.form-section',
    marcas: [
      { n: 1, sel: 'mat-form-field:has(#acomp-numeroDocumento)' },
      { n: 2, sel: 'mat-form-field:has(#acomp-identidadGenero)' },
      { n: 3, sel: '#acomp-correos' },
      { n: 4, sel: '#acomp-telefonos' }
    ]
  },
  {
    archivo: '04-solicitud-indirecta.png', ruta: '/solicitud-acompanamiento', ancho: W, alto: 900,
    pasos: [radio('#acomp-tipoReporte', 'indirecta'), radio('#acomp-medioSolicitud', 'virtual'), esperar(500),
      escribir('acomp-remitentePrimerNombre', 'Persona'), escribir('acomp-remitentePrimerApellido', 'Remitente'),
      elegir('acomp-remitenteCargo', 'Docente'), elegir('acomp-remitenteCampus', 'Ciudad Universitaria')],
    marcas: [
      { n: 1, sel: '#sec-remitente' },
      { n: 2, sel: '#sec-persona' },
      { n: 3, sel: 'button[aria-label="Buscar a quien realiza la solicitud por documento"]' }
    ]
  },
  {
    archivo: '05-modal-correo.png', ruta: '/solicitud-acompanamiento', ancho: W, alto: 900,
    pasos: [radio('#acomp-tipoReporte', 'directa'), esperar(400), clic('button[aria-label="Agregar correo electrónico"]'), esperar(900),
      elegir('mat-select[name="tipoCorreoVal"]', 'Institucional'), escribir('input[name="correoVal"]', 'persona.ejemplo1@udea.edu.co')]
  },
  {
    archivo: '06-solicitud-hechos.png', ruta: '/solicitud-acompanamiento', ancho: W, alto: 900,
    pasos: [...solicitudDirecta, ...hechos], ver: '.hechos-card-section',
    marcas: [{ n: 1, sel: '.lugar-section' }, { n: 2, sel: '.description-section' }]
  },
  {
    archivo: '07-solicitud-agresor-evidencias.png', ruta: '/solicitud-acompanamiento', ancho: W, alto: 1150,
    pasos: [...solicitudDirecta, ...hechos, ...agresor], ver: '.victimario-card-section',
    marcas: [
      { n: 1, sel: '.victimario-card-section .spyb-grid' },
      { n: 2, sel: '.uad-section' },
      { n: 3, sel: '.upload-zone' },
      { n: 4, sel: 'mat-card-actions button[color="primary"]' }
    ]
  },
  {
    archivo: '08-solicitud-errores.png', ruta: '/solicitud-acompanamiento', ancho: W, alto: 820,
    pasos: [radio('#acomp-tipoReporte', 'directa'), esperar(400), clic('mat-card-actions button[color="primary"]'), esperar(600)],
    marcas: [{ n: 1, sel: 'app-resumen-errores .resumen-errores' }]
  },
  {
    archivo: '09-modal-solicitud-creada.png', ruta: '/solicitud-acompanamiento', ancho: W, alto: 900,
    pasos: [...solicitudDirecta, ...hechos, clic('mat-card-actions button[color="primary"]'), esperar(1500)]
  },

  /* Bandeja de reparto */
  {
    archivo: '10-reparto-bandeja.png', ruta: '/consulta', ancho: ANCHA, alto: 760,
    marcas: [
      { n: 1, sel: 'mat-select[aria-label="Filtrar por estado de la solicitud"]' },
      { n: 2, sel: '.badge-esperando' },
      { n: 3, sel: 'button[aria-label^="Ver el detalle de la solicitud"]' },
      { n: 4, sel: '.btn-action-repartir' },
      { n: 5, sel: '.btn-action-ver' },
      { n: 6, sel: '.btn-action-editar' },
      { n: 7, sel: 'mat-paginator' }
    ]
  },
  {
    archivo: '11-reparto-detalle.png', ruta: '/consulta', ancho: ANCHA, alto: 760,
    pasos: [clic('button[aria-label^="Ver el detalle de la solicitud"]'), esperar(600)],
    marcas: [{ n: 1, sel: '#detalle-SOL-6' }]
  },
  {
    archivo: '12-modal-reparto.png', ruta: '/consulta', ancho: W, alto: 900,
    pasos: [clic('.btn-action-repartir'), esperar(1200),
      elegir('mat-select[formcontrolname="idTipoAsignacion"]', 'Prioritaria'),
      elegir('mat-select[formcontrolname="idTipoServicio"]', 'Dupla psicojurídica'),
      elegir('mat-select[formcontrolname="grupoProfesionalId"]', 'Dupla psicojurídica A'),
      escribir('textarea[formcontrolname="observaciones"]', 'Solicitud prioritaria. La persona prefiere contacto en la tarde.')],
    marcas: [
      { n: 1, sel: 'mat-form-field:has(mat-select[formcontrolname="idTipoAsignacion"])' },
      { n: 2, sel: 'mat-form-field:has(mat-select[formcontrolname="idTipoServicio"])' },
      { n: 3, sel: 'mat-form-field:has(mat-select[formcontrolname="grupoProfesionalId"])' },
      { n: 4, sel: 'mat-form-field:has(textarea[formcontrolname="observaciones"])' },
      { n: 5, sel: 'button.btn-confirm' }
    ]
  },
  {
    archivo: '13-modal-reparto-realizado.png', ruta: '/consulta', ancho: W, alto: 900,
    pasos: [clic('.btn-action-repartir'), esperar(1200),
      elegir('mat-select[formcontrolname="idTipoAsignacion"]', 'Prioritaria'),
      elegir('mat-select[formcontrolname="idTipoServicio"]', 'Dupla psicojurídica'),
      elegir('mat-select[formcontrolname="grupoProfesionalId"]', 'Dupla psicojurídica A'),
      escribir('textarea[formcontrolname="observaciones"]', 'Solicitud prioritaria.'),
      clic('button.btn-confirm'), esperar(1500)]
  },
  {
    archivo: '14-modal-detalle-solicitud.png', ruta: '/consulta', ancho: W, alto: 900,
    pasos: [clic('.btn-action-ver'), esperar(1500)],
    marcas: [{ n: 1, sel: 'mat-dialog-container [role=tab]', i: 0 }, { n: 2, sel: 'mat-dialog-container [role=tab]', i: 1 }, { n: 3, sel: 'mat-dialog-container [role=tab]', i: 2 }]
  },

  /* Bandeja de contacto */
  {
    archivo: '15-contacto-bandeja.png', ruta: '/mis-asignaciones', ancho: ANCHA, alto: 640,
    marcas: [
      { n: 1, sel: 'mat-select[aria-label="Filtrar por cita sin agendar"]' },
      { n: 2, sel: '.cita-vacia' },
      { n: 3, sel: '.btn-action-contactar' },
      { n: 4, sel: '.btn-action-historial' },
      { n: 5, sel: '.btn-action-desistir' }
    ]
  },
  {
    archivo: '16-modal-contacto.png', ruta: '/mis-asignaciones', ancho: W, alto: 950,
    pasos: [clic('.btn-action-contactar'), esperar(1300),
      elegir('mat-select[formcontrolname="resultado"]', 'Contesta y se concerta cita'),
      escribir('textarea[formcontrolname="observacion"]', 'La persona contesta y acuerda cita presencial.'), esperar(400)],
    marcas: [
      { n: 1, sel: 'mat-form-field:has(mat-select[formcontrolname="resultado"])' },
      { n: 2, sel: 'mat-form-field:has(textarea[formcontrolname="observacion"])' },
      { n: 3, sel: 'mat-form-field:has(input[formcontrolname="fechaCita"])' },
      { n: 4, sel: '.btn-save' }
    ]
  },
  {
    archivo: '17-modal-historial-contacto.png', ruta: '/mis-asignaciones', ancho: W, alto: 900,
    pasos: [`document.querySelectorAll('.btn-action-historial')[2].click()`, esperar(1300)]
  },
  {
    archivo: '18-modal-desistimiento.png', ruta: '/mis-asignaciones', ancho: W, alto: 900,
    pasos: [clic('.btn-action-desistir'), esperar(1300)]
  },

  /* Citas */
  {
    archivo: '19-citas.png', ruta: '/cita', ancho: W, alto: 820,
    marcas: [
      { n: 1, sel: 'button[aria-label^="Reprogramar la cita"]' },
      { n: 2, sel: 'button[aria-label^="Cancelar la cita"]' },
      { n: 3, sel: 'button[aria-label^="Abrir el registro de primera atención para la cita 20"]' },
      { n: 4, sel: 'button[aria-label^="Registrar inasistencia de la cita 20"]' },
      { n: 5, sel: 'button[aria-label^="Marcar como atendida"]' },
      { n: 6, sel: 'button[aria-label^="Registrar atención de seguimiento"]' }
    ]
  },
  { archivo: '20-modal-reprogramar.png', ruta: '/cita', ancho: W, alto: 900, pasos: [clic('button[aria-label^="Reprogramar la cita"]'), esperar(1200), elegir('mat-select[formcontrolname="idMotivoEstadoCita"]', 'Solicitud de la persona')] },
  { archivo: '21-modal-cancelar.png', ruta: '/cita', ancho: W, alto: 900, pasos: [clic('button[aria-label^="Cancelar la cita"]'), esperar(1200), elegir('mat-select[formcontrolname="idMotivoEstadoCita"]', 'Fuerza mayor')] },
  { archivo: '22-modal-cita-atendida.png', ruta: '/cita', ancho: W, alto: 900, pasos: [clic('button[aria-label^="Marcar como atendida"]'), esperar(900)] },
  { archivo: '23-modal-inasistencia.png', ruta: '/cita', ancho: W, alto: 900, pasos: [clic('button[aria-label^="Registrar inasistencia de la cita 20"]'), esperar(900)] },

  /* Primera atención */
  {
    archivo: '24-primera-atencion-persona.png', ruta: '/cita', ancho: W, alto: 1000,
    pasos: abrirPrimeraAtencion,
    marcas: [
      { n: 1, sel: 'header.form-view-header button' },
      { n: 2, sel: '.mat-mdc-tab-header' },
      { n: 3, sel: 'button[aria-label="Agregar discapacidad"]' },
      { n: 4, sel: 'mat-card-actions button[color="primary"]' }
    ]
  },
  {
    archivo: '25-primera-atencion-registro.png', ruta: '/cita', ancho: W, alto: 760,
    pasos: [...abrirPrimeraAtencion, ...registroAtencion],
    marcas: [
      { n: 1, sel: 'mat-form-field:has(mat-select[formcontrolname="tipoServicio"])' },
      { n: 2, sel: 'mat-form-field:has(mat-select[formcontrolname="lugarEntrevista"])' },
      { n: 3, sel: '.button-container' }
    ]
  },
  {
    archivo: '26-primera-atencion-documentacion.png', ruta: '/cita', ancho: W, alto: 1150,
    pasos: [...abrirPrimeraAtencion, ...registroAtencion, ...documentacion],
    marcas: [
      { n: 1, sel: 'mat-radio-group[formcontrolname="violenciaGenero"]' },
      { n: 2, sel: 'mat-form-field:has(mat-select[formcontrolname="queForma"])' },
      { n: 3, sel: 'button[aria-label="Agregar hechos"]' },
      { n: 4, sel: 'mat-card-actions button[color="primary"]' }
    ]
  },
  {
    archivo: '27-modal-caso-registrado.png', ruta: '/cita', ancho: W, alto: 900,
    pasos: [...abrirPrimeraAtencion, ...registroAtencion, ...documentacion, clic('mat-card-actions button[color="primary"]'), esperar(1800)]
  },
  {
    archivo: '28-primera-atencion-vbg.png', ruta: '/cita', ancho: W, alto: 740,
    pasos: [...abrirPrimeraAtencion, ...documentacion, pestana('^\\s*VBG'), esperar(600),
      `document.querySelectorAll('.vbg-card mat-radio-button input')[0].click()`, esperar(400)],
    marcas: [{ n: 1, sel: '.vbg-card', i: 0 }, { n: 2, sel: '.vbg-card', i: 2 }]
  },
  {
    archivo: '29-modal-hecho.png', ruta: '/cita', ancho: W, alto: 900,
    pasos: [...abrirPrimeraAtencion, pestana('Documentación del caso'), esperar(500), clic('button[aria-label="Agregar hechos"]'), esperar(1000)]
  },
  {
    archivo: '30-modal-presunto-agresor.png', ruta: '/cita', ancho: W, alto: 900,
    pasos: [...abrirPrimeraAtencion, pestana('Presunto agresor'), esperar(500), clic('button[aria-label="Agregar presunto agresor"]'), esperar(1000)]
  },

  /* Seguimiento de un caso existente (carga apreciaciones, acuerdos y compromisos de ejemplo) */
  {
    archivo: '31-seguimiento-registro.png', ruta: '/registro-atencion?casoId=31&citaId=18', ancho: W, alto: 760, espera: 4500,
    pasos: [pestana('Registro de atención'), esperar(600)],
    marcas: [{ n: 1, sel: 'header.form-view-header h1' }, { n: 2, sel: '.mat-mdc-tab-header' }, { n: 3, sel: 'mat-card-actions button[color="primary"]' }]
  },
  {
    archivo: '32-apreciaciones.png', ruta: '/registro-atencion?casoId=31&citaId=18', ancho: W, alto: 760, espera: 4500,
    pasos: [pestana('Apreciaciones'), esperar(600)],
    marcas: [{ n: 1, sel: 'button[aria-label="Agregar apreciación jurídica"]' }, { n: 2, sel: 'button[aria-label="Agregar apreciación psicológica"]' }]
  },
  {
    archivo: '33-acuerdos.png', ruta: '/registro-atencion?casoId=31&citaId=18', ancho: W, alto: 1100, espera: 4500, completa: true,
    pasos: [pestana('Acuerdos'), esperar(600)],
    marcas: [
      { n: 1, sel: 'mat-radio-group[aria-label="Logró llegar a un acuerdo con la persona"]' },
      { n: 2, texto: /^\s*Rutas internas\s*$/, tag: 'h3,h4,legend,.section-title,strong,span,p' },
      { n: 3, texto: /^\s*Rutas externas\s*$/, tag: 'h3,h4,legend,.section-title,strong,span,p' },
      { n: 4, sel: 'button[aria-label="Agregar remisión"]' },
      { n: 5, sel: 'app-consentimiento-acuerdos' }
    ]
  },
  {
    archivo: '34-compromisos.png', ruta: '/registro-atencion?casoId=31&citaId=18', ancho: W, alto: 760, espera: 4500,
    pasos: [pestana('Compromisos'), esperar(600)],
    marcas: [{ n: 1, sel: 'button[aria-label="Agregar compromiso de la persona"]' }, { n: 2, sel: 'button[aria-label="Agregar compromiso del profesional"]' }]
  },
  {
    archivo: '35-seguimientos.png', ruta: '/registro-atencion?casoId=31&citaId=18', ancho: W, alto: 560, espera: 4500,
    pasos: [pestana('Seguimientos'), esperar(600)]
  },
  {
    archivo: '36-estado-caso.png', ruta: '/registro-atencion?casoId=31&citaId=18', ancho: W, alto: 560, espera: 4500,
    pasos: [pestana('Estado del Caso'), esperar(600)],
    marcas: [{ n: 1, sel: 'mat-form-field:has(mat-select[formcontrolname="estadosCaso"])' }]
  },

  /* Casos */
  {
    archivo: '37-casos.png', ruta: '/registro-atencion', ancho: ANCHA, alto: 700,
    marcas: [
      { n: 1, sel: 'section.filtros-casos' },
      { n: 2, sel: '.estado-etapa--seguimiento' },
      { n: 3, sel: 'button[aria-label^="Ver el historial de atenciones del caso"]' },
      { n: 4, sel: 'button[aria-label^="Agendar seguimiento para el caso"]' },
      { n: 5, sel: 'button[aria-label^="Visualizar el caso"]' },
      { n: 6, sel: 'button[aria-label^="Editar el caso"]' }
    ]
  },
  { archivo: '38-modal-historial-caso.png', ruta: '/registro-atencion', ancho: W, alto: 900, pasos: [`document.querySelectorAll('button[aria-label^="Ver el historial de atenciones del caso"]')[1].click()`, esperar(1300)] },
  { archivo: '39-modal-agendar-seguimiento.png', ruta: '/registro-atencion', ancho: W, alto: 900, pasos: [`document.querySelectorAll('button[aria-label^="Agendar seguimiento para el caso"]')[1].click()`, esperar(1200)] },
  { archivo: '40-casos-revisor.png', ruta: '/registro-atencion', ancho: ANCHA, alto: 640, rol: 'REVISOR' }
];
