import { AbstractControl, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { REGEX_LETRAS, noSoloEspacios } from '../../../../seguridad-personas-bienes/shared/spyb-validadores';
import { PERSONA_AMPLIADA } from '../../bloques/bloques-alma';
import { PersonaAtencionDto } from '../../types/alma-dto';
import { NombreCatalogo } from '../../types/alma.types';

/**
 * Definición **única** de las variables de caracterización de Línea Alma (RF-ALMA-006, Q5).
 *
 * Para extenderla basta con añadir una fila aquí: el formulario, el DTO de guardado y el contrato
 * se derivan de este archivo. Lo consumen APH (registro) y Psicología (primer contacto, frontera F4).
 *
 * **Formulario Violeta (plan 2026-12-04, F2).** Las filas con `ampliado: true` solo se muestran en
 * el perfil de Psicología y con la bandera `caracterizacionAmpliada`: son datos sensibles o que el
 * backend aún no admite. APH nunca las ve ni las envía.
 */
export type ControlCaracterizacion =
  | 'primerNombre'
  | 'segundoNombre'
  | 'primerApellido'
  | 'segundoApellido'
  | 'fechaNacimiento'
  | 'identidadGenero'
  | 'vinculoUniversidad'
  | 'telefonoPrincipal'
  | 'correoPersonal'
  | 'correoInstitucional'
  | 'ciudad'
  | 'estrato'
  | (typeof PERSONA_AMPLIADA)[number];

/** Quién diligencia la caracterización: decide qué campos se ofrecen. */
export type PerfilCaracterizacion = 'APH' | 'PSICOLOGIA';

export type SeccionCaracterizacion = 'basicos' | 'ubicacion' | 'salud' | 'udea' | 'discapacidad';

export const TITULO_SECCION: Readonly<Record<SeccionCaracterizacion, string>> = {
  basicos: 'Identificación y contacto',
  ubicacion: 'Ubicación',
  salud: 'Salud y datos sociodemográficos',
  udea: 'Vínculo con la Universidad',
  discapacidad: 'Discapacidad'
};

export const SECCIONES_CARACTERIZACION = Object.keys(TITULO_SECCION) as SeccionCaracterizacion[];

export interface CampoCaracterizacion {
  /** Nombre del control y del campo en `persona` del DTO. */
  readonly control: ControlCaracterizacion;
  readonly etiqueta: string;
  /** `multiple`: casillas sobre un catálogo; el valor del control es la lista de códigos marcados. */
  /** `direccion`: texto que no se digita; se arma con el modal de dirección de Equipo de Atención. */
  readonly tipo: 'texto' | 'nombre' | 'telefono' | 'correo' | 'catalogo' | 'fecha' | 'multiple' | 'direccion';
  readonly catalogo?: NombreCatalogo;
  /** En un campo `multiple`, código que no convive con los demás: marcarlo desmarca el resto, y al revés. */
  readonly excluyente?: string;
  /** El catálogo se filtra por el valor de este otro control (`padre` del ítem): municipio → departamento. */
  readonly dependeDe?: ControlCaracterizacion;
  /** Ayuda del campo: va en el tooltip «?» de la etiqueta (no en `placeholder`). */
  readonly ayuda?: string;
  /** Ejemplo que se ve dentro del campo vacío (como en Seguridad a personas y bienes). */
  readonly placeholder?: string;
  readonly maxLength?: number;
  readonly obligatorio: boolean;
  readonly seccion: SeccionCaracterizacion;
  /** Solo Psicología y solo con la bandera `caracterizacionAmpliada`. */
  readonly ampliado?: boolean;
}

/** Campos de la caracterización que el backend real aún no guarda (ver `environment.lineaAlma.extensiones`). */
export const CAMPOS_SIN_BACKEND: readonly ControlCaracterizacion[] = ['fechaNacimiento', 'identidadGenero', 'vinculoUniversidad', 'correoInstitucional'];

/** Dominio del correo institucional de la Universidad de Antioquia. */
export const REGEX_CORREO_UDEA = /^[^\s@]+@([a-z0-9-]+\.)*udea\.edu\.co$/i;

/** Vínculos con la UdeA para los que no aplica sede, unidad académica ni programa. */
export const VINCULOS_SIN_UNIDAD: readonly string[] = ['EXTERNO', 'SIN_VINCULO'];

/** Discapacidad que abre el texto «¿Cuál?». */
export const DISCAPACIDAD_OTRA = 'OTRA';

/** «No tiene discapacidad»: no convive con ninguna otra opción. */
export const SIN_DISCAPACIDAD = 'SIN_DISCAPACIDAD';

/** Controles cuyo valor es una lista de códigos (casillas) y no un texto. */
export type ControlMultiple = 'discapacidades';

/** Valor de cada control del formulario: texto, salvo los de selección múltiple. */
export type ValoresCaracterizacion = { [K in ControlCaracterizacion]: K extends ControlMultiple ? string[] : string };

/** Un teléfono de la persona tiene como máximo 10 dígitos (celular o fijo con indicativo, en Colombia). */
export const MAX_DIGITOS_TELEFONO = 10;
const REGEX_TELEFONO_PERSONA = new RegExp(`^[0-9]{7,${MAX_DIGITOS_TELEFONO}}$`);

export const CAMPOS_CARACTERIZACION: readonly CampoCaracterizacion[] = [
  { control: 'primerNombre', etiqueta: 'Primer nombre', tipo: 'nombre', maxLength: 60, obligatorio: false, placeholder: 'Ej: Juan', seccion: 'basicos' },
  { control: 'segundoNombre', etiqueta: 'Segundo nombre', tipo: 'nombre', maxLength: 60, obligatorio: false, placeholder: 'Ej: Carlos', seccion: 'basicos' },
  { control: 'primerApellido', etiqueta: 'Primer apellido', tipo: 'nombre', maxLength: 60, obligatorio: false, placeholder: 'Ej: Pérez', seccion: 'basicos' },
  { control: 'segundoApellido', etiqueta: 'Segundo apellido', tipo: 'nombre', maxLength: 60, obligatorio: false, placeholder: 'Ej: Gómez', seccion: 'basicos' },
  { control: 'fechaNacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'fecha', obligatorio: false, seccion: 'basicos' },
  { control: 'identidadGenero', etiqueta: 'Identidad de género', tipo: 'catalogo', catalogo: 'identidades-genero', obligatorio: false, ayuda: 'Como la persona se identifica. Es opcional.', seccion: 'salud' },
  { control: 'vinculoUniversidad', etiqueta: 'Vínculo con la universidad', tipo: 'catalogo', catalogo: 'vinculos-udea', obligatorio: false, ayuda: 'Relación de la persona con la Universidad de Antioquia.', seccion: 'udea' },
  { control: 'telefonoPrincipal', etiqueta: 'Celular o teléfono', tipo: 'telefono', maxLength: MAX_DIGITOS_TELEFONO, obligatorio: true, placeholder: 'Ej: 3001234567', ayuda: 'Obligatorio: es el medio para que Psicología se comunique. Solo números, de 7 a 10 dígitos.', seccion: 'basicos' },
  { control: 'correoPersonal', etiqueta: 'Correo personal', tipo: 'correo', maxLength: 150, obligatorio: false, placeholder: 'Ej: nombre@correo.com', seccion: 'basicos' },
  { control: 'correoInstitucional', etiqueta: 'Correo institucional UdeA', tipo: 'correo', maxLength: 150, obligatorio: false, placeholder: 'Ej: nombre.apellido@udea.edu.co', ayuda: 'Solo si la persona tiene vínculo con la Universidad. Debe terminar en @udea.edu.co.', seccion: 'basicos' },
  { control: 'ciudad', etiqueta: 'Ciudad de residencia', tipo: 'texto', maxLength: 80, obligatorio: false, placeholder: 'Ej: Medellín', seccion: 'ubicacion' },
  { control: 'estrato', etiqueta: 'Estrato', tipo: 'catalogo', catalogo: 'estratos', obligatorio: false, ayuda: 'Estrato socioeconómico de la vivienda, de 1 a 6.', seccion: 'ubicacion' },

  // ───────── Formulario Violeta: solo Psicología, con `caracterizacionAmpliada` ─────────
  { control: 'telefonoAdicional', etiqueta: 'Teléfono adicional', tipo: 'telefono', maxLength: MAX_DIGITOS_TELEFONO, obligatorio: false, placeholder: 'Ej: 6041234567', ayuda: 'Otro número donde se pueda ubicar a la persona. Solo números, de 7 a 10 dígitos.', seccion: 'basicos', ampliado: true },
  { control: 'departamento', etiqueta: 'Departamento de residencia', tipo: 'catalogo', catalogo: 'departamentos', obligatorio: false, seccion: 'ubicacion', ampliado: true },
  { control: 'municipio', etiqueta: 'Municipio de residencia', tipo: 'catalogo', catalogo: 'municipios', dependeDe: 'departamento', obligatorio: false, ayuda: 'Elija primero el departamento.', seccion: 'ubicacion', ampliado: true },
  { control: 'direccion', etiqueta: 'Dirección de residencia', tipo: 'direccion', maxLength: 150, obligatorio: false, ayuda: 'Se captura por partes con el botón, igual que en Equipo de Atención. El barrio va en su propio campo.', seccion: 'ubicacion', ampliado: true },
  { control: 'barrio', etiqueta: 'Barrio', tipo: 'texto', maxLength: 80, obligatorio: false, placeholder: 'Ej: Centro', seccion: 'ubicacion', ampliado: true },
  { control: 'sexo', etiqueta: 'Sexo', tipo: 'catalogo', catalogo: 'sexos', obligatorio: false, seccion: 'salud', ampliado: true },
  { control: 'orientacionSexual', etiqueta: 'Orientación sexual', tipo: 'catalogo', catalogo: 'orientaciones-sexuales', obligatorio: false, ayuda: 'Solo si la persona quiere contarlo. Es opcional.', seccion: 'salud', ampliado: true },
  { control: 'estadoCivil', etiqueta: 'Estado civil', tipo: 'catalogo', catalogo: 'estados-civiles', obligatorio: false, seccion: 'salud', ampliado: true },
  { control: 'escolaridad', etiqueta: 'Escolaridad', tipo: 'catalogo', catalogo: 'escolaridades', obligatorio: false, seccion: 'salud', ampliado: true },
  { control: 'regimenSalud', etiqueta: 'Régimen de salud', tipo: 'catalogo', catalogo: 'regimenes-salud', obligatorio: false, seccion: 'salud', ampliado: true },
  { control: 'eps', etiqueta: 'EPS', tipo: 'catalogo', catalogo: 'eps', obligatorio: false, seccion: 'salud', ampliado: true },
  { control: 'sede', etiqueta: 'Sede o seccional', tipo: 'catalogo', catalogo: 'sedes', obligatorio: false, seccion: 'udea', ampliado: true },
  { control: 'unidadAcademica', etiqueta: 'Facultad o unidad académica', tipo: 'catalogo', catalogo: 'unidades-academicas', obligatorio: false, seccion: 'udea', ampliado: true },
  { control: 'programa', etiqueta: 'Programa', tipo: 'catalogo', catalogo: 'programas', dependeDe: 'unidadAcademica', obligatorio: false, ayuda: 'Elija primero la unidad académica.', seccion: 'udea', ampliado: true },
  { control: 'discapacidades', etiqueta: 'Discapacidad', tipo: 'multiple', catalogo: 'discapacidades', excluyente: SIN_DISCAPACIDAD, obligatorio: false, ayuda: 'Puede marcar varias opciones.', seccion: 'discapacidad', ampliado: true },
  { control: 'discapacidadOtra', etiqueta: '¿Cuál discapacidad?', tipo: 'texto', maxLength: 100, obligatorio: false, placeholder: 'Ej: Descripción breve', seccion: 'discapacidad', ampliado: true }
];

/** Qué partes de la caracterización están habilitadas (banderas del entorno). */
export interface OpcionesCaracterizacion {
  /** `environment.lineaAlma.extensiones`: fecha de nacimiento, identidad de género y vínculo con la universidad. */
  readonly extensiones: boolean;
  /** Bandera `caracterizacionAmpliada` del Formulario Violeta. */
  readonly ampliada: boolean;
}

/** `true` si este perfil ve los campos del Formulario Violeta. */
export function caracterizacionAmpliadaPara(perfil: PerfilCaracterizacion, opciones: OpcionesCaracterizacion): boolean {
  return perfil === 'PSICOLOGIA' && opciones.ampliada;
}

/** Campos que se ofrecen a un perfil. APH nunca recibe los ampliados, aunque la bandera esté encendida. */
export function camposPara(perfil: PerfilCaracterizacion, opciones: OpcionesCaracterizacion): CampoCaracterizacion[] {
  const ampliada = caracterizacionAmpliadaPara(perfil, opciones);
  return CAMPOS_CARACTERIZACION.filter((campo) => {
    if (campo.ampliado) return ampliada;
    if (CAMPOS_SIN_BACKEND.includes(campo.control)) return opciones.extensiones || ampliada;
    return true;
  });
}

/** Un campo puede no aplicar según lo ya diligenciado (p. ej. programa sin vínculo con la UdeA). */
export function campoAplica(control: ControlCaracterizacion, valores: Partial<ValoresCaracterizacion>): boolean {
  if (control === 'sede' || control === 'unidadAcademica' || control === 'programa') {
    return !VINCULOS_SIN_UNIDAD.includes(valores.vinculoUniversidad ?? '');
  }
  if (control === 'discapacidadOtra') return (valores.discapacidades ?? []).includes(DISCAPACIDAD_OTRA);
  return true;
}

/**
 * Marca o desmarca una opción de un campo de selección múltiple. Con `excluyente`, esa opción y las
 * demás no conviven: marcarla deja solo esa, y marcar cualquier otra la quita.
 */
export function alternarOpcion(actual: readonly string[], codigo: string, marcada: boolean, excluyente?: string): string[] {
  if (!marcada) return actual.filter((c) => c !== codigo);
  if (codigo === excluyente) return [codigo];
  return [...new Set([...actual.filter((c) => c !== excluyente), codigo])];
}

/** Edad en años cumplidos a partir de `YYYY-MM-DD`. Se muestra en pantalla; **no se envía ni se guarda**. */
export function edadDesde(fechaNacimiento: string | null | undefined, hoy: Date = new Date()): number | null {
  if (!fechaNacimiento) return null;
  const nacimiento = new Date(`${fechaNacimiento}T00:00:00`);
  if (Number.isNaN(nacimiento.getTime()) || nacimiento.getTime() > hoy.getTime()) return null;
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const antesDelCumpleanos = hoy.getMonth() < nacimiento.getMonth() || (hoy.getMonth() === nacimiento.getMonth() && hoy.getDate() < nacimiento.getDate());
  if (antesDelCumpleanos) edad -= 1;
  return edad;
}

/** Une primer y segundo nombre (o apellido) en el texto que guarda el contrato: «Ana María». */
export function unirNombre(primero: string, segundo: string): string | null {
  const texto = [primero, segundo].map((t) => t.trim()).filter(Boolean).join(' ');
  return texto || null;
}

/** Camino inverso: separa el texto del contrato en primero y segundo. Unidos dan el mismo texto. */
export function separarNombre(texto: string | null | undefined): { primero: string; segundo: string } {
  const limpio = (texto ?? '').trim().replace(/\s+/g, ' ');
  const corte = limpio.indexOf(' ');
  return corte < 0 ? { primero: limpio, segundo: '' } : { primero: limpio.slice(0, corte), segundo: limpio.slice(corte + 1) };
}

/**
 * Mensaje del teléfono de la persona. Distingue el exceso de dígitos, que antes el campo recortaba en
 * silencio, del resto de formatos inválidos (letras, espacios, menos de 7 dígitos).
 */
export function mensajeTelefono(valor: string): string {
  const digitos = valor.replace(/\D/g, '').length;
  return digitos > MAX_DIGITOS_TELEFONO
    ? `El número tiene ${digitos} dígitos y el máximo es ${MAX_DIGITOS_TELEFONO}. Revíselo.`
    : `Escriba solo números, de 7 a ${MAX_DIGITOS_TELEFONO} dígitos.`;
}

/** La fecha de nacimiento no puede ser futura ni anterior a 1900. */
export function fechaNacimientoValida(control: AbstractControl): ValidationErrors | null {
  const valor = control.value as string;
  if (!valor) return null;
  const fecha = new Date(`${valor}T00:00:00`);
  if (Number.isNaN(fecha.getTime()) || fecha.getFullYear() < 1900) return { fechaInvalida: true };
  return fecha.getTime() > Date.now() ? { fechaFutura: true } : null;
}

/** El correo institucional, si se escribe, debe ser de la UdeA. */
export function correoUdeaValido(control: AbstractControl): ValidationErrors | null {
  const valor = ((control.value as string) ?? '').trim();
  return !valor || REGEX_CORREO_UDEA.test(valor) ? null : { correoUdea: true };
}

function validadoresDe(campo: CampoCaracterizacion): ValidatorFn[] {
  const validadores: ValidatorFn[] = [];
  if (campo.obligatorio) validadores.push(Validators.required, noSoloEspacios);
  if (campo.tipo === 'nombre') validadores.push(Validators.pattern(REGEX_LETRAS));
  if (campo.maxLength) validadores.push(Validators.maxLength(campo.maxLength));
  if (campo.tipo === 'correo') validadores.push(Validators.email);
  if (campo.control === 'correoInstitucional') validadores.push(correoUdeaValido);
  if (campo.tipo === 'telefono') validadores.push(Validators.pattern(REGEX_TELEFONO_PERSONA));
  if (campo.tipo === 'fecha') validadores.push(fechaNacimientoValida);
  return validadores;
}

export type GrupoCaracterizacion = FormGroup<{ [K in ControlCaracterizacion]: FormControl<ValoresCaracterizacion[K]> }>;

/**
 * Crea el `FormGroup` de la caracterización a partir de la definición. El grupo trae **todos** los
 * controles; qué se muestra y qué se envía lo deciden `camposPara()` y `construirPersona()`.
 *
 * Reglas entre campos (contrato §6.2 del plan): al cambiar el departamento se limpia el municipio y
 * al cambiar la unidad académica, el programa; sin vínculo con la UdeA no quedan sede, unidad ni
 * programa; «¿Cuál?» es obligatorio (3 a 100) solo si entre las discapacidades marcadas está «Otra».
 */
export function crearGrupoCaracterizacion(): GrupoCaracterizacion {
  const controles = Object.fromEntries(
    CAMPOS_CARACTERIZACION.map((campo) => [
      campo.control,
      campo.tipo === 'multiple'
        ? new FormControl<string[]>([], { nonNullable: true })
        : new FormControl('', { nonNullable: true, validators: validadoresDe(campo) })
    ])
  ) as unknown as GrupoCaracterizacion['controls'];
  const grupo: GrupoCaracterizacion = new FormGroup(controles);
  const c = grupo.controls;

  const limpiarSiCambia = (origen: FormControl<string>, destino: FormControl<string>): void => {
    let anterior = origen.value;
    origen.valueChanges.subscribe((valor) => {
      // Un `patchValue` trae los dos valores juntos: solo se limpia cuando el padre cambia de verdad.
      if (valor !== anterior && anterior !== '' && destino.value) destino.setValue('');
      anterior = valor;
    });
  };
  limpiarSiCambia(c.departamento, c.municipio);
  limpiarSiCambia(c.unidadAcademica, c.programa);

  c.vinculoUniversidad.valueChanges.subscribe((vinculo) => {
    if (!VINCULOS_SIN_UNIDAD.includes(vinculo)) return;
    for (const control of [c.sede, c.unidadAcademica, c.programa]) if (control.value) control.setValue('');
  });

  const reglaDiscapacidadOtra = (marcadas: string[]): void => {
    const esOtra = marcadas.includes(DISCAPACIDAD_OTRA);
    c.discapacidadOtra.setValidators(esOtra ? [Validators.required, noSoloEspacios, Validators.minLength(3), Validators.maxLength(100)] : [Validators.maxLength(100)]);
    if (!esOtra && c.discapacidadOtra.value) c.discapacidadOtra.setValue('', { emitEvent: false });
    c.discapacidadOtra.updateValueAndValidity({ emitEvent: false });
  };
  c.discapacidades.valueChanges.subscribe(reglaDiscapacidadOtra);

  return grupo;
}

/**
 * Un reporte de «Reportar caso» puede llegar a APH solo con correo: ahí el celular deja de ser obligatorio
 * (si se escribe uno, se sigue validando su formato).
 */
export function exigirTelefono(grupo: GrupoCaracterizacion, exigir: boolean): void {
  const campo = CAMPOS_CARACTERIZACION.find((c) => c.control === 'telefonoPrincipal')!;
  const control = grupo.controls.telefonoPrincipal;
  control.setValidators(validadoresDe({ ...campo, obligatorio: exigir }));
  control.updateValueAndValidity({ emitEvent: false });
}

const vacioNulo = (valor: string | null | undefined): string | null => ((valor ?? '').trim() ? (valor as string).trim() : null);

type PersonaSinDocumento = Omit<PersonaAtencionDto, 'tipoIdentificacion' | 'numeroIdentificacion'>;

/**
 * Valores del formulario de caracterización → `persona` del contrato (vacíos en `null`).
 * Las claves del Formulario Violeta solo se incluyen con `ampliada`: sin ella el cuerpo es el de
 * siempre, que es lo que admite el backend y lo que envía APH.
 */
export function construirPersona(car: ValoresCaracterizacion, ampliada = false): PersonaSinDocumento {
  const persona: PersonaSinDocumento = {
    nombres: unirNombre(car.primerNombre, car.segundoNombre),
    apellidos: unirNombre(car.primerApellido, car.segundoApellido),
    primerNombre: vacioNulo(car.primerNombre),
    segundoNombre: vacioNulo(car.segundoNombre),
    primerApellido: vacioNulo(car.primerApellido),
    segundoApellido: vacioNulo(car.segundoApellido),
    fechaNacimiento: vacioNulo(car.fechaNacimiento),
    identidadGenero: vacioNulo(car.identidadGenero),
    vinculoUniversidad: vacioNulo(car.vinculoUniversidad),
    telefonoPrincipal: vacioNulo(car.telefonoPrincipal),
    correoPersonal: vacioNulo(car.correoPersonal),
    correoInstitucional: vacioNulo(car.correoInstitucional),
    ciudad: vacioNulo(car.ciudad),
    estrato: car.estrato ? Number(car.estrato) : null
  };
  if (!ampliada) return persona;
  for (const control of PERSONA_AMPLIADA) {
    if (control === 'discapacidades') {
      persona.discapacidades = [...car.discapacidades];
      continue;
    }
    persona[control] = campoAplica(control, car) ? vacioNulo(car[control]) : null;
  }
  return persona;
}

/** `persona` del contrato → valores del formulario de caracterización. */
export function valoresCaracterizacion(p: PersonaAtencionDto): ValoresCaracterizacion {
  const nombre = separarNombre(p.nombres);
  const apellido = separarNombre(p.apellidos);
  const ampliados = Object.fromEntries(PERSONA_AMPLIADA.filter((control) => control !== 'discapacidades').map((control) => [control, p[control] ?? ''])) as Record<
    Exclude<(typeof PERSONA_AMPLIADA)[number], ControlMultiple>,
    string
  >;
  return {
    primerNombre: p.primerNombre ?? nombre.primero,
    segundoNombre: p.segundoNombre ?? nombre.segundo,
    primerApellido: p.primerApellido ?? apellido.primero,
    segundoApellido: p.segundoApellido ?? apellido.segundo,
    fechaNacimiento: p.fechaNacimiento ?? '',
    identidadGenero: p.identidadGenero ?? '',
    vinculoUniversidad: p.vinculoUniversidad ?? '',
    telefonoPrincipal: p.telefonoPrincipal ?? '',
    correoPersonal: p.correoPersonal ?? '',
    correoInstitucional: p.correoInstitucional ?? '',
    ciudad: p.ciudad ?? '',
    estrato: p.estrato === null || p.estrato === undefined ? '' : String(p.estrato),
    ...ampliados,
    discapacidades: discapacidadesDe(p)
  };
}

/** Discapacidades marcadas. Un registro anterior al cambio a selección múltiple trae un solo código en `discapacidad`. */
export function discapacidadesDe(p: Pick<PersonaAtencionDto, 'discapacidades' | 'discapacidad'>): string[] {
  if (Array.isArray(p.discapacidades)) return [...p.discapacidades];
  return p.discapacidad ? [p.discapacidad] : [];
}
