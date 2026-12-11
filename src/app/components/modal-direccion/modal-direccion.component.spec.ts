import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { DatosModalDireccion, ModalDireccionComponent } from './modal-direccion.component';

describe('ModalDireccionComponent', () => {
  let component: ModalDireccionComponent;
  let fixture: ComponentFixture<ModalDireccionComponent>;
  const cerrar = jasmine.createSpy('close');

  /** Monta el modal con los datos que le pasaría quien lo abre (`null`: como Equipo de Atención). */
  async function montar(datos: DatosModalDireccion | null): Promise<void> {
    TestBed.resetTestingModule();
    cerrar.calls.reset();
    await TestBed.configureTestingModule({
      imports: [ModalDireccionComponent],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: { close: cerrar } },
        { provide: MAT_DIALOG_DATA, useValue: datos }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(ModalDireccionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  const completa = { viaPrincipal: 'Calle', numeroVia: '45', letraVia: '', numeroCruce: '72', placa: '10', barrio: 'Barrio ficticio', complemento: 'Apto 301' };
  const campoBarrio = (): Element | null => fixture.nativeElement.querySelector('input[formControlName="barrio"]');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalDireccionComponent],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: { close: jasmine.createSpy('close') } },
        { provide: MAT_DIALOG_DATA, useValue: {} }
      ]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ModalDireccionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('sin datos (Equipo de Atención) pide el barrio, no limita la longitud y devuelve las piezas', async () => {
    await montar(null);
    expect(campoBarrio()).not.toBeNull();
    component.direccionForm.patchValue({ ...completa, complemento: 'x'.repeat(300) });
    expect(component.excedeLongitud).toBeFalse();
    component.guardar();
    expect(cerrar).toHaveBeenCalledWith(jasmine.objectContaining({ viaPrincipal: 'Calle', barrio: 'Barrio ficticio' }));
  });

  it('con `sinBarrio` no pide el barrio (Línea Alma lo guarda en su propio campo)', async () => {
    await montar({ sinBarrio: true });
    expect(campoBarrio()).toBeNull();
  });

  it('con `longitudMaxima` no deja aceptar una dirección más larga y lo avisa', async () => {
    await montar({ sinBarrio: true, longitudMaxima: 150 });
    component.direccionForm.patchValue({ ...completa, complemento: 'x'.repeat(200) });
    fixture.detectChanges();
    expect(component.excedeLongitud).toBeTrue();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('150');
    component.guardar();
    expect(cerrar).not.toHaveBeenCalled();

    component.direccionForm.patchValue({ complemento: 'Apto 301' });
    expect(component.excedeLongitud).toBeFalse();
    component.guardar();
    expect(cerrar).toHaveBeenCalled();
  });
});
