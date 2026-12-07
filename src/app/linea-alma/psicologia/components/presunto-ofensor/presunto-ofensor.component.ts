import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DescripcionCampos } from '../../../../core/a11y/errores-formulario';
import { SpybSoloLetrasDirective } from '../../../../seguridad-personas-bienes/shared/spyb-restricciones.directive';
import { REGEX_LETRAS, noSoloEspacios } from '../../../../seguridad-personas-bienes/shared/spyb-validadores';
import { bloqueActivo } from '../../../shared/bloques/bloques-alma';
import { CatalogosAlmaService } from '../../../shared/catalogos/catalogos-alma.service';
import { separarNombre, unirNombre } from '../../../shared/components/caracterizacion-form/caracterizacion-campos';
import { EtiquetaCampoComponent } from '../../../shared/components/etiqueta-campo/etiqueta-campo.component';
import { mensajeDeError } from '../../../shared/http/errores-servidor';
import { PresuntoAgresorDto } from '../../../shared/types/alma-psicologia-dto';
import { ItemCatalogo } from '../../../shared/types/alma.types';

type Convivencia = '' | 'SI' | 'NO';

/** Vínculo con la víctima que abre el texto «¿Cuál?». */
const VINCULO_OTRO = 'OTRO';

export type GrupoPresuntoOfensor = FormGroup<{
  primerNombre: FormControl<string>;
  segundoNombre: FormControl<string>;
  primerApellido: FormControl<string>;
  segundoApellido: FormControl<string>;
  vinculo: FormControl<string>;
  vinculoOtro: FormControl<string>;
  vinculoUdea: FormControl<string>;
  convivencia: FormControl<Convivencia>;
  observaciones: FormControl<string>;
}>;

export type ValoresPresuntoOfensor = ReturnType<GrupoPresuntoOfensor['getRawValue']>;

export const CAMPOS_PRESUNTO_OFENSOR: DescripcionCampos = {
  primerNombre: { etiqueta: 'Primer nombre del presunto ofensor' },
  segundoNombre: { etiqueta: 'Segundo nombre del presunto ofensor' },
  primerApellido: { etiqueta: 'Primer apellido del presunto ofensor' },
  segundoApellido: { etiqueta: 'Segundo apellido del presunto ofensor' },
  vinculoOtro: {
    etiqueta: '¿Cuál vínculo?',
    mensajes: { required: 'Indique cuál es el vínculo.', soloEspacios: 'Indique cuál es el vínculo.', minlength: 'Escriba al menos 3 caracteres.', maxlength: 'El máximo es de 100 caracteres.' }
  },
  observaciones: { etiqueta: 'Observaciones del presunto ofensor' }
};

/** Formulario del presunto ofensor. Todo es opcional, salvo «¿Cuál?» cuando el vínculo es «Otro». */
export function crearGrupoPresuntoOfensor(): GrupoPresuntoOfensor {
  const nombre = (): FormControl<string> => new FormControl('', { nonNullable: true, validators: [Validators.maxLength(60), Validators.pattern(REGEX_LETRAS)] });
  return new FormGroup({
    primerNombre: nombre(),
    segundoNombre: nombre(),
    primerApellido: nombre(),
    segundoApellido: nombre(),
    vinculo: new FormControl('', { nonNullable: true }),
    // Formulario Violeta: «¿Cuál?» (obligatorio solo si el vínculo es «Otro») y vínculo con la UdeA.
    vinculoOtro: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(100)] }),
    vinculoUdea: new FormControl('', { nonNullable: true }),
    convivencia: new FormControl<Convivencia>('', { nonNullable: true }),
    observaciones: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(1000)] })
  });
}

/** Valores del formulario → `presuntoAgresor` del contrato. `null` si no se diligenció nada. */
export function construirPresuntoOfensor(valores: ValoresPresuntoOfensor, conViolencias: boolean): PresuntoAgresorDto | null {
  const vacioNulo = (v: string): string | null => (v.trim() ? v.trim() : null);
  if (!Object.values(valores).some((v) => String(v).trim())) return null;
  const ofensor: PresuntoAgresorDto = {
    nombres: unirNombre(valores.primerNombre, valores.segundoNombre),
    apellidos: unirNombre(valores.primerApellido, valores.segundoApellido),
    vinculo: vacioNulo(valores.vinculo),
    convivencia: valores.convivencia === 'SI' ? true : valores.convivencia === 'NO' ? false : null,
    observaciones: vacioNulo(valores.observaciones)
  };
  if (conViolencias) {
    ofensor.vinculoOtro = valores.vinculo === VINCULO_OTRO ? vacioNulo(valores.vinculoOtro) : null;
    ofensor.vinculoUdea = vacioNulo(valores.vinculoUdea);
  }
  return ofensor;
}

/** `presuntoAgresor` del contrato → valores del formulario (para precargar un control). */
export function valoresPresuntoOfensor(ofensor: PresuntoAgresorDto | null | undefined): ValoresPresuntoOfensor {
  const nombre = separarNombre(ofensor?.nombres);
  const apellido = separarNombre(ofensor?.apellidos);
  return {
    primerNombre: nombre.primero,
    segundoNombre: nombre.segundo,
    primerApellido: apellido.primero,
    segundoApellido: apellido.segundo,
    vinculo: ofensor?.vinculo ?? '',
    vinculoOtro: ofensor?.vinculoOtro ?? '',
    vinculoUdea: ofensor?.vinculoUdea ?? '',
    convivencia: ofensor?.convivencia === true ? 'SI' : ofensor?.convivencia === false ? 'NO' : '',
    observaciones: ofensor?.observaciones ?? ''
  };
}

/**
 * Presunto ofensor del Formulario Violeta. De presentación: el grupo lo posee el padre
 * (`crearGrupoPresuntoOfensor()`), así lo comparten el primer contacto y los controles de
 * seguimiento. Aplica aquí la regla de «¿Cuál?» y carga sus dos catálogos; si un catálogo falla, el
 * campo queda en «Sin dato» y no bloquea.
 */
@Component({
  selector: 'app-presunto-ofensor',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, EtiquetaCampoComponent, SpybSoloLetrasDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [formGroup]="grupo()">
      <div class="spyb-grid">
        <div class="spyb-campo">
          <app-etiqueta-campo texto="Primer nombre" [para]="id('primerNombre')" />
          <mat-form-field appearance="outline">
            <input matInput appSoloLetras [id]="id('primerNombre')" formControlName="primerNombre" maxlength="60" placeholder="Ej: Juan" autocomplete="off" />
            @if (error('primerNombre', 'Primer nombre'); as e) { <mat-error>{{ e }}</mat-error> }
          </mat-form-field>
        </div>
        <div class="spyb-campo">
          <app-etiqueta-campo texto="Segundo nombre" [para]="id('segundoNombre')" />
          <mat-form-field appearance="outline">
            <input matInput appSoloLetras [id]="id('segundoNombre')" formControlName="segundoNombre" maxlength="60" placeholder="Ej: Carlos" autocomplete="off" />
            @if (error('segundoNombre', 'Segundo nombre'); as e) { <mat-error>{{ e }}</mat-error> }
          </mat-form-field>
        </div>
        <div class="spyb-campo">
          <app-etiqueta-campo texto="Primer apellido" [para]="id('primerApellido')" />
          <mat-form-field appearance="outline">
            <input matInput appSoloLetras [id]="id('primerApellido')" formControlName="primerApellido" maxlength="60" placeholder="Ej: Pérez" autocomplete="off" />
            @if (error('primerApellido', 'Primer apellido'); as e) { <mat-error>{{ e }}</mat-error> }
          </mat-form-field>
        </div>
        <div class="spyb-campo">
          <app-etiqueta-campo texto="Segundo apellido" [para]="id('segundoApellido')" />
          <mat-form-field appearance="outline">
            <input matInput appSoloLetras [id]="id('segundoApellido')" formControlName="segundoApellido" maxlength="60" placeholder="Ej: Gómez" autocomplete="off" />
            @if (error('segundoApellido', 'Segundo apellido'); as e) { <mat-error>{{ e }}</mat-error> }
          </mat-form-field>
        </div>
        <div class="spyb-campo">
          <app-etiqueta-campo texto="Vínculo con la persona" [para]="id('vinculo')" ayuda="Qué relación tiene el presunto agresor con la persona atendida." />
          <mat-form-field appearance="outline">
            <mat-select [id]="id('vinculo')" formControlName="vinculo" placeholder="Seleccione una opción">
              <mat-option value="">Sin dato</mat-option>
              @for (v of vinculos(); track v.codigo) {
                <mat-option [value]="v.codigo">{{ v.etiqueta }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
        @if (vinculoEsOtro()) {
          <div class="spyb-campo">
            <app-etiqueta-campo texto="¿Cuál vínculo?" [para]="id('vinculoOtro')" [obligatorio]="true" />
            <mat-form-field appearance="outline">
              <input matInput [id]="id('vinculoOtro')" formControlName="vinculoOtro" maxlength="100" placeholder="Ej: Vecino" autocomplete="off" />
              @if (error('vinculoOtro', 'El vínculo'); as e) { <mat-error>{{ e }}</mat-error> }
            </mat-form-field>
          </div>
        }
        @if (conViolencias) {
          <div class="spyb-campo">
            <app-etiqueta-campo texto="Vínculo con la UdeA" [para]="id('vinculoUdea')" ayuda="Relación del presunto ofensor con la Universidad de Antioquia." />
            <mat-form-field appearance="outline">
              <mat-select [id]="id('vinculoUdea')" formControlName="vinculoUdea" placeholder="Seleccione una opción">
                <mat-option value="">Sin dato</mat-option>
                @for (v of vinculosUdea(); track v.codigo) {
                  <mat-option [value]="v.codigo">{{ v.etiqueta }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>
        }
        <div class="spyb-campo">
          <app-etiqueta-campo texto="¿Conviven?" [para]="id('convivencia')" ayuda="Si la persona atendida y el presunto agresor viven juntos." />
          <mat-form-field appearance="outline">
            <mat-select [id]="id('convivencia')" formControlName="convivencia" placeholder="Seleccione una opción">
              <mat-option value="">Sin dato</mat-option>
              <mat-option value="SI">Sí</mat-option>
              <mat-option value="NO">No</mat-option>
            </mat-select>
          </mat-form-field>
        </div>
      </div>
      <div class="spyb-campo">
        <app-etiqueta-campo texto="Observaciones" [para]="id('observaciones')" />
        <mat-form-field appearance="outline">
          <textarea matInput [id]="id('observaciones')" formControlName="observaciones" rows="3" maxlength="1000" placeholder="Ej: Datos que la persona quiso contar sobre el presunto agresor." autocomplete="off"></textarea>
          @if (error('observaciones', 'Las observaciones'); as e) { <mat-error>{{ e }}</mat-error> }
        </mat-form-field>
      </div>
    </div>
  `
})
export class PresuntoOfensorComponent implements OnInit {
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly destruir = inject(DestroyRef);

  readonly grupo = input.required<GrupoPresuntoOfensor>();
  /** Prefijo del `id` de cada campo: el resumen de errores salta a `<prefijo>-<control>`. */
  readonly prefijoId = input('pc-agr');

  protected readonly conViolencias = bloqueActivo('violencias');
  protected readonly vinculos = signal<ItemCatalogo[]>([]);
  protected readonly vinculosUdea = signal<ItemCatalogo[]>([]);
  protected readonly vinculoEsOtro = signal(false);

  ngOnInit(): void {
    const vinculo = this.grupo().controls.vinculo;
    this.aplicarReglaVinculoOtro(vinculo.value);
    vinculo.valueChanges.pipe(takeUntilDestroyed(this.destruir)).subscribe((valor) => this.aplicarReglaVinculoOtro(valor));
    this.catalogos.obtener('vinculos-agresor').subscribe({
      next: (items) => this.vinculos.set(items),
      // El vínculo es opcional: sin catálogo queda «Sin dato» y no bloquea.
      error: () => undefined
    });
    if (this.conViolencias) {
      this.catalogos.obtener('vinculos-agresor-udea').subscribe({
        next: (items) => this.vinculosUdea.set(items),
        error: () => undefined
      });
    }
  }

  protected id(control: string): string {
    return `${this.prefijoId()}-${control}`;
  }

  protected error(control: keyof ValoresPresuntoOfensor, etiqueta: string): string | null {
    return mensajeDeError(this.grupo().controls[control], etiqueta);
  }

  private aplicarReglaVinculoOtro(vinculo: string): void {
    const esOtro = this.conViolencias && vinculo === VINCULO_OTRO;
    const control = this.grupo().controls.vinculoOtro;
    control.setValidators(esOtro ? [Validators.required, noSoloEspacios, Validators.minLength(3), Validators.maxLength(100)] : [Validators.maxLength(100)]);
    if (!esOtro && control.value) control.setValue('', { emitEvent: false });
    control.updateValueAndValidity({ emitEvent: false });
    this.vinculoEsOtro.set(esOtro);
  }
}
