import { EnvironmentProviders, InjectionToken, Provider, makeEnvironmentProviders } from '@angular/core';
import { environment } from '../../environments/environment';
import { UadApiPort } from './contratos/uad-api.port';
import { UadMisReportesPort } from './contratos/uad-mis-reportes.port';
import { UadRadicacionPort } from './contratos/uad-radicacion.port';
import { UadHttpAdapter } from './infraestructura/uad-http.adapter';
import { UadMisReportesHttpAdapter } from './infraestructura/uad-mis-reportes-http.adapter';
import { UadMisReportesMockAdapter } from './infraestructura/mock/uad-mis-reportes-mock.adapter';
import { UadRadicacionHttpAdapter } from './infraestructura/uad-radicacion-http.adapter';
import { UadRadicacionMockAdapter } from './infraestructura/mock/uad-radicacion-mock.adapter';
import { UadMockAdapter } from './infraestructura/mock/uad-mock.adapter';
import { UadSimulacionService } from './infraestructura/mock/uad-mock-store';
import { UadFacade } from './servicios/uad.facade';

export type AdaptadorUad = 'mock' | 'http';

/** Puertos UAD con adaptador propio en `environment.uad.adaptadores` (decisión T8 del 2026-12-15). */
export type PuertoUad = keyof typeof environment.uad.adaptadores;

/** Adaptador configurado para un puerto. Cada flujo se pasa a HTTP por separado. */
export function adaptadorUad(puerto: PuertoUad): AdaptadorUad {
  return environment.uad.adaptadores[puerto];
}

/**
 * Elige el adaptador del puerto de bandejas (`UadApiPort`). Pasar de mock a HTTP es cambiar
 * `environment.uad.adaptadores.bandejas`, **sin tocar componentes** (ver `docs/contratos/uad/README.md` §3).
 * Se provee en las rutas UAD, no en `app.config.ts`, para que el mock y sus datos no se carguen fuera del módulo.
 */
export function provideUadApi(adaptador: AdaptadorUad = adaptadorUad('bandejas')): EnvironmentProviders {
  const proveedores: Provider[] =
    adaptador === 'mock'
      ? [UadSimulacionService, { provide: UadApiPort, useClass: UadMockAdapter }]
      : [{ provide: UadApiPort, useClass: UadHttpAdapter }];
  return makeEnvironmentProviders([...proveedores, UadFacade]);
}

/** `true` cuando la radicación pública está simulada: la página lo declara («Datos de demostración»). */
export const UAD_RADICACION_SIMULADA = new InjectionToken<boolean>('UAD_RADICACION_SIMULADA', { factory: () => false });

/**
 * Proveedores de la radicación **pública** (queja anónima NDA). Van en la ruta pública
 * `/uad/queja-anonima`, que no pasa por `roleGuard` ni recibe el puerto protegido `UadApiPort`.
 */
export function provideUadRadicacion(adaptador: AdaptadorUad = adaptadorUad('radicacion')): EnvironmentProviders {
  return makeEnvironmentProviders(
    adaptador === 'mock'
      ? [{ provide: UadRadicacionPort, useClass: UadRadicacionMockAdapter }, { provide: UAD_RADICACION_SIMULADA, useValue: true }]
      : [{ provide: UadRadicacionPort, useClass: UadRadicacionHttpAdapter }]
  );
}

/** `true` cuando «Mis reportes disciplinarios» está simulado: las páginas lo declaran («Datos de demostración»). */
export const UAD_MIS_REPORTES_SIMULADO = new InjectionToken<boolean>('UAD_MIS_REPORTES_SIMULADO', { factory: () => false });

/**
 * Proveedores de «Mis reportes disciplinarios» (rol `USUARIO`). Van en la ruta `/mis-reportes`, fuera de `/uad`: quien
 * radicó un reporte no recibe el puerto de los Equipos 3 y 4 (`UadApiPort`).
 */
export function provideUadMisReportes(adaptador: AdaptadorUad = adaptadorUad('misReportes')): EnvironmentProviders {
  return makeEnvironmentProviders(
    adaptador === 'mock'
      ? [{ provide: UadMisReportesPort, useClass: UadMisReportesMockAdapter }, { provide: UAD_MIS_REPORTES_SIMULADO, useValue: true }]
      : [{ provide: UadMisReportesPort, useClass: UadMisReportesHttpAdapter }]
  );
}
