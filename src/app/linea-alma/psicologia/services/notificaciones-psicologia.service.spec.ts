import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { fakeAsync, tick } from '@angular/core/testing';
import { INTERVALO_NOTIFICACIONES_MS } from './notificaciones-psicologia.service';
import { NotificacionesPsicologiaService } from './notificaciones-psicologia.service';

/** G6: `GET /alma/psicologia/notificaciones`, consultado cada 30 segundos mientras alguien escucha. */
describe('NotificacionesPsicologiaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: NotificacionesPsicologiaService;

  /** Única petición pendiente a esa ruta, con el método esperado. La consulta se compara aparte. */
  function peticion(metodo: string, ruta: string): TestRequest {
    const req = http.expectOne((r) => r.url === `${BASE}${ruta}`);
    expect(req.request.method).toBe(metodo);
    return req;
  }

  /** Parámetros de consulta tal como viajan. */
  function consulta(req: TestRequest): Record<string, string> {
    return Object.fromEntries(req.request.params.keys().map((clave) => [clave, req.request.params.get(clave) ?? '']));
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(NotificacionesPsicologiaService);
  });

  afterEach(() => http.verify());

  it('consulta al suscribirse, repite cada intervalo y al refrescar a mano; deja de consultar sin suscriptores', fakeAsync(() => {
    const suscripcion = servicio.cambios$.subscribe();
    tick(0);
    const primera = peticion('GET', '/psicologia/notificaciones');
    expect(consulta(primera)).toEqual({});
    primera.flush({ pendientes: 2, recontactos: 1 });
    expect(servicio.resumen() as unknown).toEqual({ pendientes: 2, recontactos: 1 });

    tick(INTERVALO_NOTIFICACIONES_MS);
    peticion('GET', '/psicologia/notificaciones').flush({ pendientes: 3, recontactos: 1 });
    expect(servicio.resumen() as unknown).toEqual({ pendientes: 3, recontactos: 1 });

    servicio.refrescar();
    peticion('GET', '/psicologia/notificaciones').flush({ pendientes: 0, recontactos: 0 });

    suscripcion.unsubscribe();
    tick(INTERVALO_NOTIFICACIONES_MS * 2);
    http.expectNone(() => true);
  }));

  it('un fallo del servidor no corta el sondeo ni borra el último resumen', fakeAsync(() => {
    const suscripcion = servicio.cambios$.subscribe();
    tick(0);
    peticion('GET', '/psicologia/notificaciones').flush({ pendientes: 2, recontactos: 0 });
    tick(INTERVALO_NOTIFICACIONES_MS);
    peticion('GET', '/psicologia/notificaciones').flush({ codigo: 'ERROR', mensaje: 'x', detalles: {} }, { status: 500, statusText: 'Error' });
    expect(servicio.resumen() as unknown).toEqual({ pendientes: 2, recontactos: 0 });
    tick(INTERVALO_NOTIFICACIONES_MS);
    peticion('GET', '/psicologia/notificaciones').flush({ pendientes: 1, recontactos: 0 });
    expect(servicio.resumen() as unknown).toEqual({ pendientes: 1, recontactos: 0 });
    suscripcion.unsubscribe();
  }));
});
