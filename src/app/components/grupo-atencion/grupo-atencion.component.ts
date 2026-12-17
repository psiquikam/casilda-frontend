import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { NotificacionService } from '../../core/a11y/notificacion.service';

/** `0` es «Automático»: el sistema calcula el grupo; 1 a 6 lo fija una persona. */
const AUTOMATICO = 0;

/**
 * Grupo de atención del caso (matriz VBG §9). El sistema lo calcula cuando puede; mientras la tabla completa no
 * esté definida, el equipo puede asignarlo a mano o dejarlo pendiente («Sin calcular»), sin frenar el expediente.
 */
@Component({
  selector: 'app-grupo-atencion',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (puedeEditar()) {
      <div class="grupo">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Grupo de atención</mat-label>
          <mat-select [ngModel]="seleccion()" (ngModelChange)="seleccion.set($event)" [disabled]="guardando()">
            <mat-option [value]="0">Automático (lo calcula el sistema)</mat-option>
            @for (g of grupos; track g) { <mat-option [value]="g">Grupo {{ g }}</mat-option> }
          </mat-select>
          <mat-hint>{{ pista() }}</mat-hint>
        </mat-form-field>
        <button mat-stroked-button type="button" (click)="guardar()" [disabled]="guardando() || !hayCambio()">
          Guardar grupo
        </button>
      </div>
    } @else {
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>Grupo de atención</mat-label>
        <input matInput [value]="actual() ?? 'Sin calcular'" readonly disabled>
      </mat-form-field>
    }
  `,
  styles: [`
    .grupo { display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: flex-start; }
    .grupo mat-form-field { flex: 1 1 14rem; }
    .grupo button { min-height: 44px; }
  `]
})
export class GrupoAtencionComponent {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly notificacion = inject(NotificacionService);

  readonly casoId = input<number | null>(null);
  /** «Grupo 3», o `null` si está pendiente. */
  readonly grupo = input<string | null | undefined>(null);
  readonly manual = input<boolean | null | undefined>(false);

  protected readonly grupos = [1, 2, 3, 4, 5, 6];
  protected readonly guardando = signal(false);
  protected readonly actual = signal<string | null>(null);
  private readonly esManual = signal(false);
  protected readonly seleccion = signal<number>(AUTOMATICO);

  protected readonly puedeEditar = computed(() =>
    this.casoId() != null && (this.auth.isAdmin() || this.auth.isCoordinador() || this.auth.isProfesional()));
  protected readonly hayCambio = computed(() => this.seleccion() !== this.valorGuardado());
  protected readonly pista = computed(() => this.esManual()
    ? 'Asignado a mano.'
    : this.actual() ? `Calculado por el sistema: ${this.actual()}.` : 'Pendiente: todavía no se puede calcular.');

  constructor() {
    effect(() => {
      this.actual.set(this.grupo() ?? null);
      this.esManual.set(!!this.manual());
      this.seleccion.set(this.valorGuardado());
    });
  }

  private valorGuardado(): number {
    if (!this.esManual()) return AUTOMATICO;
    return Number((this.actual() ?? '').replace('Grupo ', '')) || AUTOMATICO;
  }

  protected guardar(): void {
    const id = this.casoId();
    if (id == null) return;
    this.guardando.set(true);
    const grupo = this.seleccion() === AUTOMATICO ? null : this.seleccion();
    this.http.put<{ grupoAtencion?: string | null; grupoAtencionManual?: boolean }>(
      `${environment.apiBaseUrl}/casos/${id}/grupo-atencion`, { grupo }
    ).subscribe({
      next: (caso) => {
        this.actual.set(caso.grupoAtencion ?? null);
        this.esManual.set(!!caso.grupoAtencionManual);
        this.seleccion.set(this.valorGuardado());
        this.guardando.set(false);
        this.notificacion.exito('Grupo de atención guardado.');
      },
      error: (error) => {
        this.guardando.set(false);
        this.notificacion.error('No se pudo guardar el grupo de atención. Intente de nuevo.', error);
      }
    });
  }
}
