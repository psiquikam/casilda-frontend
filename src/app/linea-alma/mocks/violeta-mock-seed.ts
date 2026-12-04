import { GRUPO_CONVENIO_BIENESTAR, ItemCatalogo } from '../shared/types/alma.types';

/**
 * Catálogos del **Formulario Violeta** para el servidor simulado (Anexo A del plan
 * `plan-formulario-violeta-pendientes-psicologia-2026-12-04.md`). Sin datos personales.
 *
 * Los códigos son **provisionales**: donde el backend ya tiene uno se usa el del backend; el resto
 * se acuerda con Backend (B-11, B-12). Los catálogos marcados «provisional» no vienen en el
 * formulario (Anexo A.11): son listas mínimas para poder demostrar el campo hasta que producto
 * entregue las oficiales o se confirme el maestro compartido (`/maestros/*`).
 */
function items(...pares: [string, string][]): ItemCatalogo[] {
  return pares.map(([codigo, etiqueta]) => ({ codigo, etiqueta, activo: true }));
}

function hijos(padre: string, ...pares: [string, string][]): ItemCatalogo[] {
  return pares.map(([codigo, etiqueta]) => ({ codigo, etiqueta, activo: true, padre }));
}

/** A.9 — Remisión a especialistas por convenio con Bienestar. Viven en `destinos-internos` con su grupo (contrato §6.3). */
export const ESPECIALISTAS_CONVENIO: ItemCatalogo[] = items(
  ['PSICOORIENTACION_PRESENCIAL', 'Psicoorientación presencial'],
  ['PSICOORIENTACION_LINEA_BIENESTAR', 'Psicoorientación Línea Bienestar Universitario'],
  ['TELEPSIQUIATRIA', 'Telepsiquiatría'],
  ['REMISION_HAMA', 'Remisión HAMA'],
  ['CARTA_DEL_MILLON', 'Carta del millón']
).map((item) => ({ ...item, grupo: GRUPO_CONVENIO_BIENESTAR }));

/** A.5 — Componentes de atención. Reemplazan a «Dimensión 1…15» en `dimensiones-salud-mental` (hipótesis P-2). */
export const COMPONENTES_ATENCION: ItemCatalogo[] = items(
  ['ADHERENCIA_TRATAMIENTO', 'Adherencia al tratamiento'],
  ['ADICCIONES', 'Adicciones'],
  ['ALTERACIONES_COMPORTAMIENTO', 'Alteraciones del comportamiento'],
  ['ALTERACIONES_NEUROLOGICAS', 'Alteraciones neurológicas'],
  ['ANSIEDAD', 'Ansiedad'],
  ['DEPRESION', 'Depresión'],
  ['DUELOS', 'Duelos'],
  ['ESQUIZOFRENIA_PSICOTICOS', 'Esquizofrenia y otros trastornos psicóticos'],
  ['IDEACION_CONDUCTA_SUICIDA', 'Ideación/conducta suicida'],
  ['PERSONA_DENUNCIADA_VBG', 'Persona denunciada por VBG'],
  ['PROBLEMAS_ACADEMICOS', 'Problemas académicos'],
  ['PROBLEMAS_GRUPO', 'Problemas en el grupo'],
  ['SEXUALIDAD', 'Sexualidad'],
  ['TRASTORNO_AFECTIVO_BIPOLAR', 'Trastorno afectivo bipolar'],
  ['TRASTORNOS_ALIMENTICIOS', 'Trastornos alimenticios'],
  ['TRASTORNOS_SUENO', 'Trastornos del sueño'],
  ['VIOLENCIAS', 'Violencias'],
  ['VIOLETA_TE_ORIENTA', 'Violeta Te Orienta']
);

/**
 * A.7 — Vínculo del posible ofensor con la víctima (18, depurado). Se conservan los códigos que el
 * backend ya tiene en `vinculos-agresor` para las opciones equivalentes.
 */
export const VINCULOS_AGRESOR_VICTIMA: ItemCatalogo[] = items(
  ['ABUELO_A', 'Abuelo/a'],
  ['AMIGO_AMIGA', 'Amigo/a'],
  ['COMPANERO_ESTUDIO', 'Compañero/a de clase'],
  ['COMPANERO_TRABAJO', 'Compañero/a de trabajo'],
  ['CONOCIDO', 'Conocido'],
  ['DESCONOCIDO', 'Desconocido'],
  ['DOCENTE', 'Docente'],
  ['EXPAREJA', 'Ex pareja amorosa'],
  ['HERMANO_A', 'Hermano/a'],
  ['JEFE', 'Jefe'],
  ['MADRE', 'Madre'],
  ['OTRO_FAMILIAR', 'Otro familiar'],
  ['PADRE', 'Padre'],
  ['PAREJA', 'Pareja amorosa'],
  ['TIO_A', 'Tío/a'],
  ['NO_TIENE_VINCULO', 'No tiene vínculo'],
  ['OTRO', 'Otro ¿cuál?'],
  ['NO_APLICA', 'No aplica']
);

/** Subtipos «facilitados por nuevas tecnologías» (A.4): van bajo un subtítulo propio. */
export const GRUPO_SUBTIPO_TECNOLOGIAS = 'NUEVAS_TECNOLOGIAS';

const SUBTIPOS_PSICOLOGICA: ItemCatalogo[] = [
  ...hijos(
    'PSICOLOGICA',
    ['CONSTRENIMIENTO_ILEGAL', 'Constreñimiento ilegal'],
    ['LENGUAJE_MISOGINO_SEXISTA_ODIO', 'Lenguaje misógino, sexista o discursos de odio'],
    ['ABUSO_PODER_CONFIANZA', 'Abuso de poder y/o confianza'],
    ['ACCION_DEGRADANTE', 'Acción que degrade a la otra persona'],
    ['OMISION_DEGRADANTE', 'Omisión que degrade a la otra persona'],
    ['ACCION_CONTROL', 'Acción que busque controlar los comportamientos, creencias o decisiones de otra persona'],
    ['OMISION_CONTROL', 'Omisión que busque controlar los comportamientos, creencias o decisiones de otra persona'],
    ['INTIMIDACION', 'Intimidación'],
    ['MANIPULACION', 'Manipulación'],
    ['AMENAZA_DIRECTA', 'Amenaza directa'],
    ['AMENAZA_INDIRECTA', 'Amenaza indirecta'],
    ['HUMILLACION', 'Humillación'],
    ['AISLAMIENTO', 'Aislamiento'],
    ['INJURIA', 'Injuria'],
    ['CALUMNIA', 'Calumnia'],
    ['INJURIA_VIA_DE_HECHO', 'Injuria por vía de hecho'],
    ['VIOLENCIA_EPISTEMICA', 'Violencia epistémica']
  ),
  ...hijos(
    'PSICOLOGICA',
    ['TEC_INFORMACION_PRIVADA', 'Acceso, uso, control, manipulación, intercambio o publicación no autorizada de información privada y datos personales'],
    ['TEC_SUPLANTACION_IDENTIDAD', 'Suplantación y robo de identidad'],
    ['TEC_VIGILANCIA_MONITOREO', 'Actos de vigilancia y monitoreo'],
    ['TEC_CIBERHOSTIGAMIENTO', 'Ciberhostigamiento o ciberacecho'],
    ['TEC_CIBERACOSO', 'Ciberacoso'],
    ['TEC_CIBERBULLYING', 'Ciberbullying'],
    ['TEC_SLUTSHAMING', 'Slutshaming'],
    ['TEC_ATAQUES_GRUPOS_MUJERES', 'Ataques a grupos, organizaciones o comunidades de mujeres']
  ).map((item) => ({ ...item, grupo: GRUPO_SUBTIPO_TECNOLOGIAS })),
  ...hijos(
    'PSICOLOGICA',
    ['OTRA_CONDUCTA', 'Otra conducta que implique un perjuicio a la salud psicológica, autodeterminación o al desarrollo personal'],
    ['NO_APLICA', 'No aplica']
  )
];

export const CATALOGOS_VIOLETA: Record<string, ItemCatalogo[]> = {
  // A.2 — Discapacidad (15).
  discapacidades: items(
    ['SIN_DISCAPACIDAD', 'No tiene discapacidad'],
    ['CIEGA', 'Persona ciega'],
    ['BAJA_VISION', 'Persona con baja visión'],
    ['SORDO_ORALIZADO', 'Persona sordo-oralizado'],
    ['HIPOACUSIA', 'Persona con hipoacusia'],
    ['MIEMBROS_SUPERIORES', 'Persona con compromiso en miembros superiores'],
    ['MIEMBROS_INFERIORES', 'Persona con compromiso en miembros inferiores'],
    ['MIEMBROS_SUPERIORES_INFERIORES', 'Persona con compromiso en miembros superiores e inferiores'],
    ['INTELECTUAL', 'Discapacidad intelectual'],
    ['PSICOSOCIAL', 'Discapacidad psicosocial'],
    ['MULTIPLE', 'Discapacidad múltiple'],
    ['TALLA_BAJA', 'Talla baja'],
    ['SORDOCEGUERA', 'Sordoceguera'],
    ['SORDOSENANTE', 'Persona sordoseñante'],
    ['OTRA', 'Otra ¿cuál?']
  ),
  // A.3 — Tipos de violencia (6).
  'tipos-violencia': items(
    ['PSICOLOGICA', 'Violencia psicológica'],
    ['SEXUAL', 'Violencia sexual'],
    ['FISICA', 'Violencia física'],
    ['ECONOMICA_PATRIMONIAL', 'Violencia económica o patrimonial'],
    ['POR_PREJUICIO', 'Violencia por prejuicio'],
    ['INSTITUCIONAL', 'Violencia institucional']
  ),
  // A.4 — Subtipos (27, solo de la psicológica: el formulario no trae los de los otros cinco tipos, P-4).
  'subtipos-violencia': SUBTIPOS_PSICOLOGICA,
  // A.6 — Vínculo del presunto ofensor con la UdeA (14).
  'vinculos-agresor-udea': items(
    ['CONTRATISTA_CIS', 'Contratista CIS'],
    ['CONTRATISTA_FUNDACION_UDEA', 'Contratista Fundación UdeA'],
    ['DOCENTE', 'Docente'],
    ['EGRESADO', 'Egresado'],
    ['EMPLEADO_ADMINISTRATIVO', 'Empleado administrativo'],
    ['ESTUDIANTE', 'Estudiante'],
    ['EXTERNO', 'Externo'],
    ['JUBILADO', 'Jubilado'],
    ['PENSIONADO', 'Pensionado'],
    ['PERSONAL_NO_DOCENTE', 'Personal no docente'],
    ['PRESTADOR_SERVICIOS', 'Prestador de servicios'],
    ['OTRO', 'Otro'],
    ['NO_SABE', 'No sabe'],
    ['SIN_VINCULO', 'No tiene vínculo con la universidad']
  ),

  // ───────── Provisionales (Anexo A.11): el formulario solo trae un valor de ejemplo ─────────
  sexos: items(['MUJER', 'Mujer'], ['HOMBRE', 'Hombre'], ['INTERSEXUAL', 'Intersexual'], ['NO_INFORMA', 'Prefiere no informar']),
  'orientaciones-sexuales': items(
    ['HETEROSEXUAL', 'Heterosexual'],
    ['LESBIANA', 'Lesbiana'],
    ['GAY', 'Gay'],
    ['BISEXUAL', 'Bisexual'],
    ['PANSEXUAL', 'Pansexual'],
    ['ASEXUAL', 'Asexual'],
    ['OTRA', 'Otra'],
    ['NO_INFORMA', 'Prefiere no informar']
  ),
  'estados-civiles': items(
    ['SOLTERO', 'Soltero/a'],
    ['CASADO', 'Casado/a'],
    ['UNION_LIBRE', 'Unión libre'],
    ['SEPARADO', 'Separado/a o divorciado/a'],
    ['VIUDO', 'Viudo/a'],
    ['NO_INFORMA', 'No informa']
  ),
  escolaridades: items(
    ['PRIMARIA', 'Primaria'],
    ['SECUNDARIA', 'Secundaria'],
    ['TECNICA', 'Técnica'],
    ['TECNOLOGICA', 'Tecnológica'],
    ['PREGRADO', 'Pregrado'],
    ['POSGRADO', 'Posgrado'],
    ['NINGUNA', 'Ninguna'],
    ['NO_INFORMA', 'No informa']
  ),
  'regimenes-salud': items(
    ['CONTRIBUTIVO', 'Contributivo'],
    ['SUBSIDIADO', 'Subsidiado'],
    ['ESPECIAL', 'Especial o de excepción'],
    ['NO_AFILIADO', 'No afiliado'],
    ['NO_INFORMA', 'No informa']
  ),
  // Entidades ficticias: la lista real sale de `/maestros/eps` (B-12).
  eps: items(['EPS_DEMO_1', 'EPS de demostración 1'], ['EPS_DEMO_2', 'EPS de demostración 2'], ['EPS_DEMO_3', 'EPS de demostración 3'], ['OTRA', 'Otra'], ['NINGUNA', 'Ninguna']),
  departamentos: items(['05', 'Antioquia'], ['11', 'Bogotá, D. C.'], ['17', 'Caldas']),
  municipios: [
    ...hijos('05', ['05001', 'Medellín'], ['05088', 'Bello'], ['05266', 'Envigado'], ['05360', 'Itagüí'], ['05615', 'Rionegro']),
    ...hijos('11', ['11001', 'Bogotá, D. C.']),
    ...hijos('17', ['17001', 'Manizales'])
  ],
  sedes: items(['CIUDAD_UNIVERSITARIA', 'Ciudad Universitaria'], ['SEDE_DEMO_REGIONAL', 'Sede regional de demostración'], ['OTRA', 'Otra sede o seccional']),
  'unidades-academicas': items(['UA_DEMO_1', 'Unidad académica de demostración 1'], ['UA_DEMO_2', 'Unidad académica de demostración 2']),
  programas: [
    ...hijos('UA_DEMO_1', ['PRG_DEMO_11', 'Programa de demostración 1.1'], ['PRG_DEMO_12', 'Programa de demostración 1.2']),
    ...hijos('UA_DEMO_2', ['PRG_DEMO_21', 'Programa de demostración 2.1'])
  ],
  'ambitos-hecho': items(['PRESENCIAL', 'Presencial'], ['VIRTUAL', 'Virtual'], ['MIXTO', 'Presencial y virtual']),
  'lugares-ocurrencia': items(['DENTRO_UDEA', 'Dentro de la UdeA'], ['FUERA_UDEA', 'Fuera de la UdeA'], ['ENTORNO_VIRTUAL', 'Entorno virtual']),
  'actividades-misionales': items(['DOCENCIA', 'Docencia'], ['INVESTIGACION', 'Investigación'], ['EXTENSION', 'Extensión']),
  'tipos-diagnostico': items(['EN_ESTUDIO', 'En estudio'], ['CONFIRMADO', 'Confirmado'])
};

/** Diagnóstico del subconjunto de CIE-10 que sirve el mock (el catálogo real lo publica Backend, B-13). */
export interface DiagnosticoCie10 {
  readonly codigo: string;
  readonly nombre: string;
}

/** Subconjunto mínimo de demostración; no es el catálogo oficial ni está completo. */
export const DIAGNOSTICOS_SEMILLA: DiagnosticoCie10[] = [
  { codigo: 'Z000', nombre: 'Examen médico general' },
  { codigo: 'Z630', nombre: 'Problemas en la relación entre esposos o pareja' },
  { codigo: 'Z637', nombre: 'Problemas relacionados con otros hechos estresantes que afectan a la familia y al hogar' },
  { codigo: 'Z658', nombre: 'Otros problemas especificados relacionados con circunstancias psicosociales' },
  { codigo: 'Z733', nombre: 'Problemas relacionados con el estrés, no clasificados en otra parte' },
  { codigo: 'F320', nombre: 'Episodio depresivo leve' },
  { codigo: 'F411', nombre: 'Trastorno de ansiedad generalizada' },
  { codigo: 'F432', nombre: 'Trastornos de adaptación' }
];
