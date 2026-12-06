import { construirContrapartes, contrapartesPedidas, crearGrupoContrapartes } from './contrapartes';

describe('contrapartes del reporte de vigilancia', () => {
  it('pide los datos de la otra parte según el rol de la persona atendida', () => {
    expect(contrapartesPedidas('VICTIMA')).toEqual(['presuntoAgresor']);
    expect(contrapartesPedidas('PRESUNTO_AGRESOR')).toEqual(['victima']);
    expect(contrapartesPedidas('OTRO_INTERVINIENTE')).toEqual(['victima', 'presuntoAgresor']);
    expect(contrapartesPedidas(null)).toEqual([]);
  });

  it('no envía nada si no se contestó, ni datos si no fue posible capturarlos', () => {
    const grupo = crearGrupoContrapartes();
    expect(construirContrapartes(grupo.getRawValue(), 'VICTIMA')).toBeUndefined();

    grupo.get('presuntoAgresor')?.patchValue({ encontrada: 'SI', capturados: 'NO', primerNombre: 'Oculto' });
    const sinDatos = construirContrapartes(grupo.getRawValue(), 'VICTIMA');
    expect(sinDatos?.presuntoAgresor).toEqual({ encontradaEnLugar: true, datosCapturados: false });
  });

  it('envía solo los datos que se pudieron capturar y solo del bloque que el rol pide', () => {
    const grupo = crearGrupoContrapartes();
    grupo.get('presuntoAgresor')?.patchValue({ encontrada: 'SI', capturados: 'SI', primerNombre: 'Juan', telefono: '3001234567' });
    grupo.get('victima')?.patchValue({ encontrada: 'SI', capturados: 'SI', primerNombre: 'No debe viajar' });
    const valor = construirContrapartes(grupo.getRawValue(), 'VICTIMA');
    expect(valor?.victima).toBeUndefined();
    expect(valor?.presuntoAgresor?.persona?.nombreCompleto).toBe('Juan');
    expect(valor?.presuntoAgresor?.persona?.telefono).toBe('3001234567');
    expect(valor?.presuntoAgresor?.persona?.segundoApellido).toBeUndefined();
  });
});
