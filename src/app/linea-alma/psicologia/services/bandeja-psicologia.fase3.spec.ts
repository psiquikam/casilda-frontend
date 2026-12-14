import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { BLOQUES_ALMA } from '../../shared/bloques/bloques-alma';
import { almaContratoInterceptor } from '../../shared/http/alma-contrato.interceptor';
import { ErrorAlma } from '../../shared/http/alma-error';
import { BandejaPsicologiaItemDto } from '../../shared/types/alma-psicologia-dto';
import { COLUMNAS_ORDEN_BANDEJA, aParametroSort } from '../dominio/orden-columna-bandeja';
import { BandejaPsicologiaService } from './bandeja-psicologia.service';

/**
 * Fase 3: `GET /alma/bandeja/psicologia` con `ordenBandeja` y `seguimientosEnBandeja` encendidas
 * (entorno de desarrollo). Fija los valores exactos de `sort` y de `tipo` que el servidor debe admitir.
 */
describe('BandejaPsicologiaService: contrato HTTP de la fase 3 (banderas encendidas)', () => {
  const URL = `${environment.apiBaseUrl}/alma/bandeja/psicologia`;
  let http: HttpTestingController;
  let servicio: BandejaPsicologiaService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([almaContratoInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(BandejaPsicologiaService);
  });

  afterEach(() => http.verify());

  it('el entorno de pruebas tiene encendidas las banderas que este spec da por supuestas', () => {
    expect(BLOQUES_ALMA.ordenBandeja).toBeTrue();
    expect(BLOQUES_ALMA.seguimientosEnBandeja).toBeTrue();
  });

  it('`ordenBandeja`: las nueve columnas viajan como `sort=columna,direccion`', () => {
    expect([...COLUMNAS_ORDEN_BANDEJA]).toEqual(['codigo', 'tipo', 'persona', 'triaje', 'canal', 'derivada', 'plazo', 'estado', 'aCargo']);
    for (const columna of COLUMNAS_ORDEN_BANDEJA) {
      for (const direccion of ['asc', 'desc'] as const) {
        servicio.listar({ sort: aParametroSort({ columna, direccion }), page: 0, size: 10 }).subscribe();
        const req = http.expectOne((r) => r.url === URL);
        expect(req.request.method).toBe('GET');
        expect(req.request.params.get('sort')).toBe(`${columna},${direccion}`);
        req.flush({ items: [], page: 0, size: 10, total: 0 });
      }
    }
  });

  it('`ordenBandeja`: con el orden por defecto no viaja `sort`', () => {
    servicio.listar({ sort: aParametroSort(null), page: 0, size: 10 }).subscribe();
    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.has('sort')).toBeFalse();
    req.flush({ items: [], page: 0, size: 10, total: 0 });
  });

  it('`ordenBandeja`: un `sort` que el servidor no entiende vuelve como `400` con `detalles.sort`', () => {
    let recibido: ErrorAlma | undefined;
    servicio.listar({ sort: 'codigo,asc', page: 0, size: 10 }).subscribe({ error: (e: ErrorAlma) => (recibido = e) });
    http.expectOne((r) => r.url === URL).flush({ codigo: 'VALIDACION', mensaje: 'Revise los datos.', detalles: { sort: 'El orden pedido no es válido.' } }, { status: 400, statusText: 'Bad Request' });
    expect(recibido?.estado).toBe(400);
    expect(recibido?.camposInvalidos['sort']).toBe('El orden pedido no es válido.');
  });

  it('`seguimientosEnBandeja`: el filtro viaja como `tipo=NOVEDAD|SEGUIMIENTO` y la fila de control llega con `tipo` y `control`', () => {
    let filas: BandejaPsicologiaItemDto[] = [];
    servicio.listar({ tipo: 'SEGUIMIENTO', estado: 'PENDIENTE_PSICOLOGIA', page: 0, size: 10 }).subscribe((p) => (filas = p.items));
    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.get('tipo')).toBe('SEGUIMIENTO');
    expect(req.request.params.get('estado')).toBe('PENDIENTE_PSICOLOGIA');
    req.flush({
      items: [
        {
          idAtencion: 'CAS-2026-000001',
          version: 4,
          tipo: 'SEGUIMIENTO',
          control: { numeroCaso: 'CAS-2026-000001', numeroControl: 2, proximoControl: '2026-12-20T15:00:00Z' },
          persona: { tipoIdentificacion: 'CC', numeroIdentificacion: '1000000001', nombreCompleto: 'Persona De Prueba' },
          tomadaPor: 'Profesional de prueba',
          tomadaPorMi: false,
          sla: { horasLimite: 0, venceEn: '2026-12-20T15:00:00Z', ahoraServidor: '2026-12-14T15:00:00Z' }
        }
      ],
      page: 0,
      size: 10,
      total: 1
    });
    expect(filas[0].tipo).toBe('SEGUIMIENTO');
    expect(filas[0].control).toEqual({ numeroCaso: 'CAS-2026-000001', numeroControl: 2, proximoControl: '2026-12-20T15:00:00Z' });

    servicio.listar({ tipo: 'NOVEDAD', page: 0, size: 10 }).subscribe();
    const novedades = http.expectOne((r) => r.url === URL);
    expect(novedades.request.params.get('tipo')).toBe('NOVEDAD');
    novedades.flush({ items: [], page: 0, size: 10, total: 0 });
  });
});
