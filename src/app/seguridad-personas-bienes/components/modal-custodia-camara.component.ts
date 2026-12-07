import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { NotificacionService } from '../../core/a11y/notificacion.service';
import { EstadoGestionCamara } from '../models/spyb-catalogos';
import { SolicitudEvidenciaCamara } from '../models/spyb.models';
import { SpybCamarasService } from '../services/spyb-camaras.service';

export interface ModalCustodiaCamaraData {
  evidencia: SolicitudEvidenciaCamara;
}

const ESTADOS: { codigo: EstadoGestionCamara; nombre: string }[] = [
  { codigo: 'SOLICITADA', nombre: 'Solicitud radicada' },
  { codigo: 'EXTRAIDA_CUSTODIADA', nombre: 'Extraída y en custodia' },
  { codigo: 'NO_DISPONIBLE', nombre: 'No disponible' },
  { codigo: 'ENTREGADA_AUTORIDAD', nombre: 'Entregada a una autoridad' },
  { codigo: 'CERRADA', nombre: 'Cerrada' }
];

/** Actualiza la cadena de custodia de una solicitud de cámara: estado y referencia del archivo institucional. */
@Component({
  selector: 'app-modal-custodia-camara',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title><mat-icon aria-hidden="true">videocam</mat-icon> Custodia de {{ data.evidencia.codigoSolicitud }}</h2>
    <mat-dialog-content>
      <p>CASILDA guarda la <strong>referencia</strong> del archivo, no el video: este queda en el almacenamiento institucional.</p>
      <form [formGroup]="form" class="cc">
        <mat-form-field appearance="outline">
          <mat-label>Estado de la gestión</mat-label>
          <mat-select formControlName="estadoGestion">
            @for (e of estados; track e.codigo) { <mat-option [value]="e.codigo">{{ e.nombre }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Referencia del archivo institucional</mat-label>
          <input matInput formControlName="referenciaArchivoInstitucional" maxlength="200" autocomplete="off" />
          <mat-hint>Ruta, código o identificador del archivo extraído.</mat-hint>
          @if (form.controls.referenciaArchivoInstitucional.invalid) { <mat-error>Escriba la referencia del archivo para marcarlo como extraído.</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Ubicación del repositorio autorizado</mat-label>
          <input matInput formControlName="ubicacionRepositorioAutorizado" maxlength="200" autocomplete="off" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Observaciones de la custodia</mat-label>
          <textarea matInput rows="3" formControlName="observacionesCustodia" maxlength="500"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" [disabled]="guardando" (click)="guardar()">Guardar custodia</button>
    </mat-dialog-actions>
  `,
  styles: `.cc { display: flex; flex-direction: column; gap: var(--space-2); min-width: min(480px, 80vw); }`
})
export class ModalCustodiaCamaraComponent {
  protected readonly data = inject<ModalCustodiaCamaraData>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);
  private readonly camaras = inject(SpybCamarasService);
  private readonly dialogRef = inject(MatDialogRef<ModalCustodiaCamaraComponent>);
  private readonly notificacion = inject(NotificacionService);

  protected readonly estados = ESTADOS;
  protected guardando = false;

  protected readonly form = this.fb.nonNullable.group({
    estadoGestion: [this.data.evidencia.estadoGestion as EstadoGestionCamara, Validators.required],
    referenciaArchivoInstitucional: [this.data.evidencia.referenciaArchivoInstitucional ?? '', Validators.maxLength(200)],
    ubicacionRepositorioAutorizado: [this.data.evidencia.ubicacionRepositorioAutorizado ?? '', Validators.maxLength(200)],
    observacionesCustodia: [this.data.evidencia.observacionesCustodia ?? '', Validators.maxLength(500)]
  });

  constructor() {
    // Una cámara «extraída» sin referencia no sirve: la referencia es lo único que CASILDA conserva.
    this.form.controls.estadoGestion.valueChanges.subscribe((estado) => {
      const referencia = this.form.controls.referenciaArchivoInstitucional;
      referencia.setValidators(estado === 'EXTRAIDA_CUSTODIADA' || estado === 'ENTREGADA_AUTORIDAD' ? [Validators.required, Validators.maxLength(200)] : [Validators.maxLength(200)]);
      referencia.updateValueAndValidity();
    });
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.guardando = true;
    this.camaras
      .actualizarCustodia(this.data.evidencia.id, {
        estadoGestion: v.estadoGestion,
        referenciaArchivoInstitucional: v.referenciaArchivoInstitucional.trim() || undefined,
        ubicacionRepositorioAutorizado: v.ubicacionRepositorioAutorizado.trim() || undefined,
        observacionesCustodia: v.observacionesCustodia.trim() || undefined
      })
      .subscribe({
        next: (res) => this.dialogRef.close(res),
        error: (e) => {
          this.guardando = false;
          this.notificacion.error('No se pudo guardar la custodia. Intente de nuevo.', e);
        }
      });
  }
}
