import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SelectorFechaComponent } from './selector-fecha.component';

@Component({
  imports: [ReactiveFormsModule, SelectorFechaComponent],
  template: `<app-selector-fecha [formControl]="control" idCampo="prueba" etiqueta="Fecha de prueba" [conHora]="conHora" [error]="error" ayuda="Ayuda de prueba" />`
})
class AnfitrionComponent {
  control = new FormControl('', { nonNullable: true });
  conHora = true;
  error: string | null = null;
}

/** El selector entrega el mismo texto que los campos nativos, pero nadie digita. */
describe('SelectorFechaComponent', () => {
  let fixture: ComponentFixture<AnfitrionComponent>;
  let anfitrion: AnfitrionComponent;
  /** Acceso a los manejadores protegidos, como los invoca la plantilla. */
  let selector: { cambiarFecha(f: Date | null): void; cambiarHora(h: string): void; tocar(): void };
  const entrada = () => fixture.nativeElement.querySelector('#prueba') as HTMLInputElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AnfitrionComponent], providers: [provideNativeDateAdapter(), provideNoopAnimations()] });
    fixture = TestBed.createComponent(AnfitrionComponent);
    anfitrion = fixture.componentInstance;
    fixture.detectChanges();
    selector = fixture.debugElement.query(By.directive(SelectorFechaComponent)).componentInstance;
  });

  it('el campo de fecha es de solo selección y tiene el `id` que usa el resumen de errores', () => {
    expect(entrada().readOnly).toBeTrue();
    expect(fixture.nativeElement.querySelector('#prueba-hora')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('mat-datepicker-toggle button').getAttribute('aria-label')).toBe('Abrir calendario: fecha de prueba');
  });

  it('no emite valor hasta tener fecha y hora; luego emite `YYYY-MM-DDTHH:mm`', () => {
    selector.cambiarFecha(new Date(2026, 10, 30));
    expect(anfitrion.control.value).toBe('');
    selector.cambiarHora('10:35');
    expect(anfitrion.control.value).toBe('2026-11-30T10:35');
  });

  it('muestra el valor que recibe del formulario y conserva una hora fuera del paso', () => {
    anfitrion.control.setValue('2026-11-30T10:37');
    fixture.detectChanges();
    expect(entrada().value).not.toBe('');
    selector.cambiarFecha(new Date(2026, 11, 1));
    expect(anfitrion.control.value).toBe('2026-12-01T10:37');
  });

  it('con `conHora` en falso pide solo el día y emite `YYYY-MM-DD`', () => {
    anfitrion.conHora = false;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#prueba-hora')).toBeNull();
    selector.cambiarFecha(new Date(2026, 10, 30));
    expect(anfitrion.control.value).toBe('2026-11-30');
  });

  it('marca el control como tocado al cerrar el calendario o la lista, y respeta el deshabilitado', () => {
    expect(anfitrion.control.touched).toBeFalse();
    selector.tocar();
    expect(anfitrion.control.touched).toBeTrue();
    anfitrion.control.disable();
    fixture.detectChanges();
    expect(entrada().disabled).toBeTrue();
  });

  it('el error reemplaza a la ayuda y queda asociado al campo', () => {
    expect(fixture.nativeElement.querySelector('#prueba-ayuda').textContent).toContain('Ayuda de prueba');
    anfitrion.error = 'Falta la fecha.';
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#prueba-ayuda')).toBeNull();
    expect(fixture.nativeElement.querySelector('#prueba-error').textContent).toContain('Falta la fecha.');
    expect(entrada().getAttribute('aria-describedby')).toBe('prueba-error');
  });
});
