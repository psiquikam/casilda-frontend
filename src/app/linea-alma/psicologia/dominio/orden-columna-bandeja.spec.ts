import { BandejaPsicologiaItemDto } from '../../shared/types/alma-psicologia-dto';
import { aParametroSort, ariaSortDe, compararPorColumna, leerParametroSort, siguienteOrden } from './orden-columna-bandeja';

/** Filas ficticias de la bandeja. */
function fila(extra: Partial<BandejaPsicologiaItemDto> & { idAtencion: string }): BandejaPsicologiaItemDto {
  return {
    version: 1,
    persona: { tipoIdentificacion: 'CC', numeroIdentificacion: '1', nombreCompleto: 'Persona Ficticia' },
    triaje: 'MEDIO',
    canalIngreso: 'TELEFONICO',
    estado: 'PENDIENTE_PSICOLOGIA',
    fechaDerivacion: '2026-12-01T10:00:00Z',
    tomadaPor: null,
    tomadaPorMi: false,
    recontacto: false,
    intentosRealizados: 0,
    sla: { horasLimite: 24, venceEn: '2026-12-02T10:00:00Z', ahoraServidor: '2026-12-01T12:00:00Z' },
    ...extra
  } as BandejaPsicologiaItemDto;
}

describe('orden por columna de la bandeja de Psicología', () => {
  const codigos = (filas: BandejaPsicologiaItemDto[]): string[] => filas.map((f) => f.idAtencion);

  it('un clic ordena ascendente, el segundo descendente y el tercero vuelve al orden por defecto', () => {
    const uno = siguienteOrden(null, 'persona');
    expect(uno).toEqual({ columna: 'persona', direccion: 'asc' });
    const dos = siguienteOrden(uno, 'persona');
    expect(dos).toEqual({ columna: 'persona', direccion: 'desc' });
    expect(siguienteOrden(dos, 'persona')).toBeNull();
    expect(siguienteOrden(dos, 'triaje')).toEqual({ columna: 'triaje', direccion: 'asc' });
  });

  it('el parámetro `sort` va y vuelve, y un valor desconocido se reconoce como inválido', () => {
    expect(aParametroSort(null)).toBeUndefined();
    expect(aParametroSort({ columna: 'aCargo', direccion: 'desc' })).toBe('aCargo,desc');
    expect(leerParametroSort('aCargo,desc')).toEqual({ columna: 'aCargo', direccion: 'desc' });
    expect(leerParametroSort('plazo')).toEqual({ columna: 'plazo', direccion: 'asc' });
    expect(leerParametroSort('')).toBeNull();
    expect(leerParametroSort('inventada,asc')).toBe('invalido');
    expect(leerParametroSort('plazo,arriba')).toBe('invalido');
    expect(leerParametroSort('plazo,asc,extra')).toBe('invalido');
  });

  it('`aria-sort` solo marca la columna ordenada', () => {
    expect(ariaSortDe(null, 'codigo')).toBe('none');
    expect(ariaSortDe({ columna: 'codigo', direccion: 'asc' }, 'codigo')).toBe('ascending');
    expect(ariaSortDe({ columna: 'codigo', direccion: 'desc' }, 'codigo')).toBe('descending');
    expect(ariaSortDe({ columna: 'codigo', direccion: 'desc' }, 'persona')).toBe('none');
  });

  it('ordena por persona sin distinguir tildes ni mayúsculas, y el descendente invierte', () => {
    const filas = [
      fila({ idAtencion: 'A', persona: { tipoIdentificacion: 'CC', numeroIdentificacion: '1', nombreCompleto: 'Zoe Ficticia' } }),
      fila({ idAtencion: 'B', persona: { tipoIdentificacion: 'CC', numeroIdentificacion: '2', nombreCompleto: 'álvaro Ficticio' } }),
      fila({ idAtencion: 'C', persona: { tipoIdentificacion: 'CC', numeroIdentificacion: '3', nombreCompleto: 'Beatriz Ficticia' } })
    ];
    expect(codigos([...filas].sort((a, b) => compararPorColumna(a, b, { columna: 'persona', direccion: 'asc' })))).toEqual(['B', 'C', 'A']);
    expect(codigos([...filas].sort((a, b) => compararPorColumna(a, b, { columna: 'persona', direccion: 'desc' })))).toEqual(['A', 'C', 'B']);
  });

  it('el triaje se ordena por gravedad y no por orden alfabético', () => {
    const filas = [fila({ idAtencion: 'A', triaje: 'MEDIO' }), fila({ idAtencion: 'B', triaje: 'ALTO' }), fila({ idAtencion: 'C', triaje: 'BAJO' })];
    expect(codigos([...filas].sort((a, b) => compararPorColumna(a, b, { columna: 'triaje', direccion: 'desc' })))).toEqual(['B', 'A', 'C']);
  });

  it('plazo y fecha de derivación se ordenan por fecha', () => {
    const filas = [
      fila({ idAtencion: 'A', fechaDerivacion: '2026-12-03T10:00:00Z', sla: { horasLimite: 24, venceEn: '2026-12-04T10:00:00Z', ahoraServidor: '2026-12-01T12:00:00Z' } }),
      fila({ idAtencion: 'B', fechaDerivacion: '2026-12-01T10:00:00Z', sla: { horasLimite: 24, venceEn: '2026-12-09T10:00:00Z', ahoraServidor: '2026-12-01T12:00:00Z' } })
    ];
    expect(codigos([...filas].sort((a, b) => compararPorColumna(a, b, { columna: 'derivada', direccion: 'asc' })))).toEqual(['B', 'A']);
    expect(codigos([...filas].sort((a, b) => compararPorColumna(a, b, { columna: 'plazo', direccion: 'asc' })))).toEqual(['A', 'B']);
  });

  it('un control se ordena por el número de su caso y va después de las novedades en la columna Tipo', () => {
    const control = fila({ idAtencion: 'ALMA-2026-000009', tipo: 'SEGUIMIENTO', control: { numeroCaso: 'CAS-2026-000001', numeroControl: 2, proximoControl: '2026-12-05T10:00:00Z' } });
    const novedad = fila({ idAtencion: 'ALMA-2026-000002', tipo: 'NOVEDAD' });
    expect([control, novedad].sort((a, b) => compararPorColumna(a, b, { columna: 'tipo', direccion: 'asc' }))).toEqual([novedad, control]);
    expect([control, novedad].sort((a, b) => compararPorColumna(a, b, { columna: 'codigo', direccion: 'desc' }))).toEqual([control, novedad]);
  });

  it('los empates se resuelven por código, en cualquier dirección', () => {
    const filas = [fila({ idAtencion: 'ALMA-2026-000010' }), fila({ idAtencion: 'ALMA-2026-000002' })];
    expect(codigos([...filas].sort((a, b) => compararPorColumna(a, b, { columna: 'estado', direccion: 'desc' })))).toEqual(['ALMA-2026-000002', 'ALMA-2026-000010']);
    expect(codigos([...filas].sort((a, b) => compararPorColumna(a, b, { columna: 'aCargo', direccion: 'asc' })))).toEqual(['ALMA-2026-000002', 'ALMA-2026-000010']);
  });
});
