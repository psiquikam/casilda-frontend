import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { ConsultaPersonaVista } from './personas-alma.service';
import { PersonasAlmaService } from './personas-alma.service';

/** G6: `GET /alma/personas/consulta` (F2). La respuesta nunca trae información clínica. */
describe('PersonasAlmaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: PersonasAlmaService;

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
    servicio = TestBed.inject(PersonasAlmaService);
  });

  afterEach(() => http.verify());

  it('consultar: GET /personas/consulta con tipo y número de documento', () => {
    let vista: ConsultaPersonaVista | undefined;
    servicio.consultar('CC', '1000000002').subscribe((v) => (vista = v));
    const req = peticion('GET', '/personas/consulta');
    expect(consulta(req)).toEqual({ tipoIdentificacion: 'CC', numeroIdentificacion: '1000000002' });
    req.flush({
      existe: true,
      persona: { nombres: 'Persona', apellidos: 'De Prueba Dos' },
      seguimientoActivo: { activo: true, proximoSeguimiento: '2026-12-20T15:00:00Z', profesional: 'Profesional de prueba' },
      tieneCasoCerrado: false,
      ultimoCasoCerrado: null
    });
    expect(vista?.existe).toBeTrue();
    expect(vista?.nombreCompleto).toBe('Persona De Prueba Dos');
    expect(vista?.seguimientoActivo).toEqual({ proximoSeguimiento: '2026-12-20T15:00:00Z', profesional: 'Profesional de prueba' });
    expect(vista?.casoCerrado).toBeNull();
  });

  it('persona sin registros: sin seguimiento ni caso cerrado', () => {
    let vista: ConsultaPersonaVista | undefined;
    servicio.consultar('TI', '99').subscribe((v) => (vista = v));
    const req = peticion('GET', '/personas/consulta');
    expect(consulta(req)).toEqual({ tipoIdentificacion: 'TI', numeroIdentificacion: '99' });
    req.flush({ existe: false, persona: null, seguimientoActivo: null, tieneCasoCerrado: false, ultimoCasoCerrado: null });
    expect(vista).toEqual({ existe: false, nombres: null, apellidos: null, nombreCompleto: null, seguimientoActivo: null, casoCerrado: null });
  });
});
