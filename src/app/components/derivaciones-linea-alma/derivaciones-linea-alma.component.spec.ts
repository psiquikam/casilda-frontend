import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { NotificacionService } from '../../core/a11y/notificacion.service';
import { AlmaApiClient } from '../../linea-alma/shared/http/alma-api.client';
import { DerivacionesLineaAlmaComponent } from './derivaciones-linea-alma.component';

describe('DerivacionesLineaAlmaComponent', () => {
  let api: jasmine.SpyObj<AlmaApiClient>;

  beforeEach(() => {
    api = jasmine.createSpyObj<AlmaApiClient>('AlmaApiClient', ['get']);
    TestBed.configureTestingModule({
      imports: [DerivacionesLineaAlmaComponent],
      providers: [
        { provide: AlmaApiClient, useValue: api },
        { provide: NotificacionService, useValue: jasmine.createSpyObj('NotificacionService', ['error']) },
      ],
    });
  });

  function render(): string {
    const fixture = TestBed.createComponent(DerivacionesLineaAlmaComponent);
    fixture.detectChanges();
    return fixture.nativeElement.textContent;
  }

  it('muestra la persona y el motivo de cada derivación', () => {
    api.get.and.returnValue(of([{
      idDerivacion: 'DER-0001', estado: 'REGISTRADA', fechaRegistro: '2026-12-16T10:00:00Z', origen: 'APH',
      codigoOrigen: 'ALMA-2026-0001', persona: 'Persona Ficticia', documento: '1000000001', telefono: '3000000000',
      motivo: 'Motivo de prueba', peligroInminente: false,
    }]));

    const texto = render();

    expect(api.get).toHaveBeenCalledWith('/derivaciones/internas/recibidas');
    expect(texto).toContain('Persona Ficticia');
    expect(texto).toContain('Motivo de prueba');
  });

  it('avisa y ofrece reintentar si falla la consulta', () => {
    api.get.and.returnValue(throwError(() => new Error('sin conexión')));

    expect(render()).toContain('Reintentar');
  });
});
