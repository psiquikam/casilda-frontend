import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthRegisterRequest, AuthService, UserSession, MOCK_USERS } from './auth.service';
import { environment } from '../../environments/environment';

describe('AuthService', () => {
  const router = jasmine.createSpyObj<Router>('Router', ['navigate']);
  const modoOriginal = environment.datosDemostracion;

  const jwt = (expiresAt: number): string => {
    const payload = btoa(JSON.stringify({ exp: expiresAt }));
    return `header.${payload}.signature`;
  };

  const session = (expiresAt: number, rol = 'Usuario'): UserSession => ({
    email: 'persona@udea.edu.co',
    nombre: 'Persona de prueba',
    rol: rol,
    roles: [rol.toUpperCase()],
    authorities: [`ROLE_${rol.toUpperCase()}`],
    token: jwt(expiresAt)
  });

  const createService = (): AuthService => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router }
      ]
    });
    return TestBed.inject(AuthService);
  };

  beforeEach(() => {
    localStorage.clear();
    router.navigate.calls.reset();
  });

  afterEach(() => {
    environment.datosDemostracion = modoOriginal;
  });

  it('recupera una sesión vigente y reconoce el rol Usuario', () => {
    localStorage.setItem('userSession', JSON.stringify(session(Math.floor(Date.now() / 1000) + 3600, 'Usuario')));

    const service = createService();

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.isUsuario()).toBeTrue();
    expect(service.isAdmin()).toBeFalse();
    expect(service.getRoleCode()).toBe('USUARIO');
    expect(service.getRoleName()).toBe('Usuario');
  });

  it('reconoce adecuadamente los 5 roles del sistema', () => {
    const service = createService();

    // 1. Admin
    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Admin');
    expect(service.isAdmin()).toBeTrue();
    expect(service.puedeRepartirSolicitudes()).toBeTrue();
    expect(service.hasAnyRole(['Usuario', 'Revisor'])).toBeTrue(); // Admin tiene acceso a todo

    // 2. Coordinador
    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Coordinador');
    expect(service.isCoordinador()).toBeTrue();
    expect(service.puedeRepartirSolicitudes()).toBeTrue();
    expect(service.hasRole('COORDINADOR')).toBeTrue();
    expect(service.hasRole('ROLE_COORDINADOR')).toBeTrue();
    expect(service.isAdmin()).toBeFalse();

    // 3. Profesional
    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Profesional');
    expect(service.isProfesional()).toBeTrue();
    expect(service.puedeRepartirSolicitudes()).toBeFalse();
    expect(service.hasRole('PROFESIONAL')).toBeTrue();
    expect(service.hasAnyRole(['Profesional', 'Coordinador'])).toBeTrue();
    expect(service.hasAnyRole(['Admin'])).toBeFalse();

    // 4. Revisor
    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Revisor');
    expect(service.isRevisor()).toBeTrue();
    expect(service.puedeRepartirSolicitudes()).toBeFalse();
    expect(service.hasRole('REVISOR')).toBeTrue();

    // 5. Usuario
    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Usuario');
    expect(service.isUsuario()).toBeTrue();
    expect(service.hasRole('USUARIO')).toBeTrue();
  });

  it('normaliza Administrador y ROLE_ADMINISTRADOR como rol admin', () => {
    const sesionAdministrador = session(Math.floor(Date.now() / 1000) + 3600, 'Administrador');
    localStorage.setItem('userSession', JSON.stringify(sesionAdministrador));

    const service = createService();

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.isAdmin()).toBeTrue();
    expect(service.hasRole('ROLE_ADMIN')).toBeTrue();
    expect(service.getRoleCode()).toBe('ADMIN');
  });

  describe('roles UAD Equipos 3 y 4 (catálogo propuesto)', () => {
    const uad = (codigo: string, nombre: string): UserSession => ({
      email: 'uad@udea.edu.co',
      nombre: 'Profesional UAD de prueba',
      rol: nombre,
      roles: [codigo],
      authorities: [`ROLE_${codigo}`],
      token: jwt(Math.floor(Date.now() / 1000) + 3600)
    });

    it('UAD_COORDINACION no se confunde con la coordinación del Equipo de Atención', () => {
      const service = createService();
      service.currentUser = uad('UAD_COORDINACION', 'UAD_COORDINACION');
      expect(service.hasRole('UAD_COORDINACION')).toBeTrue();
      expect(service.isCoordinador()).toBeFalse();
      expect(service.puedeVerUad()).toBeTrue();
    });

    it('el nombre «Profesional Equipo 3» no da permisos de PROFESIONAL', () => {
      const service = createService();
      service.currentUser = uad('UAD_EQUIPO_3', 'Profesional Equipo 3');
      expect(service.hasRole('UAD_EQUIPO_3')).toBeTrue();
      expect(service.isProfesional()).toBeFalse();
      expect(service.getRoleCode()).toBe('UAD_EQUIPO_3');
      expect(service.getRoleName()).toBe('UAD – Equipo 3');
    });

    it('conserva la sesión de un usuario UAD al recargar', () => {
      localStorage.setItem('userSession', JSON.stringify(uad('UAD_EQUIPO_4', 'Profesional Equipo 4')));
      const service = createService();
      expect(service.isAuthenticated()).toBeTrue();
      expect(service.hasRole('UAD_EQUIPO_4')).toBeTrue();
    });

    it('un PROFESIONAL del Equipo de Atención no ve la UAD; ADMIN sí', () => {
      const service = createService();
      service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Profesional');
      expect(service.puedeVerUad()).toBeFalse();
      service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Admin');
      expect(service.puedeVerUad()).toBeTrue();
    });
  });

  describe('roles de Línea Alma (catálogo del 2026-12-14)', () => {
    const alma = (codigo: string, nombre: string): UserSession => ({
      email: 'alma@udea.edu.co',
      nombre: 'Persona de prueba',
      rol: nombre,
      roles: [codigo],
      authorities: [`ROLE_${codigo}`],
      token: jwt(Math.floor(Date.now() / 1000) + 3600)
    });
    const CASOS: readonly [string, string][] = [
      ['ALMA_APH', 'Profesional APH'],
      ['ALMA_PSICOLOGIA', 'Psicología Línea Alma'],
      ['ALMA_COORDINACION', 'Coordinación Alma']
    ];

    it('reconoce cada código exacto, con el nombre que trae el login, sin confundirlo con otro rol', () => {
      const service = createService();
      for (const [codigo, nombre] of CASOS) {
        service.currentUser = alma(codigo, nombre);
        expect(service.getRoleCode()).withContext(codigo).toBe(codigo);
        expect(service.getRoleName()).withContext(codigo).toBe(nombre);
        for (const [otro] of CASOS) {
          expect(service.hasRole(otro)).withContext(`${codigo} frente a ${otro}`).toBe(otro === codigo);
        }
        expect(service.isCoordinador()).withContext(codigo).toBeFalse();
        expect(service.isProfesional()).withContext(codigo).toBeFalse();
        expect(service.isAdmin()).withContext(codigo).toBeFalse();
        expect(service.isSoloLineaAlma()).withContext(codigo).toBeTrue();
      }
    });

    it('los reconoce también solo por `authorities` o solo por el nombre', () => {
      const service = createService();
      service.currentUser = { ...alma('ALMA_COORDINACION', 'Coordinación Alma'), roles: [] };
      expect(service.hasRole('ALMA_COORDINACION')).toBeTrue();
      expect(service.isCoordinador()).toBeFalse();
      service.currentUser = { ...alma('ALMA_PSICOLOGIA', 'Psicología Línea Alma'), roles: [], authorities: [] };
      expect(service.hasRole('ALMA_PSICOLOGIA')).toBeTrue();
      expect(service.isProfesional()).toBeFalse();
    });

    it('una sesión guardada con el código anterior `TECNICO_APH` opera como ALMA_APH', () => {
      localStorage.setItem('userSession', JSON.stringify(alma('TECNICO_APH', 'Técnico APH')));
      const service = createService();
      expect(service.isAuthenticated()).toBeTrue();
      expect(service.hasRole('ALMA_APH')).toBeTrue();
      expect(service.isAlmaAph()).toBeTrue();
      expect(service.getRoleCode()).toBe('ALMA_APH');
    });

    it('conserva la sesión de cada rol de Línea Alma al recargar', () => {
      for (const [codigo, nombre] of CASOS) {
        TestBed.resetTestingModule();
        localStorage.setItem('userSession', JSON.stringify(alma(codigo, nombre)));
        const service = createService();
        expect(service.isAuthenticated()).withContext(codigo).toBeTrue();
        expect(service.hasRole(codigo)).withContext(codigo).toBeTrue();
      }
    });

    it('Coordinador y Profesional del Equipo de Atención no pasan por roles de Línea Alma, ni al revés', () => {
      const service = createService();
      service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Coordinador');
      expect(service.hasRole('ALMA_COORDINACION')).toBeFalse();
      expect(service.isCoordinador()).toBeTrue();
      expect(service.isSoloLineaAlma()).toBeFalse();
      service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Profesional');
      expect(service.hasRole('ALMA_PSICOLOGIA')).toBeFalse();
      expect(service.hasRole('ALMA_APH')).toBeFalse();
      expect(service.isProfesional()).toBeTrue();
    });

    it('con un rol de otro módulo además del de Línea Alma, la sesión no es «solo Línea Alma»', () => {
      const service = createService();
      service.currentUser = { ...alma('ALMA_COORDINACION', 'Coordinación Alma'), roles: ['ALMA_COORDINACION', 'REVISOR'] };
      expect(service.isSoloLineaAlma()).toBeFalse();
      expect(service.isRevisor()).toBeTrue();
    });

    it('los códigos de los demás módulos siguen resolviéndose igual', () => {
      const service = createService();
      for (const codigo of ['ADMIN', 'COORDINADOR', 'PROFESIONAL', 'REVISOR', 'USUARIO', 'GESTOR_CONTENIDO', 'SPB_COORDINACION', 'SPB_ANALISTA', 'SPB_CENTRAL', 'SPB_VIGILANTE', 'UAD_COORDINACION', 'UAD_EQUIPO_3', 'UAD_EQUIPO_4']) {
        service.currentUser = { ...alma(codigo, codigo), rol: codigo };
        expect(service.getRoleCode()).withContext(codigo).toBe(codigo);
      }
    });
  });

  describe('rol Gestor de contenidos (rol_id 6)', () => {
    // Forma real del login: `rol` trae el nombre y `roles` el código.
    const sesionGestor = (): UserSession => ({
      email: 'gestor@udea.edu.co',
      nombre: 'Gestora de contenidos',
      rol: 'Gestor de contenidos',
      roles: ['GESTOR_CONTENIDO'],
      authorities: ['ROLE_GESTOR_CONTENIDO'],
      token: jwt(Math.floor(Date.now() / 1000) + 3600)
    });

    it('conserva la sesión al recargar aunque rol traiga el nombre y no el código', () => {
      localStorage.setItem('userSession', JSON.stringify(sesionGestor()));

      const service = createService();

      expect(service.isAuthenticated()).toBeTrue();
      expect(localStorage.getItem('userSession')).not.toBeNull();
    });

    it('lo reconoce como gestor y no lo confunde con el rol Usuario', () => {
      localStorage.setItem('userSession', JSON.stringify(sesionGestor()));

      const service = createService();

      expect(service.isGestorContenido()).toBeTrue();
      expect(service.isUsuario()).toBeFalse();
      expect(service.isAdmin()).toBeFalse();
      expect(service.getRoleCode()).toBe('GESTOR_CONTENIDO');
      expect(service.getRoleName()).toBe('Gestor de contenidos');
      expect(service.hasAnyRole(['GESTOR_CONTENIDO'])).toBeTrue();
      expect(service.hasAnyRole(['USUARIO'])).toBeFalse();
    });
  });

  it('sigue descartando una sesión con un rol que el frontend no conoce', () => {
    localStorage.setItem('userSession', JSON.stringify({
      ...session(Math.floor(Date.now() / 1000) + 3600),
      rol: 'Invitado',
      roles: ['INVITADO']
    }));

    const service = createService();

    expect(service.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('userSession')).toBeNull();
  });

  it('elimina una sesión corrupta sin interrumpir la aplicación', () => {
    localStorage.setItem('userSession', '{sesion-invalida');

    const service = createService();

    expect(service.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('userSession')).toBeNull();
  });

  it('rechaza y elimina un token vencido', () => {
    localStorage.setItem('userSession', JSON.stringify(session(Math.floor(Date.now() / 1000) - 60)));

    const service = createService();

    expect(service.getToken()).toBeNull();
    expect(service.currentUser).toBeNull();
  });

  it('no considera Usuario a una persona sin sesión', () => {
    const service = createService();

    expect(service.isUsuario()).toBeFalse();
  });

  it('dirige al panel de inicio unificado según rol', () => {
    const service = createService();

    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Revisor');
    expect(service.getDefaultRoute()).toBe('/inicio');

    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Admin');
    expect(service.getDefaultRoute()).toBe('/inicio');

    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Usuario');
    expect(service.getDefaultRoute()).toBe('/inicio');

    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Coordinador');
    expect(service.getDefaultRoute()).toBe('/inicio');

    service.currentUser = session(Math.floor(Date.now() / 1000) + 3600, 'Profesional');
    expect(service.getDefaultRoute()).toBe('/inicio');
  });

  it('consulta los vínculos institucionales disponibles en el endpoint de autenticación', (done) => {
    const service = createService();
    const http = TestBed.inject(HttpTestingController);

    service.listarVinculosUdea().subscribe((vinculos) => {
      expect(vinculos).toEqual([{ id: 8, codigo: 'EST', nombre: 'Estudiante' }]);
      done();
    });

    const request = http.expectOne(`${environment.apiBaseUrl}/auth/vinculos-udea`);
    expect(request.request.method).toBe('GET');
    request.flush([{ id: 8, codigo: 'EST', nombre: 'Estudiante' }]);
    http.verify();
  });

  it('envía el registro al endpoint y no crea una sesión de inicio de sesión', (done) => {
    environment.datosDemostracion = false;
    const service = createService();
    const http = TestBed.inject(HttpTestingController);
    const datos: AuthRegisterRequest = {
      primerNombre: 'Ana',
      primerApellido: 'Pérez',
      segundoApellido: 'Gómez',
      tipoDocumento: 'CC',
      documento: '123ABC',
      vinculoUdeaId: 8,
      email: 'ana@udea.edu.co',
      telefono: '3001234567',
      password: 'ClaveSegura123',
      habeasData: true
    };

    service.registrarUsuario(datos).subscribe((respuesta) => {
      expect(respuesta.mensaje).toBe('Usuario creado exitosamente.');
      expect(service.currentUser).toBeNull();
      expect(localStorage.getItem('userSession')).toBeNull();
      done();
    });

    const request = http.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(datos);
    request.flush({ mensaje: 'Usuario creado exitosamente.', usuarioId: 23, email: datos.email });
    http.verify();
  });

  it('en modo de demostración permite iniciar sesión con usuario mockeado', (done) => {
    environment.datosDemostracion = true;
    const service = createService();

    service.loginAsMock('coordinador').subscribe((res) => {
      expect(res.email).toBe(MOCK_USERS['coordinador'].email);
      expect(res.rol).toBe('Coordinador');
      expect(service.isAuthenticated()).toBeTrue();
      expect(service.isCoordinador()).toBeTrue();
      expect(localStorage.getItem('userSession')).toBeTruthy();
      done();
    });
  });

  describe('fuera del modo de demostración', () => {
    beforeEach(() => {
      environment.datosDemostracion = false;
    });

    it('rechaza el inicio de sesión rápido con cuentas de prueba', (done) => {
      const service = createService();

      service.loginAsMock('admin').subscribe({
        next: () => done.fail('no debía iniciar sesión'),
        error: () => {
          expect(service.currentUser).toBeNull();
          expect(localStorage.getItem('userSession')).toBeNull();
          done();
        }
      });
    });

    it('envía al backend las credenciales de una cuenta de prueba y no inventa sesión si falla', (done) => {
      const service = createService();
      const http = TestBed.inject(HttpTestingController);
      const admin = MOCK_USERS['admin'];

      service.loginWithCredentials(admin.email, admin.password).subscribe({
        next: () => done.fail('no debía iniciar sesión'),
        error: () => {
          expect(service.currentUser).toBeNull();
          done();
        }
      });

      http
        .expectOne((req) => req.url.endsWith('/auth/login'))
        .flush({ message: 'Credenciales inválidas' }, { status: 400, statusText: 'Bad Request' });
      http.verify();
    });

    it('descarta una sesión de prueba guardada en el navegador', () => {
      environment.datosDemostracion = true;
      const demo = createService();
      demo.loginAsMock('admin').subscribe();
      expect(localStorage.getItem('userSession')).toBeTruthy();

      environment.datosDemostracion = false;
      TestBed.resetTestingModule();
      const service = createService();

      expect(service.currentUser).toBeNull();
      expect(service.isMockUser()).toBeFalse();
      expect(localStorage.getItem('userSession')).toBeNull();
    });
  });
});
