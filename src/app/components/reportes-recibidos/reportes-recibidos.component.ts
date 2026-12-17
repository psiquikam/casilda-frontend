import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';

import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../core/a11y/notificacion.service';

/** Un reporte de «Reportar caso» visto por Equipo de Atención (`GET /reportes/recibidos`). */
export interface ReporteRecibidoDto {
  codigo: string;
  fechaRegistro: string;
  ruta: string | null;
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
  /** Solicitud que el reporte radicó en la Bandeja de reparto. */
  solicitudId: number | null;
}

interface PaginaReportes {
  content: ReporteRecibidoDto[];
  totalElements: number;
}

@Component({
  selector: 'app-reportes-recibidos',
  standalone: true,
  imports: [
    DatePipe, RouterLink, MatButtonModule, MatIconModule, MatPaginatorModule, MatProgressSpinnerModule, MatTabsModule,
  ],
  templateUrl: './reportes-recibidos.component.html',
  styleUrl: './reportes-recibidos.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportesRecibidosComponent {
  private readonly http = inject(HttpClient);
  private readonly notificacion = inject(NotificacionService);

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
  readonly fallo = signal(false);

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
    this.fallo.set(false);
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
        this.fallo.set(true);
        this.cargando.set(false);
        this.notificacion.error('No fue posible cargar los reportes.', error);
      },
    });
  }
}
