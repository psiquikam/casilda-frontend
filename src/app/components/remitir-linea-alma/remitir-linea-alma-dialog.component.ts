import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CatalogosAlmaService } from '../../linea-alma/shared/catalogos/catalogos-alma.service';
import { ConsentimientoInformadoComponent } from '../../linea-alma/shared/components/consentimiento-informado/consentimiento-informado.component';
import { EtiquetaCampoComponent } from '../../linea-alma/shared/components/etiqueta-campo/etiqueta-campo.component';
import { AlmaApiClient } from '../../linea-alma/shared/http/alma-api.client';
import { ErrorAlma } from '../../linea-alma/shared/http/alma-error';
import { ConsentimientoDto } from '../../linea-alma/shared/types/alma-dto';
import { ItemCatalogo } from '../../linea-alma/shared/types/alma.types';

/** Lo que la pantalla de atención ya sabe de la persona; todo se puede corregir antes de enviar. */
export interface DatosRemisionLineaAlma {
  /** Nombre (o código) del tipo de documento tal como lo muestra la atención. */
  tipoDocumento: string;
  numeroDocumento: string;
  primerNombre: string;
  segundoNombre: string;
  primerApellido: string;
  segundoApellido: string;
  telefono: string;
  /** Código del caso, para que Línea Alma sepa de dónde viene. */
  referencia: string | null;
}

/** Mismo patrón que valida el servidor para `persona.telefonoPrincipal`. */
const TELEFONO = /^(?:[0-9]{7,10}|\+[1-9][0-9]{6,14})$/;

function sinTildes(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
}

/**
 * Remisión de Equipo de Atención a Línea Alma (`POST /alma/remisiones-aph`, origen `EA`). Es lo
 * único que hace llegar la remisión: entra a la bandeja «Remisiones recibidas» de APH. Las rutas y
 * remisiones de la pestaña Acuerdos solo quedan registradas en el caso.
 */
@Component({
  selector: 'app-remitir-linea-alma-dialog',
  imports: [
    ReactiveFormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatSelectModule, ConsentimientoInformadoComponent, EtiquetaCampoComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './remitir-linea-alma-dialog.component.html',
  styles: `
    .remitir { display: flex; flex-direction: column; gap: var(--space-4); }
    .remitir__peligro { line-height: var(--line-height-relaxed); }
  `
})
export class RemitirLineaAlmaDialogComponent {
  private readonly datos = inject<DatosRemisionLineaAlma>(MAT_DIALOG_DATA);
  private readonly dialogo = inject<MatDialogRef<RemitirLineaAlmaDialogComponent>>(MatDialogRef);
  private readonly api = inject(AlmaApiClient);
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly form = new FormGroup({
    tipoIdentificacion: new FormControl('', { nonNullable: true, validators: Validators.required }),
    numeroIdentificacion: new FormControl(this.datos.numeroDocumento, { nonNullable: true, validators: Validators.required }),
    primerNombre: new FormControl(this.datos.primerNombre, { nonNullable: true, validators: Validators.required }),
    segundoNombre: new FormControl(this.datos.segundoNombre, { nonNullable: true }),
    primerApellido: new FormControl(this.datos.primerApellido, { nonNullable: true, validators: Validators.required }),
    segundoApellido: new FormControl(this.datos.segundoApellido, { nonNullable: true }),
    telefonoPrincipal: new FormControl(this.datos.telefono.replace(/[^\d+]/g, ''), {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(TELEFONO)]
    }),
    motivo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]
    }),
    peligroInminente: new FormControl(false, { nonNullable: true })
  });

  readonly tiposDocumento = signal<ItemCatalogo[]>([]);
  readonly errorCatalogo = signal(false);
  readonly consentimiento = signal<ConsentimientoDto | null>(null);
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  /** Código `ALMA-…` que devuelve el servidor: sin él no se da la remisión por hecha. */
  readonly recibida = signal<string | null>(null);

  constructor() {
    this.cargarTiposDocumento();
  }

  cargarTiposDocumento(): void {
    this.errorCatalogo.set(false);
    this.catalogos.invalidar('tipos-identificacion');
    this.catalogos.obtener('tipos-identificacion').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => {
        this.tiposDocumento.set(items);
        const actual = sinTildes(this.datos.tipoDocumento);
        const igual = items.find((t) => sinTildes(t.codigo) === actual || sinTildes(t.etiqueta) === actual);
        if (igual) this.form.controls.tipoIdentificacion.setValue(igual.codigo);
      },
      error: () => this.errorCatalogo.set(true)
    });
  }

  enviar(): void {
    if (this.enviando()) return;
    this.form.markAllAsTouched();
    const { motivo, peligroInminente, ...persona } = this.form.getRawValue();
    if (this.form.invalid) {
      this.error.set('Revise los campos marcados.');
      return;
    }
    if (!peligroInminente && !this.consentimiento()) {
      this.error.set('Registre el consentimiento informado o marque que hay peligro inminente.');
      return;
    }
    this.error.set(null);
    this.enviando.set(true);
    this.dialogo.disableClose = true;
    this.api
      .post<{ idAtencion: string }>('/remisiones-aph', {
        origenRemision: 'EA',
        ...(this.datos.referencia ? { referenciaOrigen: this.datos.referencia.slice(0, 50) } : {}),
        persona: Object.fromEntries(Object.entries(persona).map(([campo, valor]) => [campo, valor.trim() || null])),
        motivo: motivo.trim(),
        peligroInminente,
        ...(this.consentimiento() ? { consentimiento: this.consentimiento() } : {})
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          this.enviando.set(false);
          this.dialogo.disableClose = false;
          this.recibida.set(respuesta.idAtencion);
        },
        error: (error: ErrorAlma) => {
          this.enviando.set(false);
          this.dialogo.disableClose = false;
          const campos = Object.values(error.camposInvalidos);
          this.error.set(campos.length ? `${error.mensaje} ${campos.join(' ')}` : error.mensaje);
        }
      });
  }
}
