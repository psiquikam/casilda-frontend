import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { SpybApiClient } from './spyb-api.client';
import { SpybSolicitudesAcompanamientoStore } from './spyb-solicitudes-acompanamiento.store';

describe('SpybSolicitudesAcompanamientoStore con el servidor real', () => {
  const simuladoOriginal = environment.seguridadPyB.mocks.solicitudes;
  let store: SpybSolicitudesAcompanamientoStore;
  let http: HttpTestingController;

  beforeEach(() => {
    environment.seguridadPyB.mocks.solicitudes = false;
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(SpybSolicitudesAcompanamientoStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    environment.seguridadPyB.mocks.solicitudes = simuladoOriginal;
    http.verify();
  });

  const url = `${SpybApiClient.PREFIJO}/solicitudes-acompanamiento`;
  const solicitud = {
    id: 7, codigo: 'SOL-7', tipo: 'Directa', medio: 'Virtual', solicitante: 'Ana Prueba', documento: '1',
    fechaRegistro: '2026-12-10T10:00:00', actor: 'CENTRAL', asignacion: null
  };

  it('arranca vacía: no siembra datos de demostración', () => {
    expect(store.lista()).toEqual([]);
  });

  it('carga la lista del servidor y cuenta las sin asignar', () => {
    store.cargar().subscribe();
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.method).toBe('GET');
    req.flush({ items: [solicitud], total: 1, page: 0, size: 100 });
    expect(store.lista().length).toBe(1);
    expect(store.sinAsignar()).toBe(1);
  });

  it('asigna con PATCH y reemplaza la fila con la respuesta del servidor', () => {
    store.cargar().subscribe();
    http.expectOne((r) => r.url === url).flush({ items: [solicitud], total: 1, page: 0, size: 100 });

    const datos = { nombreCompleto: 'Vigilante Uno', cargo: 'Supervisor', correo: 'v@ejemplo.invalid', celular: '3000000000' };
    store.asignar(7, datos).subscribe();
    const patch = http.expectOne(`${url}/7/asignacion`);
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual(datos);
    patch.flush({ ...solicitud, asignacion: { ...datos, asignadoPor: 'CENTRAL', fecha: '2026-12-10T11:00:00' } });

    expect(store.lista()[0].asignacion?.nombreCompleto).toBe('Vigilante Uno');
    expect(store.sinAsignar()).toBe(0);
  });
});
