import { ComponentFixture, TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';

import { RegistroAtencionComponent } from './registro-atencion.component';
import { TablaCasosComponent } from '../tabla-casos/tabla-casos.component';
import { CasoDto, CitaDto } from '../../services/solicitud.service';

describe('RegistroAtencionComponent', () => {
  let component: RegistroAtencionComponent;
  let fixture: ComponentFixture<RegistroAtencionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistroAtencionComponent],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(RegistroAtencionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('habilita la gestión de casos según el permiso de reparto', () => {
    const permiso = spyOn(component['authService'], 'puedeRepartirSolicitudes').and.returnValue(false);
    fixture.detectChanges();
    const tabla = fixture.debugElement.query(By.directive(TablaCasosComponent)).componentInstance as TablaCasosComponent;
    expect(tabla.showManagementActions).toBeFalse();

    permiso.and.returnValue(true);
    fixture.detectChanges();
    expect(tabla.showManagementActions).toBeTrue();
  });

  it('no envía discapacidades vacías ni conserva las de otro caso', async () => {
    component.discapacidadesRegistradas = [{ idSubTipoDiscapacidad: 1 }];
    component.iniciarAtencion({ casoId: 1 });
    const request = await component['construirRegistroAtencionRequest'](0);
    expect(request.discapacidades).toBeUndefined();
  });

  it('guarda la atención de seguimiento sin pedir consentimiento', fakeAsync(() => {
    component.iniciarAtencion({ casoId: 1, citaId: 2 });
    component.catalogoTiposServicio = [{ id: 3, nombre: 'Jurídica' }];
    component.atencionForm.patchValue({ tipoServicio: 'Jurídica' });
    const guardar = spyOn(component['registroVbgDatos'], 'registrarPestanaAtencion').and.returnValue(of({ id: 5 }));
    spyOn(component['dialog'], 'open');

    component.guardarAtencion(1);
    flushMicrotasks();
    expect(guardar).toHaveBeenCalledWith(1, jasmine.objectContaining({
      casoId: 1, citaId: 2, idTipoServicio: 3
    }), 1, 2);
    expect(component.atencionId).toBe(5);
  }));

  it('envía el consentimiento de acuerdos únicamente al guardar Acuerdos', async () => {
    component.iniciarAtencion({ casoId: 1, citaId: 2 });
    component.atencionForm.get('logroAcuerdo')?.setValue('SI');
    component.consentimientoAcuerdos = new File(['pdf'], 'acuerdos.pdf', { type: 'application/pdf' });
    const convertirArchivo = spyOn(component['solicitudService'], 'convertirArchivoABase64').and.resolveTo('cGRm');
    const seguimiento = await component['construirRegistroAtencionRequest'](1);
    const acuerdos = await component['construirRegistroAtencionRequest'](4);
    expect(seguimiento.archivoConsentimientoContenido).toBeUndefined();
    expect(acuerdos.archivoConsentimientoContenido).toBe('cGRm');

    component.atencionForm.get('logroAcuerdo')?.setValue('NO');
    expect(component.consentimientoAcuerdos).toBeNull();
    const sinAcuerdo = await component['construirRegistroAtencionRequest'](4);
    expect(sinAcuerdo.logroAcuerdo).toBeFalse();
    expect(sinAcuerdo.archivoConsentimientoContenido).toBeUndefined();
    expect(convertirArchivo).toHaveBeenCalledTimes(1);
  });

  it('muestra y filtra la fecha de creación disponible y conserva el estado del caso', () => {
    const fila = component['mapearCasoATabla']({
      id: 10,
      codigo: 'CAS-10',
      nombreSolicitante: 'Persona de prueba',
      documento: '123',
      tipoSolicitud: 'Indirecta',
      unidadAdministrativa: '',
      profesional: '',
      tipoAsignacion: '',
      fechaCaso: '2026-03-10 12:00',
      estadoCaso: 'Abierto en transición'
    } as CasoDto);

    expect(fila.fecha).toBe('10/03/2026');
    expect(fila.estadoAtencion).toBe('Abierta en transición');
    component.dataSource.data = [fila];
    component.filterValues.fecha = '10/03/2026';
    component.dataSource.filter = JSON.stringify(component.filterValues);
    expect(component.dataSource.filteredData).toEqual([fila]);
    component.filterValues.fecha = '11/03/2026';
    component.dataSource.filter = JSON.stringify(component.filterValues);
    expect(component.dataSource.filteredData).toEqual([]);
  });

  it('recupera la atención existente por cita sin guardar de nuevo', () => {
    spyOn(component['registroVbgDatos'], 'usandoDatosDemostracion').and.returnValue(false);
    spyOn(component['registroVbgDatos'], 'obtenerAtencionPorCita').and.returnValue(of({
      id: 5, casoId: 1, tipoServicio: 'Dupla Psicojurídica', lugarEntrevistaId: 3
    }));
    spyOn(component['registroVbgDatos'], 'obtenerDetallePestanas').and.returnValue(of({
      logroAcuerdo: true,
      apreciaciones: [{ idTipoApreciacion: 1, descripcion: 'Jurídica guardada' }],
      rutas: [], remisiones: []
    }));
    spyOn(component['registroVbgDatos'], 'listarCompromisos').and.returnValue(of([]));
    component.iniciarAtencion({ casoId: 1, citaAtencionId: 2 });
    expect(component.atencionId).toBe(5);
    expect(component.atencionForm.get('tipoServicio')?.value).toBe('Dupla Psicojurídica');
    expect(component.atencionForm.get('lugarEntrevista')?.value).toBe(3);
    expect(component.apreciacionesJuridicas[0].descripcion).toBe('Jurídica guardada');
    expect(component.estadoCargaAtencion).toBe('listo');
  });

  it('muestra la fecha de la cita seleccionada y no la fecha actual', () => {
    spyOn(component['registroVbgDatos'], 'usandoDatosDemostracion').and.returnValue(true);
    spyOn(component['registroVbgDatos'], 'listarHistorialAtenciones').and.returnValue(of([
      { id: 2, fechaCita: '02/12/2026 07:47' } as CitaDto,
      { id: 3, fechaCita: '03/12/2026 09:00' } as CitaDto
    ]));
    component.iniciarAtencion({ casoId: 1, citaAtencionId: 2 });
    expect(component.fechaCitaSeguimiento).toBe('02/12/2026 07:47');
  });

  it('informa si no puede cargar la fecha de la cita', () => {
    spyOn(component['registroVbgDatos'], 'usandoDatosDemostracion').and.returnValue(true);
    spyOn(component['registroVbgDatos'], 'listarHistorialAtenciones')
      .and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    component.iniciarAtencion({ casoId: 1, citaAtencionId: 2 });
    expect(component.fechaCitaSeguimiento).toBe('No fue posible cargar la cita');
  });

  it('permite crear una atención si no existe y bloquea el guardado ante otros errores', () => {
    spyOn(component['registroVbgDatos'], 'usandoDatosDemostracion').and.returnValue(false);
    const consulta = spyOn(component['registroVbgDatos'], 'obtenerAtencionPorCita');
    consulta.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    component.iniciarAtencion({ casoId: 1, citaAtencionId: 2 });
    expect(component.estadoCargaAtencion).toBe('listo');
    expect(component.atencionId).toBeNull();

    consulta.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    component.cargarAtencionExistente();
    expect(component.estadoCargaAtencion).toBe('error');
    const guardar = spyOn(component['registroVbgDatos'], 'registrarPestanaAtencion');
    component.guardarAtencion(1);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('habilita apreciaciones según servicio sin depender del usuario', () => {
    component.atencionForm.patchValue({ tipoServicio: 'Jurídico' });
    expect(component.tiposApreciacion).toEqual({ juridica: true, psicologica: false });
    component.atencionForm.patchValue({ tipoServicio: 'Psicología' });
    expect(component.tiposApreciacion).toEqual({ juridica: false, psicologica: true });
    component.atencionForm.patchValue({ tipoServicio: 'Dupla Psicojurídica' });
    expect(component.tiposApreciacion).toEqual({ juridica: true, psicologica: true });
    component.atencionForm.patchValue({ tipoServicio: '' });
    expect(component.tiposApreciacion).toEqual({ juridica: false, psicologica: false });
  });

  it('distingue la primera atención del seguimiento por el código, no por el ID interno', () => {
    expect(component.esCasoConCodigo({ codigo: ' CAS-12 ' })).toBeTrue();
    expect(component.esCasoConCodigo({ codigo: '' })).toBeFalse();
    expect(component.esCasoConCodigo({})).toBeFalse();
  });

  it('pone el estado junto al ID y oculta la unidad administrativa de la tabla', () => {
    expect(component.displayedColumnsTablaInicial.slice(1, 3)).toEqual(['id', 'etapa']);
    expect(component.displayedColumnsTablaInicial).not.toContain('unidadAdministrativa');
  });

  it('el filtro de seguimiento excluye los registros que todavía no tienen código de caso', () => {
    component.dataSource.data = [
      { id: '', tieneCodigoCaso: false, profesional: 'Sin asignar', estadoCaso: 'Abierto' },
      { id: 'CAS-12', tieneCodigoCaso: true, profesional: 'Profesional', estadoCaso: 'Abierto' }
    ];

    component.cambiarFiltroEtapa('seguimiento');
    expect(component.dataSource.filteredData.map((caso) => caso.id)).toEqual(['CAS-12']);
  });

  it('mantiene los filtros de estado y etapa combinados', () => {
    component.dataSource.data = [
      { id: 'CAS-12', tieneCodigoCaso: true, profesional: 'Profesional', estadoCaso: 'Cerrado' },
      { id: 'CAS-13', tieneCodigoCaso: true, profesional: 'Profesional', estadoCaso: 'Abierto' },
      { id: '', tieneCodigoCaso: false, profesional: 'Sin asignar', estadoCaso: 'Abierto' }
    ];

    component.cambiarFiltroEtapa('seguimiento');
    component.cambiarFiltroEstado('cerrado');
    expect(component.dataSource.filteredData.map((caso) => caso.id)).toEqual(['CAS-12']);
  });

  it('debe inicializar los controles queForma y ambitoOcurrencia en atencionForm', () => {
    expect(component.atencionForm.contains('queForma')).toBeTrue();
    expect(component.atencionForm.contains('ambitoOcurrencia')).toBeTrue();
    expect(component.atencionForm.contains('ambitoOcurrenciaOtro')).toBeTrue();
  });

  it('esAmbitoOtro() debe devolver true cuando se selecciona Otro o el código otro-ambito', () => {
    component.catalogoAmbitoOcurrencia = [
      { id: 1, codigo: 'laboral', nombre: 'Laboral' },
      { id: 9, codigo: 'otro-ambito', nombre: 'Otro' }
    ];
    component.atencionForm.get('ambitoOcurrencia')?.setValue('Laboral');
    expect(component.esAmbitoOtro()).toBeFalse();

    component.atencionForm.get('ambitoOcurrencia')?.setValue('Otro');
    expect(component.esAmbitoOtro()).toBeTrue();
  });
});
