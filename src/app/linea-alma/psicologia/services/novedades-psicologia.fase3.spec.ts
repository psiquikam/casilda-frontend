import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { BLOQUES_ALMA } from '../../shared/bloques/bloques-alma';
import { almaContratoInterceptor } from '../../shared/http/alma-contrato.interceptor';
import { ErrorAlma } from '../../shared/http/alma-error';
import { IntentoContactoCrearDto, PrimerContactoRequestDto } from '../../shared/types/alma-psicologia-dto';
import { NovedadesPsicologiaService } from './novedades-psicologia.service';

/**
 * Fase 3: lo que sale a la red, ya pasado por la capa de contrato (`almaContratoInterceptor`), con las
 * banderas `caracterizacionAmpliada`, `violencias`, `evaluacion`, `contactoEfectivo` y `reservaCaso`
 * encendidas. El entorno de pruebas es el de desarrollo, que las trae todas en `true`.
 */
describe('NovedadesPsicologiaService: contrato HTTP de la fase 3 (banderas encendidas)', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  const ID = 'ALMA-2026-000005';
  let http: HttpTestingController;
  let servicio: NovedadesPsicologiaService;

  function peticion(metodo: string, ruta: string): TestRequest {
    const req = http.expectOne((r) => r.url === `${BASE}${ruta}`);
    expect(req.request.method).toBe(metodo);
    return req;
  }

  const error = (codigo: string, estado = 422) => ({ cuerpo: { codigo, mensaje: 'x', detalles: {} }, opciones: { status: estado, statusText: 'Error' } });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([almaContratoInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(NovedadesPsicologiaService);
  });

  afterEach(() => http.verify());

  it('el entorno de pruebas tiene encendidas las banderas que este spec da por supuestas', () => {
    for (const bandera of ['caracterizacionAmpliada', 'violencias', 'evaluacion', 'contactoEfectivo', 'reservaCaso'] as const) {
      expect(BLOQUES_ALMA[bandera]).withContext(bandera).toBeTrue();
    }
  });

  it('`contactoEfectivo`: el intento efectivo viaja con `inicioAtencion` y `fechaConcertada`', () => {
    const cuerpo: IntentoContactoCrearDto = {
      version: 2,
      fechaHora: '2026-12-14T15:00:00.000Z',
      resultado: 'CONTACTO_EFECTIVO',
      nota: 'La persona contestó.',
      inicioAtencion: 'CONCERTADA',
      fechaConcertada: '2026-12-20T15:00:00.000Z'
    };
    servicio.registrarIntento(ID, cuerpo).subscribe();
    const req = peticion('POST', `/psicologia/novedades/${ID}/intentos`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush({ idAtencion: ID, estado: 'PENDIENTE_PSICOLOGIA', version: 3, persona: {}, intentos: [], cierre: null });
  });

  it('`contactoEfectivo`: `iniciar-atencion` envía la versión y `422 CONTACTO_EFECTIVO_REQUERIDO` llega con su código y su mensaje', () => {
    let recibido: ErrorAlma | undefined;
    servicio.iniciarAtencion(ID, 6).subscribe({ error: (e: ErrorAlma) => (recibido = e) });
    const req = peticion('POST', `/psicologia/novedades/${ID}/iniciar-atencion`);
    expect(req.request.body).toEqual({ version: 6 });
    const fallo = error('CONTACTO_EFECTIVO_REQUERIDO');
    req.flush(fallo.cuerpo, fallo.opciones);
    expect(recibido?.estado).toBe(422);
    expect(recibido?.codigo).toBe('CONTACTO_EFECTIVO_REQUERIDO');
    expect(recibido?.mensaje).toBe('Registre primero el contacto efectivo con la persona.');
  });

  it('`reservaCaso`: POST con cuerpo vacío', () => {
    let numero = '';
    servicio.reservarCaso(ID).subscribe((r) => (numero = r.numeroCaso));
    const req = peticion('POST', `/psicologia/novedades/${ID}/reserva-caso`);
    expect(req.request.body).toEqual({});
    req.flush({ numeroCaso: 'CAS-2026-000011' }, { status: 201, statusText: 'Created' });
    expect(numero).toBe('CAS-2026-000011');
  });

  describe('primer contacto con el Formulario Violeta', () => {
    const cuerpo = {
      version: 5,
      consentimiento: { otorgado: true, medio: 'VERBAL', fechaRegistro: '2026-12-14T15:00:00.000Z' },
      persona: {
        nombres: 'Persona Ficticia',
        apellidos: 'De Prueba',
        telefonoPrincipal: '3000000000',
        correoInstitucional: null,
        fechaNacimiento: '2000-01-01',
        sexo: 'MUJER',
        departamento: '05',
        municipio: '05001',
        discapacidades: ['OTRA'],
        discapacidadOtra: 'Otra de prueba'
      },
      valoracionRiesgo: { nivel: 'MEDIO', descripcion: 'Valoración de prueba.' },
      dimensiones: ['ANSIEDAD'],
      relacionadaConViolencias: true,
      tipologiaViolencias: [{ tipo: 'PSICOLOGICA', subtipos: ['NO_APLICA'] }],
      contextoHechos: { ambito: 'FAMILIAR', lugar: 'FUERA_UDEA', enActividadMisional: false, actividadMisional: null },
      presuntoAgresor: { nombres: 'Sujeto Ficticio', apellidos: 'De Prueba', vinculo: 'OTRO', convivencia: false, observaciones: null, vinculoOtro: 'Vecino', vinculoUdea: 'EXTERNO' },
      evaluacion: { antecedentes: 'Antecedentes de prueba.', diagnosticoPrincipal: 'Z733', tipoDiagnostico: 'IMPRESION', analisis: 'Análisis de prueba.' },
      acuerdos: 'Acuerdos de prueba.',
      proximoControl: '2026-12-20T15:00:00.000Z'
    } as unknown as PrimerContactoRequestDto;

    it('persona y presunto agresor salen en cuatro campos de nombre; los bloques y la caracterización ampliada viajan completos', () => {
      servicio.registrarPrimerContacto(ID, cuerpo).subscribe();
      const req = peticion('POST', `/psicologia/novedades/${ID}/primer-contacto`);
      const enviado = req.request.body as Record<string, unknown> & { persona: Record<string, unknown>; presuntoAgresor: Record<string, unknown> };

      expect(Object.keys(enviado).sort()).toEqual(
        ['acuerdos', 'consentimiento', 'contextoHechos', 'dimensiones', 'evaluacion', 'persona', 'presuntoAgresor', 'proximoControl', 'relacionadaConViolencias', 'tipologiaViolencias', 'valoracionRiesgo', 'version']
      );
      expect(enviado.persona).toEqual({
        primerNombre: 'Persona',
        segundoNombre: 'Ficticia',
        primerApellido: 'De',
        segundoApellido: 'Prueba',
        telefonoPrincipal: '3000000000',
        correoInstitucional: null,
        fechaNacimiento: '2000-01-01',
        sexo: 'MUJER',
        departamento: '05',
        municipio: '05001',
        discapacidades: ['OTRA'],
        discapacidadOtra: 'Otra de prueba'
      });
      expect(enviado.presuntoAgresor).toEqual({
        primerNombre: 'Sujeto',
        segundoNombre: 'Ficticio',
        primerApellido: 'De',
        segundoApellido: 'Prueba',
        vinculo: 'OTRO',
        convivencia: false,
        observaciones: null,
        vinculoOtro: 'Vecino',
        vinculoUdea: 'EXTERNO'
      });
      expect(enviado['tipologiaViolencias']).toEqual([{ tipo: 'PSICOLOGICA', subtipos: ['NO_APLICA'] }]);
      expect(enviado['evaluacion']).toEqual({ antecedentes: 'Antecedentes de prueba.', diagnosticoPrincipal: 'Z733', tipoDiagnostico: 'IMPRESION', analisis: 'Análisis de prueba.' });
      req.flush({ numeroCaso: 'CAS-2026-000010', idAtencion: ID, version: 6, estadoAtencion: 'ABIERTO_ACTIVO', vinculado: false }, { status: 201, statusText: 'Created' });
    });

    it('`422 ATENCION_NO_INICIADA` llega con su código y su mensaje', () => {
      let recibido: ErrorAlma | undefined;
      servicio.registrarPrimerContacto(ID, cuerpo).subscribe({ error: (e: ErrorAlma) => (recibido = e) });
      const fallo = error('ATENCION_NO_INICIADA');
      peticion('POST', `/psicologia/novedades/${ID}/primer-contacto`).flush(fallo.cuerpo, fallo.opciones);
      expect(recibido?.codigo).toBe('ATENCION_NO_INICIADA');
      expect(recibido?.mensaje).toContain('Registre primero el contacto efectivo');
    });
  });

  it('al leer, la novedad recompone `nombres` y `apellidos` y conserva los campos de las banderas', () => {
    let nombre = '';
    let iniciada: boolean | undefined;
    let reservado: string | null | undefined;
    servicio.obtener(ID).subscribe((n) => {
      nombre = n.nombreCompleto;
      iniciada = n.atencionIniciada;
      reservado = n.numeroCasoReservado;
    });
    peticion('GET', `/psicologia/novedades/${ID}`).flush({
      idAtencion: ID,
      estado: 'PENDIENTE_PSICOLOGIA',
      version: 2,
      persona: { primerNombre: 'Persona', segundoNombre: 'Ficticia', primerApellido: 'De', segundoApellido: 'Prueba' },
      intentos: [],
      cierre: null,
      contactoEfectivo: { fechaHora: '2026-12-14T15:00:00Z', inicioAtencion: 'AHORA', fechaConcertada: null, autor: 'Profesional de prueba' },
      atencionIniciada: true,
      numeroCasoReservado: 'CAS-2026-000011'
    });
    expect(nombre).toBe('Persona Ficticia De Prueba');
    expect(iniciada).toBeTrue();
    expect(reservado).toBe('CAS-2026-000011');
  });
});
