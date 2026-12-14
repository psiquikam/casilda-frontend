import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { LIMITE_DIAGNOSTICOS } from './diagnosticos.service';
import { DiagnosticosService } from './diagnosticos.service';

/** G6: `GET /alma/diagnosticos` (bloque `evaluacion`, encendido en producción desde la fase 3). */
describe('DiagnosticosService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: DiagnosticosService;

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
    servicio = TestBed.inject(DiagnosticosService);
  });

  afterEach(() => http.verify());

  it('buscar: GET /diagnosticos con `q` sin espacios sobrantes y `limite`', () => {
    servicio.buscar('  estres ', 5).subscribe();
    const req = peticion('GET', '/diagnosticos');
    expect(consulta(req)).toEqual({ q: 'estres', limite: '5' });
    req.flush([]);
  });

  it('buscar: con menos de dos caracteres no hay petición', () => {
    let resultado: unknown;
    servicio.buscar(' z ').subscribe((r) => (resultado = r));
    expect(resultado).toEqual([]);
    http.expectNone(() => true);
  });

  it('porCodigo: busca por el código con el límite por defecto y devuelve la coincidencia exacta', () => {
    let nombre: string | undefined;
    servicio.porCodigo('Z733').subscribe((d) => (nombre = d?.nombre));
    const req = peticion('GET', '/diagnosticos');
    expect(consulta(req)).toEqual({ q: 'Z733', limite: String(LIMITE_DIAGNOSTICOS) });
    req.flush([
      { codigo: 'Z7330', nombre: 'Otro' },
      { codigo: 'Z733', nombre: 'Problemas relacionados con el estrés' }
    ]);
    expect(nombre).toBe('Problemas relacionados con el estrés');
  });
});
