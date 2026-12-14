import { environment as desarrollo } from '../../../environments/environment';
import { environment as produccion } from '../../../environments/environment.prod';
import { resumenSimulacionSpyb, spybConDatosSimulados } from './spyb-aviso-demo.component';

describe('Aviso de demostración de SPyB', () => {
  it('no se muestra en producción', () => {
    expect(spybConDatosSimulados(produccion.seguridadPyB.mocks)).toBeFalse();
  });

  it('se muestra cuando hay servicios simulados', () => {
    expect(spybConDatosSimulados(desarrollo.seguridadPyB.mocks)).toBeTrue();
  });

  it('con una mezcla nombra solo lo simulado; con todo simulado lo dice completo', () => {
    const mezcla = resumenSimulacionSpyb({ registros: false, ordenes: true, camaras: true });
    expect(mezcla.todas).toBeFalse();
    expect(mezcla.simuladas).toEqual(['órdenes de acompañamiento', 'solicitudes de cámaras']);
    expect(resumenSimulacionSpyb({ registros: true, ordenes: true }).todas).toBeTrue();
  });
});
