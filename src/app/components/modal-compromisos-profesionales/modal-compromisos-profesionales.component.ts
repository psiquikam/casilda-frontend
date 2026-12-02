import { Component, OnInit, inject } from '@angular/core';

import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { GrupoProfesionalDto, SolicitudService } from '../../services/solicitud.service';
import { NotificacionService } from '../../core/a11y/notificacion.service';

@Component({
    selector: 'app-modal-compromisos-profesionales',
    imports: [
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTooltipModule
],
    templateUrl: './modal-compromisos-profesionales.component.html',
    styleUrls: ['./modal-compromisos-profesionales.component.scss']
})
export class ModalCompromisosProfesionalesComponent implements OnInit {
  private readonly solicitudService = inject(SolicitudService);
  private readonly notificacion = inject(NotificacionService);

  gruposProfesionales: GrupoProfesionalDto[] = [];
  cargandoProfesionales = false;

  data = {
    idgrupoprofesional: null as number | null,
    compromisos: '',
    profesional: '',
    fecha: null as Date | null
  };

  constructor(public dialogRef: MatDialogRef<ModalCompromisosProfesionalesComponent>) { }

  ngOnInit(): void {
    this.cargarGruposProfesionales();
  }

  seleccionarProfesional(idGrupoProfesional: number | null): void {
    const profesionalSeleccionado = this.gruposProfesionales.find((grupo) => grupo.id === idGrupoProfesional);
    this.data.idgrupoprofesional = idGrupoProfesional;
    this.data.profesional = profesionalSeleccionado?.nombre ?? '';
  }

  guardar(): void {
    if (!this.data.compromisos.trim() || this.data.idgrupoprofesional == null || !this.data.fecha) {
      return;
    }

    this.dialogRef.close({ ...this.data, compromisos: this.data.compromisos.trim(), id: crypto.randomUUID() });
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

  private cargarGruposProfesionales(): void {
    this.cargandoProfesionales = true;
    this.solicitudService.listarGruposProfesionales().subscribe({
      next: (gruposProfesionales) => {
        this.gruposProfesionales = gruposProfesionales;
        this.cargandoProfesionales = false;
      },
      error: (error) => {
        this.gruposProfesionales = [];
        this.cargandoProfesionales = false;
        this.notificacion.error('No fue posible cargar los grupos profesionales.', error);
      }
    });
  }
}