import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';

import { EstadoBandejaComponent } from '../estado-bandeja/estado-bandeja.component';
import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../core/a11y/notificacion.service';
import { DialogoService } from '../../core/a11y/dialogo.service';

/** Un reporte de «Reportar caso» visto por Equipo de Atención (`GET /reportes/recibidos`). */
export interface ReporteRecibidoDto {
  codigo: string;
  fechaRegistro: string;
  ruta: string | null;
  /** «¿Cuál?» cuando eligió la ruta «Otra». */
  otraRuta?: string | null;
  anonimo: boolean;
  porTercero: boolean;
  personaAfectada: string | null;
  deseaContacto: boolean;
  correo: string | null;
  whatsapp: string | null;
  lugar: string | null;
  descripcionHechos: string;
  /** Trae nombre, apellido y documento de la persona afectada. */
  datosCompletos: boolean;
  documento: string | null;
  /** Solicitud en que se convirtió; `null` mientras nadie la haya creado. */
  solicitudId?: number | null;
}

interface PaginaReportes {
  content: ReporteRecibidoDto[];
  totalElements: number;
}

@Component({
  selector: 'app-reportes-recibidos',
  standalone: true,
  imports: [
    DatePipe, MatButtonModule, MatIconModule, MatPaginatorModule, EstadoBandejaComponent,
  ],
  templateUrl: './reportes-recibidos.component.html',
  styleUrl: '../../../styles/bandeja-entradas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportesRecibidosComponent {
  private readonly http = inject(HttpClient);
  private readonly notificacion = inject(NotificacionService);
  private readonly dialogo = inject(DialogoService);

  readonly pestanas = [
    { completos: true, nombre: 'Con todos los datos' },
    { completos: false, nombre: 'Anónimos o incompletos' },
  ];

  private peticion?: Subscription;

  readonly completos = signal(true);
  readonly reportes = signal<ReporteRecibidoDto[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly tamano = signal(20);
  readonly cargando = signal(true);
  readonly fallo = signal('');
  readonly convirtiendo = signal<string | null>(null);

  constructor() {
    this.cargar();
  }

  cambiarPestana(completos: boolean): void {
    if (completos === this.completos()) {
      return;
    }
    this.completos.set(completos);
    this.pagina.set(0);
    this.total.set(0);
    this.cargar();
  }

  cambiarPagina(evento: PageEvent): void {
    this.pagina.set(evento.pageIndex);
    this.tamano.set(evento.pageSize);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.fallo.set('');
    // La respuesta de la pestaña anterior no debe pisar la de la actual.
    this.peticion?.unsubscribe();
    this.peticion = this.http.get<PaginaReportes>(`${environment.apiBaseUrl}/reportes/recibidos`, {
      params: { completos: this.completos(), page: this.pagina(), size: this.tamano() },
    }).subscribe({
      next: (respuesta) => {
        this.reportes.set(respuesta.content);
        this.total.set(respuesta.totalElements);
        this.cargando.set(false);
      },
      error: (error) => {
        const sinHabilitar = error instanceof HttpErrorResponse && (error.status === 403 || error.status === 404);
        this.fallo.set(sinHabilitar
          ? 'La consulta de reportes todavía no está habilitada en el servidor.'
          : 'No fue posible cargar los reportes.');
        this.cargando.set(false);
        this.notificacion.error('No fue posible cargar los reportes.', error);
      },
    });
  }

  /** Crea la solicitud directa en la Bandeja de reparto a partir de un reporte con todos los datos. */
  convertirEnSolicitud(reporte: ReporteRecibidoDto): void {
    this.dialogo.confirmar({
      titulo: 'Convertir en solicitud',
      mensaje: `Se creará una solicitud en la Bandeja de reparto con los datos del reporte ${reporte.codigo}. Solo se puede hacer una vez.`,
      subtitulo: 'La solicitud se podrá repartir como cualquier otra',
      textoConfirmar: 'Crear solicitud',
      iconoConfirmar: 'assignment_add',
      tono: 'precaucion',
    }).subscribe((acepta) => {
      if (!acepta) {
        return;
      }
      this.convirtiendo.set(reporte.codigo);
      this.http.post<{ solicitudId: number }>(
        `${environment.apiBaseUrl}/reportes/recibidos/${encodeURIComponent(reporte.codigo)}/solicitud`, {}
      ).subscribe({
        next: ({ solicitudId }) => {
          this.reportes.update((lista) => lista.map((r) => r.codigo === reporte.codigo ? { ...r, solicitudId } : r));
          this.convirtiendo.set(null);
          this.notificacion.exito('La solicitud se creó. La encuentra en la pestaña «Solicitudes».');
        },
        error: (error) => {
          this.convirtiendo.set(null);
          this.notificacion.error('No fue posible crear la solicitud con este reporte.', error);
        },
      });
    });
  }
}
