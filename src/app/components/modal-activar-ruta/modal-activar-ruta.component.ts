import { Component, OnInit, inject } from '@angular/core';

import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ordenarOpciones } from '../../core/catalogos/ordenar-opciones';

export interface MaestroDto {
  id: number;
  nombre: string;
}

@Component({
    selector: 'app-modal-telefono',
    imports: [
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule
],
    templateUrl: './modal-activar-ruta.component.html',
    styleUrls: ['./modal-activar-ruta.component.scss']
})
export class ModalActivarRutaComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly maestrosUrl = `${environment.apiBaseUrl}/maestros`;

  data = {
    tipo: null as MaestroDto | null,
    cual: null as MaestroDto | null,
  };

  tiposRutaActivacion: MaestroDto[] = [];
  rutasActivacion: MaestroDto[] = [];

  constructor(public dialogRef: MatDialogRef<ModalActivarRutaComponent>) {}

  ngOnInit(): void {
    this.cargarTiposRutaActivacion();
    this.cargarRutasActivacion();
  }

  private cargarTiposRutaActivacion(): void {
    this.http.get<MaestroDto[]>(`${this.maestrosUrl}/tipos-ruta-activacion`).subscribe({
      next: (lista) => {
        this.tiposRutaActivacion = ordenarOpciones(lista, opcion => opcion.nombre);
      },
      error: () => {
        this.tiposRutaActivacion = [];
      }
    });
  }

  private cargarRutasActivacion(): void {
    this.http.get<MaestroDto[]>(`${this.maestrosUrl}/rutas-activacion`).subscribe({
      next: (lista) => {
        this.rutasActivacion = ordenarOpciones(lista, opcion => opcion.nombre);
      },
      error: () => {
        this.rutasActivacion = [];
      }
    });
  }

  onTipoChange(): void {
    this.data.cual = null;
  }

  onNoClick(): void {
    this.dialogRef.close();
  }
}

