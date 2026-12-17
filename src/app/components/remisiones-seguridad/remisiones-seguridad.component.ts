import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { NotificacionService } from '../../core/a11y/notificacion.service';
import { SpybApiClient } from '../../seguridad-personas-bienes/services/spyb-api.client';

/** Remisión que Seguridad envió al área de quien consulta (`GET /seguridad/remisiones-recibidas`). */
export interface RemisionRecibidaDto {
  id: number;
  consecutivoSeguridad: string;
  fechaRemision: string;
  destino: 'EQUIPO_ATENCION' | 'LINEA_ALMA';
  persona: string | null;
  documento: string | null;
  telefono: string | null;
  motivo: string;
  codigoCaso: string | null;
}

/** Consulta de solo lectura. El servidor filtra por el rol: cada área ve solo lo suyo. */
@Component({
  selector: 'app-remisiones-seguridad',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './remisiones-seguridad.component.html',
  styleUrl: './remisiones-seguridad.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemisionesSeguridadComponent {
  /** Dentro de la Bandeja de reparto la vista ya tiene su título. */
  readonly incrustado = input(false);

  private readonly api = inject(SpybApiClient);
  private readonly notificacion = inject(NotificacionService);

  readonly remisiones = signal<RemisionRecibidaDto[]>([]);
  readonly cargando = signal(true);
  readonly fallo = signal(false);

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.fallo.set(false);
    this.api.get<RemisionRecibidaDto[]>('/remisiones-recibidas').subscribe({
      next: (lista) => {
        this.remisiones.set(lista);
        this.cargando.set(false);
      },
      error: (error) => {
        this.fallo.set(true);
        this.cargando.set(false);
        this.notificacion.error('No fue posible cargar las remisiones de Seguridad.', error);
      },
    });
  }

  etiquetaDestino(destino: RemisionRecibidaDto['destino']): string {
    return destino === 'LINEA_ALMA' ? 'Línea Alma' : 'Equipo de Atención';
  }
}
