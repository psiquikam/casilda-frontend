/**
 * Catálogos y tipos maestros para el Módulo Seguridad a Personas y Bienes (SPyB).
 * Fuente: docs/Catalogo Roles CASILDA.pdf y Requisitos funcionales_SEG_PyB-ago2026.
 */

export interface ItemCatalogoSpyb {
  id: number;
  codigo: string;
  nombre: string;
  activo?: boolean;
}

export type TipoRegistroSeguridad =
  | 'PQRS'
  | 'ALERTA_TEMPRANA'
  | 'NOVEDAD'
  | 'INFORME_ACOMPANAMIENTO'
  | 'RONDA_RUTINARIA'
  | 'ATENCION_SITUACION_REPORTADA';

export type CanalRecepcionSeguridad =
  | 'TELEFONO_219_64_19'
  | 'CORREO_ELECTRONICO'
  | 'PRESENCIAL'
  | 'REVISION_INTERNA'
  | 'OTRO';

export type RolPersonaReportada =
  | 'VICTIMA'
  | 'PRESUNTO_AGRESOR'
  | 'OTRO_INTERVINIENTE';

export type EstadoRegistroSeguridad =
  | 'NUEVO'
  | 'EN_REVISION'
  | 'SUBSANACION_REQUERIDA'
  | 'PENDIENTE_VINCULACION'
  | 'VINCULADO_CASO'
  | 'CASO_SOLICITADO'
  | 'ACTUACION_INDEPENDIENTE'
  | 'CERRADO';

export type TipoIncidenteAcompanamiento =
  | 'ACERCAMIENTO'
  | 'CONTACTO_VERBAL_FISICO'
  | 'INTIMIDACION'
  | 'AMENAZA'
  | 'OTRO';

export type EstadoGestionCamara =
  | 'SOLICITADA'
  | 'EXTRAIDA_CUSTODIADA'
  | 'NO_DISPONIBLE'
  | 'ENTREGADA_AUTORIDAD'
  | 'CERRADA';

export type DestinoRemisionSeguridad =
  | 'EQUIPO_ATENCION'
  | 'LINEA_ALMA'
  | 'UAD'
  | 'FISCALIA'
  | 'POLICIA'
  | 'OTRO_EXTERNO';

export type TipoRequerimientoUad =
  | 'CITACION_TESTIGO'
  | 'AMPLIACION_INFORME'
  | 'SOLICITUD_EVIDENCIA';

export type EstadoOrdenAcompanamiento =
  | 'CREADA'
  | 'ASIGNADA'
  | 'EN_EJECUCION'
  | 'FINALIZADA'
  | 'CANCELADA';

export type PrioridadAcompanamiento = 'ALTA' | 'MEDIA' | 'BAJA';

export const CATALOGO_TIPOS_REGISTRO: ItemCatalogoSpyb[] = [
  { id: 1, codigo: 'PQRS', nombre: 'PQRS Comunidad universitaria', activo: true },
  { id: 2, codigo: 'ALERTA_TEMPRANA', nombre: 'Alerta temprana', activo: true },
  { id: 3, codigo: 'NOVEDAD', nombre: 'Novedad de seguridad', activo: true },
  { id: 4, codigo: 'INFORME_ACOMPANAMIENTO', nombre: 'Informe de acompañamiento', activo: true },
  { id: 5, codigo: 'RONDA_RUTINARIA', nombre: 'Ronda rutinaria', activo: true },
  { id: 6, codigo: 'ATENCION_SITUACION_REPORTADA', nombre: 'Atención de una situación reportada', activo: true }
];

export const CATALOGO_CANALES_RECEPCION: ItemCatalogoSpyb[] = [
  { id: 1, codigo: 'TELEFONO_219_64_19', nombre: 'Línea de seguridad 219-64-19', activo: true },
  { id: 2, codigo: 'CORREO_ELECTRONICO', nombre: 'Correo institucional', activo: true },
  { id: 3, codigo: 'PRESENCIAL', nombre: 'Atención presencial en puesto de control', activo: true },
  { id: 4, codigo: 'REVISION_INTERNA', nombre: 'Ronda operativa / detección en campo', activo: true },
  { id: 5, codigo: 'OTRO', nombre: 'Otro canal autorizado', activo: true }
];

export const CATALOGO_ROLES_PERSONA: ItemCatalogoSpyb[] = [
  { id: 1, codigo: 'VICTIMA', nombre: 'Víctima / persona afectada', activo: true },
  { id: 2, codigo: 'PRESUNTO_AGRESOR', nombre: 'Presunto agresor / persona señalada', activo: true },
  { id: 3, codigo: 'OTRO_INTERVINIENTE', nombre: 'Otro interviniente / testigo', activo: true }
];

export const CATALOGO_INCIDENTES_ACOMPANAMIENTO: ItemCatalogoSpyb[] = [
  { id: 1, codigo: 'ACERCAMIENTO', nombre: 'Acercamiento indebido', activo: true },
  { id: 2, codigo: 'CONTACTO_VERBAL_FISICO', nombre: 'Contacto verbal o físico no consentido', activo: true },
  { id: 3, codigo: 'INTIMIDACION', nombre: 'Intimidación visual o gestual', activo: true },
  { id: 4, codigo: 'AMENAZA', nombre: 'Amenaza verbal o expresa', activo: true },
  { id: 5, codigo: 'OTRO', nombre: 'Otra situación de riesgo', activo: true }
];

export const CATALOGO_DESTINOS_REMISION: ItemCatalogoSpyb[] = [
  { id: 1, codigo: 'EQUIPO_ATENCION', nombre: 'Equipo de atención integral (Ruta Violeta)', activo: true },
  { id: 2, codigo: 'LINEA_ALMA', nombre: 'Línea ALMA (Apoyo psicológico / contención)', activo: true },
  { id: 3, codigo: 'UAD', nombre: 'Unidad de asuntos disciplinarios (UAD)', activo: true },
  { id: 4, codigo: 'FISCALIA', nombre: 'Fiscalía General de la Nación', activo: true },
  { id: 5, codigo: 'POLICIA', nombre: 'Policía Nacional', activo: true },
  { id: 6, codigo: 'OTRO_EXTERNO', nombre: 'Otra entidad externa', activo: true }
];

/** «Relación del reportante con la situación» (revisión del 4 de diciembre): se eligen varias. */
export const CATALOGO_RELACION_REPORTANTE: ItemCatalogoSpyb[] = [
  { id: 1, codigo: 'EN_NOMBRE_AFECTADA', nombre: 'Reporta en nombre de la persona afectada.', activo: true },
  { id: 2, codigo: 'TESTIGO', nombre: 'Reporta como testigo de la situación.', activo: true },
  { id: 3, codigo: 'CONOCIMIENTO_HECHOS', nombre: 'Reporta por conocimiento de los hechos.', activo: true },
  { id: 4, codigo: 'FUNCIONES_INSTITUCIONALES', nombre: 'Reporta en cumplimiento de sus funciones institucionales.', activo: true },
  { id: 5, codigo: 'SOLICITUD_AFECTADA', nombre: 'Reporta por solicitud de la persona afectada.', activo: true }
];

/** «Vínculo o rol institucional del reportante» (antes «Cargo»). */
export const VINCULO_ROL_OTRO = 'OTRO';
export const CATALOGO_VINCULO_ROL_REPORTANTE: ItemCatalogoSpyb[] = [
  { id: 1, codigo: 'ESTUDIANTE', nombre: 'Estudiante', activo: true },
  { id: 2, codigo: 'DOCENTE', nombre: 'Docente', activo: true },
  { id: 3, codigo: 'PERSONAL_ADMINISTRATIVO', nombre: 'Personal administrativo', activo: true },
  { id: 4, codigo: 'DIRECTIVO', nombre: 'Directivo', activo: true },
  { id: 5, codigo: 'CONTRATISTA', nombre: 'Contratista', activo: true },
  { id: 6, codigo: 'EGRESADO', nombre: 'Egresado', activo: true },
  { id: 7, codigo: 'VIGILANCIA_SEGURIDAD', nombre: 'Personal de vigilancia y seguridad', activo: true },
  { id: 8, codigo: 'PROFESIONAL_BIENESTAR', nombre: 'Profesional de Bienestar Universitario', activo: true },
  { id: 9, codigo: VINCULO_ROL_OTRO, nombre: 'Otro', activo: true }
];

/** Respuestas de la «Descripción de la actuación» (apartado 5 del reporte de vigilancia). */
export type RespuestaSiNoNa = 'SI' | 'NO' | 'NO_APLICA';
export type RespuestaCamaras = 'SI' | 'NO' | 'PENDIENTE_VERIFICACION';

export const OPCIONES_SI_NO_NA: { codigo: RespuestaSiNoNa; nombre: string }[] = [
  { codigo: 'SI', nombre: 'Sí' },
  { codigo: 'NO', nombre: 'No' },
  { codigo: 'NO_APLICA', nombre: 'No aplica' }
];

export const OPCIONES_CAMARAS: { codigo: RespuestaCamaras; nombre: string }[] = [
  { codigo: 'SI', nombre: 'Sí' },
  { codigo: 'NO', nombre: 'No' },
  { codigo: 'PENDIENTE_VERIFICACION', nombre: 'Pendiente de verificación' }
];

export const CATALOGO_TIPOS_EVIDENCIA: ItemCatalogoSpyb[] = [
  { id: 1, codigo: 'FOTOGRAFIAS', nombre: 'Fotografías', activo: true },
  { id: 2, codigo: 'VIDEOS', nombre: 'Videos o grabaciones', activo: true },
  { id: 3, codigo: 'REGISTRO_LLAMADAS', nombre: 'Registro de llamadas', activo: true },
  { id: 4, codigo: 'MENSAJES', nombre: 'Mensajes de texto o WhatsApp', activo: true },
  { id: 5, codigo: 'CORREOS', nombre: 'Correos electrónicos', activo: true },
  { id: 6, codigo: 'TESTIMONIOS', nombre: 'Testimonio o información suministrada por testigos', activo: true },
  { id: 7, codigo: 'OTRO_SOPORTE', nombre: 'Otro tipo de soporte', activo: true }
];
