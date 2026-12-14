import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { AtencionAphDto, AtencionAphGuardarDto, CierreAtencionRequestDto, TriajeRequestDto } from '../../shared/types/alma-dto';
import { AtencionesAphService } from './atenciones-aph.service';

/** G6: método, ruta, consulta y cuerpo de cada operación de `/alma/atenciones-aph`. */
describe('AtencionesAphService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: AtencionesAphService;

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
    servicio = TestBed.inject(AtencionesAphService);
  });

  afterEach(() => http.verify());

  const ID = 'ALMA-2026-000001';
  const respuesta = (estado: string) => ({ idAtencion: ID, estado, version: 2 }) as unknown as AtencionAphDto;

  it('crear: POST /atenciones-aph con el cuerpo tal cual', () => {
    const cuerpo = { canalIngreso: 'LLAMADA', motivoConsulta: 'Motivo' } as unknown as AtencionAphGuardarDto;
    let editable: boolean | undefined;
    servicio.crear(cuerpo).subscribe((a) => (editable = a.editable));
    const req = peticion('POST', '/atenciones-aph');
    expect(req.request.body).toEqual(cuerpo);
    req.flush(respuesta('BORRADOR'), { status: 201, statusText: 'Created' });
    expect(editable).toBeTrue();
  });

  it('obtener: GET /atenciones-aph/{id} sin consulta', () => {
    let editable: boolean | undefined;
    servicio.obtener(ID).subscribe((a) => (editable = a.editable));
    const req = peticion('GET', `/atenciones-aph/${ID}`);
    expect(consulta(req)).toEqual({});
    req.flush(respuesta('CERRADO'));
    expect(editable).toBeFalse();
  });

  it('actualizar: PATCH /atenciones-aph/{id} con la versión', () => {
    const cuerpo = { version: 2, motivoConsulta: 'Otro motivo' } as unknown as AtencionAphGuardarDto & { version: number };
    servicio.actualizar(ID, cuerpo).subscribe();
    const req = peticion('PATCH', `/atenciones-aph/${ID}`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush(respuesta('BORRADOR'));
  });

  it('registrarTriaje: PUT /atenciones-aph/{id}/triaje', () => {
    const cuerpo = { version: 2, triaje: 'ALTO' } as unknown as TriajeRequestDto;
    servicio.registrarTriaje(ID, cuerpo).subscribe();
    const req = peticion('PUT', `/atenciones-aph/${ID}/triaje`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush(respuesta('EN_GESTION_APH'));
  });

  it('derivarAPsicologia: POST .../derivaciones/psicologia solo con la versión (APH no envía consentimiento)', () => {
    servicio.derivarAPsicologia(ID, 4).subscribe();
    const req = peticion('POST', `/atenciones-aph/${ID}/derivaciones/psicologia`);
    expect(req.request.body).toEqual({ version: 4 });
    req.flush({});
  });

  it('adjuntarEvidencias: POST .../evidencias en multipart, una parte `evidencias` por archivo', () => {
    const archivos = [new File(['a'], 'uno.pdf', { type: 'application/pdf' }), new File(['b'], 'dos.png', { type: 'image/png' })];
    servicio.adjuntarEvidencias(ID, archivos).subscribe();
    const req = peticion('POST', `/atenciones-aph/${ID}/evidencias`);
    const cuerpo = req.request.body as FormData;
    expect(cuerpo instanceof FormData).toBeTrue();
    expect((cuerpo.getAll('evidencias') as File[]).map((f) => f.name)).toEqual(['uno.pdf', 'dos.png']);
    req.flush(respuesta('BORRADOR'), { status: 201, statusText: 'Created' });
  });

  it('quitarEvidencia: DELETE .../evidencias/{idEvidencia} sin cuerpo', () => {
    servicio.quitarEvidencia(ID, 'EVI-0001').subscribe();
    const req = peticion('DELETE', `/atenciones-aph/${ID}/evidencias/EVI-0001`);
    expect(req.request.body).toBeNull();
    req.flush(respuesta('BORRADOR'));
  });

  it('cerrar: POST /atenciones-aph/{id}/cierre', () => {
    const cuerpo = { version: 5, motivo: 'ATENCION_FINALIZADA', observacion: null } as unknown as CierreAtencionRequestDto;
    servicio.cerrar(ID, cuerpo).subscribe();
    const req = peticion('POST', `/atenciones-aph/${ID}/cierre`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush(respuesta('CERRADO'));
  });
});
