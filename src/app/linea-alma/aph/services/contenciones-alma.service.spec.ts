import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { ContencionPostCierreCrearDto } from '../../shared/types/alma-dto';
import { ContencionesAlmaService } from './contenciones-alma.service';

/** G6: `POST /alma/contenciones-post-cierre`. */
describe('ContencionesAlmaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: ContencionesAlmaService;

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
    servicio = TestBed.inject(ContencionesAlmaService);
  });

  afterEach(() => http.verify());

  it('crear: POST /contenciones-post-cierre con `{idAtencion, numeroCaso, nota}`, sin `tipoContexto`', () => {
    const cuerpo: ContencionPostCierreCrearDto = { idAtencion: 'ALMA-2026-000009', numeroCaso: 'CAS-2026-000003', nota: 'Contención breve.' };
    servicio.crear(cuerpo).subscribe();
    const req = peticion('POST', '/contenciones-post-cierre');
    expect(req.request.body).toEqual(cuerpo);
    expect(consulta(req)).toEqual({});
    req.flush({}, { status: 201, statusText: 'Created' });
  });
});
