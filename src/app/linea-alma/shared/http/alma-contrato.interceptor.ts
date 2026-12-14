import { HttpEvent, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AGRESOR_VIOLENCIAS, BLOQUES_ALMA, BloquesAlma, CAMPOS_AJUSTES_POR_BLOQUE, CAMPOS_PRIMER_CONTACTO_POR_BLOQUE, PERSONA_AMPLIADA } from '../bloques/bloques-alma';
import { separarNombre, unirNombre } from '../components/caracterizacion-form/caracterizacion-campos';

/**
 * Capa de compatibilidad con el contrato **real** del backend de Línea Alma.
 *
 * Va **después** de los interceptores del servidor simulado, así que solo ve las peticiones que salen
 * a la red: el mock y el resto del front siguen hablando el contrato de `docs/contratos/linea-alma/`.
 * Hace dos cosas, ambas documentadas en `docs/contratos/linea-alma/revision-backend-vs-front-2026-11-20.md`:
 *
 * 1. **Nombres separados.** El backend recibe y devuelve `persona.primerNombre`, `segundoNombre`,
 *    `primerApellido` y `segundoApellido`, y rechaza `nombres`/`apellidos` («Campo no permitido»). Al
 *    enviar se quitan estos dos; al recibir se reconstruyen para que el resto del front siga usándolos.
 * 2. **Campos que el backend aún no admite** (`environment.lineaAlma.extensiones = false`): el backend
 *    valida cada cuerpo con una lista cerrada de campos y responde `400` a cualquier otro, así que se
 *    retiran antes de enviar. La interfaz oculta los controles correspondientes.
 * 3. **Bloques del Formulario Violeta** (`environment.lineaAlma.bloques`): con la bandera de un bloque
 *    apagada, sus campos se retiran del cuerpo. Es una segunda barrera: la interfaz ya no los muestra ni
 *    los arma, pero un campo de más es un `400` y el registro clínico no se guarda.
 * 4. **Ajustes post-revisión** (`contactoEfectivo`, `controlesVioleta`): mismo criterio para los campos
 *    del intento efectivo, el origen de las remisiones y el registro de cada control.
 */
const PERSONA_NO_ADMITIDOS = ['fechaNacimiento', 'identidadGenero', 'vinculoUniversidad', 'correoInstitucional'] as const;
const SOLICITANTE_NO_ADMITIDOS = ['correo', 'parentescoOtro'] as const;

type Objeto = Record<string, unknown>;
/** Contenido binario (descargas y cargas): nunca se recorre ni se copia, viaja tal cual. */
const esBinario = (valor: unknown): boolean => valor instanceof Blob || valor instanceof ArrayBuffer || ArrayBuffer.isView(valor);
const esObjeto = (valor: unknown): valor is Objeto => typeof valor === 'object' && valor !== null && !Array.isArray(valor) && !esBinario(valor);

function textoONulo(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

const NOMBRES_SEPARADOS = ['primerNombre', 'segundoNombre', 'primerApellido', 'segundoApellido'] as const;

/**
 * Copia de una persona (o del presunto agresor) con el nombre en los cuatro campos del servidor y sin
 * `nombres` ni `apellidos`. Si ya trae alguno de los cuatro, se respetan y no se parte el texto.
 */
function conNombresSeparados(origen: Objeto): Objeto {
  const persona: Objeto = { ...origen };
  const traeSeparados = NOMBRES_SEPARADOS.some((c) => c in persona);
  if (!traeSeparados && ('nombres' in persona || 'apellidos' in persona)) {
    const nombre = separarNombre(textoONulo(persona['nombres']));
    const apellido = separarNombre(textoONulo(persona['apellidos']));
    persona['primerNombre'] = nombre.primero || null;
    persona['segundoNombre'] = nombre.segundo || null;
    persona['primerApellido'] = apellido.primero || null;
    persona['segundoApellido'] = apellido.segundo || null;
  }
  delete persona['nombres'];
  delete persona['apellidos'];
  return persona;
}

/** Cuerpo de una petición → forma que admite el backend. No modifica el original. */
export function aContratoServidor(cuerpo: unknown, extensiones: boolean, bloques: BloquesAlma = BLOQUES_ALMA): unknown {
  if (!esObjeto(cuerpo)) return cuerpo;
  const salida: Objeto = { ...cuerpo };

  if (esObjeto(salida['persona'])) {
    const persona = conNombresSeparados(salida['persona']);
    // Los tres campos de `extensiones` también los habilita la caracterización ampliada (plan F2).
    if (!extensiones && !bloques.caracterizacionAmpliada) for (const campo of PERSONA_NO_ADMITIDOS) delete persona[campo];
    if (!bloques.caracterizacionAmpliada) for (const campo of PERSONA_AMPLIADA) delete persona[campo];
    salida['persona'] = persona;
  }

  if (!bloques.violencias) {
    for (const campo of CAMPOS_PRIMER_CONTACTO_POR_BLOQUE.violencias) delete salida[campo];
    if (esObjeto(salida['presuntoAgresor'])) {
      const agresor: Objeto = { ...salida['presuntoAgresor'] };
      for (const campo of AGRESOR_VIOLENCIAS) delete agresor[campo];
      salida['presuntoAgresor'] = agresor;
    }
  } else if (esObjeto(salida['presuntoAgresor'])) {
    // Con el bloque de violencias el servidor guarda al presunto agresor en cuatro campos de nombre (TE-07, F3-05).
    // Con la bandera apagada sigue viajando en `nombres` y `apellidos`, que es lo que admite el servidor anterior.
    salida['presuntoAgresor'] = conNombresSeparados(salida['presuntoAgresor']);
  }
  if (!bloques.evaluacion) for (const campo of CAMPOS_PRIMER_CONTACTO_POR_BLOQUE.evaluacion) delete salida[campo];
  if (!bloques.remisionEspecialistas) delete salida['entidadOtra'];
  // Ajustes post-revisión (2026-12): cada campo nuevo viaja solo con su bandera.
  if (!bloques.contactoEfectivo) for (const campo of CAMPOS_AJUSTES_POR_BLOQUE.contactoEfectivo) delete salida[campo];
  if (!bloques.controlesVioleta) for (const campo of CAMPOS_AJUSTES_POR_BLOQUE.controlesVioleta) delete salida[campo];
  if (!bloques.contactoEfectivo && !bloques.controlesVioleta) delete salida['perfilOrigen'];
  // El registro de un control tiene la forma del primer contacto: pasa por las mismas reglas
  // (`registro.persona` en cuatro campos de nombre y cada bloque con su bandera).
  if (esObjeto(salida['registro'])) salida['registro'] = aContratoServidor(salida['registro'], extensiones, bloques);

  if (!extensiones) {
    delete salida['lugarOcurrencia'];
    if (esObjeto(salida['solicitante'])) {
      const solicitante: Objeto = { ...salida['solicitante'] };
      for (const campo of SOLICITANTE_NO_ADMITIDOS) delete solicitante[campo];
      salida['solicitante'] = solicitante;
    }
  }
  return salida;
}

/** Respuesta del backend → forma que usa el front (recompone `nombres` y `apellidos`). */
export function desdeContratoServidor(cuerpo: unknown): unknown {
  if (Array.isArray(cuerpo)) return cuerpo.map(desdeContratoServidor);
  if (!esObjeto(cuerpo)) return cuerpo;
  const salida: Objeto = {};
  for (const [clave, valor] of Object.entries(cuerpo)) salida[clave] = desdeContratoServidor(valor);
  const traeSeparados = ['primerNombre', 'segundoNombre', 'primerApellido', 'segundoApellido'].some((c) => c in salida);
  if (traeSeparados && !('nombres' in salida)) {
    salida['nombres'] = unirNombre(textoONulo(salida['primerNombre']), textoONulo(salida['segundoNombre']));
    salida['apellidos'] = unirNombre(textoONulo(salida['primerApellido']), textoONulo(salida['segundoApellido']));
  }
  return salida;
}

export const almaContratoInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(`${environment.apiBaseUrl}/alma/`)) return next(req);
  const esJson = req.body !== null && typeof req.body === 'object' && !(req.body instanceof FormData) && !esBinario(req.body);
  const peticion = esJson ? req.clone({ body: aContratoServidor(req.body, environment.lineaAlma.extensiones) }) : req;
  // Una descarga (`responseType: 'blob'`, p. ej. el PDF del caso) no trae JSON que adaptar: pasa sin tocar.
  if (req.responseType !== 'json') return next(peticion);
  return next(peticion).pipe(
    map((evento: HttpEvent<unknown>) =>
      evento instanceof HttpResponse && evento.body && !esBinario(evento.body) ? evento.clone({ body: desdeContratoServidor(evento.body) }) : evento
    )
  );
};
