import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { environment } from '../../../../../environments/environment';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { EtiquetaCampoComponent } from '../../../shared/components/etiqueta-campo/etiqueta-campo.component';
import { ErrorAlma } from '../../../shared/http/alma-error';
import { AlmaPermisosService } from '../../../shared/permisos/alma-permisos.service';
import { AgendaItemDto, AlcanceAgenda } from '../../../shared/types/alma-psicologia-dto';
import { ETIQUETA_ESTADO_RECORDATORIO } from '../../../shared/types/alma.types';
import { aFechaDia, contadorControles, diaLocal } from '../../dominio/seguimientos';
import { CasosAlmaService } from '../../services/casos-alma.service';

/** Rango inicial de la agenda: de hoy a dos semanas. */
const DIAS_POR_DEFECTO = 14;
/** Tope del servidor para el rango de la agenda (`400` con `detalles.desde` si se supera). */
const MAX_DIAS_RANGO = 92;

/** Días que cubre un rango `YYYY-MM-DD` con los dos extremos incluidos, como lo cuenta el servidor. */
function diasEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / 86_400_000) + 1;
}

/**
 * «Mi agenda» — `/linea-alma/psicologia/agenda` (sugerencia de J-1.5): controles programados en
 * un rango de fechas. Resuelve la falla de agenda del proceso actual: hoy nadie ve de forma
 * consolidada qué controles vienen. Coordinación y administración pueden ver la de todo el equipo.
 *
 * «Desde» y «Hasta» son selectores de calendario (`Date`); al servidor viajan como `YYYY-MM-DD`
 * en hora local (`aFechaDia`).
 */
@Component({
  selector: 'app-agenda-page',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    EtiquetaCampoComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './agenda.page.html',
  styleUrl: './agenda.page.scss'
})
export class AgendaPage implements OnInit {
  private readonly servicio = inject(CasosAlmaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly permisos = inject(AlmaPermisosService);

  protected readonly demo = Object.values(environment.lineaAlma.mocks).some(Boolean);
  protected readonly etiquetaRecordatorio = ETIQUETA_ESTADO_RECORDATORIO;
  protected readonly desde = signal<Date | null>(diaLocal());
  protected readonly hasta = signal<Date | null>(diaLocal(DIAS_POR_DEFECTO));
  /** Quien solo consulta (Coordinación, Revisión) no tiene casos a su cargo: parte de la agenda de todo el equipo. */
  protected readonly alcance = signal<AlcanceAgenda>(this.permisos.tiene('alma.psicologia.editar') ? 'mios' : 'todos');
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  protected readonly items = signal<AgendaItemDto[]>([]);
  protected readonly vacio = computed(() => !this.cargando() && !this.error() && this.items().length === 0);
  /** La agenda de todo el equipo la puede consultar cualquiera que lea Psicología (acuerdo con Backend del 2026-12-14). */
  protected readonly puedeVerTodos = computed(() => this.permisos.tiene('alma.psicologia.consultar'));
  private readonly hoy = aFechaDia(new Date());

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    const desde = aFechaDia(this.desde());
    const hasta = aFechaDia(this.hasta());
    if (!desde || !hasta) {
      this.notificacion.info('Indique las dos fechas del rango para consultar la agenda.');
      return;
    }
    if (desde > hasta) {
      this.notificacion.info('La fecha inicial no puede ser posterior a la final.');
      return;
    }
    if (diasEntre(desde, hasta) > MAX_DIAS_RANGO) {
      this.notificacion.info(`El rango no puede superar ${MAX_DIAS_RANGO} días. Acorte las fechas e intente de nuevo.`);
      return;
    }
    this.cargando.set(true);
    this.error.set(false);
    this.servicio.agenda(desde, hasta, this.alcance()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.cargando.set(false);
      },
      error: (e: ErrorAlma) => {
        this.error.set(true);
        this.cargando.set(false);
        this.notificacion.error(e.mensaje, e);
      }
    });
  }

  protected controles(item: AgendaItemDto): string {
    return contadorControles(item.numeroSeguimientos).texto;
  }

  protected esHoy(iso: string): boolean {
    return aFechaDia(new Date(iso)) === this.hoy;
  }

  protected vencido(iso: string): boolean {
    return Date.parse(iso) < Date.now();
  }
}
