import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import {
  DerivacionInternaCerrarDto,
  DerivacionInternaCrearDto,
  RutaExternaActualizarDto,
  RutaExternaCrearDto,
  SeguimientoRemisionCrearDto
} from '../../shared/types/alma-dto';
import { DerivacionesAlmaService } from './derivaciones-alma.service';

/** G6: remisiones internas (`/alma/derivaciones/internas`) y rutas externas (`/alma/rutas-externas`). */
describe('DerivacionesAlmaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: DerivacionesAlmaService;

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
    servicio = TestBed.inject(DerivacionesAlmaService);
  });

  afterEach(() => http.verify());

  const contexto = { tipo: 'ATENCION_APH' as const, id: 'ALMA-2026-000001' };
  const comoConsulta = { tipoContexto: 'ATENCION_APH', idContexto: 'ALMA-2026-000001' };

  it('crearInterna: POST /derivaciones/internas', () => {
    const cuerpo = { tipoContexto: 'ATENCION_APH', idContexto: contexto.id, destino: 'SPYB', motivo: 'Motivo' } as unknown as DerivacionInternaCrearDto;
    servicio.crearInterna(cuerpo).subscribe();
    const req = peticion('POST', '/derivaciones/internas');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({}, { status: 201, statusText: 'Created' });
  });

  it('listarInternas: GET /derivaciones/internas con el contexto', () => {
    servicio.listarInternas(contexto).subscribe();
    const req = peticion('GET', '/derivaciones/internas');
    expect(consulta(req)).toEqual(comoConsulta);
    req.flush([]);
  });

  it('cerrarInterna: PATCH /derivaciones/internas/{id}', () => {
    const cuerpo = { version: 1, estado: 'CERRADA', resultado: 'Atendida' } as unknown as DerivacionInternaCerrarDto;
    servicio.cerrarInterna('DER-0001', cuerpo).subscribe();
    const req = peticion('PATCH', '/derivaciones/internas/DER-0001');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({});
  });

  it('agregarSeguimientoInterna: POST /derivaciones/internas/{id}/seguimientos', () => {
    const cuerpo = { version: 1, fecha: '2026-12-01T15:00:00Z', observaciones: 'Novedad' } as unknown as SeguimientoRemisionCrearDto;
    servicio.agregarSeguimientoInterna('DER-0001', cuerpo).subscribe();
    const req = peticion('POST', '/derivaciones/internas/DER-0001/seguimientos');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({}, { status: 201, statusText: 'Created' });
  });

  it('crearRutaExterna: POST /rutas-externas', () => {
    const cuerpo = { tipoContexto: 'ATENCION_APH', idContexto: contexto.id, entidad: 'FISCALIA' } as unknown as RutaExternaCrearDto;
    servicio.crearRutaExterna(cuerpo).subscribe();
    const req = peticion('POST', '/rutas-externas');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({}, { status: 201, statusText: 'Created' });
  });

  it('listarRutasExternas: GET /rutas-externas con el contexto', () => {
    servicio.listarRutasExternas(contexto).subscribe();
    const req = peticion('GET', '/rutas-externas');
    expect(consulta(req)).toEqual(comoConsulta);
    req.flush([]);
  });

  it('actualizarRutaExterna: PATCH /rutas-externas/{id}', () => {
    const cuerpo = { version: 2, estado: 'CERRADA', resultado: 'Cerrada' } as unknown as RutaExternaActualizarDto;
    servicio.actualizarRutaExterna('RUT-0001', cuerpo).subscribe();
    const req = peticion('PATCH', '/rutas-externas/RUT-0001');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({});
  });

  it('agregarSeguimientoRuta: POST /rutas-externas/{id}/seguimientos', () => {
    const cuerpo = { version: 2, fecha: '2026-12-01T15:00:00Z', observaciones: 'Novedad' } as unknown as SeguimientoRemisionCrearDto;
    servicio.agregarSeguimientoRuta('RUT-0001', cuerpo).subscribe();
    const req = peticion('POST', '/rutas-externas/RUT-0001/seguimientos');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({}, { status: 201, statusText: 'Created' });
  });
});
