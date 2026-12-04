import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { DescripcionCampos } from '../../../../core/a11y/errores-formulario';
import { CatalogosAlmaService } from '../../../shared/catalogos/catalogos-alma.service';
import { EtiquetaCampoComponent } from '../../../shared/components/etiqueta-campo/etiqueta-campo.component';
import { mensajeDeError } from '../../../shared/http/errores-servidor';
import { ContextoHechosDto } from '../../../shared/types/alma-psicologia-dto';
import { ItemCatalogo, NombreCatalogo } from '../../../shared/types/alma.types';

type SiNo = '' | 'SI' | 'NO';

export type GrupoContextoHechos = FormGroup<{
  ambito: FormControl<string>;
  lugar: FormControl<string>;
  enActividadMisional: FormControl<SiNo>;
  actividadMisional: FormControl<string>;
}>;

export const CAMPOS_CONTEXTO_HECHOS: DescripcionCampos = {
  actividadMisional: { etiqueta: 'Actividad misional', mensajes: { required: 'Indique en cuál actividad misional ocurrieron los hechos.' } }
};

/**
 * Formulario del contexto de los hechos. Todo es opcional, salvo «¿cuál actividad?» cuando se
 * responde que los hechos ocurrieron en una actividad misional (regla del §6.2 del plan).
 */
export function crearGrupoContextoHechos(): GrupoContextoHechos {
  const grupo: GrupoContextoHechos = new FormGroup({
    ambito: new FormControl('', { nonNullable: true }),
    lugar: new FormControl('', { nonNullable: true }),
    enActividadMisional: new FormControl<SiNo>('', { nonNullable: true }),
    actividadMisional: new FormControl('', { nonNullable: true })
  });
  const { enActividadMisional, actividadMisional } = grupo.controls;
  enActividadMisional.valueChanges.subscribe((valor) => {
    actividadMisional.setValidators(valor === 'SI' ? [Validators.required] : []);
    if (valor !== 'SI' && actividadMisional.value) actividadMisional.setValue('', { emitEvent: false });
    actividadMisional.updateValueAndValidity({ emitEvent: false });
  });
  return grupo;
}

/** Valores del formulario → bloque `contextoHechos` del contrato. `null` si no se diligenció nada. */
export function construirContextoHechos(valores: ReturnType<GrupoContextoHechos['getRawValue']>): ContextoHechosDto | null {
  const enActividadMisional = valores.enActividadMisional === 'SI' ? true : valores.enActividadMisional === 'NO' ? false : null;
  const contexto: ContextoHechosDto = {
    ambito: valores.ambito || null,
    lugar: valores.lugar || null,
    enActividadMisional,
    actividadMisional: enActividadMisional ? valores.actividadMisional || null : null
  };
  return Object.values(contexto).some((v) => v !== null) ? contexto : null;
}

/**
 * Contexto de los hechos del Formulario Violeta (plan 2026-12-04, F3): ámbito, lugar, si ocurrieron
 * en una actividad misional y cuál. De presentación: el grupo lo posee el padre
 * (`crearGrupoContextoHechos()`), así se puede usar fuera del primer contacto.
 */
@Component({
  selector: 'app-contexto-hechos',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatSelectModule, EtiquetaCampoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="spyb-grid" [formGroup]="grupo()">
      <div class="spyb-campo">
        <app-etiqueta-campo texto="Ámbito de los hechos" [para]="prefijoId() + '-ambito'" />
        <mat-form-field appearance="outline">
          <mat-select formControlName="ambito" [id]="prefijoId() + '-ambito'" placeholder="Seleccione una opción">
            <mat-option value="">Sin dato</mat-option>
            @for (item of opciones()['ambitos-hecho'] ?? []; track item.codigo) {
              <mat-option [value]="item.codigo">{{ item.etiqueta }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>
      <div class="spyb-campo">
        <app-etiqueta-campo texto="Lugar de ocurrencia" [para]="prefijoId() + '-lugar'" />
        <mat-form-field appearance="outline">
          <mat-select formControlName="lugar" [id]="prefijoId() + '-lugar'" placeholder="Seleccione una opción">
            <mat-option value="">Sin dato</mat-option>
            @for (item of opciones()['lugares-ocurrencia'] ?? []; track item.codigo) {
              <mat-option [value]="item.codigo">{{ item.etiqueta }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>
      <div class="spyb-campo">
        <app-etiqueta-campo
          texto="¿Ocurrió en una actividad misional?"
          [para]="prefijoId() + '-enActividadMisional'"
          ayuda="Si los hechos pasaron durante una actividad de docencia, investigación o extensión de la Universidad."
        />
        <mat-form-field appearance="outline">
          <mat-select formControlName="enActividadMisional" [id]="prefijoId() + '-enActividadMisional'" placeholder="Seleccione una opción">
            <mat-option value="">Sin dato</mat-option>
            <mat-option value="SI">Sí</mat-option>
            <mat-option value="NO">No</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      @if (enActividad() === 'SI') {
        <div class="spyb-campo">
          <app-etiqueta-campo texto="¿En cuál actividad?" [para]="prefijoId() + '-actividadMisional'" [obligatorio]="true" />
          <mat-form-field appearance="outline">
            <mat-select formControlName="actividadMisional" [id]="prefijoId() + '-actividadMisional'" placeholder="Seleccione una opción">
              @for (item of opciones()['actividades-misionales'] ?? []; track item.codigo) {
                <mat-option [value]="item.codigo">{{ item.etiqueta }}</mat-option>
              }
            </mat-select>
            @if (error('actividadMisional', 'La actividad misional'); as e) {
              <mat-error>{{ e }}</mat-error>
            }
          </mat-form-field>
        </div>
      }
    </div>
  `
})
export class ContextoHechosComponent implements OnInit {
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly grupo = input.required<GrupoContextoHechos>();
  readonly prefijoId = input('contexto');

  protected readonly opciones = signal<Partial<Record<NombreCatalogo, ItemCatalogo[]>>>({});
  protected readonly enActividad = signal<SiNo>('');

  ngOnInit(): void {
    const control = this.grupo().controls.enActividadMisional;
    this.enActividad.set(control.value);
    control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((valor) => this.enActividad.set(valor));
    // `patchValue` del borrador no pasa por el control uno a uno: se vuelve a leer al cambiar el grupo.
    this.grupo().valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.enActividad.set(control.value));

    for (const nombre of ['ambitos-hecho', 'lugares-ocurrencia', 'actividades-misionales'] as const) {
      this.catalogos.obtener(nombre).subscribe({
        next: (items) => this.opciones.update((actual) => ({ ...actual, [nombre]: items })),
        // Los campos son opcionales: sin el catálogo quedan en «Sin dato».
        error: () => this.catalogos.invalidar(nombre)
      });
    }
  }

  protected error(control: string, etiqueta: string): string | null {
    return mensajeDeError(this.grupo().get(control), etiqueta);
  }
}
