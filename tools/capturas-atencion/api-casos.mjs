/**
 * Respuestas simuladas de «Casos», de la primera atención y del seguimiento,
 * y los catálogos que solo usan esos formularios. Se registran sobre
 * `api-simulada.mjs`.
 */
import { MAESTROS, SOLICITUDES, CITAS, registrarRutas } from './api-simulada.mjs';

const m = (...nombres) => nombres.map((nombre, i) => ({ id: i + 1, nombre }));
const mc = (...pares) => pares.map(([codigo, nombre], i) => ({ id: i + 1, codigo, nombre }));

Object.assign(MAESTROS, {
  'sexos': m('Mujer', 'Hombre', 'Intersexual'),
  'etnias': m('Ninguna', 'Afrodescendiente', 'Indígena', 'Raizal', 'Rrom'),
  'programas': m('Programa de ejemplo A', 'Programa de ejemplo B'),
  'orientaciones-sexuales': m('Heterosexual', 'Lesbiana', 'Gay', 'Bisexual', 'Prefiere no responder'),
  'tipos-violencia': m('Psicológica', 'Física', 'Sexual', 'Institucional', 'Patrimonial', 'Informática', 'Por prejuicio'),
  'departamentos': m('Antioquia', 'Cundinamarca', 'Valle del Cauca'),
  'regimenes': m('Contributivo', 'Subsidiado', 'Especial'),
  'eps': m('EPS de ejemplo Uno', 'EPS de ejemplo Dos'),
  'formas-ocurrencia': m('Presencial', 'Virtual', 'Mixta', 'N/A'),
  'lugares-ocurrencia': m('Dentro de la Universidad', 'Fuera de la Universidad', 'Mixto', 'N/A'),
  'actividades-misionales': m('Misionales: Docencia', 'Misionales: Investigación', 'Misionales: Extensión', 'Actividades institucionales', 'No aplica'),
  'estados-caso': m('Abierto', 'En seguimiento', 'Cerrado'),
  'rutas-internas': mc(['asuntos-disciplinarios', 'Asuntos disciplinarios'], ['resolucion-conflictos', 'Resolución de conflictos'], ['medidas-administrativas', 'Medidas administrativas'], ['protocolo-amenazas', 'Protocolo de amenazas'], ['medidas-academicas', 'Medidas académicas'], ['medidas-laborales', 'Medidas laborales'], ['otras-rutas-internas', 'Otras']),
  'rutas-externas': mc(['salud', 'Salud'], ['fiscalia', 'Fiscalía'], ['comisaria-familia', 'Comisaría de familia'], ['inspeccion-policia', 'Inspección de policía'], ['procuraduria', 'Procuraduría General de la Nación'], ['otras-rutas-externas', 'Otras']),
  'tiempos-ocurrido-unidad': mc(['dias', 'Días'], ['semanas', 'Semanas'], ['meses', 'Meses'], ['anios', 'Años']),
  'lugares-entrevista': m('Oficina de Casilda', 'Virtual', 'Oficina de Bienestar Universitario', 'Otro'),
  'tipos-remision': m('Interna', 'Externa'),
  'instancias-remision': m('Servicio de salud universitario', 'Línea Alma', 'Unidad de Asuntos Disciplinarios'),
  'tipo-discapacidad': m('Discapacidad')
});

const MODALIDADES = {
  1: m('Humillación o descalificación', 'Amenazas', 'Aislamiento o control', 'Acoso'),
  2: m('Golpes o empujones', 'Agresión con objeto'),
  3: m('Acceso carnal violento', 'Acto sexual violento', 'Acoso sexual', 'Explotación sexual'),
  4: m('Negación u obstaculización de la atención', 'Revictimización'),
  5: m('Retención o daño de bienes', 'Control de recursos económicos'),
  6: m('Uso, explotación y trata mediante amenazas / extorsión', 'Grooming', 'Creación de contenido sin consentimiento', 'Sexting sin consentimiento'),
  7: m('Por orientación sexual', 'Por identidad de género')
};

const DUPLA = 'Dupla psicojurídica A (ejemplo)';
const PSICO = 'Psicóloga de ejemplo Uno';
const dos = (n) => String(n).padStart(2, '0');
const haceDias = (dias, hora = '10:00') => {
  const d = new Date(Date.now() - dias * 86400000);
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${hora}:00`;
};

function caso(id, n, { codigo, estado = 'Abierto', profesional = DUPLA, asignacion = 'Ordinaria', atenciones = 1, dias = 5, grupo = null }) {
  const s = SOLICITUDES.find((x) => x.id === n);
  return {
    id, codigo, solicitudId: n, citaId: 18, nombreSolicitante: s.nombreSolicitante, tipoDocumento: 'CC', documento: s.numeroDocumento,
    fechaCaso: haceDias(dias), estadoCaso: estado, tipoSolicitud: 'Directa', unidadAdministrativa: 'Dirección de Bienestar Universitario',
    profesional, tipoAsignacion: asignacion, unidadAcademica: 'Facultad de ejemplo', campus: 'Ciudad Universitaria',
    identidadGenero: s.identidadGenero, celular: s.celular, telefonoAlterno: '', correoInstitucional: s.correoInstitucional, correoPersonal: '',
    primerNombre: s.primerNombre, segundoNombre: s.segundoNombre, primerApellido: s.primerApellido, segundoApellido: s.segundoApellido,
    fechaNacimiento: '2001-05-10', sexo: 'Mujer', etnia: 'Ninguna', orientacionSexual: 'Prefiere no responder',
    eps: 'EPS de ejemplo Uno', regimenSalud: 'Contributivo', departamentoNacimiento: 'Antioquia', ciudadNacimiento: 'Medellín',
    departamentoResidencia: 'Antioquia', ciudadResidencia: 'Medellín', direccionResidencia: 'Calle 00 # 00 - 00',
    grupoAtencion: grupo, cantidadAtenciones: atenciones, formaOcurrencia: 'Presencial', ambitoOcurrencia: 'Académico', ambitoOcurrenciaOtro: null,
    agresores: [{
      id: 1, primerNombre: 'Persona', segundoNombre: '', primerApellido: 'Señalada', segundoApellido: '(ejemplo)',
      idVinculoUniversidad: 3, vinculoUniversidad: 'Docente', cualVinculoUniversidad: null,
      idVinculoVictima: 2, vinculoVictima: 'Docente', cualVinculoVictima: null
    }]
  };
}
export const CASOS = [
  caso(32, 3, { codigo: 'CAS-2026-000032', profesional: PSICO, dias: 2, atenciones: 1 }),
  caso(31, 1, { codigo: 'CAS-2026-000031', profesional: PSICO, asignacion: 'Seguimiento', dias: 20, atenciones: 3, grupo: 'Grupo 2' }),
  caso(30, 5, { codigo: 'CAS-2026-000030', dias: 34, atenciones: 2, asignacion: 'Prioritaria' }),
  caso(29, 2, { codigo: 'CAS-2026-000029', estado: 'Cerrado', dias: 60, atenciones: 4 })
];

const historial = (c) => [
  { ...CITAS[3], id: 18, casoId: c.id, codigoCaso: c.codigo, tipoAtencion: 'SEGUIMIENTO', fechaCita: haceDias(1, '15:00'), idEstadoCita: 1, estadoCita: 'Programada', observaciones: null, profesional: PSICO },
  { ...CITAS[3], id: 14, casoId: c.id, codigoCaso: c.codigo, tipoAtencion: 'SEGUIMIENTO', fechaCita: haceDias(9, '10:00'), idEstadoCita: 4, estadoCita: 'Atendida', observaciones: 'Se revisan los acuerdos y se mantiene el acompañamiento.', profesional: PSICO },
  { ...CITAS[3], id: 11, casoId: c.id, codigoCaso: c.codigo, tipoAtencion: 'INICIAL', fechaCita: haceDias(20, '09:00'), idEstadoCita: 4, estadoCita: 'Atendida', observaciones: 'Primera atención. Se documenta el caso.', profesional: PSICO }
];

registrarRutas((ruta, metodo, u, { ok, pagina }) => {
  const modalidad = ruta.match(/^\/maestros\/modalidades-violencia\/tipo\/(\d)$/);
  if (modalidad) return ok(MODALIDADES[modalidad[1]] ?? []);
  if (/^\/maestros\/departamentos\/\d+\/ciudades$/.test(ruta)) return ok(m('Medellín', 'Bello', 'Rionegro'));
  if (/^\/maestros\/subtipo-discapacidad\/\d+$/.test(ruta)) return ok(m('Física', 'Visual', 'Auditiva', 'Psicosocial'));
  if (ruta === '/maestros/programas' || ruta === '/maestros/instancias-remision') return ok(MAESTROS[ruta.split('/').pop()]);

  if (ruta === '/casos/paginado') return ok(pagina(CASOS));
  const unCaso = ruta.match(/^\/casos\/(\d+)$/);
  if (unCaso) return ok(CASOS.find((c) => c.id === Number(unCaso[1])) ?? CASOS[1]);
  if (/^\/casos\/pestana\/\d+$/.test(ruta)) return ok({ id: 33, casoId: 33, codigoCaso: 'CAS-2026-000033' });

  const hist = ruta.match(/^\/citas\/caso\/(\d+)\/(historial|seguimientos)$/);
  if (hist) {
    const c = CASOS.find((x) => x.id === Number(hist[1])) ?? CASOS[1];
    return hist[2] === 'historial' ? ok(historial(c)) : ok({ ...CITAS[3], id: 22, casoId: c.id, codigoCaso: c.codigo }, 201);
  }

  if (/^\/atenciones\/cita\/\d+$/.test(ruta)) return ok({ id: 77, casoId: 31, codigoCaso: 'CAS-2026-000031', tipoServicio: 'Dupla psicojurídica', lugarEntrevistaId: 1 });
  if (/^\/atenciones\/\d+\/detalle-pestanas$/.test(ruta)) {
    return ok({
      logroAcuerdo: true,
      apreciaciones: [
        { idTipoApreciacion: 1, descripcion: 'Texto de ejemplo: se orienta sobre las rutas disponibles y sus alcances.' },
        { idTipoApreciacion: 2, descripcion: 'Texto de ejemplo: se identifican redes de apoyo y se acuerda seguimiento.' }
      ],
      rutas: [{ idTipoRutaActivacion: 1, idRutaActivacion: 5, cual: null }, { idTipoRutaActivacion: 2, idRutaActivacion: 1, cual: null }],
      remisiones: [{ idTipoRemision: 1, tipo: 'Interna', cual: 'Servicio de salud universitario', fecha: haceDias(9, '00:00') }]
    });
  }
  if (/^\/atenciones\/\d+\/compromisos$/.test(ruta)) {
    return ok([
      { id: 'a1', responsable: 'PERSONA', descripcion: 'Asistir a la cita de seguimiento acordada.', fechaCompromiso: haceDias(-7, '00:00'), idGrupoProfesional: null, nombreGrupoProfesional: null },
      { id: 'a2', responsable: 'PROFESIONAL', descripcion: 'Gestionar la medida académica con la unidad.', fechaCompromiso: haceDias(-3, '00:00'), idGrupoProfesional: 8, nombreGrupoProfesional: PSICO }
    ]);
  }
  if (/^\/atenciones\/pestana\/\d+$/.test(ruta) && metodo === 'POST') return ok({ id: 78, casoId: 33, codigoCaso: 'CAS-2026-000033' });
  return null;
});
