import { environment as demo } from './environment.demo';
import { environment as produccion } from './environment.prod';

/** Barreras de los entornos desplegables: producción nunca simula; demo solo cambia lo declarado. */
describe('Entornos desplegables', () => {
  it('producción usa el backend real para UAD, Línea Alma y Seguridad y no tiene datos de demostración', () => {
    // Un adaptador por puerto (T8): ninguno simula en producción.
    expect(produccion.uad.adaptadores).toEqual({ bandejas: 'http', radicacion: 'http', misReportes: 'http' });
    expect(Object.values(produccion.lineaAlma.mocks).some(Boolean)).toBeFalse();
    expect(produccion.entradasSimuladas).toBeFalse();
    expect(produccion.datosDemostracion).toBeFalse();
    expect(produccion.features.assignmentsPrototype).toBeTrue();
    expect(Object.values(produccion.seguridadPyB.mocks).some(Boolean)).toBeFalse();
    // `extensiones` va encendida desde el 2026-12-14 (F1-13): el backend ya admite esos campos y servicios.
    expect(produccion.lineaAlma.extensiones).toBeTrue();
    // Fase 3 (2026-12-14): Backend confirmó las nueve banderas con pruebas en verde. Una bandera nueva obliga a
    // revisar esta lista: no se enciende en producción sin esa confirmación.
    expect(produccion.lineaAlma.bloques).toEqual({
      caracterizacionAmpliada: true,
      violencias: true,
      evaluacion: true,
      remisionEspecialistas: true,
      contactoEfectivo: true,
      reservaCaso: true,
      controlesVioleta: true,
      seguimientosEnBandeja: true,
      ordenBandeja: true
    });
    // T8: se conserva lo que ya se ve. Bandejas visibles; NDA y «Mis reportes disciplinarios» apagados hasta
    // probarlos en QA (un formulario público que falla no se publica).
    expect(produccion.features.uadBandejas).toBeTrue();
    expect(produccion.features.uadQuejaAnonima).toBeFalse();
    expect(produccion.features.uadMisReportes).toBeFalse();
  });

  it('demo hereda de producción y solo simula UAD, Línea Alma y Seguridad', () => {
    expect(demo.uad.adaptadores).toEqual({ bandejas: 'mock', radicacion: 'mock', misReportes: 'mock' });
    expect(Object.keys(demo.uad.adaptadores).sort()).toEqual(Object.keys(produccion.uad.adaptadores).sort());
    expect(demo.apiBaseUrl).toBe(produccion.apiBaseUrl);
    expect(demo.datosDemostracion).toBeFalse();
    expect(demo.features).toEqual({ ...produccion.features, uadQuejaAnonima: true, uadMisReportes: true });
  });

  it('demo enciende todos los grupos simulados de Seguridad a personas y bienes', () => {
    expect(Object.keys(demo.seguridadPyB.mocks).sort()).toEqual(Object.keys(produccion.seguridadPyB.mocks).sort());
    expect(Object.values(demo.seguridadPyB.mocks).every(Boolean)).toBeTrue();
  });

  it('demo enciende todos los grupos simulados de Línea Alma, también los que se agreguen', () => {
    expect(Object.keys(demo.lineaAlma.mocks).sort()).toEqual(Object.keys(produccion.lineaAlma.mocks).sort());
    expect(Object.values(demo.lineaAlma.mocks).every(Boolean)).toBeTrue();
    expect(demo.lineaAlma.extensiones).toBeTrue();
    expect(Object.keys(demo.lineaAlma.bloques).sort()).toEqual(Object.keys(produccion.lineaAlma.bloques).sort());
    expect(Object.values(demo.lineaAlma.bloques).every(Boolean)).toBeTrue();
  });
});
