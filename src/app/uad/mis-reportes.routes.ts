import { Routes } from '@angular/router';
import { cambiosSinGuardarGuard } from '../core/navegacion/cambios-sin-guardar.guard';
import { provideUadMisReportes } from './uad.providers';

/**
 * Rutas para responder a la UAD (`/mis-reportes/:codigo`), para quien radicó un reporte con su sesión. El rol lo exige
 * `roleGuard` en `app.routes.ts`; el dueño de cada reporte lo filtra el servidor. Se cargan en diferido
 * para que el puerto y su mock no entren al bundle inicial.
 */
export const MIS_REPORTES_ROUTES: Routes = [
  {
    path: '',
    providers: [provideUadMisReportes()],
    children: [
      // La lista vive en «Seguimiento de trámite», junto con los demás reportes.
      { path: '', pathMatch: 'full', redirectTo: '/seguimiento' },
      {
        path: ':codigo',
        title: 'Detalle del reporte disciplinario',
        canDeactivate: [cambiosSinGuardarGuard],
        loadComponent: () => import('./paginas/mi-reporte/mi-reporte.page').then((m) => m.MiReportePage)
      }
    ]
  }
];
