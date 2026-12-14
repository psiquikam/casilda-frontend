import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { environment } from '../../../../environments/environment';

import { RegistroSolicitudSpybComponent } from './registro-solicitud-spyb.component';
import { SolicitudService } from '../../../services/solicitud.service';
import { SpybSolicitudService } from '../../services/spyb-solicitud.service';
import { SpybSolicitudesAcompanamientoStore } from '../../services/spyb-solicitudes-acompanamiento.store';

describe('RegistroSolicitudSpybComponent', () => {
  let component: RegistroSolicitudSpybComponent;
  let fixture: ComponentFixture<RegistroSolicitudSpybComponent>;
  let solicitudService: SpybSolicitudService;

  const simuladoOriginal = environment.seguridadPyB.mocks.solicitudes;

  // Estas pruebas cubren la radicación simulada; el entorno de desarrollo ya apunta al servidor real.
  beforeEach(async () => {
    environment.seguridadPyB.mocks.solicitudes = true;
    await TestBed.configureTestingModule({
      imports: [RegistroSolicitudSpybComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegistroSolicitudSpybComponent);
    component = fixture.componentInstance;
    solicitudService = fixture.debugElement.injector.get(SpybSolicitudService);
    fixture.detectChanges();
  });

  afterEach(() => {
    environment.seguridadPyB.mocks.solicitudes = simuladoOriginal;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should keep optional place and required description controls for facts', () => {
    expect(component.acompanamientoForm.get('tipoLugar')?.value).toBeNull();
    expect(component.acompanamientoForm.get('tipoLugar')?.hasError('required')).toBeFalse();
    expect(component.acompanamientoForm.contains('descripcionHechos')).toBeTrue();
    expect(component.acompanamientoForm.contains('relacionMisional')).toBeFalse();
    expect(component.acompanamientoForm.contains('fechaHechos')).toBeFalse();
    expect(component.acompanamientoForm.contains('tipoVbg')).toBeFalse();
    expect(component.acompanamientoForm.get('agresorRemitirUad')?.value).toBe('no');
  });

  it('should make birth date optional, require at least one email and keep the phone optional', () => {
    expect(component.acompanamientoForm.get('fechaNacimiento')?.hasError('required')).toBeFalse();
    expect(component.acompanamientoForm.get('correos')?.hasError('required')).toBeTrue();
    expect(component.acompanamientoForm.get('telefonos')?.hasError('required')).toBeFalse();
    expect(component.acompanamientoForm.get('descripcionHechos')?.hasError('required')).toBeTrue();

    component.acompanamientoForm.patchValue({
      correos: [{ tipoId: 1, correo: 'persona@udea.edu.co' }],
      telefonos: [{ tipoId: 1, telefono: '3001234567' }]
    });

    expect(component.acompanamientoForm.get('correos')?.valid).toBeTrue();
    expect(component.acompanamientoForm.get('telefonos')?.valid).toBeTrue();
  });

  it('should enforce document maximum length and reject TI for an adult applicant', () => {
    component.tiposDocumento = [
      { id: 1, codigo: 'CC', nombre: 'Cédula de ciudadanía' },
      { id: 2, codigo: 'TI', nombre: 'Tarjeta de identidad' }
    ];
    component.acompanamientoForm.patchValue({
      tipoDocumento: 2,
      numeroDocumento: '12345678901',
      fechaNacimiento: new Date(2000, 0, 1)
    });

    expect(component.maxLongitudDocumentoSolicitante).toBe(11);
    expect(component.acompanamientoForm.get('tipoDocumento')?.hasError('tiMayorEdad')).toBeTrue();
  });

  it('should show field-level errors after an invalid submission', () => {
    component.acompanamientoForm.patchValue({
      tipoReporte: 'directa',
      medioSolicitud: 'presencial'
    });
    fixture.detectChanges();

    component.enviarSolicitud();
    fixture.detectChanges();

    const contenido = fixture.nativeElement.textContent;
    expect(contenido).toContain('Seleccione el tipo de documento');
    expect(contenido).toContain('Ingrese el número de documento');
    expect(contenido).toContain('Ingrese el primer nombre');
    expect(contenido).toContain('Ingrese el primer apellido');
    expect(contenido).toContain('Seleccione la identidad de género');
    expect(contenido).toContain('Agregue al menos un correo electrónico');
    expect(contenido).not.toContain('Agregue al menos un teléfono');
    expect(contenido).toContain('Describa los hechos para continuar');
  });

  it('should identify whether alleged aggressor belongs to UdeA community', () => {
    component.vinculosUniversidad = [
      { id: 1, nombre: 'Estudiante' },
      { id: 2, nombre: 'Persona externa' }
    ];
    component.acompanamientoForm.get('agresorVinculoUniversidad')?.setValue(1);
    expect(component.esVictimarioUdea).toBeTrue();

    component.acompanamientoForm.get('agresorVinculoUniversidad')?.setValue(2);
    expect(component.esVictimarioUdea).toBeFalse();
    expect(component.acompanamientoForm.get('agresorRemitirUad')?.value).toBe('no');
  });

  it('should add and remove evidence files', () => {
    const file = new File(['test content'], 'evidencia.pdf', { type: 'application/pdf' });
    const event = {
      target: {
        files: [file],
        value: 'fake-path'
      }
    } as unknown as Event;

    component.onArchivosSeleccionados(event);
    expect(component.archivosEvidencia.length).toBe(1);
    expect(component.archivosEvidencia[0].nombre).toBe('evidencia.pdf');

    component.eliminarArchivo(0);
    expect(component.archivosEvidencia.length).toBe(0);
  });

  it('should require the channel only when the request is virtual', () => {
    const canal = component.acompanamientoForm.get('canalVirtual');

    component.acompanamientoForm.get('medioSolicitud')?.setValue('virtual');
    expect(canal?.hasError('required')).toBeTrue();

    component.acompanamientoForm.get('medioSolicitud')?.setValue('presencial');
    expect(canal?.valid).toBeTrue();
  });

  it('should keep sender contact optional, validate it and clear it when not virtual', () => {
    const correo = component.acompanamientoForm.get('contactoVirtualCorreo');
    const telefono = component.acompanamientoForm.get('contactoVirtualTelefono');
    component.acompanamientoForm.get('medioSolicitud')?.setValue('virtual');
    expect(correo?.valid).toBeTrue();
    expect(telefono?.valid).toBeTrue();

    correo?.setValue('sin-arroba');
    telefono?.setValue('abc');
    expect(correo?.hasError('email')).toBeTrue();
    expect(telefono?.hasError('pattern')).toBeTrue();

    component.acompanamientoForm.get('medioSolicitud')?.setValue('presencial');
    expect(correo?.value).toBe('');
    expect(telefono?.value).toBe('');
  });

  it('should simulate the request without calling the real backend', (hecho) => {
    const real = spyOn(TestBed.inject(SolicitudService), 'crearAcompanamiento');
    expect(solicitudService.simulado).toBeTrue();

    solicitudService.crearAcompanamiento({ tipoSolicitudId: 1 } as never).subscribe((resp) => {
      expect(resp.codigo).toBe('SOL-DEMO-1');
      expect(real).not.toHaveBeenCalled();
      hecho();
    });
  });

  it('should return to the SPyB console upon successful submission', () => {
    const navigateSpy = spyOn(component['router'], 'navigate').and.returnValue(Promise.resolve(true));
    const mockResponse = {
      id: 99,
      codigo: 'CAS-99',
      tipoSolicitud: 'Directa',
      estado: 'CREADA',
      fechaCreacion: '2026-10-27'
    };

    spyOn(solicitudService, 'crearAcompanamiento').and.returnValue(of(mockResponse as any));
    spyOn(component['dialog'], 'open').and.returnValue({
      afterClosed: () => of(true)
    } as any);

    component.acompanamientoForm.patchValue({
      tipoReporte: 'directa',
      medioSolicitud: 'presencial',
      tipoDocumento: 1,
      numeroDocumento: '12345678',
      fechaNacimiento: null,
      primerNombre: 'Ana',
      primerApellido: 'Pérez',
      identidadGenero: 1,
      vinculoUniversidad: 2,
      correos: [{ tipoId: 1, correo: 'ana@udea.edu.co' }],
      telefonos: [{ tipoId: 1, telefono: '3001234567' }],
      descripcionHechos: 'Descripción requerida para registrar la solicitud.'
    });
    component.correoRegistrados = [{ tipoId: 1, correo: 'ana@udea.edu.co' }];
    component.telefonosRegistrados = [{ tipoId: 1, telefono: '3001234567' }];

    component.enviarSolicitud();

    expect(solicitudService.crearAcompanamiento).toHaveBeenCalled();
    const payload = (solicitudService.crearAcompanamiento as jasmine.Spy).calls.mostRecent().args[0];
    expect(payload.datosSolicitante.fechaNacimiento).toBeNull();
    expect(payload.datosSolicitante.vinculoUniversidadId).toBe(2);
    expect(payload.lugarOcurrencia).toBeNull();
    expect(component['dialog'].open).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/seguridad/bandeja']);
  });

  it('should send the relation with the situation and the institutional link instead of the position', () => {
    const f = component.acompanamientoForm;
    f.get('tipoReporte')?.setValue('indirecta');
    expect(f.get('remitenteVinculoRol')?.hasError('required')).toBeTrue();
    expect(f.get('remitenteRelaciones')?.hasError('required')).toBeTrue();
    f.patchValue({ remitenteVinculoRol: 'OTRO', remitenteRelaciones: ['TESTIGO', 'CONOCIMIENTO_HECHOS'] });
    expect(f.get('remitenteVinculoRolOtro')?.hasError('required')).toBeTrue();
    f.get('remitenteVinculoRol')?.setValue('DOCENTE');
    expect(f.get('remitenteVinculoRolOtro')?.valid).toBeTrue();
  });

  it('should ask who reports for an email or a phone, at least one of them', () => {
    const f = component.acompanamientoForm;
    f.get('tipoReporte')?.setValue('directa');
    expect(f.get('remitenteCorreo')?.valid).toBeTrue();
    f.get('tipoReporte')?.setValue('indirecta');
    expect(f.get('remitenteCorreo')?.hasError('required')).toBeTrue();
    expect(f.get('remitenteTelefono')?.hasError('required')).toBeTrue();
    f.get('remitenteTelefono')?.setValue('3001234567');
    expect(f.get('remitenteCorreo')?.valid).toBeTrue();
    f.get('remitenteTelefono')?.setValue('');
    f.get('remitenteCorreo')?.setValue('reporta@udea.edu.co');
    expect(f.get('remitenteTelefono')?.valid).toBeTrue();
    f.get('remitenteCorreo')?.setValue('no-es-correo');
    expect(f.get('remitenteCorreo')?.hasError('pattern')).toBeTrue();
  });

  it('should leave the request in the shared bandeja with who registered it', () => {
    const bandeja = TestBed.inject(SpybSolicitudesAcompanamientoStore);
    const antes = bandeja.lista().length;
    solicitudService.crearAcompanamiento({ tipoSolicitudId: 2, medioSolicitudId: 1, datosSolicitante: { primerNombre: 'Ana', primerApellido: 'Prueba', numeroDocumento: '123' } } as never).subscribe();
    expect(bandeja.lista().length).toBe(antes + 1);
    expect(bandeja.lista()[0].tipo).toBe('Indirecta');
    expect(bandeja.lista()[0].asignacion).toBeNull();
  });
});
