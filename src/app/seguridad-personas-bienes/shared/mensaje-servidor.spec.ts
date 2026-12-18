import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDelServidor } from './mensaje-servidor';

describe('mensajeDelServidor', () => {
  const rechazo = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

  it('agrega los errores de validación por campo', () => {
    const error = rechazo(400, { message: 'Error de validación', validationErrors: { destino: 'No autorizó.' } });
    expect(mensajeDelServidor(error, 'No se pudo.')).toBe('No se pudo. No autorizó.');
  });

  it('usa el mensaje del servidor cuando no hay detalle por campo', () => {
    expect(mensajeDelServidor(rechazo(403, { mensaje: 'Sin permiso.' }), 'No se pudo.')).toBe('No se pudo. Sin permiso.');
  });

  it('no muestra detalles internos ante un fallo del servidor', () => {
    expect(mensajeDelServidor(rechazo(500, { message: 'NullPointerException' }), 'No se pudo.')).toBe('No se pudo.');
  });
});
