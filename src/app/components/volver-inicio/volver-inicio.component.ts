import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { filter, map } from 'rxjs';

/** Ruta de inicio de la sesión autenticada. */
export const RUTA_INICIO_AUTENTICADA = '/inicio';

/** `true` si la URL ya es el inicio (con o sin parámetros): ahí el enlace sobra. */
export function esRutaInicio(url: string): boolean {
  const ruta = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return ruta === RUTA_INICIO_AUTENTICADA;
}

/**
 * Enlace «Volver al inicio» uniforme en todas las vistas con sesión (HU-03). No aparece en el inicio mismo.
 * Es un enlace de verdad (teclado, clic central, lectores de pantalla), con área táctil de 44 px.
 */
@Component({
  selector: 'app-volver-inicio',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!enInicio()) {
      <nav class="volver" aria-label="Volver al inicio">
        <a routerLink="/inicio" class="volver__enlace">
          <mat-icon aria-hidden="true">arrow_back</mat-icon>
          <span>Volver al inicio</span>
        </a>
      </nav>
    }
  `,
  styles: `
    .volver { padding: var(--space-2, .5rem) var(--space-4, 1rem) 0; }
    .volver__enlace {
      display: inline-flex; align-items: center; gap: var(--space-2, .5rem);
      min-height: 44px; padding: 0 var(--space-2, .5rem);
      color: var(--color-secondary); font-weight: 600; text-decoration: none; border-radius: var(--radius-sm);
    }
    .volver__enlace:hover { text-decoration: underline; }
  `
})
export class VolverInicioComponent {
  private readonly router = inject(Router);

  readonly enInicio = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => esRutaInicio(this.router.url))
    ),
    { initialValue: esRutaInicio(this.router.url) }
  );
}
