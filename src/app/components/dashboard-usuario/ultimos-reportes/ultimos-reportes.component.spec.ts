import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { of, throwError } from 'rxjs';

import { ReporteCasoService } from '../../../services/reporte-caso.service';
import { UltimosReportesComponent } from './ultimos-reportes.component';

describe('UltimosReportesComponent', () => {
  function crear(respuesta$: ReturnType<ReporteCasoService['misReportes']>) {
    const servicio = jasmine.createSpyObj('ReporteCasoService', ['misReportes']);
    servicio.misReportes.and.returnValue(respuesta$);
    TestBed.configureTestingModule({
      imports: [UltimosReportesComponent, MatIconTestingModule],
      providers: [provideRouter([]), { provide: ReporteCasoService, useValue: servicio }]
    });
    const fixture = TestBed.createComponent(UltimosReportesComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra código, estado y fecha, sin el relato', () => {
    const el = crear(of({
      content: [{ codigo: 'CAS-2026-00001', fechaRegistro: '2026-12-01', estado: 'RECIBIDO', estadoEtiqueta: 'Recibido, en revisión', rutaActivacion: null, resumen: 'RELATO SECRETO', cantidadEvidencias: 0 }],
      totalElements: 1, totalPages: 1, number: 0
    }));
    expect(el.textContent).toContain('CAS-2026-00001');
    expect(el.textContent).toContain('Recibido, en revisión');
    expect(el.textContent).not.toContain('RELATO SECRETO');
  });

  it('no muestra nada si falla o no hay reportes', () => {
    expect(crear(throwError(() => new Error('x'))).textContent?.trim()).toBe('');
  });
});
