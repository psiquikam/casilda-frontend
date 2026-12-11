import { etiquetaOrigenRemision, internaAbiertaHacia, remisionesDeOrigen, rutaAbiertaHacia } from './remisiones-abiertas';

describe('remisiones abiertas (punto 9)', () => {
  it('una interna enviada bloquea otra al mismo destino; cerrada o rechazada no', () => {
    expect(internaAbiertaHacia([{ destino: 'EA', estado: 'ENVIADA' }], 'EA')).not.toBeNull();
    expect(internaAbiertaHacia([{ destino: 'EA', estado: 'CERRADA' }], 'EA')).toBeNull();
    expect(internaAbiertaHacia([{ destino: 'EA', estado: 'RECHAZADA' }], 'EA')).toBeNull();
    expect(internaAbiertaHacia([{ destino: 'EA', estado: 'ENVIADA' }], 'SPYB')).toBeNull();
  });

  it('«No acepta» y «No aplica» son constancias: nunca entran en conflicto', () => {
    expect(internaAbiertaHacia([{ destino: 'NO_APLICA', estado: 'ENVIADA' }], 'NO_APLICA')).toBeNull();
    expect(rutaAbiertaHacia([{ entidad: 'NO_ACEPTA_NO_DECIDE', estado: 'ACTIVADA' }], 'NO_ACEPTA_NO_DECIDE')).toBeNull();
  });

  it('una ruta externa activada o en seguimiento bloquea otra a la misma entidad', () => {
    expect(rutaAbiertaHacia([{ entidad: 'FISCALIA', estado: 'ACTIVADA' }], 'FISCALIA')).not.toBeNull();
    expect(rutaAbiertaHacia([{ entidad: 'FISCALIA', estado: 'EN_SEGUIMIENTO' }], 'FISCALIA')).not.toBeNull();
    expect(rutaAbiertaHacia([{ entidad: 'FISCALIA', estado: 'CERRADA' }], 'FISCALIA')).toBeNull();
  });

  it('con «Otra» solo choca la misma entidad escrita', () => {
    const rutas = [{ entidad: 'OTRA', estado: 'ACTIVADA' as const, entidadOtra: 'Casa de Justicia' }];
    expect(rutaAbiertaHacia(rutas, 'OTRA', ' casa de justicia ')).not.toBeNull();
    expect(rutaAbiertaHacia(rutas, 'OTRA', 'Personería')).toBeNull();
  });

  it('describe el origen de la remisión', () => {
    expect(etiquetaOrigenRemision({ perfilOrigen: 'APH' })).toBe('Abierta por APH');
    expect(etiquetaOrigenRemision({ perfilOrigen: 'PSICOLOGIA', numeroControl: 1 })).toBe('Psicología · primer contacto');
    expect(etiquetaOrigenRemision({ perfilOrigen: 'PSICOLOGIA', numeroControl: 3 })).toBe('Psicología · control 3');
    expect(etiquetaOrigenRemision({ perfilOrigen: 'PSICOLOGIA' })).toBe('Abierta por Psicología');
    expect(etiquetaOrigenRemision({})).toBeNull();
  });

  it('antes del contacto efectivo solo se consultan las remisiones de APH; una sin origen cuenta como de APH', () => {
    const remisiones = [{ id: 'a', perfilOrigen: 'APH' as const }, { id: 'b', perfilOrigen: 'PSICOLOGIA' as const, numeroControl: 1 }, { id: 'c' }, { id: 'd', perfilOrigen: null }];
    expect(remisionesDeOrigen(remisiones, 'APH').map((r) => r.id)).toEqual(['a', 'c', 'd']);
    expect(remisionesDeOrigen(remisiones, 'PSICOLOGIA').map((r) => r.id)).toEqual(['b']);
    expect(remisionesDeOrigen(remisiones, null).length).toBe(4);
  });
});
