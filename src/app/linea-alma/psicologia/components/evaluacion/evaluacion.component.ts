import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { DescripcionCampos } from '../../../../core/a11y/errores-formulario';
import { CatalogosAlmaService } from '../../../shared/catalogos/catalogos-alma.service';
import { EtiquetaCampoComponent } from '../../../shared/components/etiqueta-campo/etiqueta-campo.component';
import { mensajeDeError } from '../../../shared/http/errores-servidor';
import { DiagnosticoDto, EvaluacionDto } from '../../../shared/types/alma-psicologia-dto';
import { ItemCatalogo } from '../../../shared/types/alma.types';
import { DiagnosticosService, MIN_BUSQUEDA_DIAGNOSTICO } from '../../services/diagnosticos.service';

/** Topes del contrato propuesto (§6.2): antecedentes y análisis, de 10 a 4000 caracteres. */
export const MIN_TEXTO_EVALUACION = 10;
export const MAX_TEXTO_EVALUACION = 4000;

export type GrupoEvaluacion = FormGroup<{
  antecedentes: FormControl<string>;
  diagnosticoPrincipal: FormControl<string>;
  tipoDiagnostico: FormControl<string>;
  analisis: FormControl<string>;
}>;

const MUY_CORTO = `Escriba al menos ${MIN_TEXTO_EVALUACION} caracteres o deje el campo vacío.`;
const MUY_LARGO = `Es demasiado largo: el máximo es de ${MAX_TEXTO_EVALUACION} caracteres.`;

export const CAMPOS_EVALUACION: DescripcionCampos = {
  antecedentes: { etiqueta: 'Antecedentes', mensajes: { minlength: MUY_CORTO, maxlength: MUY_LARGO } },
  tipoDiagnostico: { etiqueta: 'Tipo de diagnóstico', mensajes: { required: 'Indique el tipo de diagnóstico.' } },
  analisis: { etiqueta: 'Análisis', mensajes: { minlength: MUY_CORTO, maxlength: MUY_LARGO } }
};

/**
 * Formulario de la evaluación. Todo es opcional; el tipo de diagnóstico es obligatorio solo si hay
 * diagnóstico y se limpia cuando se quita.
 */
export function crearGrupoEvaluacion(): GrupoEvaluacion {
  const texto = (): FormControl<string> =>
    new FormControl('', { nonNullable: true, validators: [Validators.minLength(MIN_TEXTO_EVALUACION), Validators.maxLength(MAX_TEXTO_EVALUACION)] });
  const grupo: GrupoEvaluacion = new FormGroup({
    antecedentes: texto(),
    diagnosticoPrincipal: new FormControl('', { nonNullable: true }),
    tipoDiagnostico: new FormControl('', { nonNullable: true }),
    analisis: texto()
  });
  const { diagnosticoPrincipal, tipoDiagnostico } = grupo.controls;
  diagnosticoPrincipal.valueChanges.subscribe((codigo) => {
    tipoDiagnostico.setValidators(codigo ? [Validators.required] : []);
    if (!codigo && tipoDiagnostico.value) tipoDiagnostico.setValue('', { emitEvent: false });
    tipoDiagnostico.updateValueAndValidity({ emitEvent: false });
  });
  return grupo;
}

/** Valores del formulario → bloque `evaluacion` del contrato. `null` si no se diligenció nada. */
export function construirEvaluacion(valores: ReturnType<GrupoEvaluacion['getRawValue']>): EvaluacionDto | null {
  const limpio = (v: string): string | null => (v.trim() ? v.trim() : null);
  const evaluacion: EvaluacionDto = {
    antecedentes: limpio(valores.antecedentes),
    diagnosticoPrincipal: limpio(valores.diagnosticoPrincipal),
    tipoDiagnostico: valores.diagnosticoPrincipal ? limpio(valores.tipoDiagnostico) : null,
    analisis: limpio(valores.analisis)
  };
  return Object.values(evaluacion).some((v) => v !== null) ? evaluacion : null;
}

/**
 * Evaluación del Formulario Violeta (plan 2026-12-04, F4): antecedentes, diagnóstico principal,
 * tipo de diagnóstico y análisis.
 *
 * El diagnóstico **solo admite valores del catálogo**: se busca por código o nombre y el control
 * guarda el código únicamente cuando se elige una opción de la lista. Lo que se escribe en el
 * buscador sin elegir no se guarda.
 */
@Component({
  selector: 'app-evaluacion',
  imports: [ReactiveFormsModule, MatAutocompleteModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, EtiquetaCampoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }
    .ev__elegido {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
      margin: 0;
      padding: var(--space-2) var(--space-3);
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-md);
      background: var(--color-bg-subtle);
    }
    .ev__codigo {
      font-weight: 700;
    }
    .ev__nota {
      margin: 0;
      color: var(--color-text-secondary);
    }
  `,
  template: `
    <div [formGroup]="grupo()" class="spyb-campo">
      <app-etiqueta-campo texto="Antecedentes" [para]="prefijoId() + '-antecedentes'" ayuda="Antecedentes personales, familiares o de atención que ayuden a entender la situación." />
      <mat-form-field appearance="outline">
        <textarea matInput [id]="prefijoId() + '-antecedentes'" formControlName="antecedentes" rows="4" [attr.maxlength]="maximo" autocomplete="off"></textarea>
        @if (error('antecedentes', 'Antecedentes'); as e) { <mat-error>{{ e }}</mat-error> }
      </mat-form-field>
    </div>

    <div class="spyb-campo">
      <app-etiqueta-campo
        texto="Diagnóstico principal"
        [para]="prefijoId() + '-diagnosticoPrincipal'"
        ayuda="Busque por código o por nombre y elija una opción de la lista. Solo se guarda un diagnóstico del catálogo."
      />
      @if (elegido(); as d) {
        <p class="ev__elegido" [id]="prefijoId() + '-diagnosticoPrincipal'" tabindex="-1">
          <span><span class="ev__codigo">{{ d.codigo }}</span> · {{ d.nombre }}</span>
          @if (!grupo().disabled) {
            <button type="button" class="boton boton--secundario" (click)="quitar()">
              <mat-icon aria-hidden="true">close</mat-icon>
              Quitar diagnóstico
            </button>
          }
        </p>
      } @else {
        <mat-form-field appearance="outline">
          <input
            matInput
            type="text"
            [id]="prefijoId() + '-diagnosticoPrincipal'"
            [formControl]="busqueda"
            [matAutocomplete]="auto"
            placeholder="Ej: Z733 o estrés"
            autocomplete="off"
          />
          <mat-autocomplete #auto="matAutocomplete" (optionSelected)="elegir($event.option.value)">
            @for (d of resultados(); track d.codigo) {
              <mat-option [value]="d">{{ d.codigo }} · {{ d.nombre }}</mat-option>
            }
          </mat-autocomplete>
          <mat-hint>{{ ayudaBusqueda() }}</mat-hint>
        </mat-form-field>
      }
    </div>

    <div [formGroup]="grupo()" class="spyb-grid">
      @if (elegido()) {
        <div class="spyb-campo">
          <app-etiqueta-campo texto="Tipo de diagnóstico" [para]="prefijoId() + '-tipoDiagnostico'" [obligatorio]="true" />
          <mat-form-field appearance="outline">
            <mat-select formControlName="tipoDiagnostico" [id]="prefijoId() + '-tipoDiagnostico'" placeholder="Seleccione una opción">
              @for (item of tiposDiagnostico(); track item.codigo) {
                <mat-option [value]="item.codigo">{{ item.etiqueta }}</mat-option>
              }
            </mat-select>
            @if (error('tipoDiagnostico', 'El tipo de diagnóstico'); as e) { <mat-error>{{ e }}</mat-error> }
          </mat-form-field>
        </div>
      }
    </div>

    <div [formGroup]="grupo()" class="spyb-campo">
      <app-etiqueta-campo texto="Análisis" [para]="prefijoId() + '-analisis'" ayuda="Lectura profesional de la situación, en lenguaje neutro." />
      <mat-form-field appearance="outline">
        <textarea matInput [id]="prefijoId() + '-analisis'" formControlName="analisis" rows="4" [attr.maxlength]="maximo" autocomplete="off"></textarea>
        @if (error('analisis', 'Análisis'); as e) { <mat-error>{{ e }}</mat-error> }
      </mat-form-field>
    </div>
  `
})
export class EvaluacionComponent implements OnInit {
  private readonly diagnosticos = inject(DiagnosticosService);
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly grupo = input.required<GrupoEvaluacion>();
  readonly prefijoId = input('evaluacion');

  protected readonly maximo = MAX_TEXTO_EVALUACION;
  /** Texto del buscador. No hace parte del registro: solo sirve para encontrar el diagnóstico. */
  protected readonly busqueda = new FormControl<string | DiagnosticoDto>('', { nonNullable: true });
  protected readonly resultados = signal<DiagnosticoDto[]>([]);
  protected readonly elegido = signal<DiagnosticoDto | null>(null);
  protected readonly tiposDiagnostico = signal<ItemCatalogo[]>([]);
  protected readonly ayudaBusqueda = signal(`Escriba al menos ${MIN_BUSQUEDA_DIAGNOSTICO} caracteres y elija de la lista.`);

  ngOnInit(): void {
    const control = this.grupo().controls.diagnosticoPrincipal;
    if (this.grupo().disabled) this.busqueda.disable();
    this.sincronizarElegido(control.value);
    // El borrador se restaura con `patchValue`: el código llega sin su nombre y hay que buscarlo.
    control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((codigo) => this.sincronizarElegido(codigo));

    this.busqueda.valueChanges
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((valor) => {
          const texto = typeof valor === 'string' ? valor : '';
          if (texto.trim().length < MIN_BUSQUEDA_DIAGNOSTICO) return of<DiagnosticoDto[] | null>([]);
          return this.diagnosticos.buscar(texto).pipe(catchError(() => of<DiagnosticoDto[] | null>(null)));
        }),
        tap((items) => {
          const texto = typeof this.busqueda.value === 'string' ? this.busqueda.value.trim() : '';
          if (items === null) this.ayudaBusqueda.set('No pudimos consultar el catálogo de diagnósticos. Intente de nuevo en un momento.');
          else if (texto.length >= MIN_BUSQUEDA_DIAGNOSTICO && items.length === 0) this.ayudaBusqueda.set('Ningún diagnóstico coincide. Pruebe con otro código o nombre.');
          else this.ayudaBusqueda.set(`Escriba al menos ${MIN_BUSQUEDA_DIAGNOSTICO} caracteres y elija de la lista.`);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({ next: (items) => this.resultados.set(items ?? []), error: () => this.resultados.set([]) });

    this.catalogos.obtener('tipos-diagnostico').subscribe({
      next: (items) => this.tiposDiagnostico.set(items),
      error: () => this.catalogos.invalidar('tipos-diagnostico')
    });
  }

  protected elegir(diagnostico: DiagnosticoDto): void {
    this.elegido.set(diagnostico);
    const control = this.grupo().controls.diagnosticoPrincipal;
    control.setValue(diagnostico.codigo);
    control.markAsDirty();
    this.busqueda.setValue('', { emitEvent: false });
    this.resultados.set([]);
  }

  protected quitar(): void {
    this.elegido.set(null);
    const control = this.grupo().controls.diagnosticoPrincipal;
    control.setValue('');
    control.markAsDirty();
  }

  protected error(control: string, etiqueta: string): string | null {
    return mensajeDeError(this.grupo().get(control), etiqueta);
  }

  private sincronizarElegido(codigo: string): void {
    if (!codigo) {
      this.elegido.set(null);
      return;
    }
    if (this.elegido()?.codigo === codigo) return;
    this.diagnosticos.porCodigo(codigo).subscribe({
      // Un código que ya no está en el catálogo se muestra tal cual: es un dato registrado, no se borra en silencio.
      next: (diagnostico) => this.elegido.set(diagnostico ?? { codigo, nombre: 'Diagnóstico fuera del catálogo vigente' }),
      error: () => this.elegido.set({ codigo, nombre: 'No pudimos consultar el nombre del diagnóstico' })
    });
  }
}
