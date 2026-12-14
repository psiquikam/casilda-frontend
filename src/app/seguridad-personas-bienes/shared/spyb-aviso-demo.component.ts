import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '../../../environments/environment';

/** `true` si algún servicio de SPyB está simulado en este entorno. */
export function spybConDatosSimulados(mocks: Record<string, boolean>): boolean {
  return Object.values(mocks).some(Boolean);
}

const NOMBRE_GRUPO: Readonly<Record<string, string>> = {
  catalogos: 'catálogos',
  registros: 'registro de actuaciones',
  bandejaAnalista: 'bandeja del analista',
  medidas: 'consulta de medidas activas',
  ordenes: 'órdenes de acompañamiento',
  camaras: 'solicitudes de cámaras',
  remisiones: 'remisiones',
  indicadores: 'indicadores',
  solicitudes: 'solicitudes de acompañamiento'
};

/** Qué partes están simuladas y cuántas hay en total; con una mezcla se nombran, para no sugerir que todo es de prueba. */
export function resumenSimulacionSpyb(mocks: Record<string, boolean>): { simuladas: string[]; todas: boolean } {
  const grupos = Object.entries(mocks);
  const simuladas = grupos.filter(([, activo]) => activo).map(([g]) => NOMBRE_GRUPO[g] ?? g);
  return { simuladas, todas: simuladas.length === grupos.length };
}

/** Aviso «Datos de demostración» de las pantallas de SPyB. Sin simulación no dibuja nada. */
@Component({
  selector: 'app-spyb-aviso-demo',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible) {
      <p class="casilda-alerta casilda-alerta--precaucion" role="note">
        <mat-icon aria-hidden="true">science</mat-icon>
        @if (resumen.todas) {
          <span><strong>Datos de demostración.</strong> Los servicios de Seguridad a personas y bienes están simulados.</span>
        } @else {
          <span><strong>Datos de demostración en parte del módulo.</strong> Simulado: {{ resumen.simuladas.join(', ') }}. Lo demás usa datos reales.</span>
        }
      </p>
    }
  `,
  styles: `:host { display: block; }`
})
export class SpybAvisoDemoComponent {
  readonly visible = spybConDatosSimulados(environment.seguridadPyB.mocks);
  protected readonly resumen = resumenSimulacionSpyb(environment.seguridadPyB.mocks);
}
