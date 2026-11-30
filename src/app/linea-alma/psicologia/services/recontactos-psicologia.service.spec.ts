import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AlmaApiClient } from '../../shared/http/alma-api.client';
import { ErrorAlma } from '../../shared/http/alma-error';
import { DetalleResolucionRecontactoDto } from '../../shared/types/alma-psicologia-dto';
import { RecontactosPsicologiaService } from './recontactos-psicologia.service';

/** La resolución de un recontacto se consulta una sola vez por novedad y por sesión. */
describe('RecontactosPsicologiaService', () => {
  const ID = 'ALMA-2026-000014';
  const RUTA = `/psicologia/recontactos/${ID}/resolucion`;
  const detalle: DetalleResolucionRecontactoDto = {
    idAtencion: ID,
    decision: 'CASO_NUEVO',
    numeroCaso: null,
    nota: 'Hechos distintos.',
    reabrioCaso: false,
    fecha: '2026-11-30T15:00:00Z',
    autor: 'Profesional de prueba'
  };
  const error = (estado: number, codigo: string | null): ErrorAlma => ({
    estado,
    tipo: estado === 404 ? 'no-encontrado' : 'servidor',
    codigo,
    mensaje: 'x',
    detalles: {},
    camposInvalidos: {}
  });
  let api: jasmine.SpyObj<AlmaApiClient>;
  let servicio: RecontactosPsicologiaService;

  beforeEach(() => {
    api = jasmine.createSpyObj<AlmaApiClient>('AlmaApiClient', ['get', 'post']);
    TestBed.configureTestingModule({ providers: [{ provide: AlmaApiClient, useValue: api }] });
    servicio = TestBed.inject(RecontactosPsicologiaService);
  });

  it('recuerda la resolución: dos lecturas de la misma novedad son una sola petición', () => {
    api.get.and.returnValue(of(detalle));
    const recibidas: (DetalleResolucionRecontactoDto | null)[] = [];
    servicio.resolucionDe(ID).subscribe((r) => recibidas.push(r));
    servicio.resolucionDe(ID).subscribe((r) => recibidas.push(r));
    expect(api.get).toHaveBeenCalledOnceWith(RUTA);
    expect(recibidas).toEqual([detalle, detalle]);
  });

  it('`404 RESOLUCION_NO_ENCONTRADA` es «no tiene»: entrega `null` y también lo recuerda', () => {
    api.get.and.returnValue(throwError(() => error(404, 'RESOLUCION_NO_ENCONTRADA')));
    const recibidas: unknown[] = [];
    servicio.resolucionDe(ID).subscribe((r) => recibidas.push(r));
    servicio.resolucionDe(ID).subscribe((r) => recibidas.push(r));
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(recibidas).toEqual([null, null]);
  });

  it('otro error se propaga y no se recuerda: la siguiente lectura vuelve a preguntar', () => {
    api.get.and.returnValue(throwError(() => error(500, null)));
    let fallo: ErrorAlma | null = null;
    servicio.resolucionDe(ID).subscribe({ next: () => fail('no debía entregar valor'), error: (e: ErrorAlma) => (fallo = e) });
    expect(fallo!.estado).toBe(500);
    api.get.and.returnValue(of(detalle));
    servicio.resolucionDe(ID).subscribe();
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it('resolver un recontacto descarta lo recordado de esa novedad', () => {
    api.get.and.returnValue(throwError(() => error(404, 'RESOLUCION_NO_ENCONTRADA')));
    servicio.resolucionDe(ID).subscribe();
    api.post.and.returnValue(of({ idAtencion: ID, version: 3, decision: 'CASO_NUEVO', numeroCaso: null, estadoAtencion: 'PENDIENTE_PSICOLOGIA', reabrioCaso: false }));
    servicio.resolver(ID, { version: 2, decision: 'CASO_NUEVO', nota: 'Hechos distintos.' }).subscribe();
    api.get.and.returnValue(of(detalle));
    let recibida: DetalleResolucionRecontactoDto | null = null;
    servicio.resolucionDe(ID).subscribe((r) => (recibida = r));
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(recibida!).toEqual(detalle);
  });
});
