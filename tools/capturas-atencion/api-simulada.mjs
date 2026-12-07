/**
 * Respuestas simuladas de la API para las capturas del manual de Equipo de
 * Atención. Personas, documentos, teléfonos y relatos son evidentemente
 * ficticios. Las escrituras (POST, PUT, DELETE) responden éxito sin guardar.
 */
const DIA = 86400000;
const dos = (n) => String(n).padStart(2, '0');
const fecha = (dias, hora = '09:00') => {
  const d = new Date(Date.now() + dias * DIA);
  return { d, dmy: `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`, ymd: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, hora };
};
const dmyHora = (dias, hora) => { const f = fecha(dias, hora); return `${f.dmy} ${hora}`; };
const iso = (dias, hora) => { const f = fecha(dias, hora); return `${f.ymd}T${hora}:00`; };

const m = (...nombres) => nombres.map((nombre, i) => ({ id: i + 1, nombre }));
const mc = (...pares) => pares.map(([codigo, nombre], i) => ({ id: i + 1, codigo, nombre }));

export const MAESTROS = {
  'tipos-identificacion': mc(['CC', 'Cédula de ciudadanía'], ['TI', 'Tarjeta de identidad'], ['CE', 'Cédula de extranjería'], ['PA', 'Pasaporte']),
  'identidades-genero': m('Mujer', 'Hombre', 'Mujer trans', 'Hombre trans', 'No binaria', 'Prefiere no responder'),
  'cargos': m('Docente', 'Coordinación de bienestar', 'Jefatura de departamento', 'Personal administrativo'),
  'campus': m('Ciudad Universitaria', 'Ciudadela Robledo', 'Área de la Salud', 'Sede Oriente'),
  'unidades-administrativas': m('Dirección de Bienestar Universitario', 'Vicerrectoría de Docencia', 'Secretaría General'),
  'unidades-academicas': m('Facultad de Ciencias Sociales y Humanas', 'Facultad de Ingeniería', 'Facultad de Medicina', 'Facultad Nacional de Salud Pública'),
  'tipos-solicitud': m('Directa', 'Indirecta'),
  'medio-solicitud': m('Presencial', 'Virtual'),
  'vinculos-udea': m('Estudiante de pregrado', 'Estudiante de posgrado', 'Docente', 'Personal administrativo', 'Contratista', 'Egresado', 'Sin vínculo', 'Otro'),
  'vinculos-agresor-victima': m('Compañero de clase', 'Docente', 'Jefe o superior', 'Pareja o expareja', 'Desconocido', 'Otro'),
  'tipos-correo': m('Institucional', 'Personal'),
  'tipos-telefono': m('Celular', 'Fijo'),
  'tipos-asignacion': m('Prioritaria', 'Ordinaria', 'Seguimiento'),
  'tipos-servicio': m('Psicología', 'Jurídico', 'Dupla psicojurídica'),
  'resultados-contacto-telefonico': m('Contesta y se concerta cita', 'No contesta', 'Número equivocado', 'Contesta y desiste'),
  'motivos-estado-cita': m('Solicitud de la persona usuaria', 'Cruce de agenda de la profesional', 'Fuerza mayor')
};

export const GRUPOS = [
  { id: 7, nombre: 'Dupla psicojurídica A (ejemplo)', activo: true, idTipoServicio: 3 },
  { id: 8, nombre: 'Psicóloga de ejemplo Uno', activo: true, idTipoServicio: 1 },
  { id: 9, nombre: 'Abogada de ejemplo Dos', activo: true, idTipoServicio: 2 }
];

const PERSONAS = [
  ['Ana', 'María', 'Ejemplo', 'Uno', '1000000001', 'Mujer', 'Estudiante de pregrado'],
  ['Luisa', '', 'Ejemplo', 'Dos', '1000000002', 'Mujer', 'Estudiante de posgrado'],
  ['Carla', 'Inés', 'Ejemplo', 'Tres', '1000000003', 'Mujer', 'Personal administrativo'],
  ['Sara', '', 'Ejemplo', 'Cuatro', '1000000004', 'Mujer trans', 'Estudiante de pregrado'],
  ['Marta', 'Lucía', 'Ejemplo', 'Cinco', '1000000005', 'Mujer', 'Docente'],
  ['Elena', '', 'Ejemplo', 'Seis', '1000000006', 'No binaria', 'Estudiante de pregrado']
];
const nombreDe = (p) => [p[0], p[1], p[2], p[3]].filter(Boolean).join(' ');

function solicitud(n, { profesional = null, tipoAsignacion = null, estado = 'Sin asignar', dias = -1, hora = '09:15', indirecta = false, reparto = null } = {}) {
  const p = PERSONAS[n - 1];
  return {
    id: n, codigo: `SOL-${n}`, tipoSolicitud: indirecta ? 'Indirecta' : 'Directa', estado,
    idEstadoSolicitud: profesional ? 2 : 1, profesional, tipoAsignacion,
    fechaCreacion: iso(dias, hora),
    fechaHoraReparto: reparto ? iso(reparto[0], reparto[1]) : null, fechaReparto: reparto ? fecha(reparto[0]).ymd : null,
    tipoDocumentoId: 1, tipoDocumento: 'CC', numeroDocumento: p[4], documentoSolicitante: p[4],
    nombreSolicitante: nombreDe(p), fechaNacimiento: '2001-05-10',
    primerNombre: p[0], segundoNombre: p[1], primerApellido: p[2], segundoApellido: p[3],
    identidadGeneroId: 1, identidadGenero: p[5], vinculoUniversidadId: 1, vinculoUniversidad: p[6],
    celular: `300000000${n}`, telefonoAlterno: '', correoInstitucional: `persona.ejemplo${n}@udea.edu.co`, correoPersonal: '',
    correos: [{ tipoId: 1, tipo: 'Institucional', correo: `persona.ejemplo${n}@udea.edu.co` }],
    telefonos: [{ tipoId: 1, tipo: 'Celular', telefono: `300000000${n}` }],
    observacionesTelefono: 'Prefiere llamadas después de las 2 p. m.', observacionesCorreo: null,
    medioSolicitudId: 1, medioSolicitud: 'Presencial',
    descripcionHechos: 'Texto de ejemplo: la persona solicita orientación y acompañamiento por una situación ocurrida en un espacio académico.',
    lugarOcurrencia: 'Ciudad Universitaria - Facultad de ejemplo - Bloque 00 - Aula 000',
    agresorIdentificacion: null, agresorNombre: 'Persona señalada (ejemplo)',
    agresorVinculoUdeaId: 3, agresorVinculoUdea: 'Docente', agresorOtroVinculoUdea: null,
    agresorVinculoVictimaId: 2, agresorVinculoVictima: 'Docente', agresorOtroVinculoVictima: null,
    agresorCorreo: null, agresorRemitirUad: 'no', evidenciasResumen: null,
    remitentePrimerNombre: indirecta ? 'Persona' : '', remitenteSegundoNombre: '', remitentePrimerApellido: indirecta ? 'Remitente' : '', remitenteSegundoApellido: '',
    remitenteCargoId: indirecta ? 1 : null, remitenteCampusId: indirecta ? 1 : null, remitenteCampus: 'Ciudad Universitaria',
    remitenteUnidadAdministrativaId: indirecta ? 1 : null, remitenteUnidadAcademicaId: indirecta ? 1 : null,
    remitenteUnidadAcademica: 'Facultad de ejemplo', remitenteUnidadAdministrativa: 'Dirección de Bienestar Universitario',
    remitenteTipoDocumentoId: indirecta ? 1 : null, remitenteNumeroDocumento: indirecta ? '1000000099' : ''
  };
}

const DUPLA = GRUPOS[0].nombre;
const PSICO = GRUPOS[1].nombre;
export const SOLICITUDES = [
  solicitud(6, { dias: 0, hora: '08:40' }),
  solicitud(5, { dias: -1, hora: '16:05', indirecta: true }),
  solicitud(4, { profesional: DUPLA, tipoAsignacion: 'Prioritaria', estado: 'Asignada', dias: -2, reparto: [-1, '10:20'] }),
  solicitud(3, { profesional: PSICO, tipoAsignacion: 'Ordinaria', estado: 'Asignada', dias: -4, reparto: [-3, '09:00'] }),
  solicitud(2, { profesional: DUPLA, tipoAsignacion: 'Ordinaria', estado: 'Asignada', dias: -6, reparto: [-5, '14:30'] }),
  solicitud(1, { profesional: PSICO, tipoAsignacion: 'Seguimiento', estado: 'Cerrado', dias: -30, reparto: [-29, '11:00'] })
];

const CONTACTOS = {
  4: [],
  3: [{ fecha: iso(-2, '10:30'), jornada: 'Mañana', resultado: 'No contesta', observacion: 'Se llama al celular registrado. No hay respuesta; se intentará en la tarde.' }],
  2: [
    { fecha: iso(-4, '09:10'), jornada: 'Mañana', resultado: 'No contesta', observacion: 'Sin respuesta en el primer intento.' },
    { fecha: iso(-3, '15:20'), jornada: 'Tarde', resultado: 'Contesta y se concerta cita', observacion: 'Se acuerda cita presencial.' }
  ]
};
const ULTIMA_CITA = {
  4: { fechaCita: null, estadoCita: null, tieneCitaProgramada: false },
  3: { fechaCita: null, estadoCita: null, tieneCitaProgramada: false },
  2: { fechaCita: dmyHora(2, '14:00'), estadoCita: 'Programada', tieneCitaProgramada: true }
};

function cita(id, n, { dias, hora, estado = [1, 'Programada'], tipo = 'INICIAL', casoId = null, codigoCaso = null, tieneCaso = false, profesional = DUPLA }) {
  const p = PERSONAS[n - 1];
  return {
    id, solicitudId: n, codigoSolicitud: `SOL-${n}`, casoId, codigoCaso, solicitudTieneCaso: tieneCaso, tipoAtencion: tipo,
    nombreSolicitante: nombreDe(p), tipoDocumento: 'CC', documento: p[4],
    fechaCita: dmyHora(dias, hora), idEstadoCita: estado[0], estadoCita: estado[1],
    tipoSolicitud: 'Directa', unidadAdministrativa: '', profesional,
    unidadAcademica: 'Facultad de ejemplo', campus: 'Ciudad Universitaria', identidadGenero: p[5],
    celular: `300000000${n}`, telefonoAlterno: '', correoInstitucional: `persona.ejemplo${n}@udea.edu.co`, correoPersonal: ''
  };
}
export const CITAS = [
  cita(21, 2, { dias: 2, hora: '14:00' }),
  cita(20, 4, { dias: -1, hora: '10:00' }),
  cita(19, 3, { dias: -2, hora: '09:00', estado: [4, 'Atendida'], profesional: PSICO }),
  cita(18, 1, { dias: -1, hora: '15:00', tipo: 'SEGUIMIENTO', casoId: 31, codigoCaso: 'CAS-2026-000031', tieneCaso: true, profesional: PSICO }),
  cita(17, 5, { dias: -3, hora: '11:00', estado: [4, 'Atendida'], tipo: 'SEGUIMIENTO', casoId: 30, codigoCaso: 'CAS-2026-000030', tieneCaso: true }),
  cita(16, 6, { dias: -6, hora: '08:00', estado: [5, 'Inasistencia'] }),
  cita(15, 5, { dias: -9, hora: '16:00', estado: [2, 'Cancelada'] })
];

const pagina = (content) => ({ content, totalElements: content.length, totalPages: 1, size: 10, number: 0 });

/** Rutas propias de «Casos» y de la primera atención; se completan en `api-casos.mjs`. */
let extra = () => null;
export const registrarRutas = (fn) => { extra = fn; };

export function responderApi(url, metodo) {
  const u = new URL(url);
  const ruta = u.pathname.replace(/^.*\/api-casilda/, '');
  const ok = (cuerpo, codigo = 200) => ({ codigo, cuerpo });

  const propia = extra(ruta, metodo, u, { ok, pagina });
  if (propia) return propia;

  const maestro = ruta.match(/^\/maestros\/([\w-]+)$/);
  if (maestro && metodo === 'GET') {
    return MAESTROS[maestro[1]] ? ok(MAESTROS[maestro[1]]) : { codigo: 200, cuerpo: [], desconocida: true };
  }
  if (ruta === '/solicitudes/grupos-profesionales') return ok(GRUPOS);
  if (ruta.startsWith('/personas/documento/')) {
    return ok({
      tipoDocumentoId: 1, numeroDocumento: '1000000001', fechaNacimiento: '2001-05-10',
      primerNombre: 'Ana', segundoNombre: 'María', primerApellido: 'Ejemplo', segundoApellido: 'Uno',
      correos: [{ tipoId: 1, tipo: 'Institucional', correo: 'persona.ejemplo1@udea.edu.co' }],
      telefonos: [{ tipoId: 1, tipo: 'Celular', telefono: '3000000001' }]
    });
  }
  if (ruta === '/solicitudes/acompanamiento/paginado') {
    const asignadas = u.searchParams.get('idEstadoSolicitud') === '2';
    return ok(pagina(asignadas ? SOLICITUDES.filter((s) => [4, 3, 2].includes(s.id)) : SOLICITUDES));
  }
  const sol = ruta.match(/^\/solicitudes\/acompanamiento\/(\d+)(?:\/([\w-]+))?$/);
  if (sol) {
    const n = Number(sol[1]);
    const base = SOLICITUDES.find((s) => s.id === n) ?? SOLICITUDES[0];
    if (sol[2] === 'contactos') return ok(CONTACTOS[n] ?? []);
    if (sol[2] === 'ultima-cita') return ok(ULTIMA_CITA[n] ?? ULTIMA_CITA[4]);
    if (sol[2] === 'asignar') return ok({ ...base, estado: 'Asignada', profesional: DUPLA, estadoCorreoReparto: 'ENVIADO' });
    if (sol[2] === 'contacto') return ok({ fecha: iso(0, '10:00'), resultado: 'Contesta y se concerta cita', observacion: '', citaCreada: true, fechaCita: dmyHora(3, '10:00') });
    // El formulario de atención espera el nombre completo del tipo de documento y los datos de residencia.
    return ok({
      ...base, tipoDocumento: 'Cédula de ciudadanía', tipoServicio: 'Dupla psicojurídica', discapacidades: [],
      idDepartamentoResidencia: 1, idCiudadResidencia: 1, direccionResidencia: 'Calle 00 # 00 - 00'
    });
  }
  if (ruta === '/solicitudes/acompanamiento' && metodo === 'POST') return ok({ ...SOLICITUDES[0], id: 12, codigo: 'SOL-12' }, 201);
  if (ruta === '/citas/paginado') return ok(pagina(CITAS));
  if (/^\/citas\/\d+\/(reprogramar|cancelar|resultado)$/.test(ruta)) return ok(CITAS[0]);

  return { codigo: 200, cuerpo: metodo === 'GET' ? [] : {}, desconocida: true };
}
