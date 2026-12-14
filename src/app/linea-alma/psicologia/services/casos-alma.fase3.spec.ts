import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { BLOQUES_ALMA } from '../../shared/bloques/bloques-alma';
import { almaContratoInterceptor } from '../../shared/http/alma-contrato.interceptor';
import { ErrorAlma } from '../../shared/http/alma-error';
import { SeguimientoCrearDto } from '../../shared/types/alma-psicologia-dto';
import { CasoAlma, CasosAlmaService } from './casos-alma.service';

/**
 * Fase 3: lo que sale a la red, ya pasado por la capa de contrato, con `controlesVioleta` y
 * `seguimientosEnBandeja` encendidas (el entorno de pruebas es el de desarrollo).
 */
describe('CasosAlmaService: contrato HTTP de la fase 3 (banderas encendidas)', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  const CASO = 'CAS-2026-000001';
  let http: HttpTestingController;
  let servicio: CasosAlmaService;

  function peticion(metodo: string, ruta: string): TestRequest {
    const req = http.expectOne((r) => r.url === `${BASE}${ruta}`);
    expect(req.request.method).toBe(metodo);
    return req;
  }

  const caso = (extra: Record<string, unknown> = {}) => ({
    numeroCaso: CASO,
    estado: 'ACTIVO',
    version: 4,
    numeroSeguimientos: 1,
    persona: { primerNombre: 'Persona', segundoNombre: null, primerApellido: 'De', segundoApellido: 'Prueba' },
    seguimientos: [],
    ...extra
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([almaContratoInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(CasosAlmaService);
  });

  afterEach(() => http.verify());

  it('el entorno de pruebas tiene encendidas las banderas que este spec da por supuestas', () => {
    for (const bandera of ['controlesVioleta', 'seguimientosEnBandeja', 'violencias', 'evaluacion', 'caracterizacionAmpliada'] as const) {
      expect(BLOQUES_ALMA[bandera]).withContext(bandera).toBeTrue();
    }
  });

  it('`controlesVioleta`: el seguimiento lleva `registro`, con `registro.persona` y `registro.presuntoAgresor` en cuatro campos de nombre', () => {
    const cuerpo = {
      version: 3,
      nota: 'Nota del control.',
      valoracionRiesgo: 'BAJO',
      deseaContinuar: true,
      proximoControl: '2026-12-20T15:00:00.000Z',
      registro: {
        persona: { nombres: 'Persona Ficticia', apellidos: 'De Prueba', telefonoPrincipal: '3000000000', sexo: 'MUJER' },
        valoracionRiesgo: { nivel: 'BAJO', descripcion: 'Valoración del control.' },
        dimensiones: ['ANSIEDAD'],
        relacionadaConViolencias: true,
        tipologiaViolencias: [{ tipo: 'PSICOLOGICA', subtipos: ['NO_APLICA'] }],
        contextoHechos: null,
        presuntoAgresor: { nombres: 'Sujeto', apellidos: 'De Prueba', vinculo: 'PAREJA', convivencia: true, observaciones: null },
        evaluacion: { antecedentes: null, diagnosticoPrincipal: null, tipoDiagnostico: null, analisis: 'Análisis del control.' }
      }
    } as unknown as SeguimientoCrearDto;

    servicio.registrarSeguimiento(CASO, cuerpo).subscribe();
    const req = peticion('POST', `/casos/${CASO}/seguimientos`);
    const enviado = req.request.body as Record<string, unknown> & { registro: Record<string, unknown> & { persona: Record<string, unknown>; presuntoAgresor: Record<string, unknown> } };

    expect(Object.keys(enviado).sort()).toEqual(['deseaContinuar', 'nota', 'proximoControl', 'registro', 'valoracionRiesgo', 'version']);
    expect(enviado['valoracionRiesgo']).toBe('BAJO');
    expect(Object.keys(enviado.registro).sort()).toEqual(['contextoHechos', 'dimensiones', 'evaluacion', 'persona', 'presuntoAgresor', 'relacionadaConViolencias', 'tipologiaViolencias', 'valoracionRiesgo']);
    expect(enviado.registro.persona).toEqual({ primerNombre: 'Persona', segundoNombre: 'Ficticia', primerApellido: 'De', segundoApellido: 'Prueba', telefonoPrincipal: '3000000000', sexo: 'MUJER' });
    expect(enviado.registro.presuntoAgresor).toEqual({ primerNombre: 'Sujeto', segundoNombre: null, primerApellido: 'De', segundoApellido: 'Prueba', vinculo: 'PAREJA', convivencia: true, observaciones: null });
    req.flush(caso(), { status: 201, statusText: 'Created' });
  });

  it('`controlesVioleta`: al leer, el registro de cada seguimiento recompone `nombres` y `apellidos`', () => {
    let leido: CasoAlma | undefined;
    servicio.obtener(CASO).subscribe((c) => (leido = c));
    peticion('GET', `/casos/${CASO}`).flush(
      caso({
        presuntoAgresor: { primerNombre: 'Sujeto', segundoNombre: null, primerApellido: 'De', segundoApellido: 'Prueba', vinculo: 'PAREJA' },
        seguimientos: [
          {
            idSeguimiento: 'SEG-0001',
            numeroSeguimiento: 1,
            registro: {
              persona: { primerNombre: 'Persona', segundoNombre: 'Ficticia', primerApellido: 'De', segundoApellido: 'Prueba' },
              presuntoAgresor: { primerNombre: 'Sujeto', segundoNombre: null, primerApellido: 'De', segundoApellido: 'Prueba', vinculo: 'PAREJA' }
            }
          }
        ]
      })
    );
    expect(leido?.nombreCompleto).toBe('Persona De Prueba');
    expect(leido?.presuntoAgresor?.nombres).toBe('Sujeto');
    expect(leido?.presuntoAgresor?.apellidos).toBe('De Prueba');
    const registro = leido?.seguimientos[0].registro;
    expect(registro?.persona.nombres).toBe('Persona Ficticia');
    expect(registro?.presuntoAgresor?.apellidos).toBe('De Prueba');
  });

  it('`seguimientosEnBandeja`: tomar el control envía la versión del caso y `422 CONTROL_NO_PROGRAMADO` llega con su código', () => {
    let recibido: ErrorAlma | undefined;
    servicio.tomarControl(CASO, 4).subscribe({ error: (e: ErrorAlma) => (recibido = e) });
    const req = peticion('POST', `/casos/${CASO}/control/tomar`);
    expect(req.request.body).toEqual({ version: 4 });
    req.flush({ codigo: 'CONTROL_NO_PROGRAMADO', mensaje: 'x', detalles: {} }, { status: 422, statusText: 'Unprocessable Entity' });
    expect(recibido?.codigo).toBe('CONTROL_NO_PROGRAMADO');
    expect(recibido?.mensaje).toBe('Este caso no tiene un control programado.');
  });

  it('`seguimientosEnBandeja`: el expediente conserva `controlAMiCargo`', () => {
    let leido: CasoAlma | undefined;
    servicio.tomarControl(CASO, 4).subscribe((c) => (leido = c));
    peticion('POST', `/casos/${CASO}/control/tomar`).flush(caso({ version: 5, controlAMiCargo: true }));
    expect(leido?.controlAMiCargo).toBeTrue();
  });
});
