import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DialogoService } from '../../../../core/a11y/dialogo.service';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { AlmaPermisosService } from '../../../shared/permisos/alma-permisos.service';
import { CasoRecontactoDto, RecontactoDto, ResolucionRecontactoRespuestaDto } from '../../../shared/types/alma-psicologia-dto';
import { NotificacionesPsicologiaService } from '../../services/notificaciones-psicologia.service';
import { RecontactosPsicologiaService } from '../../services/recontactos-psicologia.service';
import { RecontactosPage } from './recontactos.page';

/** F1-10: la pantalla envía `estadoAtencion` y `reabrirCaso` solo cuando la decisión lo pide, y siempre tras confirmar. */
describe('RecontactosPage', () => {
  const ID = 'ALMA-2026-000014';
  const caso = (estado: CasoRecontactoDto['estado']): CasoRecontactoDto => ({
    numeroCaso: 'CAS-2026-000002',
    estado,
    fechaApertura: '2026-10-01T15:00:00Z',
    profesional: 'Profesional de prueba',
    numeroSeguimientos: 1,
    proximoControl: null,
    ultimaNota: null
  });
  const recontacto = (casos: CasoRecontactoDto[]): RecontactoDto => ({
    idAtencion: ID,
    version: 4,
    fechaCreacion: '2026-12-01T15:00:00Z',
    canalIngreso: 'LLAMADA',
    triaje: 'MEDIO',
    motivoConsulta: 'Motivo',
    notaAph: null,
    persona: { tipoIdentificacion: 'CC', numeroIdentificacion: '1000000001', nombreCompleto: 'Persona de Prueba' },
    casosDisponibles: casos,
    tomadaPorMi: true,
    tomadaPor: 'Profesional de prueba'
  });
  const respuesta: ResolucionRecontactoRespuestaDto = { idAtencion: ID, version: 5, decision: 'VINCULAR_A_CASO', numeroCaso: 'CAS-2026-000002', estadoAtencion: 'EN_SEGUIMIENTO', reabrioCaso: true };

  let servicio: jasmine.SpyObj<RecontactosPsicologiaService>;
  let dialogo: jasmine.SpyObj<DialogoService>;
  let fixture: ComponentFixture<RecontactosPage>;

  function montar(casos: CasoRecontactoDto[]): HTMLElement {
    servicio = jasmine.createSpyObj<RecontactosPsicologiaService>('RecontactosPsicologiaService', ['listar', 'resolver']);
    servicio.listar.and.returnValue(of([recontacto(casos)]));
    servicio.resolver.and.returnValue(of(respuesta));
    dialogo = jasmine.createSpyObj<DialogoService>('DialogoService', ['confirmar']);
    dialogo.confirmar.and.returnValue(of(true));
    TestBed.configureTestingModule({
      imports: [RecontactosPage],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: RecontactosPsicologiaService, useValue: servicio },
        { provide: DialogoService, useValue: dialogo },
        { provide: NotificacionService, useValue: jasmine.createSpyObj<NotificacionService>('NotificacionService', ['error', 'exito', 'info']) },
        { provide: NotificacionesPsicologiaService, useValue: { refrescar: () => undefined } },
        { provide: AlmaPermisosService, useValue: { tiene: () => true } }
      ]
    });
    fixture = TestBed.createComponent(RecontactosPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  /** El formulario es `protected`: la prueba lo alcanza como lo haría la plantilla. */
  const form = () => (fixture.componentInstance as unknown as { form: FormGroup }).form;

  function enviar(dom: HTMLElement): void {
    dom.querySelector<HTMLFormElement>('form.rec__form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('contención puntual: pide el estado de la atención y lo envía', () => {
    const dom = montar([caso('ACTIVO')]);
    form().patchValue({ decision: 'CONTENCION_PUNTUAL', nota: 'Contención breve por teléfono.' });
    fixture.detectChanges();
    expect(dom.textContent).toContain('¿Cómo queda la atención nueva?');

    enviar(dom);
    expect(servicio.resolver).not.toHaveBeenCalled();
    expect(dialogo.confirmar).not.toHaveBeenCalled();

    form().get('estadoAtencion')!.setValue('EN_SEGUIMIENTO');
    enviar(dom);
    expect(dialogo.confirmar).toHaveBeenCalledTimes(1);
    expect(servicio.resolver).toHaveBeenCalledOnceWith(ID, {
      version: 4,
      decision: 'CONTENCION_PUNTUAL',
      numeroCaso: 'CAS-2026-000002',
      nota: 'Contención breve por teléfono.',
      estadoAtencion: 'EN_SEGUIMIENTO'
    });
  });

  it('vincular a un caso cerrado: exige confirmar la reapertura y envía `reabrirCaso: true`', () => {
    const dom = montar([caso('CERRADO')]);
    form().patchValue({ decision: 'VINCULAR_A_CASO', nota: 'La persona retoma el proceso.' });
    fixture.detectChanges();
    expect(dom.textContent).toContain('Confirmo que el caso CAS-2026-000002 se reabre');

    enviar(dom);
    expect(servicio.resolver).not.toHaveBeenCalled();
    expect(dom.textContent).toContain('Confirme la reapertura del caso');

    form().get('reabrirCaso')!.setValue(true);
    enviar(dom);
    expect(dialogo.confirmar.calls.mostRecent().args[0].mensaje).toContain('el caso se reabre');
    expect(servicio.resolver).toHaveBeenCalledOnceWith(ID, {
      version: 4,
      decision: 'VINCULAR_A_CASO',
      numeroCaso: 'CAS-2026-000002',
      nota: 'La persona retoma el proceso.',
      reabrirCaso: true
    });
  });

  it('vincular a un caso activo no pide ni envía la reapertura', () => {
    const dom = montar([caso('ACTIVO')]);
    form().patchValue({ decision: 'VINCULAR_A_CASO', nota: 'Mismos hechos del caso.' });
    fixture.detectChanges();
    expect(dom.textContent).not.toContain('Confirmo que el caso');
    enviar(dom);
    expect(servicio.resolver).toHaveBeenCalledOnceWith(ID, { version: 4, decision: 'VINCULAR_A_CASO', numeroCaso: 'CAS-2026-000002', nota: 'Mismos hechos del caso.' });
  });

  it('al cambiar de decisión se descarta lo elegido para la anterior', () => {
    const dom = montar([caso('ACTIVO')]);
    form().patchValue({ decision: 'CONTENCION_PUNTUAL', nota: 'Hechos distintos a los del caso.' });
    form().get('estadoAtencion')!.setValue('CERRADO');
    form().get('decision')!.setValue('CASO_NUEVO');
    fixture.detectChanges();
    enviar(dom);
    expect(servicio.resolver).toHaveBeenCalledOnceWith(ID, { version: 4, decision: 'CASO_NUEVO', numeroCaso: null, nota: 'Hechos distintos a los del caso.' });
  });

  it('si la persona cancela la confirmación no se envía nada', () => {
    const dom = montar([caso('ACTIVO')]);
    dialogo.confirmar.and.returnValue(of(false));
    form().patchValue({ decision: 'CASO_NUEVO', nota: 'Hechos distintos.' });
    enviar(dom);
    expect(dialogo.confirmar).toHaveBeenCalled();
    expect(servicio.resolver).not.toHaveBeenCalled();
  });
});
