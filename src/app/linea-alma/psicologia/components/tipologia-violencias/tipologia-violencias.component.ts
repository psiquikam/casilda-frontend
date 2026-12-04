import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, model, signal } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { CatalogosAlmaService } from '../../../shared/catalogos/catalogos-alma.service';
import { EtiquetaCampoComponent } from '../../../shared/components/etiqueta-campo/etiqueta-campo.component';
import { ItemCatalogo } from '../../../shared/types/alma.types';
import {
  ErrorTipologia,
  TIPOLOGIA_VACIA,
  ValorTipologia,
  agruparSubtipos,
  alternarSubtipo,
  alternarTipo,
  responderEntrada,
  subtiposDe,
  tipoMarcado
} from '../../dominio/violencias';

/**
 * Tipología de violencias del Formulario Violeta (plan 2026-12-04, F3): pregunta de entrada, los
 * tipos del catálogo con sí o no (casilla marcada = sí) y, por cada tipo marcado, sus subtipos.
 *
 * Es independiente del primer contacto: recibe y entrega un `ValorTipologia` y lee sus catálogos.
 * Las reglas (un subtipo solo existe con su tipo marcado, «No aplica» excluye) viven en
 * `dominio/violencias.ts`. Un tipo sin subtipos en el catálogo no muestra la lista: queda listo para
 * cuando producto entregue las de los otros cinco tipos.
 */
@Component({
  selector: 'app-tipologia-violencias',
  imports: [MatCheckboxModule, MatFormFieldModule, MatIconModule, MatInputModule, MatRadioModule, EtiquetaCampoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }
    fieldset {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      margin: 0;
      padding: var(--space-3) var(--space-4);
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-md);
    }
    legend {
      padding: 0 var(--space-2);
      font-weight: 700;
    }
    .tv__subtipos {
      border-style: dashed;
    }
    .tv__lista {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: var(--space-1) var(--space-3);
    }
    .tv__subtitulo {
      margin: var(--space-2) 0 0;
      font-family: var(--font-sans);
      font-size: var(--font-size-base);
      font-weight: 700;
    }
    .tv__nota {
      margin: 0;
      color: var(--color-text-secondary);
    }
    .tv__error {
      margin: 0;
      color: var(--color-danger-text);
    }
    .tv__buscador {
      max-width: 420px;
    }
  `,
  template: `
    <fieldset>
      <legend>
        ¿La atención está relacionada con violencias?
        <span class="required-star" aria-hidden="true">*</span><span class="visually-hidden">(obligatorio)</span>
      </legend>
      <mat-radio-group
        [id]="prefijoId() + '-relacionada'"
        tabindex="-1"
        [value]="valor().relacionada"
        [disabled]="deshabilitado()"
        (change)="responder($event.value)"
        aria-label="¿La atención está relacionada con violencias?"
      >
        <mat-radio-button [value]="true">Sí</mat-radio-button>
        <mat-radio-button [value]="false">No</mat-radio-button>
      </mat-radio-group>
      @if (error() === 'relacionada') {
        <p class="tv__error" role="alert">Indique si la atención está relacionada con violencias.</p>
      }
      <p class="tv__nota">Con «No» se omiten el contexto de los hechos y el presunto ofensor.</p>
    </fieldset>

    @if (valor().relacionada) {
      <fieldset [id]="prefijoId() + '-tipos'" tabindex="-1">
        <legend>Tipos de violencia</legend>
        <p class="tv__nota">Marque los que apliquen. Un tipo sin marcar se registra como «no».</p>
        @if (errorCatalogos()) {
          <div class="casilda-alerta casilda-alerta--peligro" role="alert">
            <mat-icon aria-hidden="true">error_outline</mat-icon>
            <div>
              <p>No pudimos cargar los tipos de violencia.</p>
              <button type="button" class="boton boton--secundario" (click)="cargar()">Intentar de nuevo</button>
            </div>
          </div>
        }
        <div class="tv__lista">
          @for (tipo of tipos(); track tipo.codigo) {
            <mat-checkbox [checked]="marcado(tipo.codigo)" [disabled]="deshabilitado()" (change)="marcarTipo(tipo.codigo, $event.checked)">{{ tipo.etiqueta }}</mat-checkbox>
          }
        </div>
        @if (error() === 'tipos') {
          <p class="tv__error" role="alert">Marque al menos un tipo de violencia.</p>
        }
      </fieldset>

      @for (tipo of tiposConSubtipos(); track tipo.codigo) {
        <fieldset class="tv__subtipos">
          <legend>Subtipos: {{ tipo.etiqueta }}</legend>
          <div class="spyb-campo tv__buscador">
            <app-etiqueta-campo texto="Buscar subtipo" [para]="prefijoId() + '-buscar-' + tipo.codigo" />
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <input
                matInput
                type="search"
                [id]="prefijoId() + '-buscar-' + tipo.codigo"
                [value]="filtros()[tipo.codigo] ?? ''"
                (input)="filtrar(tipo.codigo, $any($event.target).value)"
                placeholder="Ej: acoso"
                autocomplete="off"
              />
            </mat-form-field>
          </div>
          @let grupos = agrupados(tipo.codigo);
          @if (grupos.generales.length === 0 && grupos.tecnologias.length === 0) {
            <p class="tv__nota" role="status">Ningún subtipo coincide con la búsqueda.</p>
          }
          <div class="tv__lista">
            @for (subtipo of grupos.generales; track subtipo.codigo) {
              <mat-checkbox [checked]="subtipoMarcado(tipo.codigo, subtipo.codigo)" [disabled]="deshabilitado()" (change)="marcarSubtipo(tipo.codigo, subtipo.codigo, $event.checked)">
                {{ subtipo.etiqueta }}
              </mat-checkbox>
            }
          </div>
          @if (grupos.tecnologias.length > 0) {
            <h4 class="tv__subtitulo">Facilitadas por nuevas tecnologías</h4>
            <div class="tv__lista">
              @for (subtipo of grupos.tecnologias; track subtipo.codigo) {
                <mat-checkbox [checked]="subtipoMarcado(tipo.codigo, subtipo.codigo)" [disabled]="deshabilitado()" (change)="marcarSubtipo(tipo.codigo, subtipo.codigo, $event.checked)">
                  {{ subtipo.etiqueta }}
                </mat-checkbox>
              }
            </div>
          }
        </fieldset>
      }
    }
  `
})
export class TipologiaViolenciasComponent implements OnInit {
  private readonly catalogos = inject(CatalogosAlmaService);

  readonly valor = model<ValorTipologia>(TIPOLOGIA_VACIA);
  readonly deshabilitado = input(false);
  /** Qué falta, para pintarlo junto al grupo. Lo calcula el padre al intentar guardar (`errorTipologia`). */
  readonly error = input<ErrorTipologia | null>(null);
  /** Los `id` de los grupos son `${prefijoId}-relacionada` y `${prefijoId}-tipos`, para el resumen de errores. */
  readonly prefijoId = input('violencias');

  protected readonly tipos = signal<ItemCatalogo[]>([]);
  protected readonly subtipos = signal<ItemCatalogo[]>([]);
  protected readonly errorCatalogos = signal(false);
  protected readonly filtros = signal<Record<string, string | undefined>>({});
  /** Tipos marcados que tienen subtipos en el catálogo. */
  protected readonly tiposConSubtipos = computed(() =>
    this.tipos().filter((tipo) => tipoMarcado(this.valor(), tipo.codigo) && this.subtipos().some((s) => s.padre === tipo.codigo))
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.errorCatalogos.set(false);
    this.catalogos.obtener('tipos-violencia').subscribe({
      next: (items) => this.tipos.set(items),
      error: () => {
        this.catalogos.invalidar('tipos-violencia');
        this.errorCatalogos.set(true);
      }
    });
    this.catalogos.obtener('subtipos-violencia').subscribe({
      next: (items) => this.subtipos.set(items),
      // Sin subtipos se puede registrar el tipo: la lista es un detalle opcional.
      error: () => this.catalogos.invalidar('subtipos-violencia')
    });
  }

  protected responder(relacionada: boolean): void {
    this.valor.set(responderEntrada(this.valor(), relacionada));
  }

  protected marcado(tipo: string): boolean {
    return tipoMarcado(this.valor(), tipo);
  }

  protected marcarTipo(tipo: string, marcado: boolean): void {
    this.valor.set(alternarTipo(this.valor(), tipo, marcado));
  }

  protected subtipoMarcado(tipo: string, subtipo: string): boolean {
    return subtiposDe(this.valor(), tipo).includes(subtipo);
  }

  protected marcarSubtipo(tipo: string, subtipo: string, marcado: boolean): void {
    this.valor.set(alternarSubtipo(this.valor(), tipo, subtipo, marcado));
  }

  protected filtrar(tipo: string, texto: string): void {
    this.filtros.update((actual) => ({ ...actual, [tipo]: texto }));
  }

  protected agrupados(tipo: string): { generales: ItemCatalogo[]; tecnologias: ItemCatalogo[] } {
    return agruparSubtipos(this.subtipos(), tipo, this.filtros()[tipo] ?? '');
  }
}
