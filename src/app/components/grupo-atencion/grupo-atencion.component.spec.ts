import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { GrupoAtencionComponent } from './grupo-atencion.component';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

describe('GrupoAtencionComponent', () => {
  function crear(rolEditor: boolean, casoId: number | null) {
    TestBed.configureTestingModule({
      imports: [GrupoAtencionComponent, NoopAnimationsModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { isAdmin: () => rolEditor, isCoordinador: () => false, isProfesional: () => false } }
      ]
    });
    const fixture = TestBed.createComponent(GrupoAtencionComponent);
    fixture.componentRef.setInput('casoId', casoId);
    fixture.componentRef.setInput('grupo', 'Grupo 3');
    fixture.componentRef.setInput('manual', false);
    fixture.detectChanges();
    return fixture;
  }

  it('sin permiso solo muestra el grupo, sin selector', () => {
    const fixture = crear(false, 5);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('mat-select')).toBeNull();
    expect((el.querySelector('input') as HTMLInputElement).value).toBe('Grupo 3');
  });

  it('con permiso y caso ofrece el selector y guarda en el servidor', () => {
    const fixture = crear(true, 5);
    const http = TestBed.inject(HttpTestingController);
    expect(fixture.nativeElement.querySelector('mat-select')).not.toBeNull();

    (fixture.componentInstance as any).seleccion.set(4);
    (fixture.componentInstance as any).guardar();

    const req = http.expectOne(`${environment.apiBaseUrl}/casos/5/grupo-atencion`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ grupo: 4 });
    req.flush({ grupoAtencion: 'Grupo 4', grupoAtencionManual: true });
    expect((fixture.componentInstance as any).actual()).toBe('Grupo 4');
  });

  it('sin caso guardado no se puede editar', () => {
    const fixture = crear(true, null);
    expect(fixture.nativeElement.querySelector('mat-select')).toBeNull();
  });
});
