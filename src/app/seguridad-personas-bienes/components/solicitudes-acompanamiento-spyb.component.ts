import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { AuthService } from '../../services/auth.service';
import { NotificacionService } from '../../core/a11y/notificacion.service';
import {
  ActorSolicitudSpyb,
  ETIQUETA_ACTOR_SOLICITUD,
  SolicitudAcompanamientoSpyb,
  SpybSolicitudesAcompanamientoStore
} from '../services/spyb-solicitudes-acompanamiento.store';
import { REGEX_TELEFONO, textoRequerido } from '../shared/spyb-validadores';

/**
 * Bandeja «Solicitudes de acompañamiento»: la comparten la consola del analista y la Central de monitoreo.
 * Muestra **quién registró** cada solicitud y permite repartirla a quien la atiende (nombre y cargo, correo y celular).
 */
@Component({
  selector: 'app-solicitudes-acompanamiento-spyb',
  imports: [DatePipe, ReactiveFormsModule, MatTableModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sol" aria-labelledby="sol-titulo">
      <h2 id="sol-titulo" class="sol__titulo">Solicitudes de acompañamiento</h2>
      <p class="sol__ayuda">
        Aquí llegan todas las solicitudes, las que registra el analista y las que registra la Central de monitoreo.
        La columna «Registrada por» dice quién la recibió.
      </p>

      @if (store.lista().length === 0) {
        <p role="status">Todavía no hay solicitudes de acompañamiento.</p>
      } @else {
        <table mat-table [dataSource]="store.lista()" class="mat-elevation-z1 spyb-table" aria-label="Solicitudes de acompañamiento">
          <ng-container matColumnDef="codigo">
            <th mat-header-cell scope="col" *matHeaderCellDef>Solicitud</th>
            <td mat-cell *matCellDef="let s"><strong>{{ s.codigo }}</strong><br />{{ s.tipo }} · {{ s.medio }}</td>
          </ng-container>
          <ng-container matColumnDef="solicitante">
            <th mat-header-cell scope="col" *matHeaderCellDef>Persona</th>
            <td mat-cell *matCellDef="let s">{{ s.solicitante }}<br /><span class="sol__meta">{{ s.documento }}</span></td>
          </ng-container>
          <ng-container matColumnDef="fecha">
            <th mat-header-cell scope="col" *matHeaderCellDef>Fecha</th>
            <td mat-cell *matCellDef="let s">{{ s.fechaRegistro | date: 'd MMM y, h:mm a' }}</td>
          </ng-container>
          <ng-container matColumnDef="actor">
            <th mat-header-cell scope="col" *matHeaderCellDef>Registrada por</th>
            <td mat-cell *matCellDef="let s">{{ etiquetaDe(s.actor) }}</td>
          </ng-container>
          <ng-container matColumnDef="asignacion">
            <th mat-header-cell scope="col" *matHeaderCellDef>Asignada a</th>
            <td mat-cell *matCellDef="let s">
              @if (s.asignacion; as a) {
                <strong>{{ a.nombreCompleto }}</strong>, {{ a.cargo }}<br />
                <span class="sol__meta">{{ a.correo }} · {{ a.celular }}<br />Repartida por {{ etiquetaDe(a.asignadoPor) }}, {{ a.fecha | date: 'd MMM, h:mm a' }}</span>
              } @else {
                <span class="sol__meta">Sin asignar</span>
              }
            </td>
          </ng-container>
          <ng-container matColumnDef="acciones">
            <th mat-header-cell scope="col" *matHeaderCellDef>Acciones</th>
            <td mat-cell *matCellDef="let s">
              @if (puedeAsignar) {
              <button type="button" mat-stroked-button (click)="abrir(s)" [attr.aria-label]="(s.asignacion ? 'Cambiar la asignación de ' : 'Asignar ') + s.codigo">
                {{ s.asignacion ? 'Reasignar' : 'Asignar' }}
              </button>
              }
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columnas"></tr>
          <tr mat-row *matRowDef="let fila; columns: columnas"></tr>
        </table>
      }

      @if (enAsignacion(); as s) {
        <form class="sol__form" [formGroup]="form" (ngSubmit)="guardar(s)" novalidate [attr.aria-label]="'Asignar la solicitud ' + s.codigo">
          <h3>Asignar {{ s.codigo }}</h3>
          <p class="sol__ayuda">Indique a quién se le reparte la solicitud para que la atienda.</p>
          <div class="sol__grid">
            <mat-form-field appearance="outline">
              <mat-label>Nombre completo</mat-label>
              <input matInput formControlName="nombreCompleto" maxlength="120" autocomplete="off" />
              @if (form.controls.nombreCompleto.touched && form.controls.nombreCompleto.invalid) { <mat-error>Escriba el nombre completo.</mat-error> }
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Cargo</mat-label>
              <input matInput formControlName="cargo" maxlength="80" autocomplete="off" />
              @if (form.controls.cargo.touched && form.controls.cargo.invalid) { <mat-error>Escriba el cargo.</mat-error> }
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Correo electrónico</mat-label>
              <input matInput type="email" formControlName="correo" maxlength="150" autocomplete="off" />
              @if (form.controls.correo.touched && form.controls.correo.invalid) { <mat-error>Escriba un correo con el formato nombre&#64;dominio.com.</mat-error> }
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Celular</mat-label>
              <input matInput type="tel" inputmode="numeric" formControlName="celular" maxlength="12" autocomplete="off" />
              @if (form.controls.celular.touched && form.controls.celular.invalid) { <mat-error>Solo números, de 7 a 12 dígitos.</mat-error> }
            </mat-form-field>
          </div>
          <div class="sol__acciones">
            <button type="submit" mat-flat-button color="primary">Guardar asignación</button>
            <button type="button" mat-stroked-button (click)="enAsignacion.set(null)">Cancelar</button>
          </div>
        </form>
      }
    </section>
  `,
  styles: `
    .sol { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-4) 0; }
    .sol__titulo { margin: 0; }
    .sol__ayuda, .sol__meta { color: var(--color-text-secondary); font-size: var(--font-size-sm); margin: 0; }
    .sol__form { border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: var(--space-4); }
    .sol__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); column-gap: var(--space-4); }
    .sol__acciones { display: flex; gap: var(--space-3); flex-wrap: wrap; }
    table { width: 100%; }
  `
})
export class SolicitudesAcompanamientoSpybComponent {
  protected readonly store = inject(SpybSolicitudesAcompanamientoStore);
  private readonly fb = inject(FormBuilder);
  private readonly notificacion = inject(NotificacionService);
  private readonly auth = inject(AuthService);
  /** El servidor solo deja asignar a la Central y al analista. */
  protected readonly puedeAsignar = !this.auth.isSpbCoordinacion();

  constructor() {
    this.store.cargar().subscribe({
      error: (error) => this.notificacion.error('No se pudieron cargar las solicitudes de acompañamiento.', error)
    });
  }

  protected readonly columnas = ['codigo', 'solicitante', 'fecha', 'actor', 'asignacion', 'acciones'];
  protected etiquetaDe(actor: ActorSolicitudSpyb): string {
    return ETIQUETA_ACTOR_SOLICITUD[actor];
  }
  protected readonly enAsignacion = signal<SolicitudAcompanamientoSpyb | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    nombreCompleto: ['', textoRequerido(3, 120)],
    cargo: ['', textoRequerido(3, 80)],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    celular: ['', [Validators.required, Validators.pattern(REGEX_TELEFONO)]]
  });

  protected abrir(s: SolicitudAcompanamientoSpyb): void {
    this.form.reset({
      nombreCompleto: s.asignacion?.nombreCompleto ?? '',
      cargo: s.asignacion?.cargo ?? '',
      correo: s.asignacion?.correo ?? '',
      celular: s.asignacion?.celular ?? ''
    });
    this.enAsignacion.set(s);
  }

  protected guardar(s: SolicitudAcompanamientoSpyb): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.store.asignar(s.id, { nombreCompleto: v.nombreCompleto.trim(), cargo: v.cargo.trim(), correo: v.correo.trim(), celular: v.celular.trim() }).subscribe({
      next: () => {
        this.enAsignacion.set(null);
        this.notificacion.exito(`La solicitud ${s.codigo} quedó asignada.`);
      },
      error: (error) => this.notificacion.error('No se pudo asignar la solicitud. Los datos siguen en el formulario.', error)
    });
  }
}
