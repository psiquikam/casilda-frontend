import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { SpybSoloLetrasDirective } from '../../../../seguridad-personas-bienes/shared/spyb-restricciones.directive';
import { EtiquetaCampoComponent } from '../etiqueta-campo/etiqueta-campo.component';
import { CatalogosAlmaService } from '../../catalogos/catalogos-alma.service';
import { bloqueActivo } from '../../bloques/bloques-alma';
import { mensajeDeError } from '../../http/errores-servidor';
import { ItemCatalogo } from '../../types/alma.types';
import { environment } from '../../../../../environments/environment';
import {
  CampoCaracterizacion,
  ControlCaracterizacion,
  PerfilCaracterizacion,
  SECCIONES_CARACTERIZACION,
  SeccionCaracterizacion,
  TITULO_SECCION,
  ValoresCaracterizacion,
  alternarOpcion,
  campoAplica,
  camposPara,
  caracterizacionAmpliadaPara,
  edadDesde,
  MAX_DIGITOS_TELEFONO,
  mensajeTelefono
} from './caracterizacion-campos';

/**
 * `CaracterizacionForm` — variables sociodemográficas homologadas con Equipo de Atención
 * (RF-ALMA-006). **Frontera F4**: lo consume también Psicología en el primer contacto (J-1.4).
 *
 * Es de presentación: el formulario lo posee el padre (`crearGrupoCaracterizacion()`), que
 * decide cuándo guardar. El `autocomplete` es `off`: son datos de una tercera persona que el
 * navegador no debe memorizar (regla 9 de `CLAUDE.md`).
 *
 * `perfil` decide qué se ofrece: APH ve los campos de siempre, en una sola rejilla. Psicología, con
 * la bandera `caracterizacionAmpliada`, ve además los del Formulario Violeta agrupados en secciones
 * plegables. Los datos sensibles (sexo, orientación sexual, discapacidad, salud) **nunca** llegan a APH.
 */
@Component({
  selector: 'app-caracterizacion-form',
  imports: [NgTemplateOutlet, ReactiveFormsModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule, EtiquetaCampoComponent, SpybSoloLetrasDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .car__seccion {
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-md);
      margin-block-end: var(--space-3);
      padding: 0 var(--space-4);
    }
    .car__seccion > summary {
      cursor: pointer;
      font-weight: 600;
      min-height: 44px;
      display: flex;
      align-items: center;
    }
    .car__seccion > summary:focus-visible {
      outline: var(--focus-ring);
      outline-offset: 2px;
    }
    .car__seccion[open] > summary {
      margin-block-end: var(--space-2);
    }
    .car__multiple {
      border: 0;
      margin: 0;
      min-width: 0;
      padding: 0;
    }
    .car__multiple > legend {
      padding: 0;
    }
    .car__ayuda {
      color: var(--color-text-secondary);
      font-size: var(--font-size-sm);
      margin: 0 0 var(--space-2);
    }
    .car__opciones {
      display: grid;
      gap: 0 var(--space-4);
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    }
    .car__opciones:focus-visible {
      outline: var(--focus-ring);
      outline-offset: 2px;
    }
  `,
  template: `
    <div [formGroup]="grupo()">
      @if (ampliada()) {
        @for (seccion of secciones(); track seccion.id) {
          <details class="car__seccion" [open]="seccionAbierta(seccion.id)">
            <summary>{{ seccion.titulo }}</summary>
            <div class="spyb-grid">
              @for (campo of seccion.campos; track campo.control) {
                <ng-container *ngTemplateOutlet="plantillaCampo; context: { $implicit: campo }" />
              }
            </div>
          </details>
        }
      } @else {
        <div class="spyb-grid">
          @for (campo of campos(); track campo.control) {
            <ng-container *ngTemplateOutlet="plantillaCampo; context: { $implicit: campo }" />
          }
        </div>
      }

      <ng-template #plantillaCampo let-campo>
        @if (campo.tipo === 'multiple') {
          <fieldset class="spyb-campo col-span-full car__multiple">
            <legend class="spyb-campo__etiqueta">{{ campo.etiqueta }}</legend>
            @if (campo.ayuda) {
              <p class="car__ayuda" [id]="prefijoId() + '-' + campo.control + '-ayuda'">{{ campo.ayuda }}</p>
            }
            <div class="car__opciones" [id]="prefijoId() + '-' + campo.control" tabindex="-1" [attr.aria-describedby]="campo.ayuda ? prefijoId() + '-' + campo.control + '-ayuda' : null">
              @for (item of opcionesDe(campo); track item.codigo) {
                <mat-checkbox [checked]="marcada(campo, item.codigo)" [disabled]="deshabilitado(campo)" (change)="alternar(campo, item.codigo, $event.checked)">{{ item.etiqueta }}</mat-checkbox>
              } @empty {
                <p class="car__ayuda">No hay opciones disponibles en este momento.</p>
              }
            </div>
          </fieldset>
        } @else if (aplica(campo.control)) {
          <div class="spyb-campo">
            <app-etiqueta-campo [texto]="campo.etiqueta" [para]="prefijoId() + '-' + campo.control" [obligatorio]="esObligatorio(campo)" [ayuda]="campo.ayuda ?? ''" />
            <mat-form-field appearance="outline">
              @if (campo.tipo === 'catalogo') {
                <mat-select [formControlName]="campo.control" [id]="prefijoId() + '-' + campo.control" placeholder="Seleccione una opción">
                  <mat-option [value]="''">Sin dato</mat-option>
                  @for (item of opcionesDe(campo); track item.codigo) {
                    <mat-option [value]="item.codigo">{{ item.etiqueta }}</mat-option>
                  }
                </mat-select>
              } @else if (campo.tipo === 'nombre') {
                <input matInput appSoloLetras [formControlName]="campo.control" [id]="prefijoId() + '-' + campo.control" [maxlength]="campo.maxLength ?? 50" [placeholder]="campo.placeholder ?? ''" autocomplete="off" />
              } @else {
                <input
                  matInput
                  [formControlName]="campo.control"
                  [id]="prefijoId() + '-' + campo.control"
                  [type]="campo.tipo === 'correo' ? 'email' : campo.tipo === 'telefono' ? 'tel' : campo.tipo === 'fecha' ? 'date' : 'text'"
                  [attr.inputmode]="campo.tipo === 'telefono' ? 'tel' : null"
                  [attr.max]="campo.tipo === 'fecha' ? hoy : null"
                  [attr.maxlength]="campo.tipo === 'fecha' || campo.tipo === 'telefono' ? null : (campo.maxLength ?? null)"
                  (input)="alEscribir(campo)"
                  [placeholder]="campo.placeholder ?? ''"
                  autocomplete="off"
                />
              }
              @if (campo.control === 'fechaNacimiento' && edad() !== null) {
                <mat-hint>Edad: {{ edad() }} {{ edad() === 1 ? 'año' : 'años' }} (calculada, no se guarda).</mat-hint>
              }
              @if (error(campo); as mensaje) {
                <mat-error>{{ mensaje }}</mat-error>
              }
            </mat-form-field>
          </div>
        }
      </ng-template>
    </div>
  `
})
export class CaracterizacionFormComponent implements OnInit {
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly grupo = input.required<FormGroup>();
  /** Los `id` de los controles son `${prefijoId}-${control}`, para el resumen de errores. */
  readonly prefijoId = input('caracterizacion');
  /** Quién diligencia. Por defecto APH: los campos del Formulario Violeta hay que pedirlos de forma explícita. */
  readonly perfil = input<PerfilCaracterizacion>('APH');

  private readonly opcionesEntorno = { extensiones: environment.lineaAlma.extensiones, ampliada: bloqueActivo('caracterizacionAmpliada') };
  protected readonly ampliada = computed(() => caracterizacionAmpliadaPara(this.perfil(), this.opcionesEntorno));
  protected readonly campos = computed(() => camposPara(this.perfil(), this.opcionesEntorno));
  protected readonly secciones = computed(() =>
    SECCIONES_CARACTERIZACION.map((id) => ({ id, titulo: TITULO_SECCION[id], campos: this.campos().filter((c) => c.seccion === id) })).filter((s) => s.campos.length > 0)
  );
  protected readonly hoy = new Date().toISOString().slice(0, 10);
  protected readonly opciones = signal<Record<string, ItemCatalogo[] | undefined>>({});
  /** Copia de los valores del grupo: con `OnPush`, es lo que hace reaccionar a campos condicionales y cascadas. */
  private readonly valores = signal<Partial<ValoresCaracterizacion>>({});
  protected readonly edad = computed(() => edadDesde(this.valores().fechaNacimiento));

  ngOnInit(): void {
    const grupo = this.grupo();
    this.valores.set(grupo.getRawValue());
    // `events` avisa también cuando el padre marca todo como tocado al guardar: así, con `OnPush`, aparecen los errores.
    grupo.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.valores.set(grupo.getRawValue()));

    for (const campo of this.campos().filter((c) => c.catalogo)) {
      this.catalogos.obtener(campo.catalogo!).subscribe({
        next: (items) => this.opciones.update((actual) => ({ ...actual, [campo.catalogo!]: items })),
        // Sin el catálogo el campo queda en «Sin dato»: es opcional y no bloquea el registro.
        error: () => undefined
      });
    }
  }

  protected aplica(control: ControlCaracterizacion): boolean {
    return campoAplica(control, this.valores());
  }

  /** Opciones del catálogo; si el campo depende de otro, solo las que cuelgan del valor elegido. */
  protected opcionesDe(campo: CampoCaracterizacion): ItemCatalogo[] {
    const items = this.opciones()[campo.catalogo!] ?? [];
    if (!campo.dependeDe) return items;
    const padre = this.valores()[campo.dependeDe];
    return typeof padre === 'string' && padre ? items.filter((item) => item.padre === padre) : [];
  }

  /** Códigos marcados de un campo de selección múltiple. */
  private marcadas(campo: CampoCaracterizacion): string[] {
    const valor = this.valores()[campo.control];
    return Array.isArray(valor) ? valor : [];
  }

  protected marcada(campo: CampoCaracterizacion, codigo: string): boolean {
    return this.marcadas(campo).includes(codigo);
  }

  protected deshabilitado(campo: CampoCaracterizacion): boolean {
    return this.grupo().get(campo.control)?.disabled ?? false;
  }

  protected alternar(campo: CampoCaracterizacion, codigo: string, marcada: boolean): void {
    const control = this.grupo().get(campo.control);
    if (!control) return;
    control.setValue(alternarOpcion(this.marcadas(campo), codigo, marcada, campo.excluyente));
    control.markAsDirty();
    control.markAsTouched();
  }

  /** «¿Cuál?» pasa a ser obligatorio cuando se elige «Otra». */
  protected esObligatorio(campo: CampoCaracterizacion): boolean {
    return campo.obligatorio || campo.control === 'discapacidadOtra';
  }

  /**
   * La primera sección va abierta; las demás, cuando ya tienen datos (p. ej. al retomar un borrador) o
   * un campo con error, para que el resumen de errores pueda llevar el foco hasta él.
   */
  protected seccionAbierta(seccion: SeccionCaracterizacion): boolean {
    if (seccion === 'basicos') return true;
    const valores = this.valores();
    return this.campos().some((campo) => {
      if (campo.seccion !== seccion) return false;
      const control = this.grupo().get(campo.control);
      const valor = valores[campo.control];
      return (Array.isArray(valor) ? valor.length > 0 : !!valor) || (!!control && control.invalid && control.touched);
    });
  }

  /**
   * El teléfono no se recorta al escribir: si se pasa del máximo, el campo se marca como tocado para
   * que el aviso salga de inmediato y no solo al salir del campo.
   */
  protected alEscribir(campo: CampoCaracterizacion): void {
    if (campo.tipo !== 'telefono') return;
    const control = this.grupo().get(campo.control);
    if (control && String(control.value ?? '').length > MAX_DIGITOS_TELEFONO) control.markAsTouched();
  }

  protected error(campo: CampoCaracterizacion): string | null {
    const control = this.grupo().get(campo.control);
    const errores = control?.errors;
    if (campo.tipo === 'telefono' && control && (control.touched || control.dirty) && errores && !errores['servidor'] && (errores['pattern'] || errores['maxlength'])) {
      return mensajeTelefono(String(control.value ?? ''));
    }
    return mensajeDeError(control ?? null, campo.etiqueta);
  }
}
