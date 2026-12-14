import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { BLOQUES_ALMA } from '../../shared/bloques/bloques-alma';
import { almaContratoInterceptor } from '../../shared/http/alma-contrato.interceptor';
import { ErrorAlma } from '../../shared/http/alma-error';
import { DerivacionInternaCrearDto, RutaExternaCrearDto } from '../../shared/types/alma-dto';
import { DerivacionesAlmaService } from './derivaciones-alma.service';

/**
 * Fase 3: remisiones tal como salen a la red, ya pasadas por la capa de contrato, con
 * `remisionEspecialistas`, `contactoEfectivo` y `controlesVioleta` encendidas (entorno de desarrollo).
 */
describe('DerivacionesAlmaService: contrato HTTP de la fase 3 (banderas encendidas)', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: DerivacionesAlmaService;

  function peticion(metodo: string, ruta: string): TestRequest {
    const req = http.expectOne((r) => r.url === `${BASE}${ruta}`);
    expect(req.request.method).toBe(metodo);
    return req;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([almaContratoInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(DerivacionesAlmaService);
  });

  afterEach(() => http.verify());

  it('el entorno de pruebas tiene encendidas las banderas que este spec da por supuestas', () => {
    for (const bandera of ['remisionEspecialistas', 'contactoEfectivo', 'controlesVioleta'] as const) {
      expect(BLOQUES_ALMA[bandera]).withContext(bandera).toBeTrue();
    }
  });

  it('remisión interna de Psicología: viaja con `perfilOrigen` y `numeroControl`', () => {
    const cuerpo = {
      tipoContexto: 'CASO',
      idContexto: 'CAS-2026-000001',
      destino: 'PSIQUIATRIA',
      motivo: 'Motivo de prueba.',
      consentimiento: { otorgado: true, medio: 'VERBAL', fechaRegistro: '2026-12-14T15:00:00.000Z' },
      perfilOrigen: 'PSICOLOGIA',
      numeroControl: 2
    } as unknown as DerivacionInternaCrearDto;
    servicio.crearInterna(cuerpo).subscribe();
    const req = peticion('POST', '/derivaciones/internas');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({}, { status: 201, statusText: 'Created' });
  });

  it('ruta externa «Otra»: viaja con `entidadOtra`, `perfilOrigen` y `numeroControl`', () => {
    const cuerpo = {
      tipoContexto: 'ATENCION_APH',
      idContexto: 'ALMA-2026-000005',
      entidad: 'OTRA',
      entidadOtra: 'Entidad ficticia',
      motivo: 'Motivo de prueba.',
      fechaActivacion: '2026-12-14',
      perfilOrigen: 'PSICOLOGIA',
      numeroControl: 1
    } as unknown as RutaExternaCrearDto;
    servicio.crearRutaExterna(cuerpo).subscribe();
    const req = peticion('POST', '/rutas-externas');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({}, { status: 201, statusText: 'Created' });
  });

  it('`409 REMISION_YA_ABIERTA` llega con su código, su mensaje y `detalles.idRemision`', () => {
    let recibido: ErrorAlma | undefined;
    servicio
      .crearInterna({ tipoContexto: 'CASO', idContexto: 'CAS-2026-000001', destino: 'EA', motivo: 'Motivo.', perfilOrigen: 'PSICOLOGIA', numeroControl: 2 } as unknown as DerivacionInternaCrearDto)
      .subscribe({ error: (e: ErrorAlma) => (recibido = e) });
    peticion('POST', '/derivaciones/internas').flush(
      { codigo: 'REMISION_YA_ABIERTA', mensaje: 'x', detalles: { idRemision: 'DER-0001', perfilOrigen: 'APH' } },
      { status: 409, statusText: 'Conflict' }
    );
    expect(recibido?.estado).toBe(409);
    expect(recibido?.codigo).toBe('REMISION_YA_ABIERTA');
    expect(recibido?.mensaje).toContain('Ya hay una remisión abierta a ese destino');
    expect(recibido?.detalles).toEqual({ idRemision: 'DER-0001', perfilOrigen: 'APH' });
  });

  it('`422 ATENCION_NO_INICIADA` al remitir desde Psicología antes del contacto efectivo', () => {
    let recibido: ErrorAlma | undefined;
    servicio
      .crearRutaExterna({ tipoContexto: 'ATENCION_APH', idContexto: 'ALMA-2026-000005', entidad: 'FISCALIA', motivo: 'Motivo.', fechaActivacion: '2026-12-14', perfilOrigen: 'PSICOLOGIA' } as unknown as RutaExternaCrearDto)
      .subscribe({ error: (e: ErrorAlma) => (recibido = e) });
    peticion('POST', '/rutas-externas').flush({ codigo: 'ATENCION_NO_INICIADA', mensaje: 'x', detalles: {} }, { status: 422, statusText: 'Unprocessable Entity' });
    expect(recibido?.codigo).toBe('ATENCION_NO_INICIADA');
    expect(recibido?.mensaje).toContain('Registre primero el contacto efectivo');
  });

  it('el listado por caso pide `tipoContexto=CASO`: el servidor incluye las remisiones de las atenciones vinculadas', () => {
    servicio.listarInternas({ tipo: 'CASO', id: 'CAS-2026-000001' }).subscribe();
    const req = peticion('GET', '/derivaciones/internas');
    expect(req.request.params.get('tipoContexto')).toBe('CASO');
    expect(req.request.params.get('idContexto')).toBe('CAS-2026-000001');
    req.flush([{ idDerivacion: 'DER-0001', idContexto: 'ALMA-2026-000005', autor: 'Profesional de prueba', perfilOrigen: 'APH', numeroControl: null }]);
  });
});
