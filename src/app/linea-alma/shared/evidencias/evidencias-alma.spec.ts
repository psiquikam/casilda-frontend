import { LIMITES_EVIDENCIAS } from '../../../services/reporte-caso.service';
import { ErrorAlma } from '../http/alma-error';
import { ACEPTA_EVIDENCIAS_ALMA, LIMITES_EVIDENCIAS_ALMA, mensajeErrorEvidencia, tipoEvidenciaAlma, validarEvidenciasAlma } from './evidencias-alma';

/** F1-08: límites propios de Línea Alma, los mismos del servidor (acuerdo del 2026-12-14). */
describe('evidencias de la atención APH', () => {
  const MB = 1024 * 1024;
  const archivo = (name: string, size: number, type = '') => ({ name, size, type });
  const error = (estado: number, codigo: string | null, detalles: Record<string, unknown> = {}, camposInvalidos: Record<string, string> = {}): ErrorAlma => ({
    estado,
    tipo: 'validacion',
    codigo,
    mensaje: 'mensaje genérico',
    detalles,
    camposInvalidos
  });

  it('los límites son los del contrato: 5 archivos, 10 MB cada uno, 25 MB en total, PDF, JPG y PNG', () => {
    expect(LIMITES_EVIDENCIAS_ALMA.maxArchivos).toBe(5);
    expect(LIMITES_EVIDENCIAS_ALMA.maxBytesPorArchivo).toBe(10 * MB);
    expect(LIMITES_EVIDENCIAS_ALMA.maxBytesTotal).toBe(25 * MB);
    expect(new Set(Object.values(LIMITES_EVIDENCIAS_ALMA.tiposPorExtension))).toEqual(new Set(['application/pdf', 'image/jpeg', 'image/png']));
    expect(ACEPTA_EVIDENCIAS_ALMA).toBe('.pdf,.jpg,.jpeg,.png');
  });

  it('no dependen de los del reporte de caso: cambiar unos no mueve los otros', () => {
    expect(LIMITES_EVIDENCIAS_ALMA as unknown).not.toBe(LIMITES_EVIDENCIAS as unknown);
    expect(LIMITES_EVIDENCIAS_ALMA.maxBytesPorArchivo).toBeLessThan(LIMITES_EVIDENCIAS.maxBytesPorArchivo);
  });

  it('acepta una lista dentro de los límites', () => {
    expect(validarEvidenciasAlma([archivo('denuncia.pdf', 2 * MB, 'application/pdf'), archivo('foto.JPG', 3 * MB)])).toBeNull();
    expect(validarEvidenciasAlma([])).toBeNull();
  });

  it('un archivo de 10 MB pasa y uno de 10 MB más un byte no', () => {
    expect(validarEvidenciasAlma([archivo('a.pdf', 10 * MB, 'application/pdf')])).toBeNull();
    expect(validarEvidenciasAlma([archivo('a.pdf', 10 * MB + 1, 'application/pdf')])).toContain('10 MB');
  });

  it('el total cuenta lo ya guardado en la atención', () => {
    const nuevos = [archivo('a.pdf', 8 * MB, 'application/pdf'), archivo('b.pdf', 8 * MB, 'application/pdf')];
    expect(validarEvidenciasAlma(nuevos, [{ tamanoBytes: 9 * MB }])).toBeNull();
    expect(validarEvidenciasAlma(nuevos, [{ tamanoBytes: 9 * MB + 1 }])).toContain('25 MB');
    expect(validarEvidenciasAlma([...nuevos, archivo('c.pdf', 9 * MB + 1, 'application/pdf')])).toContain('25 MB');
  });

  it('el máximo de archivos cuenta los guardados', () => {
    const cinco = Array.from({ length: 5 }, (_, i) => archivo(`a${i}.png`, 100, 'image/png'));
    expect(validarEvidenciasAlma(cinco)).toBeNull();
    expect(validarEvidenciasAlma(cinco, [{ tamanoBytes: 100 }])).toBe('Una atención admite hasta 5 archivos.');
  });

  it('rechaza video, otros formatos y archivos vacíos', () => {
    expect(validarEvidenciasAlma([archivo('video.mp4', MB, 'video/mp4')])).toContain('PDF, JPG o PNG');
    expect(validarEvidenciasAlma([archivo('nota.docx', MB)])).toContain('formato permitido');
    expect(validarEvidenciasAlma([archivo('vacio.pdf', 0, 'application/pdf')])).toContain('está vacío');
  });

  it('si el navegador no declara el tipo, lo deduce de la extensión', () => {
    expect(tipoEvidenciaAlma(archivo('Escaneo.PDF', 1))).toBe('application/pdf');
    expect(tipoEvidenciaAlma(archivo('foto.jpeg', 1))).toBe('image/jpeg');
    expect(tipoEvidenciaAlma(archivo('sin-extension', 1))).toBe('');
  });

  it('traduce cada rechazo del servidor a un mensaje con el límite que aplica', () => {
    expect(mensajeErrorEvidencia(error(413, 'EVIDENCIA_DEMASIADO_GRANDE', { maximoBytes: 10 * MB, nombre: 'video.pdf' }))).toBe('El archivo «video.pdf» supera los 10 MB permitidos por archivo.');
    expect(mensajeErrorEvidencia(error(413, 'EVIDENCIAS_TOTAL_EXCEDIDO', { maximoBytes: 25 * MB }))).toContain('25 MB');
    expect(mensajeErrorEvidencia(error(415, 'EVIDENCIA_TIPO_NO_PERMITIDO', { nombre: 'foto.png' }))).toContain('«foto.png»');
    expect(mensajeErrorEvidencia(error(422, 'EVIDENCIAS_MAXIMO', { maximo: 5 }))).toBe('Una atención admite hasta 5 archivos.');
  });

  it('un 413 o 415 sin código (corte del servidor web) también se explica', () => {
    expect(mensajeErrorEvidencia(error(413, null))).toContain('10 MB por archivo');
    expect(mensajeErrorEvidencia(error(415, null))).toContain('PDF, JPG o PNG');
  });

  it('cualquier otro error conserva el mensaje del campo o el general', () => {
    expect(mensajeErrorEvidencia(error(400, 'VALIDACION', {}, { evidencias: 'Seleccione al menos un archivo.' }))).toBe('Seleccione al menos un archivo.');
    expect(mensajeErrorEvidencia(error(422, 'ATENCION_NO_EDITABLE'))).toBe('mensaje genérico');
  });
});
