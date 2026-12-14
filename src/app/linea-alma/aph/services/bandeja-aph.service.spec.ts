import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { BandejaAphService } from './bandeja-aph.service';

/** G6: `/alma/bandeja/aph` (listado paginado y toma de una remisión). */
describe('BandejaAphService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: BandejaAphService;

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
    servicio = TestBed.inject(BandejaAphService);
  });

  afterEach(() => http.verify());

  it('listar: GET /bandeja/aph con vista, filtros y paginación', () => {
    servicio.listar({ vista: 'remisiones', origen: 'SPYB', page: 1, size: 20 }).subscribe();
    const req = peticion('GET', '/bandeja/aph');
    expect(consulta(req)).toEqual({ vista: 'remisiones', origen: 'SPYB', page: '1', size: '20' });
    req.flush({ content: [], totalElements: 0 });
  });

  it('listar: los filtros vacíos no viajan; la página 0 sí', () => {
    servicio.listar({ vista: 'mias', origen: '', estado: '', page: 0, size: 10 }).subscribe();
    const req = peticion('GET', '/bandeja/aph');
    expect(consulta(req)).toEqual({ vista: 'mias', page: '0', size: '10' });
    req.flush({ content: [], totalElements: 0 });
  });

  it('listar: el estado viaja en la vista «mias»', () => {
    servicio.listar({ vista: 'mias', estado: 'EN_GESTION_APH', page: 0, size: 10 }).subscribe();
    const req = peticion('GET', '/bandeja/aph');
    expect(consulta(req)).toEqual({ vista: 'mias', estado: 'EN_GESTION_APH', page: '0', size: '10' });
    req.flush({ content: [], totalElements: 0 });
  });

  it('tomar: POST /bandeja/aph/{id}/tomar con la versión leída', () => {
    let editable: boolean | undefined;
    servicio.tomar('ALMA-2026-000004', 7).subscribe((a) => (editable = a.editable));
    const req = peticion('POST', '/bandeja/aph/ALMA-2026-000004/tomar');
    expect(req.request.body).toEqual({ version: 7 });
    req.flush({ idAtencion: 'ALMA-2026-000004', estado: 'EN_GESTION_APH', version: 8 });
    expect(editable).toBeTrue();
  });
});
