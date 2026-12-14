import { ErrorAlma } from '../http/alma-error';

/**
 * Límites de las evidencias de una **atención APH** (`POST /alma/atenciones-aph/{id}/evidencias`).
 *
 * Son propios de Línea Alma y **no se comparten** con el reporte de caso (`LIMITES_EVIDENCIAS` de
 * `services/reporte-caso.service.ts`), que tiene otro servidor de archivos y otras reglas: un ajuste
 * de ese módulo ya cambió una vez los de este sin que nadie lo decidiera (D-08 del diagnóstico).
 *
 * Fuente: `docs/contratos/linea-alma/contrato-revision-flujos-2026-11.md` (10 MB por archivo, 25 MB en
 * total) y el acuerdo con Backend del 2026-12-14 (máximo 5 archivos; PDF, JPG y PNG; sin video). El
 * servidor valida lo mismo y además comprueba que el contenido corresponda al tipo declarado.
 */
export const LIMITES_EVIDENCIAS_ALMA = {
  maxArchivos: 5,
  maxBytesPorArchivo: 10 * 1024 * 1024,
  /** Suma de lo ya guardado en la atención más lo nuevo. */
  maxBytesTotal: 25 * 1024 * 1024,
  tiposPorExtension: {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png'
  } as Readonly<Record<string, string>>,
  descripcionFormatos: 'PDF, JPG o PNG'
} as const;

/** Valor del atributo `accept` del selector de archivos. */
export const ACEPTA_EVIDENCIAS_ALMA = Object.keys(LIMITES_EVIDENCIAS_ALMA.tiposPorExtension).join(',');

function enMegas(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

/** Tipo del archivo; si el navegador no lo declara, el que corresponde a su extensión. */
export function tipoEvidenciaAlma(archivo: Pick<File, 'name' | 'type'>): string {
  const punto = archivo.name.lastIndexOf('.');
  const extension = punto >= 0 ? archivo.name.slice(punto).toLowerCase() : '';
  return archivo.type || LIMITES_EVIDENCIAS_ALMA.tiposPorExtension[extension] || '';
}

/**
 * Repite en el cliente las reglas del servidor. `porSubir` son los archivos elegidos que aún no se
 * envían y `guardadas` los que la atención ya tiene: el número máximo y el tamaño total cuentan
 * ambos. Devuelve el mensaje del primer incumplimiento o `null` si todo es válido.
 */
export function validarEvidenciasAlma(porSubir: readonly Pick<File, 'name' | 'type' | 'size'>[], guardadas: readonly { tamanoBytes: number }[] = []): string | null {
  const { maxArchivos, maxBytesPorArchivo, maxBytesTotal, tiposPorExtension, descripcionFormatos } = LIMITES_EVIDENCIAS_ALMA;
  if (guardadas.length + porSubir.length > maxArchivos) {
    return `Una atención admite hasta ${maxArchivos} archivos.`;
  }
  const tiposPermitidos = new Set(Object.values(tiposPorExtension));
  for (const archivo of porSubir) {
    if (archivo.size === 0) return `El archivo «${archivo.name}» está vacío.`;
    if (!tiposPermitidos.has(tipoEvidenciaAlma(archivo))) {
      return `El archivo «${archivo.name}» no tiene un formato permitido (${descripcionFormatos}).`;
    }
    if (archivo.size > maxBytesPorArchivo) {
      return `El archivo «${archivo.name}» supera los ${enMegas(maxBytesPorArchivo)} permitidos por archivo.`;
    }
  }
  const total = guardadas.reduce((suma, g) => suma + g.tamanoBytes, 0) + porSubir.reduce((suma, a) => suma + a.size, 0);
  if (total > maxBytesTotal) {
    return `Los archivos de la atención superan en conjunto los ${enMegas(maxBytesTotal)} permitidos.`;
  }
  return null;
}

/**
 * Mensaje para la persona cuando el servidor rechaza una carga. Los códigos son los del acuerdo con
 * Backend; el `413` sin código es el corte del servidor web antes de llegar a la aplicación.
 */
export function mensajeErrorEvidencia(error: ErrorAlma): string {
  const { maxArchivos, maxBytesPorArchivo, maxBytesTotal, descripcionFormatos } = LIMITES_EVIDENCIAS_ALMA;
  const nombre = typeof error.detalles['nombre'] === 'string' ? ` «${error.detalles['nombre']}»` : '';
  switch (error.codigo) {
    case 'EVIDENCIA_DEMASIADO_GRANDE':
      return `El archivo${nombre} supera los ${enMegas(maxBytesPorArchivo)} permitidos por archivo.`;
    case 'EVIDENCIAS_TOTAL_EXCEDIDO':
      return `Los archivos de la atención superan en conjunto los ${enMegas(maxBytesTotal)} permitidos.`;
    case 'EVIDENCIA_TIPO_NO_PERMITIDO':
      return `El archivo${nombre} no tiene un formato permitido (${descripcionFormatos}) o su contenido no corresponde a ese formato.`;
    case 'EVIDENCIAS_MAXIMO':
      return `Una atención admite hasta ${maxArchivos} archivos.`;
  }
  if (error.estado === 413) return `Los archivos superan el tamaño permitido (${enMegas(maxBytesPorArchivo)} por archivo, ${enMegas(maxBytesTotal)} en total).`;
  if (error.estado === 415) return `Hay un archivo con un formato no permitido (${descripcionFormatos}).`;
  return error.camposInvalidos['evidencias'] ?? error.mensaje;
}
