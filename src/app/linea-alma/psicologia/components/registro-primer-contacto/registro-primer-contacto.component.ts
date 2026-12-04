import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { CatalogosAlmaService, etiquetaDe } from '../../../shared/catalogos/catalogos-alma.service';
import { CAMPOS_CARACTERIZACION } from '../../../shared/components/caracterizacion-form/caracterizacion-campos';
import { PrimerContactoLecturaDto } from '../../../shared/types/alma-psicologia-dto';
import { ItemCatalogo, NombreCatalogo } from '../../../shared/types/alma.types';

interface FilaRegistro {
  readonly etiqueta: string;
  readonly valor: string;
  /** Texto largo: ocupa todo el ancho. */
  readonly ancho?: boolean;
}

export interface BloqueRegistro {
  readonly id: string;
  readonly titulo: string;
  readonly filas: readonly FilaRegistro[];
}

type Catalogos = Partial<Record<NombreCatalogo, ItemCatalogo[]>>;

const siNo = (valor: boolean): string => (valor ? 'Sí' : 'No');

/**
 * Arma los bloques del registro del primer contacto que tienen algo diligenciado (plan 2026-12-04,
 * F6). Es pura para poder probarla: un bloque sin datos no se devuelve y un código sin etiqueta en
 * el catálogo se muestra tal cual, porque es un dato histórico.
 */
export function bloquesDelRegistro(registro: PrimerContactoLecturaDto, catalogos: Catalogos): BloqueRegistro[] {
  const etiqueta = (catalogo: NombreCatalogo, codigo: string | null | undefined): string => etiquetaDe(catalogos[catalogo], codigo);
  const bloques: BloqueRegistro[] = [];

  const persona = registro.persona as Record<string, unknown>;
  const caracterizacion: FilaRegistro[] = CAMPOS_CARACTERIZACION.filter((campo) => campo.ampliado)
    .map((campo) => {
      const valor = persona[campo.control];
      if (typeof valor !== 'string' || !valor.trim()) return null;
      return { etiqueta: campo.etiqueta, valor: campo.catalogo ? etiqueta(campo.catalogo, valor) : valor };
    })
    .filter((fila): fila is FilaRegistro => fila !== null);
  if (caracterizacion.length) bloques.push({ id: 'caracterizacion', titulo: 'Caracterización', filas: caracterizacion });

  if (typeof registro.relacionadaConViolencias === 'boolean') {
    const filas: FilaRegistro[] = [{ etiqueta: '¿Relacionada con violencias?', valor: siNo(registro.relacionadaConViolencias) }];
    for (const tipo of registro.tipologiaViolencias ?? []) {
      const subtipos = tipo.subtipos.map((codigo) => etiqueta('subtipos-violencia', codigo)).join(', ');
      filas.push({ etiqueta: `Violencia: ${etiqueta('tipos-violencia', tipo.tipo)}`, valor: subtipos || 'Sin subtipos registrados', ancho: true });
    }
    bloques.push({ id: 'violencias', titulo: 'Violencias', filas });
  }

  const contexto = registro.contextoHechos;
  if (contexto) {
    const filas: FilaRegistro[] = [];
    if (contexto.ambito) filas.push({ etiqueta: 'Ámbito de los hechos', valor: etiqueta('ambitos-hecho', contexto.ambito) });
    if (contexto.lugar) filas.push({ etiqueta: 'Lugar de ocurrencia', valor: etiqueta('lugares-ocurrencia', contexto.lugar) });
    if (contexto.enActividadMisional !== null) filas.push({ etiqueta: '¿Ocurrió en una actividad misional?', valor: siNo(contexto.enActividadMisional) });
    if (contexto.actividadMisional) filas.push({ etiqueta: 'Actividad misional', valor: etiqueta('actividades-misionales', contexto.actividadMisional) });
    if (filas.length) bloques.push({ id: 'contexto', titulo: 'Contexto de los hechos', filas });
  }

  const ofensor = registro.presuntoAgresor;
  if (ofensor) {
    const filas: FilaRegistro[] = [];
    if (ofensor.vinculoOtro) filas.push({ etiqueta: 'Vínculo con la persona: ¿cuál?', valor: ofensor.vinculoOtro });
    if (ofensor.vinculoUdea) filas.push({ etiqueta: 'Vínculo con la UdeA', valor: etiqueta('vinculos-agresor-udea', ofensor.vinculoUdea) });
    if (filas.length) bloques.push({ id: 'ofensor', titulo: 'Presunto ofensor', filas });
  }

  const evaluacion = registro.evaluacion;
  if (evaluacion) {
    const filas: FilaRegistro[] = [];
    if (evaluacion.antecedentes) filas.push({ etiqueta: 'Antecedentes', valor: evaluacion.antecedentes, ancho: true });
    if (evaluacion.diagnosticoPrincipal) {
      const nombre = registro.diagnosticoPrincipalNombre ? ` · ${registro.diagnosticoPrincipalNombre}` : '';
      filas.push({ etiqueta: 'Diagnóstico principal', valor: `${evaluacion.diagnosticoPrincipal}${nombre}` });
    }
    if (evaluacion.tipoDiagnostico) filas.push({ etiqueta: 'Tipo de diagnóstico', valor: etiqueta('tipos-diagnostico', evaluacion.tipoDiagnostico) });
    if (evaluacion.analisis) filas.push({ etiqueta: 'Análisis', valor: evaluacion.analisis, ancho: true });
    if (filas.length) bloques.push({ id: 'evaluacion', titulo: 'Evaluación', filas });
  }

  return bloques;
}

/** Catálogos que hacen falta para poner etiquetas a lo que trae el registro (no se piden los demás). */
function catalogosNecesarios(registro: PrimerContactoLecturaDto): NombreCatalogo[] {
  const persona = registro.persona as Record<string, unknown>;
  const nombres = new Set<NombreCatalogo>();
  for (const campo of CAMPOS_CARACTERIZACION) {
    if (campo.ampliado && campo.catalogo && persona[campo.control]) nombres.add(campo.catalogo);
  }
  if (registro.tipologiaViolencias?.length) {
    nombres.add('tipos-violencia');
    nombres.add('subtipos-violencia');
  }
  if (registro.contextoHechos?.ambito) nombres.add('ambitos-hecho');
  if (registro.contextoHechos?.lugar) nombres.add('lugares-ocurrencia');
  if (registro.contextoHechos?.actividadMisional) nombres.add('actividades-misionales');
  if (registro.presuntoAgresor?.vinculoUdea) nombres.add('vinculos-agresor-udea');
  if (registro.evaluacion?.tipoDiagnostico) nombres.add('tipos-diagnostico');
  return [...nombres];
}

/**
 * «Registro del primer contacto» del expediente: lectura de los bloques del Formulario Violeta que
 * se diligenciaron (plan 2026-12-04, F6). De solo lectura; un bloque vacío no se muestra y, si no
 * hay ninguno, la sección entera desaparece.
 *
 * Trae datos clínicos y sensibles: quien la usa debe mostrarla solo con `alma.notasClinicas.consultar`.
 */
@Component({
  selector: 'app-registro-primer-contacto',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
    }
    :host(.rpc--vacio) {
      display: none;
    }
    h2 {
      margin: 0 0 var(--space-2);
    }
    h3 {
      margin: var(--space-4) 0 var(--space-2);
      font-family: var(--font-sans);
      font-size: var(--font-size-base);
      font-weight: 700;
    }
    .rpc__nota {
      margin: 0;
      color: var(--color-text-secondary);
    }
    dl {
      display: grid;
      gap: var(--space-3) var(--space-5);
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      margin: 0;
    }
    dt {
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }
    dd {
      margin: 0;
      white-space: pre-line;
    }
    .rpc__ancho {
      grid-column: 1 / -1;
    }
  `,
  host: { '[class.rpc--vacio]': 'bloques().length === 0' },
  template: `
    @if (bloques().length > 0) {
      <section aria-labelledby="rpc-titulo">
        <h2 id="rpc-titulo">Registro del primer contacto</h2>
        <p class="rpc__nota">
          Registrado el {{ registro().fechaRegistro | date: 'd MMM y, h:mm a' }}@if (registro().autor; as autor) { por {{ autor }} }. Solo lectura.
        </p>
        @for (bloque of bloques(); track bloque.id) {
          <h3>{{ bloque.titulo }}</h3>
          <dl>
            @for (fila of bloque.filas; track fila.etiqueta) {
              <div [class.rpc__ancho]="fila.ancho">
                <dt>{{ fila.etiqueta }}</dt>
                <dd>{{ fila.valor }}</dd>
              </div>
            }
          </dl>
        }
      </section>
    }
  `
})
export class RegistroPrimerContactoComponent implements OnInit {
  private readonly servicio = inject(CatalogosAlmaService);

  readonly registro = input.required<PrimerContactoLecturaDto>();

  private readonly catalogos = signal<Catalogos>({});
  protected readonly bloques = computed(() => bloquesDelRegistro(this.registro(), this.catalogos()));

  ngOnInit(): void {
    for (const nombre of catalogosNecesarios(this.registro())) {
      this.servicio.obtener(nombre).subscribe({
        next: (items) => this.catalogos.update((actual) => ({ ...actual, [nombre]: items })),
        // Sin el catálogo se muestra el código: el dato no se oculta.
        error: () => this.servicio.invalidar(nombre)
      });
    }
  }
}
