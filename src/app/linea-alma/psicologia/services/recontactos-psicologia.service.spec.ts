import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { of, throwError } from 'rxjs';
import { AlmaApiClient } from '../../shared/http/alma-api.client';
import { ErrorAlma } from '../../shared/http/alma-error';
import { DetalleResolucionRecontactoDto, ResolucionRecontactoRequestDto } from '../../shared/types/alma-psicologia-dto';
import { RecontactosPsicologiaService } from './recontactos-psicologia.service';

/** La resolución de un recontacto se consulta una sola vez por novedad y por sesión. */
describe('RecontactosPsicologiaService', () => {
  const ID = 'ALMA-2026-000014';
  const RUTA = `/psicologia/recontactos/${ID}/resolucion`;
  const detalle: DetalleResolucionRecontactoDto = {
    idAtencion: ID,
    decision: 'CASO_NUEVO',
    numeroCaso: null,
    nota: 'Hechos distintos.',
    reabrioCaso: false,
    fecha: '2026-11-30T15:00:00Z',
    autor: 'Profesional de prueba'
  };
  const error = (estado: number, codigo: string | null): ErrorAlma => ({
    estado,
    tipo: estado === 404 ? 'no-encontrado' : 'servidor',
    codigo,
    mensaje: 'x',
    detalles: {},
    camposInvalidos: {}
  });
  let api: jasmine.SpyObj<AlmaApiClient>;
  let servicio: RecontactosPsicologiaService;

  beforeEach(() => {
    api = jasmine.createSpyObj<AlmaApiClient>('AlmaApiClient', ['get', 'post']);
    TestBed.configureTestingModule({ providers: [{ provide: AlmaApiClient, useValue: api }] });
    servicio = TestBed.inject(RecontactosPsicologiaService);
  });

  it('recuerda la resolución: dos lecturas de la misma novedad son una sola petición', () => {
    api.get.and.returnValue(of(detalle));
    const recibidas: (DetalleResolucionRecontactoDto | null)[] = [];
    servicio.resolucionDe(ID).subscribe((r) => recibidas.push(r));
    servicio.resolucionDe(ID).subscribe((r) => recibidas.push(r));
    expect(api.get).toHaveBeenCalledOnceWith(RUTA);
    expect(recibidas).toEqual([detalle, detalle]);
  });

  it('`404 RESOLUCION_NO_ENCONTRADA` es «no tiene»: entrega `null` y también lo recuerda', () => {
    api.get.and.returnValue(throwError(() => error(404, 'RESOLUCION_NO_ENCONTRADA')));
    const recibidas: unknown[] = [];
    servicio.resolucionDe(ID).subscribe((r) => recibidas.push(r));
    servicio.resolucionDe(ID).subscribe((r) => recibidas.push(r));
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(recibidas).toEqual([null, null]);
  });

  it('otro error se propaga y no se recuerda: la siguiente lectura vuelve a preguntar', () => {
    api.get.and.returnValue(throwError(() => error(500, null)));
    let fallo: ErrorAlma | null = null;
    servicio.resolucionDe(ID).subscribe({ next: () => fail('no debía entregar valor'), error: (e: ErrorAlma) => (fallo = e) });
    expect(fallo!.estado).toBe(500);
    api.get.and.returnValue(of(detalle));
    servicio.resolucionDe(ID).subscribe();
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it('resolver un recontacto descarta lo recordado de esa novedad', () => {
    api.get.and.returnValue(throwError(() => error(404, 'RESOLUCION_NO_ENCONTRADA')));
    servicio.resolucionDe(ID).subscribe();
    api.post.and.returnValue(of({ idAtencion: ID, version: 3, decision: 'CASO_NUEVO', numeroCaso: null, estadoAtencion: 'PENDIENTE_PSICOLOGIA', reabrioCaso: false }));
    servicio.resolver(ID, { version: 2, decision: 'CASO_NUEVO', nota: 'Hechos distintos.' }).subscribe();
    api.get.and.returnValue(of(detalle));
    let recibida: DetalleResolucionRecontactoDto | null = null;
    servicio.resolucionDe(ID).subscribe((r) => (recibida = r));
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(recibida!).toEqual(detalle);
  });
});

/** G6: método, ruta y cuerpo de `/alma/psicologia/recontactos`, con el cliente real. */
describe('RecontactosPsicologiaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  const ID = 'ALMA-2026-000014';
  let http: HttpTestingController;
  let servicio: RecontactosPsicologiaService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(RecontactosPsicologiaService);
  });

  afterEach(() => http.verify());

  it('listar: GET /psicologia/recontactos sin consulta', () => {
    servicio.listar().subscribe();
    const req = http.expectOne(`${BASE}/psicologia/recontactos`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys()).toEqual([]);
    req.flush([]);
  });

  it('resolver: POST .../resolucion; `estadoAtencion` y `reabrirCaso` viajan solo si el cuerpo los trae', () => {
    const contencion: ResolucionRecontactoRequestDto = { version: 4, decision: 'CONTENCION_PUNTUAL', numeroCaso: 'CAS-2026-000002', nota: 'Contención.', estadoAtencion: 'CERRADO' };
    servicio.resolver(ID, contencion).subscribe();
    const primera = http.expectOne(`${BASE}/psicologia/recontactos/${ID}/resolucion`);
    expect(primera.request.method).toBe('POST');
    expect(primera.request.body).toEqual(contencion);
    primera.flush({});

    const reapertura: ResolucionRecontactoRequestDto = { version: 4, decision: 'VINCULAR_A_CASO', numeroCaso: 'CAS-2026-000003', nota: 'Retoma.', reabrirCaso: true };
    servicio.resolver(ID, reapertura).subscribe();
    const segunda = http.expectOne(`${BASE}/psicologia/recontactos/${ID}/resolucion`);
    expect(segunda.request.body).toEqual(reapertura);
    segunda.flush({});

    const nuevo: ResolucionRecontactoRequestDto = { version: 4, decision: 'CASO_NUEVO', numeroCaso: null, nota: 'Hechos distintos.' };
    servicio.resolver(ID, nuevo).subscribe();
    const tercera = http.expectOne(`${BASE}/psicologia/recontactos/${ID}/resolucion`);
    expect(Object.keys(tercera.request.body as object).sort()).toEqual(['decision', 'nota', 'numeroCaso', 'version']);
    tercera.flush({});
  });

  it('resolucionDe: GET .../resolucion; el `404 RESOLUCION_NO_ENCONTRADA` real se lee como «no tiene»', () => {
    let resolucion: unknown = 'sin respuesta';
    servicio.resolucionDe(ID).subscribe((r) => (resolucion = r));
    const req = http.expectOne(`${BASE}/psicologia/recontactos/${ID}/resolucion`);
    expect(req.request.method).toBe('GET');
    req.flush({ codigo: 'RESOLUCION_NO_ENCONTRADA', mensaje: 'x', detalles: {} }, { status: 404, statusText: 'Not Found' });
    expect(resolucion).toBeNull();
  });
});
