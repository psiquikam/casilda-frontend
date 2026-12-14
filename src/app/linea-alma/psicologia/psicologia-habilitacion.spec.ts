import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { AlmaPermisosService } from '../shared/permisos/alma-permisos.service';
import { psicologiaHabilitadaGuard } from './psicologia-habilitada.guard';
import { ROLES_HABILITADOS_PSICOLOGIA, psicologiaHabilitadaPara } from './psicologia-habilitacion';

/** Quién entra al submódulo (decisión del Tech Lead, 2026-12-14). */
describe('habilitación de Psicología', () => {
  it('entran ADMIN, ALMA_PSICOLOGIA, ALMA_COORDINACION y REVISOR; APH y el Equipo de Atención no', () => {
    expect([...ROLES_HABILITADOS_PSICOLOGIA].sort()).toEqual(['ADMIN', 'ALMA_COORDINACION', 'ALMA_PSICOLOGIA', 'REVISOR']);
    for (const rol of ['ADMIN', 'ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR']) {
      expect(psicologiaHabilitadaPara([rol])).withContext(rol).toBeTrue();
    }
    expect(psicologiaHabilitadaPara(['ALMA_APH'])).toBeFalse();
    expect(psicologiaHabilitadaPara(['PROFESIONAL'])).toBeFalse();
    expect(psicologiaHabilitadaPara(['COORDINADOR'])).toBeFalse();
    expect(psicologiaHabilitadaPara([])).toBeFalse();
  });

  it('el guard deja pasar al habilitado y manda a «Acceso denegado» al resto', () => {
    const ejecutar = (habilitada: boolean) => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [{ provide: AlmaPermisosService, useValue: { psicologiaHabilitada: () => habilitada } }]
      });
      return TestBed.runInInjectionContext(() => psicologiaHabilitadaGuard({ data: {} } as never, {} as never));
    };
    expect(ejecutar(true)).toBeTrue();
    const redireccion = ejecutar(false) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(redireccion)).toBe('/acceso-denegado');
  });
});
