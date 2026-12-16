import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { CatalogosAlmaService } from '../../linea-alma/shared/catalogos/catalogos-alma.service';
import { AlmaApiClient } from '../../linea-alma/shared/http/alma-api.client';
import { DatosRemisionLineaAlma, RemitirLineaAlmaDialogComponent } from './remitir-linea-alma-dialog.component';

describe('RemitirLineaAlmaDialogComponent', () => {
  const datos: DatosRemisionLineaAlma = {
    tipoDocumento: 'Cédula de ciudadanía',
    numeroDocumento: '1000000001',
    primerNombre: 'Ana',
    segundoNombre: '',
    primerApellido: 'Ejemplo',
    segundoApellido: '',
    telefono: '300 000 0001',
    referencia: 'CAS-2026-000001'
  };
  let api: jasmine.SpyObj<AlmaApiClient>;

  function crear() {
    api = jasmine.createSpyObj<AlmaApiClient>('AlmaApiClient', ['post']);
    api.post.and.returnValue(of({ idAtencion: 'ALMA-2026-000007' }));
    TestBed.configureTestingModule({
      imports: [RemitirLineaAlmaDialogComponent],
      providers: [
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: datos },
        { provide: MatDialogRef, useValue: {} },
        { provide: AlmaApiClient, useValue: api },
        {
          provide: CatalogosAlmaService,
          useValue: {
            invalidar: () => undefined,
            obtener: (nombre: string) =>
              of(nombre === 'tipos-identificacion' ? [{ codigo: 'CC', etiqueta: 'Cédula de Ciudadanía', activo: true }] : [])
          }
        }
      ]
    });
    const fixture = TestBed.createComponent(RemitirLineaAlmaDialogComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('precarga los datos de la atención y traduce el tipo de documento a su código', () => {
    const c = crear();
    expect(c.form.controls.tipoIdentificacion.value).toBe('CC');
    expect(c.form.controls.telefonoPrincipal.value).toBe('3000000001');
  });

  it('no envía sin consentimiento ni peligro inminente', () => {
    const c = crear();
    c.form.controls.motivo.setValue('Requiere contención telefónica');
    c.enviar();
    expect(api.post).not.toHaveBeenCalled();
    expect(c.error()).toContain('consentimiento');
  });

  it('envía la remisión de Equipo de Atención y muestra el código que devuelve el servidor', () => {
    const c = crear();
    c.form.patchValue({ motivo: 'Requiere contención telefónica', peligroInminente: true });
    c.enviar();
    expect(api.post).toHaveBeenCalledOnceWith('/remisiones-aph', {
      origenRemision: 'EA',
      referenciaOrigen: 'CAS-2026-000001',
      persona: {
        tipoIdentificacion: 'CC',
        numeroIdentificacion: '1000000001',
        primerNombre: 'Ana',
        segundoNombre: null,
        primerApellido: 'Ejemplo',
        segundoApellido: null,
        telefonoPrincipal: '3000000001'
      },
      motivo: 'Requiere contención telefónica',
      peligroInminente: true
    });
    expect(c.recibida()).toBe('ALMA-2026-000007');
  });

  it('no da la remisión por hecha si el servidor la rechaza', () => {
    const c = crear();
    api.post.and.returnValue(throwError(() => ({ mensaje: 'No fue posible.', camposInvalidos: {} })));
    c.form.patchValue({ motivo: 'Requiere contención telefónica', peligroInminente: true });
    c.enviar();
    expect(c.recibida()).toBeNull();
    expect(c.error()).toBe('No fue posible.');
  });
});
