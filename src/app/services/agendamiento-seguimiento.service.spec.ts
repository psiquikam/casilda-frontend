import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { AgendamientoSeguimientoService } from './agendamiento-seguimiento.service';
import { RegistroVbgDatosService } from './registro-vbg-datos.service';
import { NotificacionService } from '../core/a11y/notificacion.service';
import { ModalProgramarSeguimientoComponent } from '../components/modal-programar-seguimiento/modal-programar-seguimiento.component';
import { DialogoExitoComponent } from '../components/dialog-exito/dialog-exito.component';
import { CitaDto } from './solicitud.service';

describe('AgendamientoSeguimientoService', () => {
  let service: AgendamientoSeguimientoService;
  let dialog: jasmine.SpyObj<MatDialog>;
  let datos: jasmine.SpyObj<RegistroVbgDatosService>;
  let notificacion: jasmine.SpyObj<NotificacionService>;

  beforeEach(() => {
    dialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);
    datos = jasmine.createSpyObj<RegistroVbgDatosService>('RegistroVbgDatosService', ['programarCitaSeguimiento']);
    notificacion = jasmine.createSpyObj<NotificacionService>('NotificacionService', ['error']);
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialog, useValue: dialog },
        { provide: RegistroVbgDatosService, useValue: datos },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
    service = TestBed.inject(AgendamientoSeguimientoService);
  });

  it('exige un caso creado antes de abrir el agendamiento', () => {
    service.programar(null, '', '');
    expect(dialog.open).not.toHaveBeenCalled();
    expect(notificacion.error).toHaveBeenCalled();
  });

  it('crea la cita de seguimiento para el caso y confirma el resultado', () => {
    const cita = { fechaCita: '2026-12-01', horaCita: '09:00' };
    dialog.open.and.returnValue({ afterClosed: () => of(cita) } as MatDialogRef<unknown>);
    datos.programarCitaSeguimiento.and.returnValue(of({} as CitaDto));

    service.programar(11, 'CAS-11', 'Ana');

    expect(dialog.open.calls.first().args[0]).toBe(ModalProgramarSeguimientoComponent);
    expect(datos.programarCitaSeguimiento).toHaveBeenCalledWith(11, cita);
    expect(dialog.open.calls.mostRecent().args[0]).toBe(DialogoExitoComponent);
  });

  it('informa un error de agendamiento sin mostrar confirmación', () => {
    const error = new Error('Error');
    dialog.open.and.returnValue({ afterClosed: () => of({ fechaCita: '2026-12-01', horaCita: '09:00' }) } as MatDialogRef<unknown>);
    datos.programarCitaSeguimiento.and.returnValue(throwError(() => error));

    service.programar(11, 'CAS-11', 'Ana');

    expect(notificacion.error).toHaveBeenCalledWith('No fue posible agendar la cita de seguimiento.', error);
    expect(dialog.open).toHaveBeenCalledTimes(1);
  });
});
