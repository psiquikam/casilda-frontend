import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { environment } from '../../../../../environments/environment';
import { DialogoService } from '../../../../core/a11y/dialogo.service';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { bloqueActivo } from '../../../shared/bloques/bloques-alma';
import { maximoIntentosContacto } from '../../dominio/protocolo-intentos';
import { SlaBadgeComponent } from '../../../shared/components/sla-badge/sla-badge.component';
import { ErrorAlma } from '../../../shared/http/alma-error';
import { AlmaPermisosService } from '../../../shared/permisos/alma-permisos.service';
import { RelojServidorService } from '../../../shared/sla/reloj-servidor.service';
import { ETIQUETA_SEMAFORO } from '../../../shared/sla/sla';
import { BandejaPsicologiaItemDto, SemaforoSla, TipoBandejaPsicologia } from '../../../shared/types/alma-psicologia-dto';
import {
  ESTADOS_BANDEJA_PSICOLOGIA,
  ETIQUETA_CANAL_INGRESO,
  ETIQUETA_ESTADO_ATENCION,
  ETIQUETA_TRIAJE,
  EstadoAtencion,
  MOTIVO_CIERRE_NO_CONTACTO,
  TRIAJES,
  Triaje
} from '../../../shared/types/alma.types';
import { BandejaPsicologiaService } from '../../services/bandeja-psicologia.service';
import { CasosAlmaService } from '../../services/casos-alma.service';
import { NotificacionesPsicologiaService } from '../../services/notificaciones-psicologia.service';
import { NovedadesPsicologiaService } from '../../services/novedades-psicologia.service';
import { ColumnaOrdenBandeja, OrdenBandeja, aParametroSort, ariaSortDe, siguienteOrden } from '../../dominio/orden-columna-bandeja';

const TAMANO_PAGINA = 10;
const SEMAFOROS: readonly SemaforoSla[] = ['ROJO', 'AMARILLO', 'VERDE'];

/**
 * Bandeja compartida de Psicología — `/linea-alma/psicologia/bandeja` (J-1.1, J-1.2;
 * `RF-ALMA-PSI-001`, `RF-ALMA-002`, `RN-ALMA-01`, `RNF-ALMA-001`).
 *
 * Cola **sin asignación individual**: el servidor la ordena (primero lo que está en plazo, de lo
 * más próximo a vencer a lo menos próximo; después lo vencido; al final lo cerrado) y entrega
 * `venceEn`/`ahoraServidor` (F3); `SlaBadge` descuenta sin recargar.
 *
 * **Ajustes post-revisión (2026-12, punto 8; bandera `seguimientosEnBandeja`).** La cola incluye los
 * **controles de seguimiento programados**: los ve todo el equipo y cualquiera puede tomar uno, con
 * lo que pasa a ser su responsable y aparece en su agenda. Filtros por triaje,
 * semáforo, estado y documento; paginación; refresco periódico a través de
 * `NotificacionesPsicologiaService` (Q7). **Tomar** envía la `version` leída: si otra profesional
 * se adelantó, el servidor responde 409 `NOVEDAD_YA_TOMADA`, se avisa y se refresca la lista.
 *
 * **Orden por columna (2026-12-11; bandera `ordenBandeja`).** Los encabezados son botones: el primer
 * clic ordena de menor a mayor, el segundo invierte y el tercero vuelve al orden del servidor. Como la
 * bandeja pagina en el servidor, el orden viaja como `sort=columna,direccion` y aplica a toda la cola,
 * no solo a la página visible. El refresco periódico lo conserva.
 */
@Component({
  selector: 'app-bandeja-psicologia-page',
  imports: [DatePipe, FormsModule, RouterLink, MatFormFieldModule, MatIconModule, MatInputModule, MatPaginatorModule, MatSelectModule, SlaBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bandeja-psicologia.page.html',
  styleUrl: './bandeja-psicologia.page.scss'
})
export class BandejaPsicologiaPage implements OnInit {
  private readonly servicio = inject(BandejaPsicologiaService);
  private readonly novedades = inject(NovedadesPsicologiaService);
  private readonly casos = inject(CasosAlmaService);
  private readonly dialogo = inject(DialogoService);
  private readonly notificacion = inject(NotificacionService);
  private readonly reloj = inject(RelojServidorService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly notificaciones = inject(NotificacionesPsicologiaService);
  protected readonly permisos = inject(AlmaPermisosService);

  protected readonly demo = Object.values(environment.lineaAlma.mocks).some(Boolean);
  protected readonly triaje = signal<Triaje | ''>('');
  protected readonly semaforo = signal<SemaforoSla | ''>('');
  protected readonly estado = signal<EstadoAtencion | ''>('PENDIENTE_PSICOLOGIA');
  protected readonly documento = signal('');
  /** Punto 8: la bandeja mezcla novedades y controles programados. */
  protected readonly conControles = bloqueActivo('seguimientosEnBandeja');
  protected readonly tipo = signal<TipoBandejaPsicologia | ''>('');
  /** Orden por columna pedido al servidor; `null` es el orden por defecto. */
  protected readonly conOrden = bloqueActivo('ordenBandeja');
  /** Tope del protocolo de contacto que rige (9, o 5 con la bandera `cierreQuintoIntento`). */
  protected readonly maximoIntentos = maximoIntentosContacto();
  protected readonly orden = signal<OrdenBandeja | null>(null);
  protected readonly columnas = computed<{ id: ColumnaOrdenBandeja; texto: string }[]>(() => [
    { id: 'codigo', texto: 'Código' },
    ...(this.conControles ? [{ id: 'tipo' as const, texto: 'Tipo' }] : []),
    { id: 'persona', texto: 'Persona' },
    { id: 'triaje', texto: 'Triaje' },
    { id: 'canal', texto: 'Canal' },
    { id: 'derivada', texto: 'Derivada' },
    { id: 'plazo', texto: this.conControles ? 'Plazo o fecha del control' : 'Plazo de primer contacto' },
    { id: 'estado', texto: 'Estado' },
    { id: 'aCargo', texto: this.conControles ? 'A cargo' : 'Tomada por' }
  ]);
  /** Texto del orden vigente, para la tabla y para quien usa lector de pantalla. */
  protected readonly descripcionOrden = computed(() => {
    const orden = this.orden();
    if (!orden) return 'primero lo que está en plazo, de lo más próximo a vencer a lo menos próximo; después lo vencido';
    const columna = this.columnas().find((c) => c.id === orden.columna)?.texto ?? orden.columna;
    return `ordenados por ${columna.toLowerCase()}, ${orden.direccion === 'asc' ? 'de menor a mayor' : 'de mayor a menor'}`;
  });
  protected readonly pagina = signal(0);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  protected readonly tomando = signal<string | null>(null);
  protected readonly items = signal<BandejaPsicologiaItemDto[]>([]);
  protected readonly total = signal(0);
  protected readonly ultimaActualizacion = signal<string | null>(null);
  protected readonly vacio = computed(() => !this.cargando() && !this.error() && this.items().length === 0);
  protected readonly puedeTomar = computed(() => this.permisos.tiene('alma.psicologia.editar'));

  protected readonly tamano = TAMANO_PAGINA;
  protected readonly triajes = TRIAJES;
  protected readonly semaforos = SEMAFOROS;
  protected readonly estados = ESTADOS_BANDEJA_PSICOLOGIA;
  protected readonly etiquetaTriaje = ETIQUETA_TRIAJE;
  protected readonly etiquetaSemaforo = ETIQUETA_SEMAFORO;
  protected readonly etiquetaEstado = ETIQUETA_ESTADO_ATENCION;
  protected readonly etiquetaCanal = ETIQUETA_CANAL_INGRESO;

  ngOnInit(): void {
    this.cargar();
    // Refresco periódico (Q7): cada resumen nuevo del servidor vuelve a pedir la página actual sin perder los filtros.
    let primera = true;
    this.notificaciones.cambios$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resumen) => {
        this.reloj.sincronizar(resumen.ahoraServidor);
        if (primera) primera = false;
        else if (!this.tomando()) this.cargar(true);
      },
      error: () => undefined
    });
  }

  /** Una novedad cerrada solo se rotula «por no contacto» cuando ese fue el motivo. */
  protected etiquetaDeEstado(item: BandejaPsicologiaItemDto): string {
    if (item.estado !== 'CERRADO') return this.etiquetaEstado[item.estado];
    return item.motivoCierre === MOTIVO_CIERRE_NO_CONTACTO ? 'Cerrada por no contacto' : 'Cerrada';
  }

  protected filtrar(): void {
    this.pagina.set(0);
    this.cargar();
  }

  protected limpiarFiltros(): void {
    this.triaje.set('');
    this.semaforo.set('');
    this.estado.set('PENDIENTE_PSICOLOGIA');
    this.documento.set('');
    this.tipo.set('');
    this.filtrar();
  }

  /** Cambia el orden sin vaciar la tabla, para que el foco siga en el encabezado que se pulsó. */
  protected ordenarPor(columna: ColumnaOrdenBandeja): void {
    this.orden.set(siguienteOrden(this.orden(), columna));
    this.pagina.set(0);
    this.cargar(true, true);
  }

  protected ariaSort(columna: ColumnaOrdenBandeja): 'ascending' | 'descending' | 'none' {
    return ariaSortDe(this.orden(), columna);
  }

  protected iconoOrden(columna: ColumnaOrdenBandeja): string {
    const estado = this.ariaSort(columna);
    return estado === 'ascending' ? 'arrow_upward' : estado === 'descending' ? 'arrow_downward' : 'unfold_more';
  }

  protected cambiarPagina(evento: PageEvent): void {
    this.pagina.set(evento.pageIndex);
    this.cargar();
  }

  /** `silencioso` no vacía la tabla; con `avisarError` un fallo se notifica aunque la carga sea silenciosa. */
  protected cargar(silencioso = false, avisarError = !silencioso): void {
    if (!silencioso) this.cargando.set(true);
    this.error.set(false);
    this.servicio
      .listar({ triaje: this.triaje(), semaforo: this.semaforo(), estado: this.estado(), documento: this.documento(), tipo: this.tipo(), sort: this.conOrden ? aParametroSort(this.orden()) : undefined, page: this.pagina(), size: TAMANO_PAGINA })
      .subscribe({
        next: (pagina) => {
          this.items.set(pagina.items);
          this.total.set(pagina.total);
          const ahora = pagina.items[0]?.sla.ahoraServidor;
          if (ahora) this.reloj.sincronizar(ahora);
          this.ultimaActualizacion.set(ahora ?? new Date().toISOString());
          this.cargando.set(false);
        },
        error: (e: ErrorAlma) => {
          this.cargando.set(false);
          if (!avisarError) return;
          if (!silencioso) this.error.set(true);
          this.notificacion.error(e.mensaje, e);
        }
      });
  }

  /** Identidad de la fila: un control se reconoce por su caso; una novedad, por su atención. */
  protected clave(item: BandejaPsicologiaItemDto): string {
    return item.tipo === 'SEGUIMIENTO' && item.control ? `control:${item.control.numeroCaso}` : item.idAtencion;
  }

  /** El control ya pasó y nadie lo ha registrado. */
  protected controlVencido(item: BandejaPsicologiaItemDto): boolean {
    return Date.parse(item.sla.venceEn) <= Date.parse(item.sla.ahoraServidor);
  }

  /** Punto 8: cualquier profesional puede asumir un control programado. Si tiene responsable, se confirma antes. */
  protected tomarControl(item: BandejaPsicologiaItemDto): void {
    const control = item.control;
    if (!control) return;
    if (!item.tomadaPor) {
      this.asumirControl(item);
      return;
    }
    this.dialogo
      .confirmar({
        titulo: 'Tomar el control',
        subtitulo: `Caso ${control.numeroCaso} · control ${control.numeroControl}`,
        mensaje: `Hoy está a cargo de ${item.tomadaPor}. Si lo toma, usted queda como responsable del caso y el control pasa a su agenda. El cambio queda en el historial.`,
        textoConfirmar: 'Tomar el control',
        iconoConfirmar: 'assignment_ind',
        textoCancelar: 'Cancelar'
      })
      .subscribe({
        next: (confirmado) => confirmado && this.asumirControl(item),
        error: () => undefined
      });
  }

  private asumirControl(item: BandejaPsicologiaItemDto): void {
    const control = item.control;
    if (!control) return;
    this.tomando.set(this.clave(item));
    this.casos.tomarControl(control.numeroCaso, item.version).subscribe({
      next: (caso) => {
        this.tomando.set(null);
        this.notificacion.exito(`Tomó el control ${control.numeroControl} del caso ${caso.numeroCaso}. Ya aparece en su agenda.`);
        this.notificaciones.refrescar();
        void this.router.navigate(['/linea-alma/psicologia/casos', caso.numeroCaso]);
      },
      error: (e: ErrorAlma) => {
        this.tomando.set(null);
        this.notificacion.error(e.mensaje, e);
        if (e.tipo === 'conflicto') this.cargar();
      }
    });
  }

  /** Bloqueo optimista (RNF-ALMA-001): se envía la `version` leída en la lista. */
  protected tomar(item: BandejaPsicologiaItemDto): void {
    this.tomando.set(item.idAtencion);
    this.novedades.tomar(item.idAtencion, item.version).subscribe({
      next: (novedad) => {
        this.tomando.set(null);
        this.notificacion.exito(`Tomó la novedad ${novedad.idAtencion}.`);
        this.notificaciones.refrescar();
        void this.router.navigate(['/linea-alma/psicologia/novedades', novedad.idAtencion]);
      },
      error: (e: ErrorAlma) => {
        this.tomando.set(null);
        this.notificacion.error(e.mensaje, e);
        // 409: alguien se adelantó o la novedad cambió; se refresca para mostrar las que siguen libres.
        if (e.tipo === 'conflicto') this.cargar();
      }
    });
  }
}
