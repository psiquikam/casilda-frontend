import { construirResolucion, pideEstadoAtencion, pideReapertura } from './recontactos';

/** F1-10: lo que el servidor exige en la resolución de un recontacto (`RecontactoPsicologiaService.resolver`). */
describe('resolución de recontactos', () => {
  const activo = { numeroCaso: 'CAS-2026-000001', estado: 'ACTIVO' as const };
  const cerrado = { numeroCaso: 'CAS-2026-000002', estado: 'CERRADO' as const };
  const base = { version: 3, nota: 'Nota de la decisión.', estadoAtencion: '' as const, reaperturaConfirmada: false };

  it('solo la contención puntual pide el estado de la atención', () => {
    expect(pideEstadoAtencion('CONTENCION_PUNTUAL')).toBeTrue();
    expect(pideEstadoAtencion('VINCULAR_A_CASO')).toBeFalse();
    expect(pideEstadoAtencion('CASO_NUEVO')).toBeFalse();
    expect(pideEstadoAtencion('')).toBeFalse();
  });

  it('solo vincular a un caso cerrado pide confirmar la reapertura', () => {
    expect(pideReapertura('VINCULAR_A_CASO', cerrado)).toBeTrue();
    expect(pideReapertura('VINCULAR_A_CASO', activo)).toBeFalse();
    expect(pideReapertura('CONTENCION_PUNTUAL', cerrado)).toBeFalse();
    expect(pideReapertura('CASO_NUEVO', cerrado)).toBeFalse();
    expect(pideReapertura('VINCULAR_A_CASO', null)).toBeFalse();
  });

  it('caso nuevo: sin caso, sin estado y sin reapertura, aunque el formulario los traiga', () => {
    const cuerpo = construirResolucion({ ...base, decision: 'CASO_NUEVO', caso: cerrado, estadoAtencion: 'CERRADO', reaperturaConfirmada: true });
    expect(cuerpo).toEqual({ version: 3, decision: 'CASO_NUEVO', numeroCaso: null, nota: 'Nota de la decisión.' });
  });

  it('vincular a un caso activo no envía `reabrirCaso` ni `estadoAtencion`', () => {
    const cuerpo = construirResolucion({ ...base, decision: 'VINCULAR_A_CASO', caso: activo, estadoAtencion: 'CERRADO', reaperturaConfirmada: true });
    expect(cuerpo).toEqual({ version: 3, decision: 'VINCULAR_A_CASO', numeroCaso: 'CAS-2026-000001', nota: 'Nota de la decisión.' });
  });

  it('vincular a un caso cerrado envía `reabrirCaso: true` solo con la confirmación', () => {
    expect(construirResolucion({ ...base, decision: 'VINCULAR_A_CASO', caso: cerrado })).toBeNull();
    expect(construirResolucion({ ...base, decision: 'VINCULAR_A_CASO', caso: cerrado, reaperturaConfirmada: true })).toEqual({
      version: 3,
      decision: 'VINCULAR_A_CASO',
      numeroCaso: 'CAS-2026-000002',
      nota: 'Nota de la decisión.',
      reabrirCaso: true
    });
  });

  it('la contención puntual envía el estado elegido y nunca reabre, tampoco sobre un caso cerrado', () => {
    expect(construirResolucion({ ...base, decision: 'CONTENCION_PUNTUAL', caso: activo })).toBeNull();
    expect(construirResolucion({ ...base, decision: 'CONTENCION_PUNTUAL', caso: activo, estadoAtencion: 'EN_SEGUIMIENTO' })).toEqual({
      version: 3,
      decision: 'CONTENCION_PUNTUAL',
      numeroCaso: 'CAS-2026-000001',
      nota: 'Nota de la decisión.',
      estadoAtencion: 'EN_SEGUIMIENTO'
    });
    const sobreCerrado = construirResolucion({ ...base, decision: 'CONTENCION_PUNTUAL', caso: cerrado, estadoAtencion: 'CERRADO', reaperturaConfirmada: true });
    expect(sobreCerrado).toEqual({ version: 3, decision: 'CONTENCION_PUNTUAL', numeroCaso: 'CAS-2026-000002', nota: 'Nota de la decisión.', estadoAtencion: 'CERRADO' });
  });

  it('vincular y contención sin caso elegido no arman cuerpo', () => {
    expect(construirResolucion({ ...base, decision: 'VINCULAR_A_CASO', caso: null })).toBeNull();
    expect(construirResolucion({ ...base, decision: 'CONTENCION_PUNTUAL', caso: null, estadoAtencion: 'CERRADO' })).toBeNull();
  });
});
