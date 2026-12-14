import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { MiReporteDto, ReporteCasoService } from '../../../services/reporte-caso.service';

/**
 * Últimos reportes de la persona en su espacio de inicio (HU-01). Muestra solo código, estado y fecha:
 * ni el relato ni datos de terceras personas, porque el dispositivo puede ser compartido.
 * Si la consulta falla, no se muestra nada: el acceso a «Seguimiento» sigue disponible en el menú.
 */
@Component({
  selector: 'app-ultimos-reportes',
  imports: [DatePipe, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (reportes().length) {
      <section class="tarjeta" aria-labelledby="titulo-ultimos">
        <h2 class="tarjeta__titulo" id="titulo-ultimos">Sus últimos reportes</h2>
        <ul class="lista">
          @for (r of reportes(); track r.codigo) {
            <li>
              <strong>{{ r.codigo }}</strong>
              <span><mat-icon aria-hidden="true">info</mat-icon> {{ r.estadoEtiqueta }}</span>
              <span class="meta">{{ r.fechaRegistro | date: 'longDate' }}</span>
            </li>
          }
        </ul>
        <a routerLink="/seguimiento" class="enlace">Ver todos mis reportes</a>
      </section>
    }
  `,
  styles: `
    .tarjeta { padding: var(--space-5, 1.25rem); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); margin-bottom: var(--space-4, 1rem); }
    .tarjeta__titulo { margin: 0 0 var(--space-3, .75rem); }
    .lista { list-style: none; margin: 0 0 var(--space-3, .75rem); padding: 0; display: grid; gap: var(--space-3, .75rem); }
    .lista li { display: flex; flex-wrap: wrap; gap: var(--space-3, .75rem); align-items: center; }
    .lista span { display: inline-flex; align-items: center; gap: var(--space-1, .25rem); }
    .meta { color: var(--color-text-muted); }
    .enlace { display: inline-flex; align-items: center; min-height: 44px; color: var(--color-link, var(--color-secondary)); }
  `
})
export class UltimosReportesComponent implements OnInit {
  private readonly servicio = inject(ReporteCasoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly reportes = signal<MiReporteDto[]>([]);

  ngOnInit(): void {
    this.servicio.misReportes(0, 3).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => this.reportes.set(r.content ?? []),
      // Sin aviso: es un complemento del inicio, y «Seguimiento» informa el error si se abre.
      error: () => this.reportes.set([])
    });
  }
}
