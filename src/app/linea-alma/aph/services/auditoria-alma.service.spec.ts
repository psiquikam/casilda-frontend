import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { AuditoriaAlmaService } from './auditoria-alma.service';

/** G6: `GET /alma/auditoria`. El servidor lo limita a `ADMIN` y `ALMA_COORDINACION` y por frecuencia (429). */
describe('AuditoriaAlmaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: AuditoriaAlmaService;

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
    servicio = TestBed.inject(AuditoriaAlmaService);
  });

  afterEach(() => http.verify());

  it('listar: GET /auditoria con el contexto en la consulta', () => {
    servicio.listar({ tipo: 'ATENCION_APH', id: 'ALMA-2026-000001' }).subscribe();
    const req = peticion('GET', '/auditoria');
    expect(consulta(req)).toEqual({ tipoContexto: 'ATENCION_APH', idContexto: 'ALMA-2026-000001' });
    req.flush([]);
  });

  it('un 429 llega a la pantalla como error de tipo «limite»', () => {
    let tipo = '';
    servicio.listar({ tipo: 'CASO', id: 'CAS-2026-000001' }).subscribe({ error: (e: { tipo: string }) => (tipo = e.tipo) });
    const req = peticion('GET', '/auditoria');
    expect(consulta(req)).toEqual({ tipoContexto: 'CASO', idContexto: 'CAS-2026-000001' });
    req.flush({ codigo: 'LIMITE_CONSULTAS', mensaje: 'x', detalles: {} }, { status: 429, statusText: 'Too Many Requests' });
    expect(tipo).toBe('limite');
  });
});
