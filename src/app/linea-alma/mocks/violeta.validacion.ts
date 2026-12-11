import { validarTipologiaContraCatalogo } from '../psicologia/dominio/violencias';
import { AGRESOR_VIOLENCIAS, CAMPOS_PRIMER_CONTACTO_POR_BLOQUE, PERSONA_AMPLIADA, PERSONA_EXTENSIONES } from '../shared/bloques/bloques-alma';
import { REGEX_CORREO_UDEA } from '../shared/components/caracterizacion-form/caracterizacion-campos';
import { PersonaAtencionDto } from '../shared/types/alma-dto';
import { ContextoHechosDto, EvaluacionDto, TipologiaViolenciaDto } from '../shared/types/alma-psicologia-dto';
import { NombreCatalogo } from '../shared/types/alma.types';
import { AlmaMockStore } from './alma-mock-store';

/**
 * Reglas del primer contacto ampliado (Formulario Violeta, plan 2026-12-04 §6.1 y §6.2) para el
 * servidor simulado.
 *
 * Valida con **lista cerrada**, igual que el backend real (`comprobarObjeto`): un campo que no se
 * espera es un `400`. Así, si la pantalla envía un bloque con su bandera apagada, falla aquí en
 * desarrollo y no en producción. Las banderas se leen de `store.bloques`.
 */

const NO_PERMITIDO = 'Campo no permitido.';
const PATRON_TELEFONO = /^\+?\d{7,15}$/;
const MIN_TEXTO_EVALUACION = 10;
const MAX_TEXTO_EVALUACION = 4000;
const VINCULOS_SIN_UNIDAD = ['EXTERNO', 'SIN_VINCULO'];

const PRIMER_CONTACTO_BASE = ['version', 'consentimiento', 'persona', 'valoracionRiesgo', 'dimensiones', 'presuntoAgresor', 'acuerdos', 'proximoControl', 'vincularA'];
const PERSONA_BASE = [
  'tipoIdentificacion',
  'numeroIdentificacion',
  'nombres',
  'apellidos',
  'primerNombre',
  'segundoNombre',
  'primerApellido',
  'segundoApellido',
  'telefonoPrincipal',
  'correoPersonal',
  'ciudad',
  'estrato',
  // El mock habla el contrato del front: estos los retira `almaContratoInterceptor` antes de salir a la red.
  // `correoInstitucional` viaja siempre en `construirPersona()`: si falta aquí, ningún primer contacto se guarda.
  'correoInstitucional',
  ...PERSONA_EXTENSIONES
];
const MAX_CORREO = 150;
const AGRESOR_BASE = ['nombres', 'apellidos', 'vinculo', 'convivencia', 'observaciones'];
const CONTEXTO = ['ambito', 'lugar', 'enActividadMisional', 'actividadMisional'];
const EVALUACION = ['antecedentes', 'diagnosticoPrincipal', 'tipoDiagnostico', 'analisis'];

/** Catálogo de cada campo codificado de la caracterización ampliada. */
const CATALOGO_DE_PERSONA: Readonly<Record<string, NombreCatalogo>> = {
  departamento: 'departamentos',
  municipio: 'municipios',
  sexo: 'sexos',
  orientacionSexual: 'orientaciones-sexuales',
  estadoCivil: 'estados-civiles',
  escolaridad: 'escolaridades',
  regimenSalud: 'regimenes-salud',
  eps: 'eps',
  sede: 'sedes',
  unidadAcademica: 'unidades-academicas',
  programa: 'programas'
};
const SIN_DISCAPACIDAD = 'SIN_DISCAPACIDAD';

type Objeto = Record<string, unknown>;
type Faltantes = Record<string, string>;

const esObjeto = (valor: unknown): valor is Objeto => typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const presente = (valor: unknown): boolean => valor !== null && valor !== undefined && valor !== '';
const esTexto = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0;

function listaCerrada(objeto: Objeto, permitidos: readonly string[], prefijo: string, faltantes: Faltantes): void {
  for (const clave of Object.keys(objeto)) {
    if (!permitidos.includes(clave)) faltantes[`${prefijo}${clave}`] = NO_PERMITIDO;
  }
}

function enCatalogo(s: AlmaMockStore, catalogo: string, codigo: unknown): boolean {
  return (s.catalogos.get(catalogo) ?? []).some((item) => item.codigo === codigo && item.activo);
}

function padreDe(s: AlmaMockStore, catalogo: string, codigo: unknown): string | undefined {
  return (s.catalogos.get(catalogo) ?? []).find((item) => item.codigo === codigo)?.padre;
}

function validarPersona(s: AlmaMockStore, persona: Objeto, actual: PersonaAtencionDto, faltantes: Faltantes): void {
  const ampliada = s.bloques.caracterizacionAmpliada;
  listaCerrada(persona, ampliada ? [...PERSONA_BASE, ...PERSONA_AMPLIADA] : PERSONA_BASE, 'persona.', faltantes);
  const institucional = persona['correoInstitucional'];
  if (presente(institucional) && (!esTexto(institucional) || institucional.length > MAX_CORREO || !REGEX_CORREO_UDEA.test(institucional.trim()))) {
    faltantes['persona.correoInstitucional'] = 'El correo institucional debe terminar en @udea.edu.co.';
  }
  if (!ampliada) return;

  if (presente(persona['telefonoAdicional']) && !PATRON_TELEFONO.test(String(persona['telefonoAdicional']))) {
    faltantes['persona.telefonoAdicional'] = 'Escriba solo números (de 7 a 15 dígitos).';
  }
  if (esTexto(persona['direccion']) && persona['direccion'].length > 150) faltantes['persona.direccion'] = 'La dirección admite máximo 150 caracteres.';
  if (esTexto(persona['barrio']) && persona['barrio'].length > 80) faltantes['persona.barrio'] = 'El barrio admite máximo 80 caracteres.';
  for (const [campo, catalogo] of Object.entries(CATALOGO_DE_PERSONA)) {
    if (presente(persona[campo]) && !enCatalogo(s, catalogo, persona[campo])) faltantes[`persona.${campo}`] = 'El valor no existe en el catálogo.';
  }
  if (presente(persona['municipio']) && padreDe(s, 'municipios', persona['municipio']) !== persona['departamento']) {
    faltantes['persona.municipio'] = 'El municipio no pertenece al departamento indicado.';
  }
  if (presente(persona['programa']) && padreDe(s, 'programas', persona['programa']) !== persona['unidadAcademica']) {
    faltantes['persona.programa'] = 'El programa no pertenece a la unidad académica indicada.';
  }
  const vinculo = 'vinculoUniversidad' in persona ? persona['vinculoUniversidad'] : actual.vinculoUniversidad;
  if (VINCULOS_SIN_UNIDAD.includes(String(vinculo))) {
    for (const campo of ['sede', 'unidadAcademica', 'programa']) {
      if (presente(persona[campo])) faltantes[`persona.${campo}`] = 'No aplica para una persona sin vínculo con la Universidad.';
    }
  }
  const marcadas = persona['discapacidades'];
  if (presente(marcadas)) {
    if (!Array.isArray(marcadas) || marcadas.some((codigo) => !enCatalogo(s, 'discapacidades', codigo))) {
      faltantes['persona.discapacidades'] = 'Hay una discapacidad que no existe en el catálogo.';
    } else if (new Set(marcadas).size !== marcadas.length) {
      faltantes['persona.discapacidades'] = 'Hay una discapacidad repetida.';
    } else if (marcadas.includes(SIN_DISCAPACIDAD) && marcadas.length > 1) {
      faltantes['persona.discapacidades'] = '«No tiene discapacidad» no se combina con otras opciones.';
    }
  }
  const otra = persona['discapacidadOtra'];
  if (Array.isArray(marcadas) && marcadas.includes('OTRA')) {
    if (!esTexto(otra) || otra.trim().length < 3 || otra.trim().length > 100) faltantes['persona.discapacidadOtra'] = 'Indique cuál discapacidad (de 3 a 100 caracteres).';
  } else if (presente(otra)) {
    faltantes['persona.discapacidadOtra'] = 'Solo aplica cuando entre las discapacidades está «Otra».';
  }
}

function validarAgresorVioleta(s: AlmaMockStore, agresor: Objeto, faltantes: Faltantes): void {
  const violencias = s.bloques.violencias;
  listaCerrada(agresor, violencias ? [...AGRESOR_BASE, ...AGRESOR_VIOLENCIAS] : AGRESOR_BASE, 'presuntoAgresor.', faltantes);
  if (!violencias) return;
  const otro = agresor['vinculoOtro'];
  if (agresor['vinculo'] === 'OTRO') {
    if (!esTexto(otro) || otro.trim().length < 3 || otro.trim().length > 100) faltantes['presuntoAgresor.vinculoOtro'] = 'Indique cuál es el vínculo (de 3 a 100 caracteres).';
  } else if (presente(otro)) {
    faltantes['presuntoAgresor.vinculoOtro'] = 'Solo aplica cuando el vínculo es «Otro».';
  }
  if (presente(agresor['vinculoUdea']) && !enCatalogo(s, 'vinculos-agresor-udea', agresor['vinculoUdea'])) {
    faltantes['presuntoAgresor.vinculoUdea'] = 'El vínculo con la UdeA no existe en el catálogo.';
  }
}

function validarContexto(s: AlmaMockStore, contexto: Objeto, faltantes: Faltantes): void {
  listaCerrada(contexto, CONTEXTO, 'contextoHechos.', faltantes);
  if (presente(contexto['ambito']) && !enCatalogo(s, 'ambitos-hecho', contexto['ambito'])) faltantes['contextoHechos.ambito'] = 'El ámbito no existe en el catálogo.';
  if (presente(contexto['lugar']) && !enCatalogo(s, 'lugares-ocurrencia', contexto['lugar'])) faltantes['contextoHechos.lugar'] = 'El lugar no existe en el catálogo.';
  const enActividad = contexto['enActividadMisional'];
  if (presente(enActividad) && typeof enActividad !== 'boolean') faltantes['contextoHechos.enActividadMisional'] = 'Indique sí o no.';
  if (enActividad === true) {
    if (!enCatalogo(s, 'actividades-misionales', contexto['actividadMisional'])) faltantes['contextoHechos.actividadMisional'] = 'Indique en cuál actividad misional ocurrieron los hechos.';
  } else if (presente(contexto['actividadMisional'])) {
    faltantes['contextoHechos.actividadMisional'] = 'Solo aplica si los hechos ocurrieron en una actividad misional.';
  }
}

function validarViolencias(s: AlmaMockStore, c: Objeto, faltantes: Faltantes): void {
  const relacionada = c['relacionadaConViolencias'];
  if (typeof relacionada !== 'boolean') {
    faltantes['relacionadaConViolencias'] = 'Indique si la atención está relacionada con violencias.';
    return;
  }
  const tipologia = c['tipologiaViolencias'];
  if (!relacionada) {
    // Con «no», los bloques de violencias no existen: si llegan, es un error de quien envía.
    if (Array.isArray(tipologia) ? tipologia.length > 0 : presente(tipologia)) faltantes['tipologiaViolencias'] = 'Solo aplica si la atención está relacionada con violencias.';
    if (presente(c['contextoHechos'])) faltantes['contextoHechos'] = 'Solo aplica si la atención está relacionada con violencias.';
    if (presente(c['presuntoAgresor'])) faltantes['presuntoAgresor'] = 'Solo aplica si la atención está relacionada con violencias.';
    return;
  }
  if (!Array.isArray(tipologia) || tipologia.length === 0) {
    faltantes['tipologiaViolencias'] = 'Marque al menos un tipo de violencia.';
  } else {
    const problema = validarTipologiaContraCatalogo(tipologia as TipologiaViolenciaDto[], s.catalogos.get('tipos-violencia') ?? [], s.catalogos.get('subtipos-violencia') ?? []);
    if (problema) faltantes['tipologiaViolencias'] = problema;
  }
  if (presente(c['contextoHechos'])) {
    if (esObjeto(c['contextoHechos'])) validarContexto(s, c['contextoHechos'], faltantes);
    else faltantes['contextoHechos'] = 'El contexto de los hechos no tiene el formato esperado.';
  }
}

function validarEvaluacion(s: AlmaMockStore, evaluacion: Objeto, faltantes: Faltantes): void {
  listaCerrada(evaluacion, EVALUACION, 'evaluacion.', faltantes);
  for (const campo of ['antecedentes', 'analisis']) {
    const valor = evaluacion[campo];
    if (!presente(valor)) continue;
    if (!esTexto(valor) || valor.trim().length < MIN_TEXTO_EVALUACION || valor.trim().length > MAX_TEXTO_EVALUACION) {
      faltantes[`evaluacion.${campo}`] = `Escriba entre ${MIN_TEXTO_EVALUACION} y ${MAX_TEXTO_EVALUACION} caracteres.`;
    }
  }
  const diagnostico = evaluacion['diagnosticoPrincipal'];
  if (presente(diagnostico)) {
    if (!s.diagnosticos.some((d) => d.codigo === diagnostico)) faltantes['evaluacion.diagnosticoPrincipal'] = 'El diagnóstico no existe en el catálogo CIE-10 vigente.';
    if (!enCatalogo(s, 'tipos-diagnostico', evaluacion['tipoDiagnostico'])) faltantes['evaluacion.tipoDiagnostico'] = 'Indique el tipo de diagnóstico.';
  } else if (presente(evaluacion['tipoDiagnostico'])) {
    faltantes['evaluacion.tipoDiagnostico'] = 'Solo aplica cuando hay diagnóstico principal.';
  }
}

/**
 * Valida el cuerpo del primer contacto contra la lista cerrada y las reglas del §6.2. Deja los
 * problemas en `faltantes` (clave del contrato → mensaje), junto a los que ya puso el manejador.
 */
export function validarPrimerContactoVioleta(s: AlmaMockStore, cuerpo: unknown, actual: PersonaAtencionDto, faltantes: Faltantes): void {
  if (!esObjeto(cuerpo)) return;
  const permitidos = [
    ...PRIMER_CONTACTO_BASE,
    ...(s.bloques.violencias ? CAMPOS_PRIMER_CONTACTO_POR_BLOQUE.violencias : []),
    ...(s.bloques.evaluacion ? CAMPOS_PRIMER_CONTACTO_POR_BLOQUE.evaluacion : [])
  ];
  listaCerrada(cuerpo, permitidos, '', faltantes);

  if (esObjeto(cuerpo['persona'])) validarPersona(s, cuerpo['persona'], actual, faltantes);
  if (esObjeto(cuerpo['presuntoAgresor'])) validarAgresorVioleta(s, cuerpo['presuntoAgresor'], faltantes);
  if (Array.isArray(cuerpo['dimensiones']) && new Set(cuerpo['dimensiones']).size !== cuerpo['dimensiones'].length && !faltantes['dimensiones']) {
    faltantes['dimensiones'] = 'Hay un componente de atención repetido.';
  }
  if (s.bloques.violencias) validarViolencias(s, cuerpo, faltantes);
  if (s.bloques.evaluacion && presente(cuerpo['evaluacion'])) {
    if (esObjeto(cuerpo['evaluacion'])) validarEvaluacion(s, cuerpo['evaluacion'], faltantes);
    else faltantes['evaluacion'] = 'La evaluación no tiene el formato esperado.';
  }
}

/** Bloques del Formulario Violeta ya validados, listos para guardarse en el caso (§6.4). */
export function bloquesVioleta(s: AlmaMockStore, cuerpo: Objeto): {
  relacionadaConViolencias?: boolean;
  tipologiaViolencias?: TipologiaViolenciaDto[];
  contextoHechos?: ContextoHechosDto | null;
  evaluacion?: EvaluacionDto | null;
} {
  const relacionada = cuerpo['relacionadaConViolencias'] === true;
  return {
    ...(s.bloques.violencias
      ? {
          relacionadaConViolencias: relacionada,
          tipologiaViolencias: relacionada ? (cuerpo['tipologiaViolencias'] as TipologiaViolenciaDto[]) : [],
          contextoHechos: relacionada ? ((cuerpo['contextoHechos'] as ContextoHechosDto | null | undefined) ?? null) : null
        }
      : {}),
    ...(s.bloques.evaluacion ? { evaluacion: (cuerpo['evaluacion'] as EvaluacionDto | null | undefined) ?? null } : {})
  };
}

/** Quita de `persona` los datos de la caracterización ampliada: son de Psicología y no vuelven a la atención de APH. */
export function sinDatosAmpliados(persona: PersonaAtencionDto): PersonaAtencionDto {
  const copia: Record<string, unknown> = { ...persona };
  for (const campo of PERSONA_AMPLIADA) delete copia[campo];
  return copia as unknown as PersonaAtencionDto;
}
