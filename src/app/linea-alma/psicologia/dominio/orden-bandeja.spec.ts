import { ClaveOrdenBandeja, compararBandeja } from './orden-bandeja';

describe('orden de la bandeja de Psicología', () => {
  const AHORA = 1_000_000;
  const ordenar = (claves: ClaveOrdenBandeja[]) => [...claves].sort((a, b) => compararBandeja(a, b, AHORA));

  it('pone primero lo que está en plazo, del más próximo a vencer al menos próximo', () => {
    const lejos = { cerrado: false, limiteMs: AHORA + 500 };
    const cerca = { cerrado: false, limiteMs: AHORA + 10 };
    expect(ordenar([lejos, cerca])).toEqual([cerca, lejos]);
  });

  it('deja los vencidos después de los que están en plazo, del que venció hace menos al que venció hace más', () => {
    const enPlazo = { cerrado: false, limiteMs: AHORA + 900 };
    const vencidoHacePoco = { cerrado: false, limiteMs: AHORA - 10 };
    const vencidoHaceMucho = { cerrado: false, limiteMs: AHORA - 800 };
    expect(ordenar([vencidoHaceMucho, vencidoHacePoco, enPlazo])).toEqual([enPlazo, vencidoHacePoco, vencidoHaceMucho]);
  });

  it('un plazo que vence justo ahora cuenta como vencido', () => {
    const justo = { cerrado: false, limiteMs: AHORA };
    const enPlazo = { cerrado: false, limiteMs: AHORA + 1 };
    expect(ordenar([justo, enPlazo])).toEqual([enPlazo, justo]);
  });

  it('deja los cerrados al final', () => {
    const cerrado = { cerrado: true, limiteMs: AHORA + 1 };
    const vencido = { cerrado: false, limiteMs: AHORA - 5 };
    const enPlazo = { cerrado: false, limiteMs: AHORA + 50 };
    expect(ordenar([cerrado, vencido, enPlazo])).toEqual([enPlazo, vencido, cerrado]);
  });
});
