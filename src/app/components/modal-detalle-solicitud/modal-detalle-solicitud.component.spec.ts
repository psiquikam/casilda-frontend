import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { SolicitudService } from '../../services/solicitud.service';

import { ModalDetalleSolicitudComponent } from './modal-detalle-solicitud.component';

describe('ModalDetalleSolicitudComponent', () => {
  let component: ModalDetalleSolicitudComponent;
  let fixture: ComponentFixture<ModalDetalleSolicitudComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalDetalleSolicitudComponent],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: { close: jasmine.createSpy('close') } },
        { provide: MAT_DIALOG_DATA, useValue: { modo: '', info: { id: '', tipoSolicitud: '' } } }
      ]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ModalDetalleSolicitudComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('consulta evidencias y permite reintentar si la consulta falla', () => {
    component.data.info.solicitudId = 7;
    const evidencia = { id: 2, nombre: 'prueba.pdf', tipoContenido: 'application/pdf', tamanoBytes: 10 };
    const servicio = TestBed.inject(SolicitudService);
    spyOn(servicio, 'listarEvidencias').and.returnValues(throwError(() => new Error('fallo')), of([evidencia]));
    component.cargarEvidencias();
    expect(component.errorCargaEvidencias).toBeTrue();
    component.cargarEvidencias();
    expect(component.errorCargaEvidencias).toBeFalse();
    expect(component.evidencias).toEqual([evidencia]);
  });

  it('conserva los archivos para reintentar la subida y limpia el error al lograrlo', () => {
    component.data.info.solicitudId = 7;
    component.archivosPendientes = [new File(['pdf'], 'prueba.pdf', { type: 'application/pdf' })];
    component.errorCargaEvidencias = false;
    const evidencia = { id: 2, nombre: 'prueba.pdf', tipoContenido: 'application/pdf', tamanoBytes: 3 };
    spyOn(TestBed.inject(SolicitudService), 'subirEvidencias')
      .and.returnValues(throwError(() => new Error('fallo')), of([evidencia]));
    component.adjuntarEvidencias();
    expect(component.archivosPendientes.length).toBe(1);
    expect(component.errorEvidencias).toContain('No fue posible');
    component.adjuntarEvidencias();
    expect(component.archivosPendientes.length).toBe(0);
    expect(component.errorEvidencias).toBeNull();
    expect(component.evidencias).toEqual([evidencia]);
  });

  it('rechaza tarjeta de identidad para una persona mayor de edad', () => {
    component.tiposDocumento = [{ id: 2, codigo: 'TI', nombre: 'Tarjeta de identidad' }];
    component.detalleForm.patchValue({
      tipoDocumento: 2,
      fechaNacimiento: new Date(1990, 0, 1)
    });

    expect(component.detalleForm.get('tipoDocumento')?.hasError('tiMayorEdad')).toBeTrue();
  });

  it('aplica la longitud máxima del tipo de documento', () => {
    component.tiposDocumento = [{ id: 2, codigo: 'TI', nombre: 'Tarjeta de identidad' }];
    component.detalleForm.get('tipoDocumento')?.setValue(2);

    expect(component.maxLongitudDocumento).toBe(11);
  });
});
