import { ClaveOrdenBandeja, compararBandeja } from '../psicologia/dominio/orden-bandeja';
import { compararPorColumna, leerParametroSort } from '../psicologia/dominio/orden-columna-bandeja';
import { maximoIntentosContacto } from '../psicologia/dominio/protocolo-intentos';
import { REGEX_CORREO_UDEA } from '../shared/components/caracterizacion-form/caracterizacion-campos';
import { semaforoDe } from '../shared/sla/sla';
import { AtencionAphDto, CierreAtencionDto, NotaAtencionDto, PaginaAlma, PersonaAtencionDto } from '../shared/types/alma-dto';
import {
  AgendaItemDto,
  BandejaPsicologiaItemDto,
  CasoActivoResumenDto,
  CasoDto,
  CasoRecontactoDto,
  DetalleResolucionRecontactoDto,
  IntentoContactoDto,
  NotificacionesPsicologiaDto,
  NovedadPsicologiaDto,
  PresuntoAgresorDto,
  PrimerContactoLecturaDto,
  RegistroControlLecturaDto,
  PrimerContactoRespuestaDto,
  RecontactoDto,
  ResolucionRecontactoRespuestaDto,
  SeguimientoDto
} from '../shared/types/alma-psicologia-dto';
import {
  DECISIONES_RECONTACTO,
  INICIOS_ATENCION,
  ESTADOS_BANDEJA_PSICOLOGIA,
  ESTADOS_CASO_ACTIVOS,
  INTENTOS_SIN_JUSTIFICACION,
  MOTIVO_CIERRE_NO_CONTACTO,
  PRIORIDAD_POR_TRIAJE,
  RESULTADO_CONTACTO_EFECTIVO,
  RIESGOS_CLINICOS,
  TRIAJES,
  esNumeroCasoValido,
  protocoloDeIntento
} from '../shared/types/alma.types';
import { AlmaMockStore } from './alma-mock-store';
import { PeticionMock, RespuestaMock, RutaMock, errorMock, ok, validacion } from './alma-mock-tipos';
import { NovedadMock } from './psicologia-mock-seed';
import { bloquesVioleta, sinDatosAmpliados, validarPrimerContactoVioleta } from './violeta.validacion';

/**
 * Manejadores mock del submódulo **Psicología** (dueño: Jonathan). Replican las validaciones y los
 * códigos de error de `docs/contratos/linea-alma/contrato-psicologia-*.md`: si el mock acepta
 * algo que el contrato rechaza, la pantalla pasaría en desarrollo y fallaría contra el servicio
 * real. Trabajan sobre el **store compartido**: lo que APH deriva aparece aquí sin intervención.
 */

const MIN_NOTA = 5;
const MIN_TEXTO_CLINICO = 10;
/** Tolerancia para «no en el futuro» (relojes ligeramente desfasados). */
const TOLERANCIA_FUTURO_MS = 5 * 60_000;

// ───────────────────────── utilidades ─────────────────────────

function nombreCompleto(persona: PersonaAtencionDto): string {
  return [persona.nombres, persona.apellidos].filter(Boolean).join(' ') || 'Sin nombre registrado';
}

/** Una atención es «novedad» de Psicología cuando APH la derivó (F1). */
function esNovedad(atencion: AtencionAphDto): boolean {
  return !!atencion.fechaDerivacion && !!atencion.sla;
}

function texto(valor: unknown, minimo: number): valor is string {
  return typeof valor === 'string' && valor.trim().length >= minimo;
}

function fechaValida(valor: unknown): valor is string {
  return typeof valor === 'string' && !Number.isNaN(Date.parse(valor));
}

function buscarNovedad(s: AlmaMockStore, id: string): AtencionAphDto | RespuestaMock {
  const atencion = s.atenciones.get(id);
  if (!atencion || !esNovedad(atencion)) {
    return errorMock(404, 'NOVEDAD_NO_ENCONTRADA', 'No encontramos la novedad solicitada.');
  }
  return atencion;
}

function buscarCaso(s: AlmaMockStore, numeroCaso: string): CasoDto | RespuestaMock {
  return s.casos.get(numeroCaso) ?? errorMock(404, 'CASO_NO_ENCONTRADO', 'No encontramos el caso solicitado.');
}

function esRespuesta(valor: object): valor is RespuestaMock {
  return 'estado' in valor && 'cuerpo' in valor && !('idAtencion' in valor) && !('numeroCaso' in valor);
}

function guardarAtencion(s: AlmaMockStore, atencion: AtencionAphDto, cambios: Partial<AtencionAphDto>): AtencionAphDto {
  const nueva: AtencionAphDto = { ...atencion, ...cambios, version: atencion.version + 1, fechaActualizacion: s.ahora().toISOString() };
  s.atenciones.set(nueva.idAtencion, nueva);
  return nueva;
}

function guardarCaso(s: AlmaMockStore, caso: CasoDto, cambios: Partial<CasoDto>): CasoDto {
  const nuevo: CasoDto = { ...caso, ...cambios, version: caso.version + 1, fechaActualizacion: s.ahora().toISOString() };
  s.casos.set(nuevo.numeroCaso, nuevo);
  s.sincronizarPersonaDesdeCaso(nuevo);
  return nuevo;
}

function slaActualizado(s: AlmaMockStore, atencion: AtencionAphDto): AtencionAphDto['sla'] {
  return atencion.sla ? { ...atencion.sla, ahoraServidor: s.ahora().toISOString() } : null;
}

function resumenCaso(caso: CasoDto): CasoActivoResumenDto {
  return {
    numeroCaso: caso.numeroCaso,
    estado: caso.estado,
    fechaApertura: caso.fechaApertura,
    profesional: caso.profesional,
    numeroSeguimientos: caso.numeroSeguimientos,
    proximoControl: caso.proximoControl
  };
}

/**
 * Casos de la persona elegibles para un recontacto. Como en el servidor
 * (`CasosActivosPsicologiaService.buscarParaRecontacto`), incluye los **cerrados** y ordena del más
 * reciente al más antiguo.
 */
function casosParaRecontacto(s: AlmaMockStore, atencion: AtencionAphDto): CasoDto[] {
  const { tipoIdentificacion, numeroIdentificacion } = atencion.persona;
  return [...s.casos.values()]
    .filter((c) => c.persona.tipoIdentificacion === tipoIdentificacion && c.persona.numeroIdentificacion === numeroIdentificacion)
    .sort((a, b) => b.fechaApertura.localeCompare(a.fechaApertura) || a.numeroCaso.localeCompare(b.numeroCaso));
}

/**
 * Recontacto pendiente: novedad pendiente, sin resolución ni primer contacto, de una persona con
 * algún caso activo **o cerrado** (RN-ALMA-06). Devuelve los casos elegibles; vacío si no aplica.
 */
function recontactoPendiente(s: AlmaMockStore, atencion: AtencionAphDto): CasoDto[] {
  if (!esNovedad(atencion) || atencion.numeroCaso || atencion.estado !== 'PENDIENTE_PSICOLOGIA') return [];
  if (s.novedadDe(atencion.idAtencion).recontactoResuelto) return [];
  return casosParaRecontacto(s, atencion);
}

function aItemBandeja(s: AlmaMockStore, atencion: AtencionAphDto, usuario: string): BandejaPsicologiaItemDto {
  const novedad = s.novedadDe(atencion.idAtencion);
  return {
    idAtencion: atencion.idAtencion,
    version: atencion.version,
    persona: {
      tipoIdentificacion: atencion.persona.tipoIdentificacion,
      numeroIdentificacion: atencion.persona.numeroIdentificacion,
      nombreCompleto: nombreCompleto(atencion.persona)
    },
    triaje: atencion.triaje ?? 'ALTO',
    canalIngreso: atencion.canalIngreso,
    estado: atencion.estado,
    fechaDerivacion: atencion.fechaDerivacion!,
    tomadaPor: novedad.tomadaPor,
    tomadaPorMi: novedad.tomadaPor === usuario,
    recontacto: recontactoPendiente(s, atencion).length > 0,
    intentosRealizados: novedad.intentos.length,
    sla: slaActualizado(s, atencion)!,
    motivoCierre: atencion.cierre?.motivo ?? null,
    ...(s.bloques.contactoEfectivo
      ? { atencionConcertada: !novedad.atencionIniciada && novedad.contactoEfectivo?.inicioAtencion === 'CONCERTADA' ? novedad.contactoEfectivo.fechaConcertada : null }
      : {})
  };
}

/**
 * Punto 8: el control programado de un caso activo, como fila de la bandeja compartida. Cualquier
 * profesional lo ve y lo puede tomar; no solo quien lo agendó.
 */
function aItemControl(s: AlmaMockStore, caso: CasoDto, usuario: string): BandejaPsicologiaItemDto {
  const origen = caso.atenciones[0];
  return {
    idAtencion: origen?.idAtencion ?? caso.numeroCaso,
    version: caso.version,
    persona: {
      tipoIdentificacion: caso.persona.tipoIdentificacion,
      numeroIdentificacion: caso.persona.numeroIdentificacion,
      nombreCompleto: nombreCompleto(caso.persona)
    },
    triaje: caso.triajeAph ?? 'ALTO',
    canalIngreso: origen?.canalIngreso ?? 'LLAMADA',
    estado: 'EN_SEGUIMIENTO',
    fechaDerivacion: caso.fechaApertura,
    tomadaPor: caso.profesional,
    tomadaPorMi: caso.profesional === usuario,
    recontacto: false,
    intentosRealizados: 0,
    sla: { horasLimite: 0, venceEn: caso.proximoControl!, ahoraServidor: s.ahora().toISOString() },
    motivoCierre: null,
    tipo: 'SEGUIMIENTO',
    control: { numeroCaso: caso.numeroCaso, numeroControl: caso.numeroSeguimientos + 2, proximoControl: caso.proximoControl! }
  };
}

function aNovedadDto(s: AlmaMockStore, atencion: AtencionAphDto, usuario: string): NovedadPsicologiaDto {
  const novedad = s.novedadDe(atencion.idAtencion);
  const casoActivo = s.casoActivoDe(atencion.persona.tipoIdentificacion, atencion.persona.numeroIdentificacion);
  const elegibles = recontactoPendiente(s, atencion);
  return {
    idAtencion: atencion.idAtencion,
    version: atencion.version,
    estado: atencion.estado,
    canalIngreso: atencion.canalIngreso,
    origenRemision: atencion.origenRemision,
    persona: atencion.persona,
    motivoConsulta: atencion.motivoConsulta,
    triaje: atencion.triaje,
    omisionTriaje: atencion.omisionTriaje,
    consentimientoAph: atencion.consentimiento,
    fechaDerivacion: atencion.fechaDerivacion!,
    sla: slaActualizado(s, atencion)!,
    tomadaPor: novedad.tomadaPor,
    tomadaPorMi: novedad.tomadaPor === usuario,
    recontacto: elegibles.length > 0,
    // Como el servidor: solo viene con el recontacto pendiente, es el primer caso elegible y puede estar CERRADO.
    casoActivo: elegibles.length ? resumenCaso(elegibles[0]) : null,
    numeroCaso: atencion.numeroCaso,
    // RNF-ALMA-002: solo notas APH y de post-cierre; las clínicas viven en el caso.
    notasAph: atencion.notas.filter((n) => n.tipoOrigen === 'APH' || n.tipoOrigen === 'POST_CIERRE'),
    derivaciones: s.derivaciones.filter((d) => d.tipoContexto === 'ATENCION_APH' && d.idContexto === atencion.idAtencion),
    rutasExternas: s.rutasExternas.filter((r) => r.tipoContexto === 'ATENCION_APH' && r.idContexto === atencion.idAtencion),
    intentos: [...novedad.intentos],
    cierre: atencion.cierre,
    gestionSimultanea: atencion.gestionSimultanea || !!casoActivo?.gestionSimultanea,
    fechaCreacion: atencion.fechaCreacion,
    fechaActualizacion: atencion.fechaActualizacion,
    ...(s.bloques.contactoEfectivo ? { contactoEfectivo: novedad.contactoEfectivo ?? null, atencionIniciada: novedad.atencionIniciada === true } : {}),
    ...(s.bloques.reservaCaso ? { numeroCasoReservado: novedad.numeroCasoReservado ?? null } : {})
  };
}

/** Expediente con las notas APH de las atenciones vinculadas intercaladas en la línea de tiempo. */
function aCasoDto(s: AlmaMockStore, caso: CasoDto, usuario?: string): CasoDto {
  const notasAph: NotaAtencionDto[] = caso.atenciones.flatMap((v) => {
    const atencion = s.atenciones.get(v.idAtencion);
    return atencion ? atencion.notas.filter((n) => n.tipoOrigen === 'APH' || n.tipoOrigen === 'POST_CIERRE') : [];
  });
  const propias = caso.notas.filter((n) => !notasAph.some((a) => a.idNota === n.idNota));
  return {
    ...caso,
    notas: [...propias, ...notasAph],
    ...(s.bloques.seguimientosEnBandeja && usuario !== undefined ? { controlAMiCargo: caso.profesional === usuario } : {})
  };
}

/** Comprueba que la sesión actual tenga tomada la novedad y que siga abierta. */
function verificarGestion(s: AlmaMockStore, atencion: AtencionAphDto, usuario: string, version: unknown): RespuestaMock | null {
  if (atencion.estado !== 'PENDIENTE_PSICOLOGIA') {
    return errorMock(422, 'NOVEDAD_CERRADA', 'Esta novedad ya no está pendiente: no admite nuevas acciones.', { estado: atencion.estado });
  }
  const novedad = s.novedadDe(atencion.idAtencion);
  if (novedad.tomadaPor !== usuario) {
    return errorMock(422, 'NOVEDAD_NO_TOMADA', 'Tome la novedad antes de registrar acciones sobre ella.', { tomadaPor: novedad.tomadaPor });
  }
  if (version !== atencion.version) {
    return errorMock(409, 'CONFLICTO_VERSION', 'La novedad cambió desde que la abrió.', { versionActual: atencion.version });
  }
  return null;
}

// ───────────────────────── datos de la persona (revisión de flujos, 2026-11) ─────────────────────────

const PATRON_TELEFONO = /^\+?\d{7,15}$/;
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * `PATCH /psicologia/novedades/{id}/persona`: Psicología completa o corrige los datos que ya capturó
 * APH. **Nunca** cambia nombres, apellidos ni documento: identifican a la persona.
 */
const actualizarPersonaNovedad = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  const c = p.cuerpo ?? {};
  const bloqueo = verificarGestion(s, atencion, p.usuario, c.version);
  if (bloqueo) return bloqueo;

  const datos = c.persona ?? {};
  const faltantes: Record<string, string> = {};
  if (datos.telefonoPrincipal && !PATRON_TELEFONO.test(datos.telefonoPrincipal)) faltantes['persona.telefonoPrincipal'] = 'Escriba solo números (de 7 a 15 dígitos).';
  if (datos.correoPersonal && !PATRON_CORREO.test(datos.correoPersonal)) faltantes['persona.correoPersonal'] = 'Escriba un correo válido.';
  if (datos.correoInstitucional && !REGEX_CORREO_UDEA.test(String(datos.correoInstitucional).trim())) {
    faltantes['persona.correoInstitucional'] = 'El correo institucional debe terminar en @udea.edu.co.';
  }
  if (datos.fechaNacimiento && (Number.isNaN(Date.parse(datos.fechaNacimiento)) || Date.parse(datos.fechaNacimiento) > s.ahora().getTime())) {
    faltantes['persona.fechaNacimiento'] = 'La fecha de nacimiento no es válida.';
  }
  if (Object.keys(faltantes).length) return validacion(faltantes);

  const editable = ['fechaNacimiento', 'identidadGenero', 'vinculoUniversidad', 'telefonoPrincipal', 'correoPersonal', 'correoInstitucional', 'ciudad', 'estrato'] as const;
  const persona: PersonaAtencionDto = { ...atencion.persona };
  for (const campo of editable) {
    if (campo in datos) (persona as unknown as Record<string, unknown>)[campo] = datos[campo] ?? null;
  }
  const nueva = guardarAtencion(s, atencion, { persona });
  s.registrarAuditoria('ATENCION_APH', nueva.idAtencion, p.usuario, 'ACTUALIZACION', 'Psicología actualizó los datos de la persona.');
  return ok(aNovedadDto(s, nueva, p.usuario));
};

// ───────────────────────── bandeja y notificaciones (J-1.1) ─────────────────────────

const listarBandeja = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const triaje = p.query.get('triaje') ?? '';
  const semaforo = p.query.get('semaforo') ?? '';
  const estado = p.query.get('estado') ?? '';
  const documento = (p.query.get('documento') ?? '').trim();
  const tipo = p.query.get('tipo') ?? '';
  const conControles = s.bloques.seguimientosEnBandeja;
  const page = Math.max(0, Number(p.query.get('page') ?? 0));
  const size = Math.min(100, Math.max(1, Number(p.query.get('size') ?? 20)));
  if (tipo && (!conControles || (tipo !== 'NOVEDAD' && tipo !== 'SEGUIMIENTO'))) return validacion({ tipo: 'El tipo no es válido.' });
  if (triaje && !TRIAJES.includes(triaje as never)) return validacion({ triaje: 'El triaje no es válido.' });
  if (estado && !ESTADOS_BANDEJA_PSICOLOGIA.includes(estado as never)) return validacion({ estado: 'El estado no es válido para la bandeja.' });
  // Bandera `ordenBandeja`: sin ella el parámetro no existe, igual que en el backend de hoy.
  const orden = leerParametroSort(p.query.get('sort'));
  if (orden === 'invalido' || (orden && !s.bloques.ordenBandeja)) return validacion({ sort: 'El orden pedido no es válido.' });

  const ahoraMs = s.ahora().getTime();
  const claveOrden = (item: BandejaPsicologiaItemDto): ClaveOrdenBandeja => ({
    cerrado: item.tipo !== 'SEGUIMIENTO' && item.estado !== 'PENDIENTE_PSICOLOGIA',
    limiteMs: Date.parse(item.sla.venceEn)
  });
  // Punto 8: los controles programados son trabajo pendiente de la cola. No tienen semáforo de primer contacto.
  const controles: BandejaPsicologiaItemDto[] =
    conControles && tipo !== 'NOVEDAD' && !semaforo && (!estado || estado === 'PENDIENTE_PSICOLOGIA')
      ? [...s.casos.values()]
          .filter((c) => ESTADOS_CASO_ACTIVOS.includes(c.estado) && !!c.proximoControl)
          .filter((c) => (triaje ? c.triajeAph === triaje : true))
          .filter((c) => (documento ? c.persona.numeroIdentificacion.includes(documento) : true))
          .map((c) => aItemControl(s, c, p.usuario))
      : [];
  const novedades = [...s.atenciones.values()]
    .filter((a) => tipo !== 'SEGUIMIENTO' && esNovedad(a) && ESTADOS_BANDEJA_PSICOLOGIA.includes(a.estado))
    .filter((a) => (estado ? a.estado === estado : true))
    .filter((a) => (triaje ? a.triaje === triaje : true))
    .filter((a) => (documento ? a.persona.numeroIdentificacion.includes(documento) : true))
    .map((a): BandejaPsicologiaItemDto => (conControles ? { ...aItemBandeja(s, a, p.usuario), tipo: 'NOVEDAD' } : aItemBandeja(s, a, p.usuario)))
    .filter((item) => (semaforo ? semaforoDe(item.sla) === semaforo : true));
  // Por defecto: en plazo (el más próximo a vencer primero), luego lo vencido y al final las cerradas. Novedades y controles se
  // ordenan juntos, y siempre antes de paginar: el orden es de toda la bandeja, no de la página.
  const items = [...novedades, ...controles].sort((a, b) => (orden ? compararPorColumna(a, b, orden) : compararBandeja(claveOrden(a), claveOrden(b), ahoraMs)));
  const pagina: PaginaAlma<BandejaPsicologiaItemDto> = { items: items.slice(page * size, page * size + size), page, size, total: items.length };
  return ok(pagina);
};

const notificaciones = (_p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const pendientes = [...s.atenciones.values()].filter((a) => esNovedad(a) && a.estado === 'PENDIENTE_PSICOLOGIA');
  const ahora = s.ahora();
  const respuesta: NotificacionesPsicologiaDto = {
    novedadesPendientes: pendientes.length,
    recontactosPendientes: pendientes.filter((a) => recontactoPendiente(s, a).length > 0).length,
    slaVencidos: pendientes.filter((a) => Date.parse(a.sla!.venceEn) <= ahora.getTime()).length,
    ahoraServidor: ahora.toISOString()
  };
  return ok(respuesta);
};

// ───────────────────────── tomar, liberar y detalle (J-1.2) ─────────────────────────

const tomarNovedad = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  const c = p.cuerpo ?? {};
  if (atencion.estado !== 'PENDIENTE_PSICOLOGIA') {
    return errorMock(422, 'NOVEDAD_CERRADA', 'Esta novedad ya no está pendiente.', { estado: atencion.estado });
  }
  const novedad = s.novedadDe(atencion.idAtencion);
  if (novedad.tomadaPor && novedad.tomadaPor !== p.usuario) {
    return errorMock(409, 'NOVEDAD_YA_TOMADA', 'La novedad ya fue tomada por otro profesional.', { tomadaEn: novedad.tomadaEn, tomadaPor: novedad.tomadaPor });
  }
  if (c.version !== atencion.version) {
    return errorMock(409, 'CONFLICTO_VERSION', 'La novedad cambió desde que la abrió.', { versionActual: atencion.version });
  }
  novedad.tomadaPor = p.usuario;
  novedad.tomadaEn = s.ahora().toISOString();
  const nueva = guardarAtencion(s, atencion, {});
  s.registrarAuditoria('ATENCION_APH', nueva.idAtencion, p.usuario, 'ACTUALIZACION', 'Novedad tomada en la bandeja de Psicología.');
  return ok(aNovedadDto(s, nueva, p.usuario));
};

const liberarNovedad = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  const c = p.cuerpo ?? {};
  const novedad = s.novedadDe(atencion.idAtencion);
  if (novedad.tomadaPor !== p.usuario) {
    return errorMock(422, 'NOVEDAD_NO_TOMADA', 'Solo quien tomó la novedad puede liberarla.', { tomadaPor: novedad.tomadaPor });
  }
  if (c.version !== atencion.version) {
    return errorMock(409, 'CONFLICTO_VERSION', 'La novedad cambió desde que la abrió.', { versionActual: atencion.version });
  }
  novedad.tomadaPor = null;
  novedad.tomadaEn = null;
  const nueva = guardarAtencion(s, atencion, {});
  s.registrarAuditoria('ATENCION_APH', nueva.idAtencion, p.usuario, 'ACTUALIZACION', 'Novedad liberada: vuelve a la cola compartida.');
  return ok(aNovedadDto(s, nueva, p.usuario));
};

const obtenerNovedad = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  return esRespuesta(atencion) ? atencion : ok(aNovedadDto(s, atencion, p.usuario));
};

// ───────────────────────── intentos de contacto (J-1.3, RN-ALMA-03) ─────────────────────────

const listarIntentos = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  return esRespuesta(atencion) ? atencion : ok([...s.novedadDe(atencion.idAtencion).intentos]);
};

const crearIntento = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  const c = p.cuerpo ?? {};
  const bloqueo = verificarGestion(s, atencion, p.usuario, c.version);
  if (bloqueo) return bloqueo;

  const novedad = s.novedadDe(atencion.idAtencion);
  const numero = novedad.intentos.length + 1;
  // BE-PI-01: con la bandera `cierreQuintoIntento` el protocolo termina en el quinto intento, no en el noveno.
  const maximo = maximoIntentosContacto(s.bloques);
  if (numero > maximo) {
    return errorMock(422, 'INTENTOS_AGOTADOS', `Ya se registraron los ${maximo} intentos del protocolo.`, { intentos: novedad.intentos.length, maximo });
  }
  const faltantes: Record<string, string> = {};
  const resultados = s.catalogos.get('resultados-intento') ?? [];
  // Puntos 2 y 4: el contacto efectivo es un intento más, con la decisión de cuándo inicia la atención.
  const pideEfectivo = c.resultado === RESULTADO_CONTACTO_EFECTIVO;
  const efectivo = s.bloques.contactoEfectivo && pideEfectivo;
  if (!efectivo && (c.inicioAtencion != null || c.fechaConcertada != null)) faltantes['inicioAtencion'] = 'Campo no permitido.';
  if (efectivo) {
    if (!INICIOS_ATENCION.includes(c.inicioAtencion)) faltantes['inicioAtencion'] = 'Indique si la atención inicia ahora o se concierta para otra fecha.';
    else if (c.inicioAtencion === 'CONCERTADA') {
      if (!fechaValida(c.fechaConcertada)) faltantes['fechaConcertada'] = 'Indique la fecha y hora concertadas.';
      else if (Date.parse(c.fechaConcertada) <= s.ahora().getTime()) faltantes['fechaConcertada'] = 'La fecha concertada debe ser futura.';
    } else if (c.fechaConcertada != null) {
      faltantes['fechaConcertada'] = 'Solo se indica cuando la atención se concierta para otra fecha.';
    }
  }
  if ((pideEfectivo && !efectivo) || !resultados.some((r) => r.codigo === c.resultado)) faltantes['resultado'] = 'Seleccione el resultado del intento.';
  if (!fechaValida(c.fechaHora)) faltantes['fechaHora'] = 'Indique la fecha y hora del intento.';
  else if (Date.parse(c.fechaHora) > s.ahora().getTime() + TOLERANCIA_FUTURO_MS) faltantes['fechaHora'] = 'La fecha del intento no puede estar en el futuro.';
  if (!texto(c.nota, MIN_NOTA)) faltantes['nota'] = `Escriba la nota del intento (mínimo ${MIN_NOTA} caracteres).`;
  if (!efectivo && numero > INTENTOS_SIN_JUSTIFICACION && !texto(c.justificacion, MIN_TEXTO_CLINICO)) {
    faltantes['justificacion'] = `A partir del intento ${INTENTOS_SIN_JUSTIFICACION + 1} se exige una justificación (mínimo ${MIN_TEXTO_CLINICO} caracteres).`;
  }
  if (Object.keys(faltantes).length) return validacion(faltantes);

  const intento: IntentoContactoDto = {
    idIntento: s.siguienteId('INT'),
    numeroIntento: numero,
    protocolo: protocoloDeIntento(numero),
    fechaHora: new Date(c.fechaHora).toISOString(),
    resultado: c.resultado,
    nota: c.nota.trim(),
    justificacion: numero > INTENTOS_SIN_JUSTIFICACION && texto(c.justificacion, 1) ? String(c.justificacion).trim() : null,
    autor: p.usuario,
    ...(efectivo ? { inicioAtencion: c.inicioAtencion, fechaConcertada: c.inicioAtencion === 'CONCERTADA' ? new Date(c.fechaConcertada).toISOString() : null } : {})
  };
  novedad.intentos = [...novedad.intentos, intento];

  const cambios: Partial<AtencionAphDto> = {};
  let detalle = `Intento de contacto ${numero}/${maximo} (${c.resultado}).`;
  if (efectivo) {
    // Un contacto efectivo nunca cierra la novedad por «No contacto», aunque sea el último intento del protocolo.
    novedad.contactoEfectivo = { fechaHora: intento.fechaHora, inicioAtencion: c.inicioAtencion, fechaConcertada: intento.fechaConcertada ?? null, autor: p.usuario };
    novedad.atencionIniciada = c.inicioAtencion === 'AHORA';
    detalle = c.inicioAtencion === 'AHORA' ? 'Contacto efectivo: la atención inicia en la llamada.' : 'Contacto efectivo: la atención se concertó para otra fecha.';
  } else if (numero === maximo) {
    // RF-ALMA-PSI-002: al agotar los intentos sin éxito el servidor cierra por «No contacto».
    const cierre: CierreAtencionDto = { motivo: MOTIVO_CIERRE_NO_CONTACTO, observacion: `Cierre automático: se agotaron los ${maximo} intentos de contacto.`, fecha: s.ahora().toISOString() };
    cambios.estado = 'CERRADO';
    cambios.cierre = cierre;
    detalle += ' Se agotó el protocolo: cierre automático por «No contacto».';
  }
  const nueva = guardarAtencion(s, atencion, cambios);
  s.registrarAuditoria('ATENCION_APH', nueva.idAtencion, p.usuario, !efectivo && numero === maximo ? 'CAMBIO_ESTADO' : 'NOTA', detalle);
  return ok(aNovedadDto(s, nueva, p.usuario), 201);
};

/**
 * `POST /psicologia/novedades/{id}/iniciar-atencion`: la atención concertada comienza. Exige un
 * contacto efectivo previo; es idempotente si ya había iniciado.
 */
const iniciarAtencion = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  if (!s.bloques.contactoEfectivo) return errorMock(404, 'NO_ENCONTRADO', 'El recurso no existe.');
  const bloqueo = verificarGestion(s, atencion, p.usuario, (p.cuerpo ?? {}).version);
  if (bloqueo) return bloqueo;
  const novedad = s.novedadDe(atencion.idAtencion);
  if (!novedad.contactoEfectivo) {
    return errorMock(422, 'CONTACTO_EFECTIVO_REQUERIDO', 'Registre primero el contacto efectivo con la persona.');
  }
  if (novedad.atencionIniciada) return ok(aNovedadDto(s, atencion, p.usuario));
  novedad.atencionIniciada = true;
  const nueva = guardarAtencion(s, atencion, {});
  s.registrarAuditoria('ATENCION_APH', nueva.idAtencion, p.usuario, 'ACTUALIZACION', 'Inició la atención concertada con la persona.');
  return ok(aNovedadDto(s, nueva, p.usuario));
};

/**
 * `POST /psicologia/novedades/{id}/reserva-caso` (punto 3): reserva el código `CAS-…` cuando se
 * documentan violencias, antes de guardar el primer contacto. Es idempotente y **no sube la versión**
 * de la novedad: el formulario abierto sigue siendo válido. El caso se crea al guardar, con ese número.
 */
const reservarCaso = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  if (!s.bloques.reservaCaso) return errorMock(404, 'NO_ENCONTRADO', 'El recurso no existe.');
  const bloqueo = verificarGestion(s, atencion, p.usuario, atencion.version);
  if (bloqueo) return bloqueo;
  const novedad = s.novedadDe(atencion.idAtencion);
  if (novedad.numeroCasoReservado) return ok({ numeroCaso: novedad.numeroCasoReservado });
  const casoActivo = s.casoActivoDe(atencion.persona.tipoIdentificacion, atencion.persona.numeroIdentificacion);
  if (casoActivo && novedad.recontactoResuelto !== 'CASO_NUEVO') {
    // RN-ALMA-06: mientras no se decida entre vincular y abrir un caso nuevo, no se gasta un consecutivo.
    return errorMock(422, 'CASO_ACTIVO_EXISTENTE', 'La persona ya tiene un caso activo. El código se asigna cuando decida si vincula o abre un caso nuevo.', resumenCaso(casoActivo) as unknown as Record<string, unknown>);
  }
  novedad.numeroCasoReservado = s.siguienteNumeroCaso();
  s.registrarAuditoria('ATENCION_APH', atencion.idAtencion, p.usuario, 'ACTUALIZACION', `Código de caso ${novedad.numeroCasoReservado} reservado al documentar violencias.`);
  return ok({ numeroCaso: novedad.numeroCasoReservado }, 201);
};

// ───────────────────────── primer contacto efectivo (J-1.4) ─────────────────────────

function validarAgresor(s: AlmaMockStore, valor: unknown, faltantes: Record<string, string>): PresuntoAgresorDto | null {
  if (!valor || typeof valor !== 'object') return null;
  const a = valor as Record<string, unknown>;
  const vinculos = s.catalogos.get('vinculos-agresor') ?? [];
  if (a['vinculo'] && !vinculos.some((v) => v.codigo === a['vinculo'])) faltantes['presuntoAgresor.vinculo'] = 'El vínculo no es válido.';
  const campo = (clave: string): string | null => (typeof a[clave] === 'string' && (a[clave] as string).trim() ? (a[clave] as string).trim() : null);
  const agresor: PresuntoAgresorDto = {
    nombres: campo('nombres'),
    apellidos: campo('apellidos'),
    vinculo: campo('vinculo'),
    convivencia: typeof a['convivencia'] === 'boolean' ? a['convivencia'] : null,
    observaciones: campo('observaciones'),
    ...(s.bloques.violencias ? { vinculoOtro: campo('vinculoOtro'), vinculoUdea: campo('vinculoUdea') } : {})
  };
  return Object.values(agresor).some((v) => v !== null) ? agresor : null;
}

const primerContacto = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  const c = p.cuerpo ?? {};
  const bloqueo = verificarGestion(s, atencion, p.usuario, c.version);
  if (bloqueo) return bloqueo;
  if (s.bloques.contactoEfectivo && !s.novedadDe(atencion.idAtencion).atencionIniciada) {
    return errorMock(422, 'ATENCION_NO_INICIADA', 'Registre el contacto efectivo e inicie la atención antes de guardar el primer contacto.');
  }
  if (c.consentimiento?.otorgado !== true || !fechaValida(c.consentimiento?.fechaRegistro)) {
    return errorMock(422, 'CONSENTIMIENTO_REQUERIDO', 'No se puede iniciar la atención psicológica sin consentimiento informado.');
  }

  const faltantes: Record<string, string> = {};
  if (!RIESGOS_CLINICOS.includes(c.valoracionRiesgo?.nivel)) faltantes['valoracionRiesgo.nivel'] = 'Indique el nivel de riesgo valorado.';
  if (!texto(c.valoracionRiesgo?.descripcion, MIN_TEXTO_CLINICO)) faltantes['valoracionRiesgo.descripcion'] = `Describa la valoración (mínimo ${MIN_TEXTO_CLINICO} caracteres).`;
  if (!texto(c.acuerdos, MIN_TEXTO_CLINICO)) faltantes['acuerdos'] = `Registre los acuerdos con la persona (mínimo ${MIN_TEXTO_CLINICO} caracteres).`;
  if (!fechaValida(c.proximoControl)) faltantes['proximoControl'] = 'Indique la fecha y hora del próximo control.';
  else if (Date.parse(c.proximoControl) <= s.ahora().getTime()) faltantes['proximoControl'] = 'El próximo control debe ser una fecha futura.';
  const dimensionesCatalogo = s.catalogos.get('dimensiones-salud-mental') ?? [];
  const dimensiones: string[] = Array.isArray(c.dimensiones) ? c.dimensiones : [];
  if (dimensiones.some((d) => !dimensionesCatalogo.some((item) => item.codigo === d))) faltantes['dimensiones'] = 'Hay una dimensión que no existe en el catálogo.';
  const agresor = validarAgresor(s, c.presuntoAgresor, faltantes);
  // Formulario Violeta: lista cerrada de campos y reglas del contrato propuesto (§6.2).
  validarPrimerContactoVioleta(s, c, atencion.persona, faltantes);
  if (Object.keys(faltantes).length) return validacion(faltantes);

  const novedad = s.novedadDe(atencion.idAtencion);
  const casoActivo = s.casoActivoDe(atencion.persona.tipoIdentificacion, atencion.persona.numeroIdentificacion);
  const vincularA: string | null = typeof c.vincularA === 'string' ? c.vincularA : null;
  if (vincularA && vincularA !== 'CASO_NUEVO' && (!esNumeroCasoValido(vincularA) || vincularA !== casoActivo?.numeroCaso)) {
    return validacion({ vincularA: 'El caso indicado no es el caso activo de la persona.' });
  }
  if (novedad.resolucion?.decision === 'CASO_NUEVO' && vincularA && vincularA !== 'CASO_NUEVO') {
    return validacion({ vincularA: 'La decisión previa del recontacto requiere crear un caso nuevo.' });
  }
  if (casoActivo && novedad.recontactoResuelto !== 'CASO_NUEVO' && !vincularA) {
    // RN-ALMA-06: nunca se vincula automáticamente; la UI pide confirmación explícita y reenvía `vincularA`.
    return errorMock(422, 'CASO_ACTIVO_EXISTENTE', 'La persona ya tiene un caso activo. Confirme si desea vincular esta atención o abrir un caso nuevo.', resumenCaso(casoActivo) as unknown as Record<string, unknown>);
  }
  if (!vincularA && !novedad.resolucion && !casoActivo && casosParaRecontacto(s, atencion).length > 0) {
    // Solo hay casos cerrados y nadie decidió: el servidor no abre un caso nuevo por su cuenta.
    return errorMock(422, 'RECONTACTO_PENDIENTE', 'La persona tiene casos previos. Resuelva el recontacto o confirme un caso nuevo.');
  }

  const ahora = s.ahora().toISOString();
  const persona: PersonaAtencionDto = {
    ...atencion.persona,
    ...(c.persona ?? {}),
    tipoIdentificacion: atencion.persona.tipoIdentificacion,
    numeroIdentificacion: atencion.persona.numeroIdentificacion
  };
  const notaPrimerContacto: NotaAtencionDto = {
    idNota: s.siguienteId('NOTA-PSICO'),
    tipoOrigen: 'PSICO',
    contenido: `Primer contacto efectivo. Riesgo valorado: ${c.valoracionRiesgo.nivel}. ${String(c.valoracionRiesgo.descripcion).trim()} Acuerdos: ${String(c.acuerdos).trim()}`,
    fechaRegistro: ahora,
    autor: p.usuario
  };
  const vinculada = { idAtencion: atencion.idAtencion, fechaCreacion: atencion.fechaCreacion, canalIngreso: atencion.canalIngreso, triaje: atencion.triaje, estado: 'ABIERTO_ACTIVO' as const, motivoConsulta: atencion.motivoConsulta };
  // §6.4: el expediente devuelve el registro completo del primer contacto, con la misma forma del envío.
  const evaluacionRegistrada = bloquesVioleta(s, c).evaluacion;
  const registro: PrimerContactoLecturaDto = {
    consentimiento: c.consentimiento,
    persona,
    valoracionRiesgo: { nivel: c.valoracionRiesgo.nivel, descripcion: String(c.valoracionRiesgo.descripcion).trim() },
    dimensiones,
    presuntoAgresor: agresor,
    acuerdos: String(c.acuerdos).trim(),
    proximoControl: new Date(c.proximoControl).toISOString(),
    ...bloquesVioleta(s, c),
    fechaRegistro: ahora,
    autor: p.usuario,
    diagnosticoPrincipalNombre: s.diagnosticos.find((d) => d.codigo === evaluacionRegistrada?.diagnosticoPrincipal)?.nombre ?? null
  };

  let caso: CasoDto;
  const vinculado = !!casoActivo && vincularA === casoActivo.numeroCaso;
  if (vinculado) {
    caso = guardarCaso(s, casoActivo!, {
      persona,
      atenciones: [...casoActivo!.atenciones, vinculada],
      proximoControl: new Date(c.proximoControl).toISOString(),
      acuerdos: String(c.acuerdos).trim(),
      notas: [...casoActivo!.notas, { ...notaPrimerContacto, contenido: `Atención ${atencion.idAtencion} vinculada al caso. ${notaPrimerContacto.contenido}` }],
      // El caso conserva el registro con el que se abrió; una atención vinculada solo lo aporta si no había.
      primerContacto: casoActivo!.primerContacto ?? registro
    });
    s.registrarAuditoria('CASO', caso.numeroCaso, p.usuario, 'VINCULACION', `Atención ${atencion.idAtencion} vinculada tras confirmación explícita.`);
  } else {
    caso = {
      // Punto 3: si ya se reservó el código al documentar violencias, el caso nace con ese número.
      numeroCaso: novedad.numeroCasoReservado ?? s.siguienteNumeroCaso(),
      version: 1,
      estado: 'ABIERTO',
      prioridad: atencion.triaje ? PRIORIDAD_POR_TRIAJE[atencion.triaje] : 'ALTA',
      persona,
      fechaApertura: ahora,
      profesional: p.usuario,
      triajeAph: atencion.triaje,
      valoracionRiesgo: { nivel: c.valoracionRiesgo.nivel, descripcion: String(c.valoracionRiesgo.descripcion).trim() },
      consentimiento: c.consentimiento,
      dimensiones,
      presuntoAgresor: agresor,
      acuerdos: String(c.acuerdos).trim(),
      atenciones: [vinculada],
      numeroSeguimientos: 0,
      proximoControl: new Date(c.proximoControl).toISOString(),
      seguimientos: [],
      notas: [notaPrimerContacto],
      cierre: null,
      gestionSimultanea: atencion.gestionSimultanea,
      pdfDisponible: true,
      fechaActualizacion: ahora,
      primerContacto: registro
    };
    s.casos.set(caso.numeroCaso, caso);
    s.sincronizarPersonaDesdeCaso(caso);
    s.registrarAuditoria('CASO', caso.numeroCaso, p.usuario, 'CREACION', `Caso creado en el primer contacto efectivo de ${atencion.idAtencion}.`);
  }
  novedad.recontactoResuelto = novedad.recontactoResuelto ?? (vinculado ? 'VINCULAR_A_CASO' : casoActivo ? 'CASO_NUEVO' : null);
  // La reserva se consume al crear el caso y se descarta si la atención se vinculó a uno existente.
  novedad.numeroCasoReservado = null;
  // La atención de APH no recibe la caracterización ampliada: esos datos son de Psicología y viven en el caso.
  const nueva = guardarAtencion(s, atencion, { persona: sinDatosAmpliados(persona), numeroCaso: caso.numeroCaso, estado: 'ABIERTO_ACTIVO' });
  s.registrarAuditoria('ATENCION_APH', nueva.idAtencion, p.usuario, 'CAMBIO_ESTADO', `Primer contacto efectivo. Caso ${caso.numeroCaso}. Estado: con caso abierto.`);
  const respuesta: PrimerContactoRespuestaDto = { numeroCaso: caso.numeroCaso, idAtencion: nueva.idAtencion, version: nueva.version, estadoAtencion: nueva.estado, vinculado };
  return ok(respuesta, 201);
};

// ───────────────────────── expediente, seguimientos, cierre y PDF (J-1.5, J-1.6, J-2.1) ─────────────────────────

const obtenerCaso = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const caso = buscarCaso(s, p.parametros[0]);
  return esRespuesta(caso) ? caso : ok(aCasoDto(s, caso, p.usuario));
};

const listarSeguimientos = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const caso = buscarCaso(s, p.parametros[0]);
  return esRespuesta(caso) ? caso : ok([...caso.seguimientos]);
};

function estadoAtencionesVinculadas(s: AlmaMockStore, caso: CasoDto, estado: AtencionAphDto['estado'], cierre: CierreAtencionDto | null = null): void {
  for (const vinculada of caso.atenciones) {
    const atencion = s.atenciones.get(vinculada.idAtencion);
    if (atencion && atencion.estado !== 'CERRADO') guardarAtencion(s, atencion, { estado, ...(cierre ? { cierre } : {}) });
  }
}

/**
 * Registro del control (punto 7): mismas reglas y lista cerrada del primer contacto. Los problemas
 * quedan en `faltantes` con el prefijo `registro.`. Devuelve la foto que guarda el seguimiento.
 */
function validarRegistroControl(s: AlmaMockStore, valor: unknown, caso: CasoDto, faltantes: Record<string, string>): RegistroControlLecturaDto | null {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) {
    faltantes['registro'] = 'El registro del control no tiene el formato esperado.';
    return null;
  }
  const r = valor as Record<string, any>;
  const propios: Record<string, string> = {};
  for (const clave of ['version', 'consentimiento', 'acuerdos', 'proximoControl', 'vincularA']) {
    if (clave in r) propios[clave] = 'Campo no permitido.';
  }
  if (!(RIESGOS_CLINICOS as readonly string[]).includes(r['valoracionRiesgo']?.nivel)) propios['valoracionRiesgo.nivel'] = 'Indique el nivel de riesgo valorado.';
  if (!texto(r['valoracionRiesgo']?.descripcion, MIN_TEXTO_CLINICO)) propios['valoracionRiesgo.descripcion'] = `Describa la valoración (mínimo ${MIN_TEXTO_CLINICO} caracteres).`;
  const catalogo = s.catalogos.get('dimensiones-salud-mental') ?? [];
  const dimensiones: string[] = Array.isArray(r['dimensiones']) ? r['dimensiones'] : [];
  if (dimensiones.some((d) => !catalogo.some((item) => item.codigo === d))) propios['dimensiones'] = 'Hay una dimensión que no existe en el catálogo.';
  const agresor = validarAgresor(s, r['presuntoAgresor'], propios);
  validarPrimerContactoVioleta(s, r, caso.persona, propios);
  for (const [clave, mensaje] of Object.entries(propios)) faltantes[`registro.${clave}`] = mensaje;
  if (Object.keys(propios).length) return null;
  const bloques = bloquesVioleta(s, r);
  return {
    persona: { ...caso.persona, ...(r['persona'] ?? {}), tipoIdentificacion: caso.persona.tipoIdentificacion, numeroIdentificacion: caso.persona.numeroIdentificacion },
    valoracionRiesgo: { nivel: r['valoracionRiesgo'].nivel, descripcion: String(r['valoracionRiesgo'].descripcion).trim() },
    dimensiones,
    presuntoAgresor: agresor,
    ...bloques,
    diagnosticoPrincipalNombre: s.diagnosticos.find((d) => d.codigo === bloques.evaluacion?.diagnosticoPrincipal)?.nombre ?? null
  };
}

const crearSeguimiento = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const caso = buscarCaso(s, p.parametros[0]);
  if (esRespuesta(caso)) return caso;
  const c = p.cuerpo ?? {};
  if (!ESTADOS_CASO_ACTIVOS.includes(caso.estado)) {
    return errorMock(422, 'CASO_CERRADO', 'El caso está cerrado: no admite nuevos seguimientos.', { estado: caso.estado });
  }
  if (c.version !== caso.version) {
    return errorMock(409, 'CONFLICTO_VERSION', 'El caso cambió desde que lo abrió.', { versionActual: caso.version });
  }
  const faltantes: Record<string, string> = {};
  if (!texto(c.nota, MIN_NOTA)) faltantes['nota'] = `Escriba la nota del seguimiento (mínimo ${MIN_NOTA} caracteres).`;
  if (!(RIESGOS_CLINICOS as readonly string[]).includes(c.valoracionRiesgo)) faltantes['valoracionRiesgo'] = 'Seleccione la valoración del riesgo.';
  if (typeof c.deseaContinuar !== 'boolean') faltantes['deseaContinuar'] = 'Indique si la persona desea continuar con el seguimiento.';
  if (c.deseaContinuar === true) {
    if (!fechaValida(c.proximoControl)) faltantes['proximoControl'] = 'Programe la fecha y hora del próximo control.';
    else if (Date.parse(c.proximoControl) <= s.ahora().getTime()) faltantes['proximoControl'] = 'El próximo control debe ser una fecha futura.';
  }
  // Punto 7: con la bandera, el control puede traer su Formulario Violeta. Sin ella es un campo desconocido.
  let registro: RegistroControlLecturaDto | null = null;
  if (c.registro !== undefined && c.registro !== null) {
    if (s.bloques.controlesVioleta) registro = validarRegistroControl(s, c.registro, caso, faltantes);
    else faltantes['registro'] = 'Campo no permitido.';
  }
  if (Object.keys(faltantes).length) return validacion(faltantes);

  const ahora = s.ahora().toISOString();
  const continua = c.deseaContinuar === true;
  const proximoControl = continua ? new Date(c.proximoControl).toISOString() : null;
  const seguimiento: SeguimientoDto = {
    idSeguimiento: s.siguienteId('SEG'),
    numeroSeguimiento: caso.numeroSeguimientos + 1,
    tipo: 'REGULAR',
    fecha: ahora,
    nota: c.nota.trim(),
    valoracionRiesgo: c.valoracionRiesgo,
    deseaContinuar: continua,
    proximoControl,
    // RNF-ALMA-004: el correo lo envía el servidor; aquí se simula según haya correo registrado.
    recordatorio: continua
      ? caso.persona.correoPersonal
        ? { estado: 'ENVIADO', correo: caso.persona.correoPersonal, fechaEnvio: ahora }
        : { estado: 'SIN_CORREO', correo: null, fechaEnvio: null }
      : null,
    autor: p.usuario,
    // Cada control guarda su propia foto: los registros anteriores y el del primer contacto no se tocan.
    ...(registro ? { registro } : {})
  };
  const nuevo = guardarCaso(s, caso, {
    // El expediente muestra lo vigente: lo último registrado en un control.
    ...(registro
      ? { persona: registro.persona as PersonaAtencionDto, valoracionRiesgo: registro.valoracionRiesgo, dimensiones: registro.dimensiones, presuntoAgresor: registro.presuntoAgresor }
      : {}),
    estado: continua ? 'ACTIVO' : 'EN_CIERRE',
    numeroSeguimientos: caso.numeroSeguimientos + 1,
    proximoControl,
    seguimientos: [...caso.seguimientos, seguimiento],
    notas: [...caso.notas, { idNota: `NOTA-${seguimiento.idSeguimiento}`, tipoOrigen: 'SEGTO', contenido: seguimiento.nota, fechaRegistro: ahora, autor: p.usuario }]
  });
  estadoAtencionesVinculadas(s, nuevo, 'EN_SEGUIMIENTO');
  s.registrarAuditoria('CASO', nuevo.numeroCaso, p.usuario, 'NOTA', `Seguimiento ${seguimiento.numeroSeguimiento} registrado. ${continua ? 'Próximo control programado.' : 'La persona no desea continuar.'}`);
  return ok(aCasoDto(s, nuevo, p.usuario), 201);
};

/**
 * `POST /casos/{n}/control/tomar` (punto 8): otra profesional asume el control programado. Cambia la
 * responsable del caso con bloqueo optimista; el control pasa a su agenda. Idempotente si ya es suyo.
 */
const tomarControl = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const caso = buscarCaso(s, p.parametros[0]);
  if (esRespuesta(caso)) return caso;
  if (!s.bloques.seguimientosEnBandeja) return errorMock(404, 'NO_ENCONTRADO', 'El recurso no existe.');
  if (!ESTADOS_CASO_ACTIVOS.includes(caso.estado)) {
    return errorMock(422, 'CASO_CERRADO', 'El caso está cerrado: no tiene controles por tomar.', { estado: caso.estado });
  }
  if (!caso.proximoControl) return errorMock(422, 'CONTROL_NO_PROGRAMADO', 'Este caso no tiene un control programado.');
  if ((p.cuerpo ?? {}).version !== caso.version) {
    return errorMock(409, 'CONFLICTO_VERSION', 'El caso cambió desde que lo abrió.', { versionActual: caso.version });
  }
  if (caso.profesional === p.usuario) return ok(aCasoDto(s, caso, p.usuario));
  const anterior = caso.profesional;
  const nuevo = guardarCaso(s, caso, { profesional: p.usuario });
  s.registrarAuditoria('CASO', nuevo.numeroCaso, p.usuario, 'ACTUALIZACION', `Tomó el control ${nuevo.numeroSeguimientos + 2}${anterior ? `, que estaba a cargo de ${anterior}` : ''}.`);
  return ok(aCasoDto(s, nuevo, p.usuario));
};

const cerrarCaso = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const caso = buscarCaso(s, p.parametros[0]);
  if (esRespuesta(caso)) return caso;
  const c = p.cuerpo ?? {};
  if (caso.estado === 'CERRADO') return errorMock(422, 'CASO_CERRADO', 'El caso ya está cerrado.');
  if (c.version !== caso.version) {
    return errorMock(409, 'CONFLICTO_VERSION', 'El caso cambió desde que lo abrió.', { versionActual: caso.version });
  }
  const motivos = s.catalogos.get('motivos-cierre-psicologia') ?? [];
  if (!motivos.some((m) => m.codigo === c.motivo)) return validacion({ motivo: 'Seleccione el motivo de cierre.' });
  if (c.motivo === 'OTRO' && !texto(c.observacion, MIN_TEXTO_CLINICO)) return validacion({ observacion: 'Describa el motivo de cierre.' });

  const ahora = s.ahora().toISOString();
  const cierre = { motivo: c.motivo, observacion: texto(c.observacion, 1) ? c.observacion.trim() : null, fecha: ahora, autor: p.usuario };
  const nuevo = guardarCaso(s, caso, { estado: 'CERRADO', proximoControl: null, cierre, pdfDisponible: true });
  estadoAtencionesVinculadas(s, nuevo, 'CERRADO', { motivo: c.motivo, observacion: cierre.observacion, fecha: ahora });
  s.registrarAuditoria('CASO', nuevo.numeroCaso, p.usuario, 'CAMBIO_ESTADO', `Caso cerrado (${c.motivo}).`);
  return ok(aCasoDto(s, nuevo, p.usuario));
};

/** Bloques del Formulario Violeta para el PDF de demostración. Un bloque sin datos no aparece. */
function lineasPrimerContacto(s: AlmaMockStore, caso: CasoDto): string[] {
  const registro = caso.primerContacto;
  if (!registro) return [];
  const etiqueta = (catalogo: string, codigo: string | null | undefined): string => s.catalogos.get(catalogo)?.find((item) => item.codigo === codigo)?.etiqueta ?? codigo ?? '';
  const lineas: string[] = [`Primer contacto registrado el ${registro.fechaRegistro}`];
  if (registro.dimensiones.length) lineas.push(`Componentes de atención: ${registro.dimensiones.map((d) => etiqueta('dimensiones-salud-mental', d)).join(', ')}`);
  if (registro.relacionadaConViolencias !== undefined) lineas.push(`Relacionada con violencias: ${registro.relacionadaConViolencias ? 'Sí' : 'No'}`);
  for (const tipo of registro.tipologiaViolencias ?? []) {
    const subtipos = tipo.subtipos.map((st) => etiqueta('subtipos-violencia', st)).join(', ');
    lineas.push(`Violencia ${etiqueta('tipos-violencia', tipo.tipo)}${subtipos ? `: ${subtipos}` : ''}`);
  }
  const contexto = registro.contextoHechos;
  if (contexto) {
    const partes = [
      contexto.ambito ? `ámbito ${etiqueta('ambitos-hecho', contexto.ambito)}` : '',
      contexto.lugar ? `lugar ${etiqueta('lugares-ocurrencia', contexto.lugar)}` : '',
      contexto.enActividadMisional === null ? '' : `actividad misional: ${contexto.enActividadMisional ? etiqueta('actividades-misionales', contexto.actividadMisional) || 'sí' : 'no'}`
    ].filter(Boolean);
    if (partes.length) lineas.push(`Contexto de los hechos: ${partes.join(' · ')}`);
  }
  const evaluacion = registro.evaluacion;
  if (evaluacion) {
    if (evaluacion.antecedentes) lineas.push(`Antecedentes: ${evaluacion.antecedentes}`);
    if (evaluacion.diagnosticoPrincipal) {
      lineas.push(`Diagnóstico principal: ${evaluacion.diagnosticoPrincipal} ${registro.diagnosticoPrincipalNombre ?? ''} (${etiqueta('tipos-diagnostico', evaluacion.tipoDiagnostico)})`);
    }
    if (evaluacion.analisis) lineas.push(`Análisis: ${evaluacion.analisis}`);
  }
  return lineas;
}

/** `GET /diagnosticos?q=&limite=`: búsqueda por código o nombre en el subconjunto de demostración de CIE-10. */
const buscarDiagnosticos = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const sinTildes = (valor: string): string => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = sinTildes((p.query.get('q') ?? '').trim());
  if (q.length < 2) return validacion({ q: 'Escriba al menos 2 caracteres para buscar.' });
  const limite = Math.min(Math.max(Number(p.query.get('limite')) || 10, 1), 50);
  return ok(s.diagnosticos.filter((d) => sinTildes(d.codigo).includes(q) || sinTildes(d.nombre).includes(q)).slice(0, limite));
};

const descargarPdf = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const caso = buscarCaso(s, p.parametros[0]);
  if (esRespuesta(caso)) return caso;
  if (!caso.pdfDisponible) return errorMock(422, 'PDF_NO_DISPONIBLE', 'El PDF del caso todavía no está disponible.');
  // Documento de demostración: el real lo genera el Backend (RNF-ALMA-004, Q10).
  const lineas = [
    `Caso ${caso.numeroCaso} — Línea Alma (documento de demostración, datos ficticios)`,
    `Persona: ${nombreCompleto(caso.persona)} · ${caso.persona.tipoIdentificacion} ${caso.persona.numeroIdentificacion}`,
    `Apertura: ${caso.fechaApertura} · Estado: ${caso.estado} · Prioridad: ${caso.prioridad}`,
    `Atenciones APH vinculadas: ${caso.atenciones.map((a) => a.idAtencion).join(', ')}`,
    ...lineasPrimerContacto(s, caso),
    ...caso.seguimientos.map((sg) => `Seguimiento ${sg.numeroSeguimiento} (${sg.fecha}): ${sg.nota}`),
    caso.cierre ? `Cierre: ${caso.cierre.motivo} (${caso.cierre.fecha})` : 'Caso abierto'
  ];
  return ok(new Blob([`%PDF-1.4\n% ${lineas.join('\n% ')}\n`], { type: 'application/pdf' }));
};

const agenda = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const desde = p.query.get('desde');
  const hasta = p.query.get('hasta');
  const alcance = p.query.get('alcance') ?? 'mios';
  const inicio = desde ? Date.parse(desde) : s.ahora().getTime() - 86_400_000;
  const fin = hasta ? Date.parse(hasta) + 86_400_000 : s.ahora().getTime() + 14 * 86_400_000;
  if (Number.isNaN(inicio) || Number.isNaN(fin)) return validacion({ desde: 'El rango de fechas no es válido.' });
  const items: AgendaItemDto[] = [...s.casos.values()]
    .filter((c) => ESTADOS_CASO_ACTIVOS.includes(c.estado) && !!c.proximoControl)
    .filter((c) => alcance === 'todos' || c.profesional === p.usuario)
    .filter((c) => Date.parse(c.proximoControl!) >= inicio && Date.parse(c.proximoControl!) < fin)
    .map((c) => ({
      numeroCaso: c.numeroCaso,
      nombreCompleto: nombreCompleto(c.persona),
      proximoControl: c.proximoControl!,
      numeroSeguimientos: c.numeroSeguimientos,
      profesional: c.profesional,
      recordatorio: c.seguimientos.at(-1)?.recordatorio ?? null
    }))
    .sort((a, b) => Date.parse(a.proximoControl) - Date.parse(b.proximoControl));
  return ok(items);
};

// ───────────────────────── recontactos (J-1.7, F2) ─────────────────────────

/** Lista cerrada de campos del cuerpo: el servidor responde `400` ante cualquier otro (`comprobarObjeto`). */
const CAMPOS_RESOLUCION = ['version', 'decision', 'numeroCaso', 'nota', 'reabrirCaso', 'estadoAtencion'];
const ESTADOS_TRAS_CONTENCION = ['CERRADO', 'EN_SEGUIMIENTO'];
const MAX_NOTA_RESOLUCION = 1000;

function aCasoRecontacto(caso: CasoDto): CasoRecontactoDto {
  const ultima = [...caso.notas].filter((n) => n.tipoOrigen !== 'APH').sort((a, b) => b.fechaRegistro.localeCompare(a.fechaRegistro))[0];
  return { ...resumenCaso(caso), ultimaNota: ultima?.contenido ?? null };
}

function aRecontacto(s: AlmaMockStore, atencion: AtencionAphDto, casos: CasoDto[], usuario: string): RecontactoDto {
  const novedad = s.novedadDe(atencion.idAtencion);
  return {
    idAtencion: atencion.idAtencion,
    version: atencion.version,
    fechaCreacion: atencion.fechaCreacion,
    canalIngreso: atencion.canalIngreso,
    triaje: atencion.triaje,
    motivoConsulta: atencion.motivoConsulta,
    notaAph: atencion.notaAph,
    persona: {
      tipoIdentificacion: atencion.persona.tipoIdentificacion,
      numeroIdentificacion: atencion.persona.numeroIdentificacion,
      nombreCompleto: nombreCompleto(atencion.persona)
    },
    casosDisponibles: casos.map(aCasoRecontacto),
    tomadaPorMi: novedad.tomadaPor === usuario,
    tomadaPor: novedad.tomadaPor
  };
}

const listarRecontactos = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const items = [...s.atenciones.values()]
    .map((a) => ({ a, casos: recontactoPendiente(s, a) }))
    .filter(({ casos }) => casos.length > 0)
    .map(({ a, casos }) => aRecontacto(s, a, casos, p.usuario))
    .sort((a, b) => a.fechaCreacion.localeCompare(b.fechaCreacion));
  return ok(items);
};

/** `GET /psicologia/recontactos/{id}/resolucion`: la decisión ya tomada, con su nota. */
const obtenerResolucionRecontacto = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  const resolucion = s.novedadDe(atencion.idAtencion).resolucion;
  return resolucion ? ok(resolucion) : errorMock(404, 'RESOLUCION_NO_ENCONTRADA', 'La novedad no tiene una resolución de recontacto.');
};

/**
 * Replica `RecontactoPsicologiaService.resolver` del backend, en su mismo orden: ya resuelto →
 * novedad pendiente, tomada por quien resuelve y con la versión vigente → campos → caso elegible.
 * Vincular a un caso cerrado exige `reabrirCaso: true`; la contención exige `estadoAtencion`.
 */
const resolverRecontacto = (p: PeticionMock, s: AlmaMockStore): RespuestaMock => {
  const atencion = buscarNovedad(s, p.parametros[0]);
  if (esRespuesta(atencion)) return atencion;
  const c = p.cuerpo ?? {};
  const desconocido = Object.keys(c).find((campo) => !CAMPOS_RESOLUCION.includes(campo));
  if (desconocido) return validacion({ [desconocido]: 'Campo no permitido.' });
  const novedad: NovedadMock = s.novedadDe(atencion.idAtencion);
  if (novedad.resolucion) return errorMock(422, 'RECONTACTO_YA_RESUELTO', 'Este recontacto ya fue resuelto.');
  const bloqueo = verificarGestion(s, atencion, p.usuario, c.version);
  if (bloqueo) return bloqueo;

  const decision: unknown = c.decision;
  const esCasoNuevo = decision === 'CASO_NUEVO';
  const esContencion = decision === 'CONTENCION_PUNTUAL';
  const decisionValida = DECISIONES_RECONTACTO.includes(decision as never);
  const numeroCaso = typeof c.numeroCaso === 'string' && c.numeroCaso.trim() ? c.numeroCaso.trim() : null;
  const estadoPedido: unknown = c.estadoAtencion ?? null;
  const reabrir = c.reabrirCaso === true;
  const faltantes: Record<string, string> = {};
  if (!decisionValida) faltantes['decision'] = 'Seleccione una decisión válida.';
  if (!texto(c.nota, MIN_NOTA) || c.nota.length > MAX_NOTA_RESOLUCION) faltantes['nota'] = `Ingrese una nota de ${MIN_NOTA} a ${MAX_NOTA_RESOLUCION} caracteres.`;
  if (c.reabrirCaso !== undefined && c.reabrirCaso !== null && typeof c.reabrirCaso !== 'boolean') faltantes['reabrirCaso'] = 'Indique si desea reabrir el caso.';
  if (esCasoNuevo) {
    if (numeroCaso) faltantes['numeroCaso'] = 'No indique un caso para caso nuevo.';
    if (reabrir) faltantes['reabrirCaso'] = 'No se reabre un caso al crear uno nuevo.';
  } else if (decisionValida && !numeroCaso) {
    faltantes['numeroCaso'] = 'Seleccione un caso de la persona.';
  }
  if (esContencion) {
    if (!ESTADOS_TRAS_CONTENCION.includes(estadoPedido as string)) faltantes['estadoAtencion'] = 'Seleccione CERRADO o EN_SEGUIMIENTO.';
  } else if (estadoPedido !== null) {
    faltantes['estadoAtencion'] = 'El estado solo se indica para una contención.';
  }
  if (Object.keys(faltantes).length) return validacion(faltantes);

  const disponibles = casosParaRecontacto(s, atencion);
  if (!disponibles.length) return errorMock(422, 'RECONTACTO_YA_RESUELTO', 'La persona no tiene casos elegibles para este recontacto.');
  let caso: CasoDto | null = null;
  if (!esCasoNuevo) {
    caso = disponibles.find((d) => d.numeroCaso === numeroCaso) ?? null;
    if (!caso) return validacion({ numeroCaso: 'Seleccione un caso elegible y único de la persona.' });
    const cerrado = caso.estado === 'CERRADO';
    if (reabrir && !cerrado) return validacion({ reabrirCaso: 'Solo se puede reabrir un caso cerrado.' });
    if (cerrado && !reabrir && !esContencion) return validacion({ reabrirCaso: 'Para vincular el caso cerrado debe reabrirlo.' });
  }

  const ahora = s.ahora().toISOString();
  const nota = String(c.nota).trim();
  let nueva: AtencionAphDto;
  if (decision === 'VINCULAR_A_CASO' && caso) {
    guardarCaso(s, caso, {
      ...(reabrir ? { estado: 'ACTIVO' as const, cierre: null } : {}),
      atenciones: [...caso.atenciones, { idAtencion: atencion.idAtencion, fechaCreacion: atencion.fechaCreacion, canalIngreso: atencion.canalIngreso, triaje: atencion.triaje, estado: 'EN_SEGUIMIENTO', motivoConsulta: atencion.motivoConsulta }],
      notas: [...caso.notas, { idNota: s.siguienteId('NOTA-PSICO'), tipoOrigen: 'PSICO', contenido: `Recontacto ${atencion.idAtencion} vinculado al caso. ${nota}`, fechaRegistro: ahora, autor: p.usuario }]
    });
    nueva = guardarAtencion(s, atencion, { numeroCaso: caso.numeroCaso, estado: 'EN_SEGUIMIENTO' });
    s.registrarAuditoria('CASO', caso.numeroCaso, p.usuario, 'VINCULACION', reabrir ? 'Se reabrió el caso por decisión de Psicología.' : `Recontacto ${atencion.idAtencion} vinculado por decisión de Psicología.`);
    s.registrarAuditoria('ATENCION_APH', atencion.idAtencion, p.usuario, 'VINCULACION', `Vinculada al caso ${caso.numeroCaso}. ${nota}`);
  } else if (esContencion && caso) {
    // Q8: contención puntual; no incrementa el contador de seguimientos ni reabre un caso cerrado.
    guardarCaso(s, caso, {
      notas: [...caso.notas, { idNota: s.siguienteId('NOTA-PSICO'), tipoOrigen: 'PSICO', contenido: `Contención puntual (no suma seguimientos), atención ${atencion.idAtencion}: ${nota}`, fechaRegistro: ahora, autor: p.usuario }]
    });
    const cerrada = estadoPedido === 'CERRADO';
    nueva = guardarAtencion(s, atencion, {
      numeroCaso: caso.numeroCaso,
      estado: cerrada ? 'CERRADO' : 'EN_SEGUIMIENTO',
      // Como el servidor: el cierre no trae la nota; se consulta en `GET .../resolucion`.
      cierre: cerrada ? { motivo: 'CONTENCION_PUNTUAL', observacion: null, fecha: ahora } : null
    });
    s.registrarAuditoria('CASO', caso.numeroCaso, p.usuario, 'NOTA', `Contención puntual registrada desde ${atencion.idAtencion}; el contador de seguimientos no cambia.`);
    s.registrarAuditoria('ATENCION_APH', atencion.idAtencion, p.usuario, 'CAMBIO_ESTADO', `Resuelta como contención puntual. Estado: ${cerrada ? 'cerrada' : 'en seguimiento'}.`);
  } else {
    nueva = guardarAtencion(s, atencion, {});
    s.registrarAuditoria('ATENCION_APH', atencion.idAtencion, p.usuario, 'ACTUALIZACION', `Psicología decidió abrir un caso nuevo por hechos distintos. ${nota}`);
  }
  novedad.recontactoResuelto = decision as NovedadMock['recontactoResuelto'];
  novedad.resolucion = {
    idAtencion: nueva.idAtencion,
    decision: decision as DetalleResolucionRecontactoDto['decision'],
    numeroCaso: caso?.numeroCaso ?? null,
    nota,
    reabrioCaso: reabrir,
    fecha: ahora,
    autor: p.usuario
  };
  const respuesta: ResolucionRecontactoRespuestaDto = {
    idAtencion: nueva.idAtencion,
    version: nueva.version,
    decision: novedad.resolucion.decision,
    numeroCaso: caso?.numeroCaso ?? null,
    estadoAtencion: nueva.estado,
    reabrioCaso: reabrir
  };
  return ok(respuesta);
};

/** Tabla de rutas de Psicología. Se suma a `RUTAS_MOCK_APH` en el interceptor. */
export const RUTAS_MOCK_PSICOLOGIA: readonly RutaMock[] = [
  { metodo: 'GET', patron: /^\/bandeja\/psicologia$/, grupo: 'bandejaPsicologia', manejador: listarBandeja },
  { metodo: 'GET', patron: /^\/psicologia\/notificaciones$/, grupo: 'bandejaPsicologia', manejador: notificaciones },
  { metodo: 'POST', patron: /^\/bandeja\/psicologia\/([\w-]+)\/tomar$/, grupo: 'bandejaPsicologia', manejador: tomarNovedad },
  { metodo: 'POST', patron: /^\/bandeja\/psicologia\/([\w-]+)\/liberar$/, grupo: 'bandejaPsicologia', manejador: liberarNovedad },
  { metodo: 'GET', patron: /^\/psicologia\/novedades\/([\w-]+)$/, grupo: 'novedades', manejador: obtenerNovedad },
  { metodo: 'PATCH', patron: /^\/psicologia\/novedades\/([\w-]+)\/persona$/, grupo: 'novedades', manejador: actualizarPersonaNovedad },
  { metodo: 'GET', patron: /^\/psicologia\/novedades\/([\w-]+)\/intentos$/, grupo: 'novedades', manejador: listarIntentos },
  { metodo: 'POST', patron: /^\/psicologia\/novedades\/([\w-]+)\/intentos$/, grupo: 'novedades', manejador: crearIntento },
  { metodo: 'POST', patron: /^\/psicologia\/novedades\/([\w-]+)\/iniciar-atencion$/, grupo: 'novedades', manejador: iniciarAtencion },
  { metodo: 'POST', patron: /^\/psicologia\/novedades\/([\w-]+)\/reserva-caso$/, grupo: 'novedades', manejador: reservarCaso },
  { metodo: 'POST', patron: /^\/psicologia\/novedades\/([\w-]+)\/primer-contacto$/, grupo: 'novedades', manejador: primerContacto },
  { metodo: 'GET', patron: /^\/diagnosticos$/, grupo: 'catalogos', manejador: buscarDiagnosticos },
  { metodo: 'GET', patron: /^\/casos\/([\w-]+)$/, grupo: 'casos', manejador: obtenerCaso },
  { metodo: 'GET', patron: /^\/casos\/([\w-]+)\/seguimientos$/, grupo: 'casos', manejador: listarSeguimientos },
  { metodo: 'POST', patron: /^\/casos\/([\w-]+)\/seguimientos$/, grupo: 'casos', manejador: crearSeguimiento },
  { metodo: 'POST', patron: /^\/casos\/([\w-]+)\/control\/tomar$/, grupo: 'casos', manejador: tomarControl },
  { metodo: 'POST', patron: /^\/casos\/([\w-]+)\/cierre$/, grupo: 'casos', manejador: cerrarCaso },
  { metodo: 'GET', patron: /^\/casos\/([\w-]+)\/pdf$/, grupo: 'casos', manejador: descargarPdf },
  { metodo: 'GET', patron: /^\/psicologia\/agenda$/, grupo: 'agenda', manejador: agenda },
  { metodo: 'GET', patron: /^\/psicologia\/recontactos$/, grupo: 'recontactos', manejador: listarRecontactos },
  { metodo: 'GET', patron: /^\/psicologia\/recontactos\/([\w-]+)\/resolucion$/, grupo: 'recontactos', manejador: obtenerResolucionRecontacto },
  { metodo: 'POST', patron: /^\/psicologia\/recontactos\/([\w-]+)\/resolucion$/, grupo: 'recontactos', manejador: resolverRecontacto }
];
