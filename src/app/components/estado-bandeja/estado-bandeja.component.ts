import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

/** Carga, fallo y vacío de una lista. Cuando no aplica ninguno, muestra el contenido proyectado. */
@Component({
  selector: 'app-estado-bandeja',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    @if (cargando()) {
      <div class="estado">
        <mat-spinner diameter="40" aria-label="Cargando"></mat-spinner>
      </div>
    } @else if (fallo()) {
      <div class="estado" role="alert">
        <mat-icon aria-hidden="true" class="estado__icono estado__icono--fallo">cloud_off</mat-icon>
        <p class="estado__titulo">{{ fallo() }}</p>
        <button mat-stroked-button type="button" (click)="reintentar.emit()">Reintentar</button>
      </div>
    } @else if (vacio()) {
      <div class="estado">
        <mat-icon aria-hidden="true" class="estado__icono">{{ icono() }}</mat-icon>
        <p class="estado__titulo">{{ titulo() }}</p>
        <p class="estado__ayuda">{{ ayuda() }}</p>
      </div>
    } @else {
      <ng-content />
    }
  `,
  styles: `
    .estado {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-12) var(--space-4);
      border: 1px dashed var(--color-border-strong);
      border-radius: var(--radius-lg);
      background: var(--color-bg-surface);
      text-align: center;
    }

    .estado__icono {
      width: 2.5rem;
      height: 2.5rem;
      font-size: 2.5rem;
      color: var(--color-text-muted);
    }

    .estado__icono--fallo {
      color: var(--color-danger-text);
    }

    .estado__titulo,
    .estado__ayuda {
      margin: 0;
      max-width: 40rem;
    }

    .estado__titulo {
      font-weight: 600;
      color: var(--color-text-primary);
    }

    .estado__ayuda {
      color: var(--color-text-secondary);
      font-size: var(--font-size-sm);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstadoBandejaComponent {
  readonly cargando = input(false);
  /** Mensaje del fallo; vacío si la consulta salió bien. */
  readonly fallo = input('');
  readonly vacio = input(false);
  readonly icono = input('inbox');
  readonly titulo = input('');
  readonly ayuda = input('');
  readonly reintentar = output<void>();
}
