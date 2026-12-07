import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MaestroDto } from '../../services/listas.service';
import { ContraparteControl, ETIQUETA_CONTRAPARTE, contrapartesPedidas } from '../shared/contrapartes';
import { SpybSoloLetrasDirective, SpybSoloNumerosDirective } from '../shared/spyb-restricciones.directive';

/**
 * Datos de la **otra parte** de la situación, según el rol de la persona atendida. Nada es obligatorio:
 * se diligencia solo lo que fue posible capturar en el lugar.
 */
@Component({
  selector: 'app-contrapartes-spyb',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatRadioModule, MatSelectModule, SpybSoloLetrasDirective, SpybSoloNumerosDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (bloque of bloques(); track bloque) {
      <fieldset class="cp" [formGroup]="subgrupo(bloque)">
        <legend class="cp__titulo">Datos del {{ etiqueta[bloque] }} (opcional)</legend>

        <p class="cp__pregunta" [id]="'cp-' + bloque + '-enc'">¿Se encontró al {{ etiqueta[bloque] }} en el lugar de los hechos?</p>
        <mat-radio-group formControlName="encontrada" [attr.aria-labelledby]="'cp-' + bloque + '-enc'" class="cp__radios">
          <mat-radio-button value="SI">Sí</mat-radio-button>
          <mat-radio-button value="NO">No</mat-radio-button>
        </mat-radio-group>

        @if (subgrupo(bloque).controls['encontrada'].value === 'SI') {
          <p class="cp__pregunta" [id]="'cp-' + bloque + '-cap'">¿Fue posible capturar los datos del {{ etiqueta[bloque] }}?</p>
          <mat-radio-group formControlName="capturados" [attr.aria-labelledby]="'cp-' + bloque + '-cap'" class="cp__radios">
            <mat-radio-button value="SI">Sí</mat-radio-button>
            <mat-radio-button value="NO">No</mat-radio-button>
          </mat-radio-group>
        }

        @if (subgrupo(bloque).controls['encontrada'].value === 'SI' && subgrupo(bloque).controls['capturados'].value === 'SI') {
          <p class="cp__ayuda">Diligencie solo los datos que fue posible obtener.</p>
          <div class="cp__grid">
            <mat-form-field appearance="outline">
              <mat-label>Tipo de documento</mat-label>
              <mat-select formControlName="tipoIdentificacionId">
                <mat-option [value]="null">Sin dato</mat-option>
                @for (t of tiposDocumento(); track t.id) { <mat-option [value]="t.id">{{ t.nombre }}</mat-option> }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Número de documento</mat-label>
              <input matInput formControlName="numeroDocumento" maxlength="20" autocomplete="off" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Primer nombre</mat-label>
              <input matInput appSoloLetras formControlName="primerNombre" maxlength="60" autocomplete="off" />
              @if (subgrupo(bloque).controls['primerNombre'].invalid) { <mat-error>Solo letras.</mat-error> }
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Segundo nombre</mat-label>
              <input matInput appSoloLetras formControlName="segundoNombre" maxlength="60" autocomplete="off" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Primer apellido</mat-label>
              <input matInput appSoloLetras formControlName="primerApellido" maxlength="60" autocomplete="off" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Segundo apellido</mat-label>
              <input matInput appSoloLetras formControlName="segundoApellido" maxlength="60" autocomplete="off" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Teléfono</mat-label>
              <input matInput appSoloNumeros inputmode="numeric" formControlName="telefono" maxlength="12" autocomplete="off" />
              @if (subgrupo(bloque).controls['telefono'].invalid) { <mat-error>Solo números, de 7 a 12 dígitos.</mat-error> }
            </mat-form-field>
          </div>
        }
      </fieldset>
    }
  `,
  styles: `
    .cp { border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: var(--space-4); margin: var(--space-3) 0; }
    .cp__titulo { font-weight: 700; padding: 0 var(--space-2); }
    .cp__pregunta { margin: var(--space-2) 0 var(--space-1); font-weight: 600; }
    .cp__ayuda { color: var(--color-text-secondary); font-size: var(--font-size-sm); }
    .cp__radios { display: flex; gap: var(--space-4); }
    .cp__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); column-gap: var(--space-4); }
  `
})
export class ContrapartesSpybComponent {
  readonly grupo = input.required<FormGroup>();
  /** Código del rol de la persona atendida: decide qué bloques se ven. */
  readonly rol = input<string | null>(null);
  readonly tiposDocumento = input<MaestroDto[]>([]);

  protected readonly etiqueta = ETIQUETA_CONTRAPARTE;
  protected readonly bloques = computed<ContraparteControl[]>(() => contrapartesPedidas(this.rol()));

  protected subgrupo(bloque: ContraparteControl): FormGroup {
    return this.grupo().get(bloque) as FormGroup;
  }
}
