import { Component } from '@angular/core';

import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
    selector: 'app-modal-compromisos-persona',
    imports: [
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTooltipModule
],
    templateUrl: './modal-compromisos-persona.component.html',
    styleUrls: ['./modal-compromisos-persona.component.scss']
})
export class ModalCompromisosPersonaComponent {
  data = {
    compromisos: '',
    fecha: null as Date | null
  };

  constructor(public dialogRef: MatDialogRef<ModalCompromisosPersonaComponent>) { }

  guardar(): void {
    if (!this.data.compromisos.trim() || !this.data.fecha) {
      return;
    }

    this.dialogRef.close({ ...this.data, compromisos: this.data.compromisos.trim(), id: crypto.randomUUID() });
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

}