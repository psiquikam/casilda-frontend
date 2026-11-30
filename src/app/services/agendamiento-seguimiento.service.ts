import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { NotificacionService } from '../core/a11y/notificacion.service';
import { DialogoExitoComponent } from '../components/dialog-exito/dialog-exito.component';
import { ModalProgramarSeguimientoComponent } from '../components/modal-programar-seguimiento/modal-programar-seguimiento.component';
import { RegistroVbgDatosService } from './registro-vbg-datos.service';

@Injectable({ providedIn: 'root' })
export class AgendamientoSeguimientoService {
  private readonly dialog = inject(MatDialog);
  private readonly datos = inject(RegistroVbgDatosService);
  private readonly notificacion = inject(NotificacionService);

  programar(casoId: number | null, codigo: string, nombre: string): void {
    if (!Number.isInteger(casoId) || !casoId || casoId <= 0) {
      this.notificacion.error('Guarde primero la documentación para crear el caso y agendar el seguimiento.');
      return;
    }

    this.dialog.open(ModalProgramarSeguimientoComponent, {
      width: '520px',
      data: { codigo, nombre }
    }).afterClosed().subscribe((datos) => {
      if (!datos) return;
      this.datos.programarCitaSeguimiento(casoId, datos).subscribe({
        next: () => this.dialog.open(DialogoExitoComponent, {
          width: '400px',
          data: {
            titulo: '¡Cita agendada!',
            mensaje: `La cita de seguimiento se agregó a la agenda del caso ${codigo}.`
          }
        }),
        error: (error) => this.notificacion.error('No fue posible agendar la cita de seguimiento.', error)
      });
    });
  }
}
