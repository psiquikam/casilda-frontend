import {
  CanalIngreso,
  DecisionRecontacto,
  EstadoAtencion,
  EstadoCaso,
  EstadoRecordatorio,
  InicioAtencion,
  OrigenRemision,
  PrioridadCaso,
  ProtocoloIntento,
  RiesgoClinico,
  TipoSeguimiento,
  Triaje
} from './alma.types';
import {
  CierreAtencionDto,
  ConsentimientoDto,
  DerivacionInternaDto,
  NotaAtencionDto,
  OmisionTriajeDto,
  PersonaAtencionDto,
  RutaExternaDto,
  SlaDto
} from './alma-dto';

/**
 * DTO del contrato del submódulo **Psicología** (`docs/contratos/linea-alma/contrato-psicologia-*.md`),
 * en `camelCase` (Q14) y fechas ISO-8601 con zona. Dueño: Jonathan.
 *
 * **Los componentes no usan estos tipos crudos: pasan por `psicologia/services/*`**, que
 * mapean DTO → modelo de vista. Un cambio de contrato cae en un solo archivo.
 *
 * Decisión Q2: mientras no exista `numeroCaso`, la **novedad** (≈ `atencion_psicologia` del ER)
 * se identifica por `idAtencion` (`ALMA-…`).
 */

// ───────────────────────── bandeja (J-1.1) ─────────────────────────

export type SemaforoSla = 'VERDE' | 'AMARILLO' | 'ROJO';

/** Qué es cada fila de la bandeja compartida (ajustes post-revisión, punto 8; bandera `seguimientosEnBandeja`). */
export type TipoBandejaPsicologia = 'NOVEDAD' | 'SEGUIMIENTO';

/** Control de seguimiento programado que se muestra en la bandeja para que cualquier profesional lo tome. */
export interface ControlBandejaDto {
  numeroCaso: string;
  /** El que corresponde registrar: el primer contacto es el control 1. */
  numeroControl: number;
  proximoControl: string;
}

export interface BandejaPsicologiaItemDto {
  idAtencion: string;
  version: number;
  persona: { tipoIdentificacion: string; numeroIdentificacion: string; nombreCompleto: string };
  triaje: Triaje;
  canalIngreso: CanalIngreso;
  estado: EstadoAtencion;
  fechaDerivacion: string;
  /** Nombre de la profesional que tomó la novedad; `null` en la cola compartida. */
  tomadaPor: string | null;
  /** La sesión actual es quien la tomó (lo calcula el servidor, D-PSI-03). */
  tomadaPorMi: boolean;
  /** La persona ya tiene un caso activo: requiere resolución de recontacto (F2, RN-ALMA-06). */
  recontacto: boolean;
  intentosRealizados: number;
  sla: SlaDto;
  /** Bandera `contactoEfectivo`: fecha de la atención concertada que aún no inicia. */
  atencionConcertada?: string | null;
  /** Motivo del cierre cuando la novedad está cerrada: no toda cerrada lo fue por «No contacto». */
  motivoCierre?: string | null;
  /**
   * Bandera `seguimientosEnBandeja`. En un `SEGUIMIENTO`, `version` es la del caso, `tomadaPor` su
   * responsable, `sla.venceEn` la fecha del control y `control` trae el resto.
   */
  tipo?: TipoBandejaPsicologia;
  control?: ControlBandejaDto | null;
}

export interface FiltroBandejaPsicologia {
  triaje?: Triaje | '';
  semaforo?: SemaforoSla | '';
  estado?: EstadoAtencion | '';
  documento?: string;
  /** Solo con la bandera `seguimientosEnBandeja`. */
  tipo?: TipoBandejaPsicologia | '';
  /** Solo con la bandera `ordenBandeja`: `columna,asc|desc` (ver `dominio/orden-columna-bandeja.ts`). Sin él rige el orden por defecto. */
  sort?: string;
  page: number;
  size: number;
}

/** `GET /psicologia/notificaciones` — contadores para la cabecera y el refresco de la bandeja (Q7). */
export interface NotificacionesPsicologiaDto {
  novedadesPendientes: number;
  recontactosPendientes: number;
  slaVencidos: number;
  ahoraServidor: string;
}

// ───────────────────────── novedad (J-1.2, J-1.3) ─────────────────────────

export interface IntentoContactoDto {
  idIntento: string;
  numeroIntento: number;
  protocolo: ProtocoloIntento;
  fechaHora: string;
  /** Código del catálogo `resultados-intento`. */
  resultado: string;
  nota: string;
  /** Obligatoria desde el cuarto intento (Q11). */
  justificacion: string | null;
  autor: string;
  /** Solo con resultado `CONTACTO_EFECTIVO` (bandera `contactoEfectivo`). */
  inicioAtencion?: InicioAtencion | null;
  fechaConcertada?: string | null;
}

export interface IntentoContactoCrearDto {
  version: number;
  fechaHora: string;
  resultado: string;
  nota: string;
  justificacion?: string | null;
  /** Obligatorio con resultado `CONTACTO_EFECTIVO`: la atención inicia en la llamada o se concierta. */
  inicioAtencion?: InicioAtencion | null;
  /** Fecha y hora futuras de la atención concertada. Obligatoria con `inicioAtencion = CONCERTADA`. */
  fechaConcertada?: string | null;
}

/** Último contacto efectivo registrado en la novedad (bandera `contactoEfectivo`). */
export interface ContactoEfectivoDto {
  fechaHora: string;
  inicioAtencion: InicioAtencion;
  fechaConcertada: string | null;
  autor: string;
}

/** Caso activo de la persona, resumido para la novedad y el recontacto. Solo visible con `alma.notasClinicas.consultar`. */
export interface CasoActivoResumenDto {
  numeroCaso: string;
  estado: EstadoCaso;
  fechaApertura: string;
  profesional: string | null;
  numeroSeguimientos: number;
  proximoControl: string | null;
}

/** Detalle de la novedad: lo que APH entregó (F1) más la gestión de Psicología. */
export interface NovedadPsicologiaDto {
  idAtencion: string;
  version: number;
  estado: EstadoAtencion;
  canalIngreso: CanalIngreso;
  origenRemision: OrigenRemision | null;
  persona: PersonaAtencionDto;
  motivoConsulta: string | null;
  /** Triaje de APH. **No es editable** por Psicología (RN-ALMA-04). */
  triaje: Triaje | null;
  omisionTriaje: OmisionTriajeDto | null;
  consentimientoAph: ConsentimientoDto | null;
  fechaDerivacion: string;
  sla: SlaDto;
  tomadaPor: string | null;
  tomadaPorMi: boolean;
  recontacto: boolean;
  casoActivo: CasoActivoResumenDto | null;
  /** Caso al que quedó vinculada tras el primer contacto o la resolución del recontacto. */
  numeroCaso: string | null;
  /** Solo notas `APH` y `POST_CIERRE` (las clínicas viven en el caso). */
  notasAph: NotaAtencionDto[];
  derivaciones: DerivacionInternaDto[];
  rutasExternas: RutaExternaDto[];
  intentos: IntentoContactoDto[];
  /** Tope de intentos vigente en el servidor (BE-PI-02). Si no llega, rige `MAX_INTENTOS_CONTACTO`. */
  maximoIntentos?: number;
  /** Presente cuando se cerró por «No contacto» (se agotaron los intentos) o por contención puntual. */
  cierre: CierreAtencionDto | null;
  gestionSimultanea: boolean;
  fechaCreacion: string;
  fechaActualizacion: string;
  /**
   * Bandera `contactoEfectivo`. Último contacto efectivo; `null` mientras nadie haya contestado. Abre
   * «Datos de la persona».
   */
  contactoEfectivo?: ContactoEfectivoDto | null;
  /**
   * Bandera `contactoEfectivo`. La atención ya inició (en la llamada o al llegar la fecha concertada):
   * habilita el primer contacto y las derivaciones de Psicología.
   */
  atencionIniciada?: boolean;
  /** Bandera `reservaCaso`. Código de caso reservado al documentar violencias; el caso nace con él. */
  numeroCasoReservado?: string | null;
}

// ───────────────────────── primer contacto y caso (J-1.4, J-2.1) ─────────────────────────

export interface ValoracionRiesgoDto {
  nivel: RiesgoClinico;
  descripcion: string;
}

export interface PresuntoAgresorDto {
  nombres: string | null;
  apellidos: string | null;
  /** Código del catálogo `vinculos-agresor`. */
  vinculo: string | null;
  convivencia: boolean | null;
  observaciones: string | null;
  /** Formulario Violeta (bandera `violencias`). Obligatorio (3 a 100) solo si `vinculo` es `OTRO`. */
  vinculoOtro?: string | null;
  /** Formulario Violeta (bandera `violencias`). Código del catálogo `vinculos-agresor-udea`. */
  vinculoUdea?: string | null;
}

// ───────── Formulario Violeta (plan 2026-12-04, contrato propuesto §6.1) ─────────

/** Un tipo de violencia marcado en «sí» con sus subtipos. Un tipo ausente de la lista es «no». */
export interface TipologiaViolenciaDto {
  /** Código del catálogo `tipos-violencia`. */
  tipo: string;
  /** Códigos de `subtipos-violencia` cuyo `padre` es `tipo`. `NO_APLICA` excluye a los demás. */
  subtipos: string[];
}

export interface ContextoHechosDto {
  /** Código de `ambitos-hecho`. */
  ambito: string | null;
  /** Código de `lugares-ocurrencia`. */
  lugar: string | null;
  enActividadMisional: boolean | null;
  /** Código de `actividades-misionales`. Obligatorio solo si `enActividadMisional` es `true`. */
  actividadMisional: string | null;
}

export interface EvaluacionDto {
  /** Texto de 10 a 4000. */
  antecedentes: string | null;
  /** Código vigente del catálogo CIE-10 (`GET /diagnosticos`). */
  diagnosticoPrincipal: string | null;
  /** Código de `tipos-diagnostico`. Obligatorio solo si hay `diagnosticoPrincipal`. */
  tipoDiagnostico: string | null;
  /** Texto de 10 a 4000. */
  analisis: string | null;
}

/** Resultado de `GET /diagnosticos?q=` (búsqueda por código o nombre). */
export interface DiagnosticoDto {
  codigo: string;
  nombre: string;
}

/** Bloques que el Formulario Violeta suma al primer contacto. Cada uno viaja solo con su bandera encendida. */
export interface BloquesVioletaDto {
  /** Bandera `violencias`: obligatorio. Con `false` no viajan tipología, contexto ni presunto agresor. */
  relacionadaConViolencias?: boolean;
  tipologiaViolencias?: TipologiaViolenciaDto[];
  contextoHechos?: ContextoHechosDto | null;
  /** Bandera `evaluacion`. Todo el bloque es opcional. */
  evaluacion?: EvaluacionDto | null;
}

export interface PrimerContactoRequestDto extends BloquesVioletaDto {
  version: number;
  /** Variante verbal (F5). Sin él el servidor responde `422 CONSENTIMIENTO_REQUERIDO`. */
  consentimiento: ConsentimientoDto;
  persona: Partial<PersonaAtencionDto>;
  valoracionRiesgo: ValoracionRiesgoDto;
  /** Códigos del catálogo `dimensiones-salud-mental`. */
  dimensiones: string[];
  presuntoAgresor: PresuntoAgresorDto | null;
  acuerdos: string;
  proximoControl: string;
  /**
   * Si la persona ya tiene un caso activo, el servidor responde `422 CASO_ACTIVO_EXISTENTE` hasta
   * que la UI confirme explícitamente la vinculación enviando aquí ese `numeroCaso` (RN-ALMA-06).
   * `CASO_NUEVO` pide abrir un caso distinto aunque exista uno activo.
   */
  vincularA?: string | 'CASO_NUEVO' | null;
}

/**
 * Registro del primer contacto tal como lo devuelve el expediente (§6.4): la misma forma del envío,
 * sin `version` ni `vincularA`. Solo llega a quien tiene `alma.notasClinicas.consultar`.
 */
export type PrimerContactoLecturaDto = Omit<PrimerContactoRequestDto, 'version' | 'vincularA'> & {
  fechaRegistro: string;
  autor: string | null;
  /** Nombre del diagnóstico, para no tener que buscarlo aparte. */
  diagnosticoPrincipalNombre?: string | null;
};

/**
 * Registro de un control de seguimiento (ajustes post-revisión, punto 7; bandera `controlesVioleta`):
 * la misma forma del primer contacto, sin consentimiento, acuerdos ni próximo control. Cada control
 * guarda el suyo; el servidor nunca modifica los anteriores.
 */
export type RegistroControlDto = Omit<PrimerContactoRequestDto, 'version' | 'vincularA' | 'consentimiento' | 'acuerdos' | 'proximoControl'>;

export type RegistroControlLecturaDto = RegistroControlDto & {
  /** Nombre del diagnóstico, para no tener que buscarlo aparte. */
  diagnosticoPrincipalNombre?: string | null;
};

export interface AtencionVinculadaDto {
  idAtencion: string;
  fechaCreacion: string;
  canalIngreso: CanalIngreso;
  triaje: Triaje | null;
  estado: EstadoAtencion;
  motivoConsulta: string | null;
}

export interface RecordatorioDto {
  estado: EstadoRecordatorio;
  correo: string | null;
  fechaEnvio: string | null;
}

export interface SeguimientoDto {
  idSeguimiento: string;
  numeroSeguimiento: number;
  tipo: TipoSeguimiento;
  fecha: string;
  nota: string;
  /** Valoración del riesgo que hace Psicología en este seguimiento. No modifica el triaje de APH (RN-ALMA-04). */
  valoracionRiesgo: RiesgoClinico | null;
  deseaContinuar: boolean;
  proximoControl: string | null;
  recordatorio: RecordatorioDto | null;
  autor: string;
  /** Formulario Violeta del control. Solo con la bandera `controlesVioleta` y para quien puede ver notas clínicas. */
  registro?: RegistroControlLecturaDto | null;
}

export interface SeguimientoCrearDto {
  version: number;
  nota: string;
  /** Obligatoria: la psicóloga valora el riesgo en cada seguimiento. */
  valoracionRiesgo: RiesgoClinico;
  deseaContinuar: boolean;
  proximoControl?: string | null;
  /** Formulario Violeta del control. Viaja solo con la bandera `controlesVioleta`. */
  registro?: RegistroControlDto;
}

export interface CierreCasoDto {
  /** Código del catálogo `motivos-cierre-psicologia`. */
  motivo: string;
  observacion: string | null;
  fecha: string;
  autor: string;
}

export interface CierreCasoRequestDto {
  version: number;
  motivo: string;
  observacion?: string | null;
}

/** Expediente del caso (`GET /casos/{numeroCaso}`): una sola llamada para la vista consolidada (J-2.1). */
export interface CasoDto {
  numeroCaso: string;
  version: number;
  estado: EstadoCaso;
  prioridad: PrioridadCaso;
  persona: PersonaAtencionDto;
  fechaApertura: string;
  profesional: string | null;
  /** Triaje de APH y valoración clínica se conservan por separado (RN-ALMA-04). */
  triajeAph: Triaje | null;
  valoracionRiesgo: ValoracionRiesgoDto | null;
  consentimiento: ConsentimientoDto | null;
  dimensiones: string[];
  presuntoAgresor: PresuntoAgresorDto | null;
  acuerdos: string | null;
  /** Atenciones APH vinculadas (1:N). */
  atenciones: AtencionVinculadaDto[];
  numeroSeguimientos: number;
  proximoControl: string | null;
  seguimientos: SeguimientoDto[];
  notas: NotaAtencionDto[];
  cierre: CierreCasoDto | null;
  /** Hay actuaciones activas en Equipo de Atención y en Línea Alma (Q15). */
  gestionSimultanea: boolean;
  pdfDisponible: boolean;
  fechaActualizacion: string;
  /** Registro completo del primer contacto (Formulario Violeta, §6.4). Ausente en casos anteriores. */
  primerContacto?: PrimerContactoLecturaDto | null;
  /** Bandera `seguimientosEnBandeja`: la sesión actual es la responsable del próximo control (lo calcula el servidor). */
  controlAMiCargo?: boolean;
}

/** `POST /psicologia/novedades/{id}/reserva-caso` (bandera `reservaCaso`): el código que tendrá el caso al guardar. */
export interface ReservaCasoDto {
  numeroCaso: string;
}

export interface PrimerContactoRespuestaDto {
  numeroCaso: string;
  idAtencion: string;
  version: number;
  estadoAtencion: EstadoAtencion;
  /** `true` si se vinculó a un caso existente en vez de crear uno. */
  vinculado: boolean;
}

// ───────────────────────── agenda (J-1.5) ─────────────────────────

export type AlcanceAgenda = 'mios' | 'todos';

export interface AgendaItemDto {
  numeroCaso: string;
  nombreCompleto: string;
  proximoControl: string;
  numeroSeguimientos: number;
  profesional: string | null;
  recordatorio: RecordatorioDto | null;
}

// ───────────────────────── recontactos (J-1.7, F2) ─────────────────────────

/** Caso de la persona que el servidor ofrece para el recontacto. Puede venir `CERRADO`. */
export type CasoRecontactoDto = CasoActivoResumenDto & { ultimaNota: string | null };

export interface RecontactoDto {
  idAtencion: string;
  version: number;
  fechaCreacion: string;
  canalIngreso: CanalIngreso;
  triaje: Triaje | null;
  motivoConsulta: string | null;
  notaAph: string | null;
  persona: { tipoIdentificacion: string; numeroIdentificacion: string; nombreCompleto: string };
  /** Casos elegibles de la persona, activos o cerrados, del más reciente al más antiguo. */
  casosDisponibles: CasoRecontactoDto[];
  /** Resolver exige que la novedad esté tomada por quien resuelve (`422 NOVEDAD_NO_TOMADA`). */
  tomadaPorMi: boolean;
  tomadaPor: string | null;
}

/** Cómo queda la atención nueva tras una contención puntual. Lo decide la profesional. */
export type EstadoTrasContencion = Extract<EstadoAtencion, 'CERRADO' | 'EN_SEGUIMIENTO'>;

/** Cuerpo de `POST /psicologia/recontactos/{id}/resolucion`. Lo arma `construirResolucion()` (`psicologia/dominio/recontactos.ts`). */
export interface ResolucionRecontactoRequestDto {
  version: number;
  decision: DecisionRecontacto;
  /** Obligatorio con `VINCULAR_A_CASO` y `CONTENCION_PUNTUAL`. */
  numeroCaso?: string | null;
  nota: string;
  /** Obligatorio con `CONTENCION_PUNTUAL`; el servidor responde `400` si llega con otra decisión. */
  estadoAtencion?: EstadoTrasContencion;
  /** Obligatorio al vincular a un caso `CERRADO`; con un caso activo o con caso nuevo es un `400`. Nunca viaja en `false`. */
  reabrirCaso?: true;
}

export interface ResolucionRecontactoRespuestaDto {
  idAtencion: string;
  version: number;
  decision: DecisionRecontacto;
  numeroCaso: string | null;
  estadoAtencion: EstadoAtencion;
  /** El servidor reabrió un caso cerrado al vincular. */
  reabrioCaso: boolean;
}

/** `GET /psicologia/recontactos/{id}/resolucion`: la decisión ya tomada sobre un recontacto. */
export interface DetalleResolucionRecontactoDto {
  idAtencion: string;
  decision: DecisionRecontacto;
  numeroCaso: string | null;
  nota: string;
  reabrioCaso: boolean;
  fecha: string;
  autor: string;
}
