import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';

import { UadMisReportesPort } from '../../uad/contratos/uad-mis-reportes.port';

import { MiReporteDetalleDto, ReporteCasoService } from '../../services/reporte-caso.service';
import { mensajeConsultaReportes, SeguimientoTramiteComponent } from './seguimiento-tramite.component';

describe('SeguimientoTramiteComponent', () => {
  let fixture: ComponentFixture<SeguimientoTramiteComponent>;
  let servicio: jasmine.SpyObj<ReporteCasoService>;

  const resumen = { codigo: 'CAS-2026-00001', fechaRegistro: '2026-12-01', estado: 'RECIBIDO', estadoEtiqueta: 'Recibido, en revisión', rutaActivacion: null, resumen: 'Resumen', cantidadEvidencias: 1 };
  const detalle: MiReporteDetalleDto = { ...resumen, descripcionHechos: 'Hechos', lugar: 'Campus', evidencias: [{ nombre: 'a.pdf', tamano: 2048 }] };

  function crear(): void {
    fixture = TestBed.createComponent(SeguimientoTramiteComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    servicio = jasmine.createSpyObj('ReporteCasoService', ['misReportes', 'miReporte']);
    TestBed.configureTestingModule({
      imports: [SeguimientoTramiteComponent],
      providers: [provideNoopAnimations(), provideRouter([]), { provide: ReporteCasoService, useValue: servicio }]
    });
  });

  it('lista los reportes propios', () => {
    servicio.misReportes.and.returnValue(of({ content: [resumen], totalElements: 1, totalPages: 1, number: 0 }));
    crear();
    expect(fixture.nativeElement.textContent).toContain('CAS-2026-00001');
    expect(fixture.nativeElement.textContent).toContain('Recibido, en revisión');
  });

  it('invita a reportar cuando no hay reportes', () => {
    servicio.misReportes.and.returnValue(of({ content: [], totalElements: 0, totalPages: 0, number: 0 }));
    crear();
    expect(fixture.nativeElement.textContent).toContain('Todavía no ha enviado ningún reporte');
  });

  it('muestra el error con opción de reintentar', () => {
    servicio.misReportes.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    crear();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
  });

  it('abre y cierra el detalle', () => {
    servicio.misReportes.and.returnValue(of({ content: [resumen], totalElements: 1, totalPages: 1, number: 0 }));
    servicio.miReporte.and.returnValue(of(detalle));
    crear();
    fixture.componentInstance.verDetalle('CAS-2026-00001');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('a.pdf');
    fixture.componentInstance.cerrarDetalle();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('a.pdf');
  });

  it('traduce los errores sin jerga', () => {
    expect(mensajeConsultaReportes(new HttpErrorResponse({ status: 404 }))).toContain('No encontramos');
    expect(mensajeConsultaReportes(new HttpErrorResponse({ status: 0 }))).toContain('conexión');
  });

  it('no desborda horizontalmente a 320 px, ni en la lista ni en el detalle (reflujo)', () => {
    const largo = 'palabra'.repeat(40);
    servicio.misReportes.and.returnValue(of({ content: [{ ...resumen, resumen: largo }], totalElements: 1, totalPages: 1, number: 0 }));
    servicio.miReporte.and.returnValue(of({ ...detalle, descripcionHechos: largo, lugar: largo }));
    crear();
    const caja = document.createElement('div');
    caja.style.width = '320px';
    caja.style.fontSize = '32px'; // texto al 200 %
    document.body.appendChild(caja);
    caja.appendChild(fixture.nativeElement);
    expect(fixture.nativeElement.scrollWidth).toBeLessThanOrEqual(320);
    fixture.componentInstance.verDetalle('CAS-2026-00001');
    fixture.detectChanges();
    expect(fixture.nativeElement.scrollWidth).toBeLessThanOrEqual(320);
    caja.remove();
  });

  describe('con «Mis reportes disciplinarios» habilitado', () => {
    const uad = { codigo: 'CAS-2026-00001', consecutivo: 'NDI-2026-0001', actor: 'UAD', estado: 'En evaluación', fechaRegistro: '2026-12-02', solicitudPendiente: true };

    function crearConUad(listar: jasmine.Spy): void {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [SeguimientoTramiteComponent],
        providers: [
          provideNoopAnimations(), provideRouter([]), { provide: ReporteCasoService, useValue: servicio },
          { provide: UadMisReportesPort, useValue: { listar } }
        ]
      });
      servicio.misReportes.and.returnValue(of({ content: [resumen], totalElements: 1, totalPages: 1, number: 0 }));
      crear();
    }

    it('muestra el consecutivo y el aviso de la UAD en el reporte que ya está allá', () => {
      crearConUad(jasmine.createSpy('listar').and.returnValue(of({ content: [uad], totalElements: 1 })));
      const texto = fixture.nativeElement.textContent;
      expect(texto).toContain('En la UAD: En evaluación');
      expect(texto).toContain('NDI-2026-0001');
      expect(texto).toContain('La UAD le pidió información adicional');
      expect(fixture.nativeElement.querySelector('a[href="/mis-reportes/CAS-2026-00001"]')).not.toBeNull();
    });

    it('si la consulta a la UAD falla, el reporte se muestra igual', () => {
      crearConUad(jasmine.createSpy('listar').and.returnValue(throwError(() => new Error('sin conexión'))));
      expect(fixture.nativeElement.textContent).toContain('Recibido, en revisión');
      expect(fixture.nativeElement.textContent).not.toContain('En la UAD');
    });
  });
});
