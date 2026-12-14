import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { ErrorAlma } from '../../shared/http/alma-error';
import { CasoDto, CierreCasoRequestDto, SeguimientoCrearDto } from '../../shared/types/alma-psicologia-dto';
import { CasoAlma } from './casos-alma.service';
import { CasosAlmaService } from './casos-alma.service';

/** G6: `/alma/casos/{numeroCaso}` (expediente, seguimientos, cierre y PDF) y `/alma/psicologia/agenda`. */
describe('CasosAlmaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: CasosAlmaService;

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
    servicio = TestBed.inject(CasosAlmaService);
  });

  afterEach(() => http.verify());

  const CASO = 'CAS-2026-000001';
  const dto = (estado: string, numeroSeguimientos = 0) =>
    ({ numeroCaso: CASO, estado, version: 3, numeroSeguimientos, persona: { nombres: 'Persona', apellidos: 'De Prueba' } }) as unknown as CasoDto;

  it('obtener: GET /casos/{numeroCaso}; un caso recién abierto (0 seguimientos) cuenta un control, el primer contacto', () => {
    let caso: CasoAlma | undefined;
    servicio.obtener(CASO).subscribe((c) => (caso = c));
    const req = peticion('GET', `/casos/${CASO}`);
    expect(consulta(req)).toEqual({});
    req.flush(dto('ACTIVO'));
    expect(caso?.activo).toBeTrue();
    expect(caso?.nombreCompleto).toBe('Persona De Prueba');
    expect(caso?.controles.realizados).toBe(1);
  });

  it('registrarSeguimiento: POST /casos/{numeroCaso}/seguimientos con los cinco campos del contrato', () => {
    const cuerpo = { version: 3, nota: 'Nota del control.', valoracionRiesgo: 'BAJO', deseaContinuar: true, proximoControl: '2026-12-20T15:00:00.000Z' } as unknown as SeguimientoCrearDto;
    servicio.registrarSeguimiento(CASO, cuerpo).subscribe();
    const req = peticion('POST', `/casos/${CASO}/seguimientos`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush(dto('ACTIVO', 1), { status: 201, statusText: 'Created' });
  });

  it('cerrar: POST /casos/{numeroCaso}/cierre', () => {
    const cuerpo = { version: 4, motivo: 'OBJETIVOS_CUMPLIDOS', observacion: null } as unknown as CierreCasoRequestDto;
    let caso: CasoAlma | undefined;
    servicio.cerrar(CASO, cuerpo).subscribe((c) => (caso = c));
    const req = peticion('POST', `/casos/${CASO}/cierre`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush(dto('CERRADO', 1));
    expect(caso?.activo).toBeFalse();
  });

  it('tomarControl: POST /casos/{numeroCaso}/control/tomar (solo con la bandera `seguimientosEnBandeja`)', () => {
    servicio.tomarControl(CASO, 3).subscribe();
    const req = peticion('POST', `/casos/${CASO}/control/tomar`);
    expect(req.request.body).toEqual({ version: 3 });
    req.flush(dto('ACTIVO'));
  });

  it('descargarPdf: GET /casos/{numeroCaso}/pdf como `blob`, sin consulta', () => {
    let recibido: Blob | undefined;
    servicio.descargarPdf(CASO).subscribe((b) => (recibido = b));
    const req = peticion('GET', `/casos/${CASO}/pdf`);
    expect(req.request.responseType).toBe('blob');
    expect(consulta(req)).toEqual({});
    const pdf = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    req.flush(pdf);
    expect(recibido).toBe(pdf);
  });

  it('descargarPdf: un `422 PDF_NO_DISPONIBLE` llega con su código aunque el cuerpo sea un Blob', (done) => {
    servicio.descargarPdf(CASO).subscribe({
      next: () => done.fail('no debía responder con éxito'),
      error: (e: ErrorAlma) => {
        expect(e.estado).toBe(422);
        expect(e.codigo).toBe('PDF_NO_DISPONIBLE');
        done();
      }
    });
    const cuerpo = new Blob([JSON.stringify({ codigo: 'PDF_NO_DISPONIBLE', mensaje: 'x', detalles: {} })], { type: 'application/json' });
    peticion('GET', `/casos/${CASO}/pdf`).flush(cuerpo, { status: 422, statusText: 'Unprocessable Entity' });
  });

  it('agenda: GET /psicologia/agenda con el rango en días y el alcance; por defecto `mios`', () => {
    servicio.agenda('2026-12-14', '2026-12-28').subscribe();
    const propia = peticion('GET', '/psicologia/agenda');
    expect(consulta(propia)).toEqual({ desde: '2026-12-14', hasta: '2026-12-28', alcance: 'mios' });
    propia.flush([]);

    servicio.agenda('2026-12-14', '2026-12-28', 'todos').subscribe();
    const equipo = peticion('GET', '/psicologia/agenda');
    expect(consulta(equipo)).toEqual({ desde: '2026-12-14', hasta: '2026-12-28', alcance: 'todos' });
    equipo.flush([]);
  });
});
