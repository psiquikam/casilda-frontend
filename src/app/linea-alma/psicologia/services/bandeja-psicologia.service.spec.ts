import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { BandejaPsicologiaService } from './bandeja-psicologia.service';

/** G6: `GET /alma/bandeja/psicologia`. */
describe('BandejaPsicologiaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: BandejaPsicologiaService;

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
    servicio = TestBed.inject(BandejaPsicologiaService);
  });

  afterEach(() => http.verify());

  it('listar: GET /bandeja/psicologia con todos los filtros', () => {
    servicio
      .listar({ triaje: 'ALTO', semaforo: 'ROJO', estado: 'PENDIENTE_PSICOLOGIA', documento: ' 1000000005 ', tipo: 'NOVEDAD', sort: 'fechaDerivacion,desc', page: 2, size: 20 })
      .subscribe();
    const req = peticion('GET', '/bandeja/psicologia');
    expect(consulta(req)).toEqual({
      triaje: 'ALTO',
      semaforo: 'ROJO',
      estado: 'PENDIENTE_PSICOLOGIA',
      documento: '1000000005',
      tipo: 'NOVEDAD',
      sort: 'fechaDerivacion,desc',
      page: '2',
      size: '20'
    });
    req.flush({ content: [], totalElements: 0 });
  });

  it('listar: sin filtros solo viaja la paginación (sin `tipo` ni `sort`, que dependen de banderas)', () => {
    servicio.listar({ triaje: '', semaforo: '', estado: '', documento: '  ', page: 0, size: 10 }).subscribe();
    const req = peticion('GET', '/bandeja/psicologia');
    expect(consulta(req)).toEqual({ page: '0', size: '10' });
    req.flush({ content: [], totalElements: 0 });
  });
});
