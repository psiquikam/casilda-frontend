import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../core/a11y/notificacion.service';
import { of } from 'rxjs';
import { DialogoService } from '../../core/a11y/dialogo.service';
import { ReportesRecibidosComponent } from './reportes-recibidos.component';

describe('ReportesRecibidosComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ReportesRecibidosComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: NotificacionService, useValue: jasmine.createSpyObj('NotificacionService', ['error', 'exito']) },
        { provide: DialogoService, useValue: { confirmar: () => of(true) } },
      ],
    });
  });

  it('muestra cada reporte y avisa cuando no pidió contacto', () => {
    const fixture = TestBed.createComponent(ReportesRecibidosComponent);
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiBaseUrl}/reportes/recibidos?completos=true&page=0&size=20`)
      .flush({
        totalElements: 1,
        content: [{
          codigo: 'CAS-2026-0001', fechaRegistro: '2026-12-16T10:00:00Z', ruta: 'Línea Alma', anonimo: true,
          porTercero: false, personaAfectada: null, deseaContacto: false, correo: null, whatsapp: null,
          lugar: null, descripcionHechos: 'Relato de prueba', datosCompletos: false, documento: null,
        }],
      });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent;
    expect(texto).toContain('CAS-2026-0001');
    expect(texto).toContain('Reporte anónimo');
    expect(texto).toContain('No pidió que la contacten');
  });

  it('cambia de pestaña, pide los anónimos y descarta la petición anterior', () => {
    const fixture = TestBed.createComponent(ReportesRecibidosComponent);
    const http = TestBed.inject(HttpTestingController);
    const primera = http.expectOne(`${environment.apiBaseUrl}/reportes/recibidos?completos=true&page=0&size=20`);

    fixture.componentInstance.cambiarPestana(false);

    expect(primera.cancelled).toBeTrue();
    http.expectOne(`${environment.apiBaseUrl}/reportes/recibidos?completos=false&page=0&size=20`);
  });

  it('un reporte completo se convierte en solicitud a pedido y deja de ofrecer el botón', () => {
    const fixture = TestBed.createComponent(ReportesRecibidosComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${environment.apiBaseUrl}/reportes/recibidos?completos=true&page=0&size=20`).flush({
      totalElements: 1,
      content: [{
        codigo: 'CAS-2026-0002', fechaRegistro: '2026-12-16T10:00:00Z', ruta: 'URC', anonimo: false,
        porTercero: false, personaAfectada: 'Persona Ficticia', deseaContacto: true, correo: null, whatsapp: null,
        lugar: null, descripcionHechos: 'Relato', datosCompletos: true, documento: 'CC 100000001', solicitudId: null,
      }],
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Convertir en solicitud');

    fixture.componentInstance.convertirEnSolicitud(fixture.componentInstance.reportes()[0]);
    const req = http.expectOne(`${environment.apiBaseUrl}/reportes/recibidos/CAS-2026-0002/solicitud`);
    expect(req.request.method).toBe('POST');
    req.flush({ solicitudId: 31 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Ya es la solicitud n.º 31');
    expect(fixture.nativeElement.textContent).not.toContain('Convertir en solicitud');
  });
});
