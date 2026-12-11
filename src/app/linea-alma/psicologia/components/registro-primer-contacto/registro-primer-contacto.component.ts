import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { CatalogosAlmaService, etiquetaDe } from '../../../shared/catalogos/catalogos-alma.service';
import { CAMPOS_CARACTERIZACION, discapacidadesDe } from '../../../shared/components/caracterizacion-form/caracterizacion-campos';
import { RegistroControlLecturaDto } from '../../../shared/types/alma-psicologia-dto';
import { ETIQUETA_RIESGO_CLINICO, ItemCatalogo, NombreCatalogo } from '../../../shared/types/alma.types';

/** Lo que sabe pintar: el registro del primer contacto o el de un control (que no trae fecha ni autor propios). */
export type RegistroLegible = RegistroControlLecturaDto & { fechaRegistro?: string; autor?: string | null };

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
 *
 * Con `completo` suma la valoración, los componentes de atención y los datos base del presunto
 * ofensor: es lo que necesita el registro de un control, que el expediente no muestra en otra parte.
 */
export function bloquesDelRegistro(registro: RegistroLegible, catalogos: Catalogos, completo = false): BloqueRegistro[] {
  const etiqueta = (catalogo: NombreCatalogo, codigo: string | null | undefined): string => etiquetaDe(catalogos[catalogo], codigo);
  const bloques: BloqueRegistro[] = [];

  const persona = registro.persona as Record<string, unknown>;
  const caracterizacion: FilaRegistro[] = CAMPOS_CARACTERIZACION.filter((campo) => campo.ampliado)
    .map((campo) => {
      // Un registro anterior a la selección múltiple trae la discapacidad como un solo código, en `discapacidad`.
      const valor = campo.control === 'discapacidades' ? discapacidadesDe(registro.persona) : persona[campo.control];
      if (Array.isArray(valor)) {
        if (!valor.length || !campo.catalogo) return null;
        const catalogo = campo.catalogo;
        return { etiqueta: campo.etiqueta, valor: valor.map((codigo) => etiqueta(catalogo, String(codigo))).join(', '), ancho: valor.length > 2 };
      }
      if (typeof valor !== 'string' || !valor.trim()) return null;
      return { etiqueta: campo.etiqueta, valor: campo.catalogo ? etiqueta(campo.catalogo, valor) : valor };
    })
    .filter((fila): fila is FilaRegistro => fila !== null);
  if (caracterizacion.length) bloques.push({ id: 'caracterizacion', titulo: 'Caracterización', filas: caracterizacion });

  if (completo) {
    const valoracion = registro.valoracionRiesgo;
    if (valoracion) {
      bloques.push({
        id: 'valoracion',
        titulo: 'Valoración de riesgo',
        filas: [
          { etiqueta: 'Nivel de riesgo', valor: ETIQUETA_RIESGO_CLINICO[valoracion.nivel] ?? valoracion.nivel },
          { etiqueta: 'Valoración clínica', valor: valoracion.descripcion, ancho: true }
        ]
      });
    }
    if (registro.dimensiones?.length) {
      const componentes = registro.dimensiones.map((codigo) => etiqueta('dimensiones-salud-mental', codigo)).join(', ');
      bloques.push({ id: 'componentes', titulo: 'Componentes de atención', filas: [{ etiqueta: 'Abordados', valor: componentes, ancho: true }] });
    }
  }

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
    if (completo) {
      if (ofensor.nombres) filas.push({ etiqueta: 'Nombres', valor: ofensor.nombres });
      if (ofensor.apellidos) filas.push({ etiqueta: 'Apellidos', valor: ofensor.apellidos });
      if (ofensor.vinculo) filas.push({ etiqueta: 'Vínculo con la persona', valor: etiqueta('vinculos-agresor', ofensor.vinculo) });
      if (ofensor.convivencia !== null && ofensor.convivencia !== undefined) filas.push({ etiqueta: '¿Conviven?', valor: siNo(ofensor.convivencia) });
      if (ofensor.observaciones) filas.push({ etiqueta: 'Observaciones', valor: ofensor.observaciones, ancho: true });
    }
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
function catalogosNecesarios(registro: RegistroLegible, completo: boolean): NombreCatalogo[] {
  const persona = registro.persona as Record<string, unknown>;
  const nombres = new Set<NombreCatalogo>();
  if (completo && registro.dimensiones?.length) nombres.add('dimensiones-salud-mental');
  if (completo && registro.presuntoAgresor?.vinculo) nombres.add('vinculos-agresor');
  for (const campo of CAMPOS_CARACTERIZACION) {
    const valor = campo.control === 'discapacidades' ? discapacidadesDe(registro.persona) : persona[campo.control];
    if (campo.ampliado && campo.catalogo && (Array.isArray(valor) ? valor.length > 0 : !!valor)) nombres.add(campo.catalogo);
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
      <section [attr.aria-labelledby]="conEncabezado() ? 'rpc-titulo' : null" [attr.aria-label]="conEncabezado() ? null : 'Registro del control'">
        @if (conEncabezado()) {
          <h2 id="rpc-titulo">Registro del primer contacto</h2>
          <p class="rpc__nota">
            Registrado el {{ registro().fechaRegistro | date: 'd MMM y, h:mm a' }}@if (registro().autor; as autor) { por {{ autor }} }. Solo lectura.
          </p>
        }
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

  readonly registro = input.required<RegistroLegible>();
  /** Registro de un control: suma valoración, componentes y datos base del presunto ofensor. */
  readonly completo = input(false);
  /** Con `false` no pinta título ni fecha: los pone quien lo aloja (la lista de controles). */
  readonly conEncabezado = input(true);

  private readonly catalogos = signal<Catalogos>({});
  protected readonly bloques = computed(() => bloquesDelRegistro(this.registro(), this.catalogos(), this.completo()));

  ngOnInit(): void {
    for (const nombre of catalogosNecesarios(this.registro(), this.completo())) {
      this.servicio.obtener(nombre).subscribe({
        next: (items) => this.catalogos.update((actual) => ({ ...actual, [nombre]: items })),
        // Sin el catálogo se muestra el código: el dato no se oculta.
        error: () => this.servicio.invalidar(nombre)
      });
    }
  }
}
