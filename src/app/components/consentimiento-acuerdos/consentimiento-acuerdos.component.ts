import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../core/a11y/notificacion.service';

@Component({
  selector: 'app-consentimiento-acuerdos',
  imports: [MatButtonModule],
  template: `
    <section>
      <h3>Consentimiento de acuerdos</h3>
      <label>
        Cargar consentimiento de acuerdos (PDF)
        <input type="file" accept="application/pdf" (change)="seleccionar($event)" />
      </label>
      @if (archivo) {
        <p>{{ archivo.name }} — pendiente de guardar en esta pestaña.</p>
      }
      @if (atencionId) {
        <button mat-button type="button" (click)="descargar()">Descargar consentimiento guardado</button>
      }
    </section>
  `
})
export class ConsentimientoAcuerdosComponent {
  @Input() atencionId: number | null = null;
  @Input() archivo: File | null = null;
  @Output() archivoChange = new EventEmitter<File | null>();
  private readonly http = inject(HttpClient);
  private readonly notificacion = inject(NotificacionService);

  seleccionar(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    if (archivo.type !== 'application/pdf' || archivo.size === 0 || archivo.size > 10 * 1024 * 1024) {
      this.notificacion.error('Seleccione un PDF no vacío de máximo 10 MB.');
      return;
    }
    this.archivoChange.emit(archivo);
  }

  descargar(): void {
    if (!this.atencionId) return;
    this.http.get(`${environment.apiBaseUrl}/atenciones/${this.atencionId}/consentimiento-acuerdos`,
      { responseType: 'blob' }).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = 'consentimiento-acuerdos.pdf';
        enlace.click();
        URL.revokeObjectURL(url);
      },
      error: (error) => this.notificacion.error('No fue posible descargar el consentimiento de acuerdos.', error)
    });
  }
}
