import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../core/a11y/notificacion.service';
import { ReportesRecibidosComponent } from './reportes-recibidos.component';

describe('ReportesRecibidosComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ReportesRecibidosComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        { provide: NotificacionService, useValue: jasmine.createSpyObj('NotificacionService', ['error']) },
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
          solicitudId: null,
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
});
