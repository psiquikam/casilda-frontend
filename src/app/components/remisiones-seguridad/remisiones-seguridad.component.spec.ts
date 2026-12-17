import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { NotificacionService } from '../../core/a11y/notificacion.service';
import { SpybApiClient } from '../../seguridad-personas-bienes/services/spyb-api.client';
import { RemisionesSeguridadComponent } from './remisiones-seguridad.component';

describe('RemisionesSeguridadComponent', () => {
  let api: jasmine.SpyObj<SpybApiClient>;

  beforeEach(() => {
    api = jasmine.createSpyObj<SpybApiClient>('SpybApiClient', ['get']);
    TestBed.configureTestingModule({
      imports: [RemisionesSeguridadComponent],
      providers: [
        { provide: SpybApiClient, useValue: api },
        { provide: NotificacionService, useValue: jasmine.createSpyObj('NotificacionService', ['error']) },
      ],
    });
  });

  function render(): string {
    const fixture = TestBed.createComponent(RemisionesSeguridadComponent);
    fixture.detectChanges();
    return fixture.nativeElement.textContent;
  }

  it('muestra la persona y el motivo de cada remisión', () => {
    api.get.and.returnValue(of([{
      id: 1, consecutivoSeguridad: 'SPB-2026-00001', fechaRemision: '2026-12-16T10:00:00Z', destino: 'LINEA_ALMA',
      persona: 'Persona Ficticia', documento: '1000000001', telefono: '3000000000', motivo: 'Motivo de prueba',
      codigoCaso: null,
    }]));

    const texto = render();

    expect(api.get).toHaveBeenCalledWith('/remisiones-recibidas');
    expect(texto).toContain('Persona Ficticia');
    expect(texto).toContain('Motivo de prueba');
  });

  it('avisa y ofrece reintentar si falla la consulta', () => {
    api.get.and.returnValue(throwError(() => new Error('sin conexión')));

    expect(render()).toContain('Reintentar');
  });
});
