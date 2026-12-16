import { MOTIVO_REMISION_RUTA_MAXIMO, validarRemisionRuta } from './remision-ruta';

describe('UAD · reglas de la remisión a la Ruta', () => {
  it('acepta un actor de la lista y un motivo de 10 a 2000 caracteres', () => {
    expect(validarRemisionRuta({ actorDestino: 'LINEA_ALMA', motivo: 'Motivo suficiente', version: 1 })).toEqual({});
  });

  it('exige el actor destino', () => {
    expect(validarRemisionRuta({ motivo: 'Motivo suficiente' })['actorDestino']).toBeTruthy();
  });

  it('cuenta el motivo sin espacios al inicio y al final, como el servidor', () => {
    expect(validarRemisionRuta({ actorDestino: 'SEGURIDAD', motivo: '   corto     ' })['motivo']).toContain('mínimo 10');
    expect(validarRemisionRuta({ actorDestino: 'SEGURIDAD', motivo: 'x'.repeat(MOTIVO_REMISION_RUTA_MAXIMO + 1) })['motivo']).toContain('Máximo');
    expect(validarRemisionRuta({ actorDestino: 'SEGURIDAD', motivo: `  ${'x'.repeat(MOTIVO_REMISION_RUTA_MAXIMO)}  ` })).toEqual({});
  });
});
