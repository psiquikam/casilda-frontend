import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { routes } from '../app.routes';
import { roleGuard } from '../services/role.guard';
import { UadApiPort } from './contratos/uad-api.port';
import { UadHttpAdapter } from './infraestructura/uad-http.adapter';
import { UadMockAdapter } from './infraestructura/mock/uad-mock.adapter';
import { UadSimulacionService } from './infraestructura/mock/uad-mock-store';
import { UAD_ROUTES } from './routes';
import { UAD_MIS_REPORTES_SIMULADO, UAD_RADICACION_SIMULADA, adaptadorUad, provideUadApi, provideUadMisReportes, provideUadRadicacion } from './uad.providers';
import { environment } from '../../environments/environment';
import { UadMisReportesPort } from './contratos/uad-mis-reportes.port';
import { UadMisReportesHttpAdapter } from './infraestructura/uad-mis-reportes-http.adapter';
import { UadMisReportesMockAdapter } from './infraestructura/mock/uad-mis-reportes-mock.adapter';
import { UadRadicacionPort } from './contratos/uad-radicacion.port';
import { UadRadicacionHttpAdapter } from './infraestructura/uad-radicacion-http.adapter';
import { UadRadicacionMockAdapter } from './infraestructura/mock/uad-radicacion-mock.adapter';
import { featureCapabilityGuard } from '../core/features/feature-capability.guard';

describe('UAD · selección de adaptador y rutas', () => {
  function inyector(adaptador: 'mock' | 'http'): EnvironmentInjector {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    return createEnvironmentInjector([provideUadApi(adaptador)], TestBed.inject(EnvironmentInjector));
  }

  it('mock: el puerto es UadMockAdapter y existe el servicio de simulación', () => {
    const inj = inyector('mock');
    expect(inj.get(UadApiPort)).toBeInstanceOf(UadMockAdapter);
    expect(inj.get(UadSimulacionService, null)).not.toBeNull();
  });

  it('http: el puerto es UadHttpAdapter y no hay simulación', () => {
    const inj = inyector('http');
    expect(inj.get(UadApiPort)).toBeInstanceOf(UadHttpAdapter);
    expect(inj.get(UadSimulacionService, null)).toBeNull();
  });

  it('/uad exige roleGuard con los roles UAD (nunca pública) y depende del flag uadBandejas', () => {
    const ruta = routes.find((r) => r.path === 'uad');
    expect(ruta?.canActivate).toContain(roleGuard);
    expect(ruta?.data?.['roles']).toEqual(['UAD_COORDINACION', 'UAD_EQUIPO_3', 'UAD_EQUIPO_4']);
    expect(ruta?.canMatch).toContain(featureCapabilityGuard);
    expect(ruta?.data?.['feature']).toBe('uadBandejas');
  });

  it('cada puerto lee su propio adaptador del entorno', () => {
    const original = { ...environment.uad.adaptadores };
    try {
      environment.uad.adaptadores.bandejas = 'http';
      environment.uad.adaptadores.radicacion = 'mock';
      environment.uad.adaptadores.misReportes = 'http';
      expect(adaptadorUad('bandejas')).toBe('http');
      expect(adaptadorUad('radicacion')).toBe('mock');
      expect(adaptadorUad('misReportes')).toBe('http');
    } finally {
      Object.assign(environment.uad.adaptadores, original);
    }
  });

  it('Mis reportes disciplinarios: mock declara la simulación; http no', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const padre = TestBed.inject(EnvironmentInjector);
    const mock = createEnvironmentInjector([provideUadMisReportes('mock')], padre);
    expect(mock.get(UadMisReportesPort)).toBeInstanceOf(UadMisReportesMockAdapter);
    expect(mock.get(UAD_MIS_REPORTES_SIMULADO)).toBeTrue();
    const http = createEnvironmentInjector([provideUadMisReportes('http')], padre);
    expect(http.get(UadMisReportesPort)).toBeInstanceOf(UadMisReportesHttpAdapter);
    expect(http.get(UAD_MIS_REPORTES_SIMULADO)).toBeFalse();
  });

  it('todas las rutas hijas declaran título', () => {
    const hijas = UAD_ROUTES[0].children ?? [];
    for (const h of hijas.filter((r) => !r.redirectTo)) {
      expect(h.title).withContext(h.path ?? '').toBeTruthy();
    }
  });

  it('radicación pública: mock declara la simulación; http no', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const padre = TestBed.inject(EnvironmentInjector);
    const mock = createEnvironmentInjector([provideUadRadicacion('mock')], padre);
    expect(mock.get(UadRadicacionPort)).toBeInstanceOf(UadRadicacionMockAdapter);
    expect(mock.get(UAD_RADICACION_SIMULADA)).toBeTrue();
    const http = createEnvironmentInjector([provideUadRadicacion('http')], padre);
    expect(http.get(UadRadicacionPort)).toBeInstanceOf(UadRadicacionHttpAdapter);
    expect(http.get(UAD_RADICACION_SIMULADA)).toBeFalse();
  });

  it('/uad/queja-anonima es pública, va antes de /uad y depende del flag uadQuejaAnonima', () => {
    const indicePublica = routes.findIndex((r) => r.path === 'uad/queja-anonima');
    const indiceUad = routes.findIndex((r) => r.path === 'uad');
    expect(indicePublica).toBeGreaterThanOrEqual(0);
    expect(indicePublica).toBeLessThan(indiceUad);
    const publica = routes[indicePublica];
    expect(publica.canActivate ?? []).not.toContain(roleGuard);
    expect(publica.canMatch).toContain(featureCapabilityGuard);
    expect(publica.data?.['feature']).toBe('uadQuejaAnonima');
  });
});
