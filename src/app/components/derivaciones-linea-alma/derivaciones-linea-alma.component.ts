import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { NotificacionService } from '../../core/a11y/notificacion.service';
import { AlmaApiClient } from '../../linea-alma/shared/http/alma-api.client';

/** Derivación que Línea Alma envió a Equipo de Atención (`GET /alma/derivaciones/internas/recibidas`). */
export interface DerivacionRecibidaDto {
  idDerivacion: string;
  estado: string;
  fechaRegistro: string;
  origen: string | null;
  codigoOrigen: string | null;
  persona: string | null;
  documento: string | null;
  telefono: string | null;
  motivo: string | null;
  peligroInminente: boolean;
}

/** Consulta de solo lectura: la gestión de la derivación sigue en Línea Alma. */
@Component({
  selector: 'app-derivaciones-linea-alma',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './derivaciones-linea-alma.component.html',
  styleUrl: './derivaciones-linea-alma.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DerivacionesLineaAlmaComponent {
  private readonly api = inject(AlmaApiClient);
  private readonly notificacion = inject(NotificacionService);

  readonly derivaciones = signal<DerivacionRecibidaDto[]>([]);
  readonly cargando = signal(true);
  readonly fallo = signal(false);

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.fallo.set(false);
    this.api.get<DerivacionRecibidaDto[]>('/derivaciones/internas/recibidas').subscribe({
      next: (lista) => {
        this.derivaciones.set(lista);
        this.cargando.set(false);
      },
      error: (error) => {
        this.fallo.set(true);
        this.cargando.set(false);
        this.notificacion.error('No fue posible cargar las derivaciones de Línea Alma.', error);
      },
    });
  }

  etiquetaEstado(estado: string): string {
    return estado === 'CERRADA' ? 'Cerrada en Línea Alma' : 'Abierta';
  }
}
