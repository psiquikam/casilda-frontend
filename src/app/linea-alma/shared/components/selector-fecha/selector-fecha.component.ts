import { ChangeDetectionStrategy, Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { opcionesDeHora, partirValor, unirValor } from './fecha-hora';

/**
 * Fecha, o fecha y hora, **por selección**: calendario para el día y lista para la hora (cada
 * 5 minutos). Nadie digita. Reemplaza a los `<input type="date">` y `type="datetime-local">`
 * nativos de Línea Alma.
 *
 * Es un control de formulario (`formControlName`, `ngModel`). Su valor es el mismo texto que
 * usaban los campos nativos, así que validadores y conversiones no cambian: `YYYY-MM-DD` con
 * `[conHora]="false"`, o `YYYY-MM-DDTHH:mm`. Queda vacío mientras falte la fecha o la hora.
 *
 * El `id` del campo de fecha es `idCampo` (para el resumen de errores); el de la hora, `idCampo-hora`.
 */
@Component({
  selector: 'app-selector-fecha',
  imports: [MatDatepickerModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectorFechaComponent), multi: true }],
  host: { class: 'selector-fecha' },
  template: `
    <div class="selector-fecha__campos">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="selector-fecha__fecha">
        <mat-label>{{ etiqueta() }}</mat-label>
        <input
          matInput
          readonly
          autocomplete="off"
          [id]="idCampo()"
          [matDatepicker]="calendario"
          [min]="min()"
          [max]="max()"
          [value]="fecha()"
          [disabled]="deshabilitado()"
          [required]="obligatorio()"
          [attr.aria-describedby]="descripcion()"
          [attr.aria-invalid]="error() ? 'true' : null"
          (dateChange)="cambiarFecha($event.value)"
          (click)="calendario.open()"
          (keydown.enter)="$event.preventDefault(); calendario.open()"
        />
        <mat-datepicker-toggle matIconSuffix [for]="calendario" [aria-label]="'Abrir calendario: ' + etiqueta().toLowerCase()" />
        <mat-datepicker #calendario (closed)="tocar()" />
      </mat-form-field>
      @if (conHora()) {
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="selector-fecha__hora">
          <mat-label>{{ etiquetaHora() }}</mat-label>
          <mat-select
            [id]="idCampo() + '-hora'"
            [value]="hora()"
            [disabled]="deshabilitado()"
            [required]="obligatorio()"
            [attr.aria-describedby]="descripcion()"
            (selectionChange)="cambiarHora($event.value)"
            (closed)="tocar()"
          >
            @for (opcion of opciones(); track opcion.valor) {
              <mat-option [value]="opcion.valor">{{ opcion.etiqueta }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      }
    </div>
    @if (error(); as mensaje) {
      <p class="selector-fecha__error" role="alert" [id]="idCampo() + '-error'">{{ mensaje }}</p>
    } @else if (ayuda()) {
      <p class="selector-fecha__ayuda" [id]="idCampo() + '-ayuda'">{{ ayuda() }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    .selector-fecha__campos {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-3);
    }

    .selector-fecha__fecha {
      flex: 1 1 180px;
    }

    .selector-fecha__hora {
      flex: 1 1 140px;
    }

    /* El campo no se escribe: el cursor indica que se elige. */
    .selector-fecha__fecha input {
      cursor: pointer;
    }

    .selector-fecha__ayuda,
    .selector-fecha__error {
      margin: var(--space-1) 0 0;
      padding: 0 var(--space-4);
      font-size: var(--font-size-sm);
    }

    .selector-fecha__ayuda {
      color: var(--color-text-secondary);
    }

    .selector-fecha__error {
      color: var(--color-danger-text);
    }
  `
})
export class SelectorFechaComponent implements ControlValueAccessor {
  /** Etiqueta del campo de fecha. */
  readonly etiqueta = input.required<string>();
  readonly etiquetaHora = input('Hora');
  /** `false` para pedir solo el día. */
  readonly conHora = input(true);
  readonly idCampo = input.required<string>();
  readonly ayuda = input('');
  /** Mensaje de error ya resuelto por el formulario anfitrión; `null` si el campo es válido. */
  readonly error = input<string | null>(null);
  readonly obligatorio = input(false);
  /** Límites del calendario (día). La hora no se limita aquí: la valida el formulario. */
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);

  protected readonly fecha = signal<Date | null>(null);
  protected readonly hora = signal('');
  protected readonly deshabilitado = signal(false);
  protected readonly opciones = computed(() => opcionesDeHora(undefined, this.hora()));
  protected readonly descripcion = computed(() => (this.error() ? `${this.idCampo()}-error` : this.ayuda() ? `${this.idCampo()}-ayuda` : null));

  private alCambiar: (valor: string) => void = () => undefined;
  private alTocar: () => void = () => undefined;

  writeValue(valor: string | null): void {
    const partes = partirValor(valor);
    this.fecha.set(partes.fecha);
    this.hora.set(partes.hora);
  }

  registerOnChange(fn: (valor: string) => void): void {
    this.alCambiar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.alTocar = fn;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitado.set(deshabilitado);
  }

  protected cambiarFecha(fecha: Date | null): void {
    this.fecha.set(fecha);
    this.emitir();
  }

  protected cambiarHora(hora: string): void {
    this.hora.set(hora);
    this.emitir();
  }

  protected tocar(): void {
    this.alTocar();
  }

  private emitir(): void {
    this.alCambiar(unirValor(this.fecha(), this.hora(), this.conHora()));
  }
}
