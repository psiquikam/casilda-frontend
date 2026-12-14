import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PersonaAtencionDto } from '../../shared/types/alma-dto';
import { IntentoContactoCrearDto, NovedadPsicologiaDto, PrimerContactoRequestDto } from '../../shared/types/alma-psicologia-dto';
import { MAX_INTENTOS_CONTACTO } from '../../shared/types/alma.types';
import { NovedadPsicologia } from './novedades-psicologia.service';
import { NovedadesPsicologiaService } from './novedades-psicologia.service';

/** G6: novedades de Psicología (`/alma/psicologia/novedades/{id}`) y toma de la bandeja. */
describe('NovedadesPsicologiaService: contrato HTTP', () => {
  const BASE = `${environment.apiBaseUrl}/alma`;
  let http: HttpTestingController;
  let servicio: NovedadesPsicologiaService;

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
    servicio = TestBed.inject(NovedadesPsicologiaService);
  });

  afterEach(() => http.verify());

  const ID = 'ALMA-2026-000005';
  const dto = (extra: Record<string, unknown> = {}) =>
    ({
      idAtencion: ID,
      estado: 'PENDIENTE_PSICOLOGIA',
      version: 2,
      persona: { nombres: 'Persona', apellidos: 'De Prueba Cinco' },
      intentos: [],
      cierre: null,
      ...extra
    }) as unknown as NovedadPsicologiaDto;

  it('obtener: GET /psicologia/novedades/{id}; el tope de intentos es el del servidor si lo envía', () => {
    let novedad: NovedadPsicologia | undefined;
    servicio.obtener(ID).subscribe((n) => (novedad = n));
    const req = peticion('GET', `/psicologia/novedades/${ID}`);
    expect(consulta(req)).toEqual({});
    req.flush(dto({ maximoIntentos: 7 }));
    expect(novedad?.pendiente).toBeTrue();
    expect(novedad?.intentosResumen.maximo).toBe(7);
  });

  it('obtener: sin `maximoIntentos` rige el tope del front', () => {
    let novedad: NovedadPsicologia | undefined;
    servicio.obtener(ID).subscribe((n) => (novedad = n));
    peticion('GET', `/psicologia/novedades/${ID}`).flush(dto());
    expect(novedad?.intentosResumen.maximo).toBe(MAX_INTENTOS_CONTACTO);
  });

  it('obtener: «No contacto» heredado del cierre del caso (trae `numeroCaso`) no cuenta como cierre por intentos', () => {
    const cierre = { motivo: 'NO_CONTACTO', observacion: null, fecha: '2026-12-10T15:00:00Z' };
    let porIntentos: boolean | undefined;
    servicio.obtener(ID).subscribe((n) => (porIntentos = n.cerradaPorNoContacto));
    peticion('GET', `/psicologia/novedades/${ID}`).flush(dto({ estado: 'CERRADO', cierre }));
    expect(porIntentos).toBeTrue();

    servicio.obtener(ID).subscribe((n) => (porIntentos = n.cerradaPorNoContacto));
    peticion('GET', `/psicologia/novedades/${ID}`).flush(dto({ estado: 'CERRADO', cierre: { ...cierre, numeroCaso: 'CAS-2026-000002' } }));
    expect(porIntentos).toBeFalse();
  });

  it('tomar y liberar: POST /bandeja/psicologia/{id}/tomar y /liberar con la versión', () => {
    servicio.tomar(ID, 2).subscribe();
    const tomar = peticion('POST', `/bandeja/psicologia/${ID}/tomar`);
    expect(tomar.request.body).toEqual({ version: 2 });
    tomar.flush(dto());

    servicio.liberar(ID, 3).subscribe();
    const liberar = peticion('POST', `/bandeja/psicologia/${ID}/liberar`);
    expect(liberar.request.body).toEqual({ version: 3 });
    liberar.flush(dto());
  });

  it('registrarIntento: POST /psicologia/novedades/{id}/intentos', () => {
    const cuerpo = { version: 2, fechaHora: '2026-12-14T15:00:00.000Z', medio: 'LLAMADA', resultado: 'NO_CONTESTA', nota: 'No contesta.' } as unknown as IntentoContactoCrearDto;
    servicio.registrarIntento(ID, cuerpo).subscribe();
    const req = peticion('POST', `/psicologia/novedades/${ID}/intentos`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush(dto(), { status: 201, statusText: 'Created' });
  });

  it('actualizarPersona: PATCH /psicologia/novedades/{id}/persona con `{version, persona}`', () => {
    const persona: Partial<PersonaAtencionDto> = { telefonoPrincipal: '3000000000', ciudad: 'Medellín' };
    servicio.actualizarPersona(ID, 4, persona).subscribe();
    const req = peticion('PATCH', `/psicologia/novedades/${ID}/persona`);
    expect(req.request.body).toEqual({ version: 4, persona });
    req.flush(dto());
  });

  it('registrarPrimerContacto: POST /psicologia/novedades/{id}/primer-contacto', () => {
    const cuerpo = { version: 5, valoracionInicial: 'Valoración.' } as unknown as PrimerContactoRequestDto;
    servicio.registrarPrimerContacto(ID, cuerpo).subscribe();
    const req = peticion('POST', `/psicologia/novedades/${ID}/primer-contacto`);
    expect(req.request.body).toEqual(cuerpo);
    req.flush({ numeroCaso: 'CAS-2026-000010' }, { status: 201, statusText: 'Created' });
  });

  it('iniciarAtencion y reservarCaso (banderas `contactoEfectivo` y `reservaCaso`): POST con versión y POST vacío', () => {
    servicio.iniciarAtencion(ID, 6).subscribe();
    const iniciar = peticion('POST', `/psicologia/novedades/${ID}/iniciar-atencion`);
    expect(iniciar.request.body).toEqual({ version: 6 });
    iniciar.flush(dto());

    servicio.reservarCaso(ID).subscribe();
    const reservar = peticion('POST', `/psicologia/novedades/${ID}/reserva-caso`);
    expect(reservar.request.body).toEqual({});
    reservar.flush({ numeroCaso: 'CAS-2026-000011' });
  });
});
