import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { DatosRemisionLineaAlma, RemitirLineaAlmaDialogComponent } from './remitir-linea-alma-dialog.component';

/**
 * Bloque de la pestaña Acuerdos: avisa que marcar rutas no notifica a nadie y ofrece la única
 * remisión que sí llega a otro módulo. Solo para los roles que el servidor admite.
 */
@Component({
  selector: 'app-remitir-linea-alma',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="casilda-alerta casilda-alerta--precaucion">
      <mat-icon aria-hidden="true">info</mat-icon>
      <span>Las rutas y remisiones que marque aquí quedan registradas en el caso. Solo la ruta <strong>UAD 3 y 4</strong> envía una noticia a la UAD; las demás <strong>no avisan a otras áreas</strong>.</span>
    </div>
    @if (puedeRemitir) {
      <button type="button" class="boton boton--secundario" (click)="abrir()">
        <mat-icon aria-hidden="true">forward_to_inbox</mat-icon> Remitir a Línea Alma
      </button>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-3); margin: var(--space-4) 0; }
  `
})
export class RemitirLineaAlmaComponent {
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);

  /** Se pide al hacer clic, para llevar lo que haya en pantalla en ese momento. */
  readonly datos = input.required<() => DatosRemisionLineaAlma>();

  protected readonly puedeRemitir = ['ADMIN', 'COORDINADOR', 'PROFESIONAL'].some((rol) => this.auth.hasRole(rol));

  protected abrir(): void {
    this.dialog.open(RemitirLineaAlmaDialogComponent, { data: this.datos()(), width: '760px', maxWidth: '95vw' });
  }
}
