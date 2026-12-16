import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of, tap, catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import type { MaestroDto } from './listas.service';

export const AUTH_REQUIRED_MESSAGE = 'La sesión ha expirado o no ha sido iniciada. Se requiere autenticación para continuar.';

export interface AuthRegisterRequest {
  primerNombre: string;
  segundoNombre?: string;
  primerApellido: string;
  segundoApellido?: string;
  tipoDocumento: string;
  documento: string;
  vinculoUdeaId: number;
  email: string;
  telefono: string;
  password: string;
  habeasData: true;
}

export interface AuthRegisterResponse {
  mensaje?: string;
  usuarioId?: number;
  email?: string;
}

export interface UserSession {
  email: string;
  nombre: string;
  rol: string;
  roles?: string[];
  authorities?: string[];
  foto?: string | null;
  token: string;
}

export interface AuthLoginResponse {
  nombre: string;
  email: string;
  rol: string;
  roles: string[];
  authorities: string[];
  foto: string | null;
  token: string;
}

export type UserRole =
  | 'Admin'
  | 'Coordinador'
  | 'Profesional'
  | 'Revisor'
  | 'Usuario'
  | 'Gestor de contenidos'
  | 'Profesional APH'
  | 'Psicología Línea Alma'
  | 'Coordinación Alma'
  | 'ADMIN'
  | 'COORDINADOR'
  | 'PROFESIONAL'
  | 'REVISOR'
  | 'USUARIO'
  | 'GESTOR_CONTENIDO'
  | 'ALMA_APH'
  | 'ALMA_PSICOLOGIA'
  | 'ALMA_COORDINACION'
  | 'UAD_COORDINACION'
  | 'UAD_EQUIPO_3'
  | 'UAD_EQUIPO_4';

/**
 * Códigos de rol que reconoce el frontend. Coinciden con `rol.codigo` del
 * backend (`database/initial_data.sql`), que el login devuelve en `roles`.
 * `GESTOR_CONTENIDO` (rol_id 6) administra los contenidos de la portada.
 * `ALMA_APH`, `ALMA_PSICOLOGIA` y `ALMA_COORDINACION` son los roles de Línea Alma del catálogo
 * (acuerdo con Backend del 2026-12-14). `ALMA_APH` reemplaza a `TECNICO_APH`, que solo se
 * reconoce como alias en sesiones guardadas antes del cambio.
 * `UAD_COORDINACION`, `UAD_EQUIPO_3`, `UAD_EQUIPO_4`: códigos del catálogo de roles (propuesta del
 * 2026-11-11). **[PENDIENTE Backend]** no existen todavía en la tabla `rol` (ver
 * `docs/contratos/uad/DECISIONES_PENDIENTES_UAD.md`, D-UAD-03 y D-UAD-14).
 */
export const ROLES_CASILDA = [
  'ADMIN',
  'COORDINADOR',
  'PROFESIONAL',
  'REVISOR',
  'USUARIO',
  'GESTOR_CONTENIDO',
  'ALMA_APH',
  'ALMA_PSICOLOGIA',
  'ALMA_COORDINACION',
  'SPB_COORDINACION',
  'SPB_ANALISTA',
  'SPB_CENTRAL',
  'SPB_VIGILANTE',
  'UAD_COORDINACION',
  'UAD_EQUIPO_3',
  'UAD_EQUIPO_4'
] as const;

/** Roles propios de Línea Alma (rutas `/linea-alma/*`). `REVISOR` y `ADMIN` también entran, pero no son exclusivos del módulo. */
export const ROLES_LINEA_ALMA = ['ALMA_APH', 'ALMA_PSICOLOGIA', 'ALMA_COORDINACION'] as const;

/** Roles del módulo UAD Equipos 3 y 4 (rutas `/uad/*`). */
export const ROLES_UAD = ['UAD_COORDINACION', 'UAD_EQUIPO_3', 'UAD_EQUIPO_4'] as const;

export interface MockUserProfile {
  id: number;
  nombre: string;
  email: string;
  password: string;
  rol: string;
  roles: string[];
  authorities: string[];
  foto: string | null;
  descripcion: string;
  badgeClass: string;
  /**
   * P-12 (decisión provisional): solo en cuentas de prueba PROFESIONAL.
   * Sostiene el aislamiento VBG-08-10 en `modal-seguimiento` y DSH-08-01
   * en el panel, mientras no exista el modelo real de especialidades.
   */
  especialidad?: 'Jurídico' | 'Psicojurídico' | 'Psicológico' | 'Psicoorientación';
}

const FIRMA_TOKEN_PRUEBA = 'mockSignatureCasildaTokenValidation2026';

function createMockToken(email: string, roleCode: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS384', typ: 'JWT' }))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  const now = Math.floor(Date.now() / 1000);
  const payload = btoa(
    JSON.stringify({
      sub: email,
      role: roleCode,
      iat: now,
      exp: now + 86400 * 7 // 7 días de vigencia
    })
  )
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${payload}.${FIRMA_TOKEN_PRUEBA}`;
}

/**
 * Las cuentas de prueba solo existen en modo de demostración. Se lee en cada
 * llamada, no al construir el servicio, para que las pruebas puedan activarlo.
 */
function cuentasPruebaHabilitadas(): boolean {
  return environment.datosDemostracion;
}

export const MOCK_USERS: Record<string, MockUserProfile> = {
  admin: {
    id: 1,
    nombre: 'Super administrador CASILDA',
    email: 'admin@udea.edu.co',
    password: 'Admin123*',
    rol: 'Admin',
    roles: ['ADMIN'],
    authorities: ['ROLE_ADMIN'],
    foto: null,
    descripcion: 'Acceso total a parametrización, usuarios, métricas y módulos.',
    badgeClass: 'admin'
  },
  coordinador: {
    id: 2,
    nombre: 'Dra. Elena Ramos (Coordinadora)',
    email: 'coordinador@udea.edu.co',
    password: 'Coord123*',
    rol: 'Coordinador',
    roles: ['COORDINADOR'],
    authorities: ['ROLE_COORDINADOR'],
    foto: null,
    descripcion: 'Coordinación del equipo, triaje, reparto y supervisión de casos.',
    badgeClass: 'coordinador'
  },
  profesional: {
    id: 3,
    nombre: 'Lic. Carlos Restrepo (Profesional Psicosocial)',
    email: 'profesional@udea.edu.co',
    password: 'Pro123*',
    rol: 'Profesional',
    roles: ['PROFESIONAL'],
    authorities: ['ROLE_PROFESIONAL'],
    foto: null,
    descripcion: 'Atención técnica directa, citas, expediente y acuerdos.',
    badgeClass: 'profesional',
    especialidad: 'Psicojurídico'
  },
  // P-12: tres cuentas adicionales para cubrir las cuatro especialidades de
  // Seguimientos (7.1-7.4, VBG-08-01..04) y probar el aislamiento VBG-08-10.
  profesionalJuridico: {
    id: 6,
    nombre: 'Dr. Andrés Zuluaga (Profesional Jurídico)',
    email: 'profesional.juridico@udea.edu.co',
    password: 'Pro123*',
    rol: 'Profesional',
    roles: ['PROFESIONAL'],
    authorities: ['ROLE_PROFESIONAL'],
    foto: null,
    descripcion: 'Atención técnica directa, citas, expediente y acuerdos.',
    badgeClass: 'profesional',
    especialidad: 'Jurídico'
  },
  profesionalPsicologico: {
    id: 7,
    nombre: 'Lic. Mariana Vélez (Profesional Psicológico)',
    email: 'profesional.psicologico@udea.edu.co',
    password: 'Pro123*',
    rol: 'Profesional',
    roles: ['PROFESIONAL'],
    authorities: ['ROLE_PROFESIONAL'],
    foto: null,
    descripcion: 'Atención técnica directa, citas, expediente y acuerdos.',
    badgeClass: 'profesional',
    especialidad: 'Psicológico'
  },
  profesionalPsicoorientacion: {
    id: 8,
    nombre: 'Lic. Daniel Ospina (Profesional Psicoorientación)',
    email: 'profesional.psicoorientacion@udea.edu.co',
    password: 'Pro123*',
    rol: 'Profesional',
    roles: ['PROFESIONAL'],
    authorities: ['ROLE_PROFESIONAL'],
    foto: null,
    descripcion: 'Atención técnica directa, citas, expediente y acuerdos.',
    badgeClass: 'profesional',
    especialidad: 'Psicoorientación'
  },
  revisor: {
    id: 4,
    nombre: 'Dra. Marcela Gómez (Calidad y Revisión)',
    email: 'revisor@udea.edu.co',
    password: 'Revisor123*',
    rol: 'Revisor',
    roles: ['REVISOR'],
    authorities: ['ROLE_REVISOR'],
    foto: null,
    descripcion: 'Auditoría de casos, métricas e indicadores epidemiológicos.',
    badgeClass: 'revisor'
  },
  usuario: {
    id: 5,
    nombre: 'Valentina Morales (Estudiante UdeA)',
    email: 'usuario@udea.edu.co',
    password: 'User123*',
    rol: 'Usuario',
    roles: ['USUARIO'],
    authorities: ['ROLE_USUARIO'],
    foto: null,
    descripcion: 'Ciudadano/Estudiante: reporte y consulta de solicitudes propias.',
    badgeClass: 'usuario'
  },
  // Línea Alma: una cuenta por rol del catálogo (acuerdo con Backend del 2026-12-14).
  almaAph: {
    id: 12,
    nombre: 'Profesional APH (prueba)',
    email: 'alma.aph@udea.edu.co',
    password: 'Alma123*',
    rol: 'Profesional APH',
    roles: ['ALMA_APH'],
    authorities: ['ROLE_ALMA_APH'],
    foto: null,
    descripcion: 'Línea Alma: registra atenciones, hace el triaje y deriva a Psicología.',
    badgeClass: 'profesional'
  },
  almaPsicologia: {
    id: 13,
    nombre: 'Psicóloga Línea Alma (prueba)',
    email: 'alma.psicologia@udea.edu.co',
    password: 'Alma123*',
    rol: 'Psicología Línea Alma',
    roles: ['ALMA_PSICOLOGIA'],
    authorities: ['ROLE_ALMA_PSICOLOGIA'],
    foto: null,
    descripcion: 'Línea Alma: novedades, primer contacto, seguimientos y cierre de casos.',
    badgeClass: 'profesional'
  },
  almaCoordinacion: {
    id: 14,
    nombre: 'Coordinación Alma (prueba)',
    email: 'alma.coordinacion@udea.edu.co',
    password: 'Alma123*',
    rol: 'Coordinación Alma',
    roles: ['ALMA_COORDINACION'],
    authorities: ['ROLE_ALMA_COORDINACION'],
    foto: null,
    descripcion: 'Línea Alma: consulta de todo el módulo, sin edición.',
    badgeClass: 'coordinador'
  },
  spbAnalista: {
    id: 9,
    nombre: 'Yeison (Analista de Riesgos)',
    email: 'yeison.analista@udea.edu.co',
    password: 'Spyb123*',
    rol: 'Analista de Riesgos',
    roles: ['SPB_ANALISTA'],
    authorities: ['ROLE_SPB_ANALISTA'],
    foto: null,
    descripcion: 'Coordinación operativa, clasificación, vinculación a casos y remisiones SPyB.',
    badgeClass: 'coordinador'
  },
  spbCentral: {
    id: 10,
    nombre: 'Operador Central 01',
    email: 'central.monitoreo@udea.edu.co',
    password: 'Spyb123*',
    rol: 'Operador/a de Central',
    roles: ['SPB_CENTRAL'],
    authorities: ['ROLE_SPB_CENTRAL'],
    foto: null,
    descripcion: 'Recepción 219-64-19, consulta de medidas activas y registro de alertas.',
    badgeClass: 'profesional'
  },
  spbVigilante: {
    id: 11,
    nombre: 'Pedro Nel Supervisor',
    email: 'vigilancia.supervisor@udea.edu.co',
    password: 'Spyb123*',
    rol: 'Personal de Vigilancia',
    roles: ['SPB_VIGILANTE'],
    authorities: ['ROLE_SPB_VIGILANTE'],
    foto: null,
    descripcion: 'Reporte ágil de novedades en campo y ejecución de órdenes de acompañamiento.',
    badgeClass: 'usuario'
  }
};

interface JwtPayload {
  exp?: number;
}

type CodigoRol = (typeof ROLES_CASILDA)[number];

function normalizarCodigoRol(valor: string | null | undefined): CodigoRol | '' {
  const rol = (valor || '').trim().toUpperCase().replace(/^ROLE_/, '');
  // Un código exacto del catálogo nunca pasa por las reglas de texto de abajo, que son para los
  // nombres de rol: «ALMA_COORDINACION» contiene «COORD» y «ALMA_PSICOLOGIA» no coincide con ninguna.
  if ((ROLES_CASILDA as readonly string[]).includes(rol)) return rol as CodigoRol;
  // Código anterior del rol de APH: una sesión guardada antes del cambio de catálogo lo conserva.
  if (rol === 'TECNICO_APH') return 'ALMA_APH';
  if (rol.includes('ADMIN')) return 'ADMIN';
  // UAD va antes que COORD/PROF: «UAD_COORDINACION» contenía «COORD» y se confundía con la
  // coordinación del Equipo de Atención, y el nombre «Profesional Equipo 3» con PROFESIONAL.
  if (rol === 'UAD_COORDINACION' || rol === 'UAD_EQUIPO_3' || rol === 'UAD_EQUIPO_4') return rol;
  if (/EQUIPO[\s_]*3/.test(rol)) return 'UAD_EQUIPO_3';
  if (/EQUIPO[\s_]*4/.test(rol)) return 'UAD_EQUIPO_4';
  // SPyB (Seguridad a Personas y Bienes)
  if (rol.includes('SPB_ANALISTA') || rol.includes('ANALISTA')) return 'SPB_ANALISTA';
  if (rol.includes('SPB_CENTRAL') || rol.includes('CENTRAL')) return 'SPB_CENTRAL';
  if (rol.includes('SPB_VIGILANTE') || rol.includes('VIGILANTE')) return 'SPB_VIGILANTE';
  if (rol.includes('SPB_COORD')) return 'SPB_COORDINACION';
  // Línea Alma por nombre de rol («Coordinación Alma», «Psicología Línea Alma», «Profesional APH»). Va antes
  // que COORD/PROF: si no, la coordinación de Alma se confundía con la del Equipo de Atención.
  if (rol.includes('ALMA') && rol.includes('COORD')) return 'ALMA_COORDINACION';
  if (rol.includes('ALMA') && rol.includes('PSICOLOG')) return 'ALMA_PSICOLOGIA';
  if (rol.includes('APH')) return 'ALMA_APH';
  if (rol.includes('COORD')) return 'COORDINADOR';
  if (rol.includes('PROF')) return 'PROFESIONAL';
  if (rol.includes('REVIS')) return 'REVISOR';
  // El login real trae `rol: 'Gestor de contenidos'` (nombre) y `roles: ['GESTOR_CONTENIDO']` (código).
  if (rol.includes('GESTOR') || rol.includes('CONTENIDO')) return 'GESTOR_CONTENIDO';
  if (rol.includes('USUAR')) return 'USUARIO';
  return '';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;
  public currentUser: UserSession | null = null;

  constructor() {
    this.currentUser = this.loadStoredSession();
  }

  isAuthenticated(): boolean {
    if (!this.currentUser || this.isTokenExpired(this.currentUser.token)) {
      this.clearSession();
      return false;
    }
    return true;
  }

  getToken(): string | null {
    return this.isAuthenticated() ? this.currentUser?.token ?? null : null;
  }

  getRoleCode(): string {
    const candidatos = [
      ...(this.currentUser?.roles ?? []),
      this.currentUser?.rol,
      ...(this.currentUser?.authorities ?? [])
    ];
    return candidatos.map(normalizarCodigoRol).find(Boolean) || 'USUARIO';
  }

  getRoleName(): string {
    const code = this.getRoleCode();
    switch (code) {
      case 'ADMIN':
        return 'Admin';
      case 'COORDINADOR':
        return 'Coordinador';
      case 'PROFESIONAL':
        return 'Profesional';
      case 'REVISOR':
        return 'Revisor';
      case 'GESTOR_CONTENIDO':
        return 'Gestor de contenidos';
      case 'ALMA_APH':
        return 'Profesional APH';
      case 'ALMA_PSICOLOGIA':
        return 'Psicología Línea Alma';
      case 'ALMA_COORDINACION':
        return 'Coordinación Alma';
      case 'UAD_COORDINACION':
        return 'Coordinación UAD';
      case 'UAD_EQUIPO_3':
        return 'UAD – Equipo 3';
      case 'UAD_EQUIPO_4':
        return 'UAD – Equipo 4';
      default:
        return 'Usuario';
    }
  }

  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  isCoordinador(): boolean {
    return this.hasRole('COORDINADOR');
  }

  isProfesional(): boolean {
    return this.hasRole('PROFESIONAL');
  }

  isRevisor(): boolean {
    return this.hasRole('REVISOR');
  }

  puedeRepartirSolicitudes(): boolean {
    return this.isAdmin() || this.isCoordinador();
  }

  /**
   * Derivaciones que Línea Alma envía a Equipo de Atención. El backend las da a `ADMIN` y `EA_COORDINACION`;
   * `COORDINADOR` solo remite a Línea Alma. Se compara el código de `roles`, porque al normalizar
   * `EA_COORDINACION` queda como `COORDINADOR`.
   */
  puedeVerDerivacionesRecibidas(): boolean {
    return this.isAdmin() || (this.currentUser?.roles ?? []).includes('EA_COORDINACION');
  }

  /** Remisiones de Seguridad: el backend las da a `ADMIN`, `EA_COORDINACION` y `ALMA_APH`, cada uno las suyas. */
  puedeVerRemisionesSeguridad(): boolean {
    return this.puedeVerDerivacionesRecibidas() || this.isAlmaAph();
  }

  isUsuario(): boolean {
    return this.hasRole('USUARIO');
  }

  isGestorContenido(): boolean {
    return this.hasRole('GESTOR_CONTENIDO');
  }

  isAlmaAph(): boolean {
    return this.hasRole('ALMA_APH');
  }

  /**
   * La sesión solo tiene roles de Línea Alma: no le corresponden las secciones generales de
   * funcionarios (UAD, Ruta Violeta). Con otro rol además (por ejemplo `REVISOR`) sí las ve.
   */
  isSoloLineaAlma(): boolean {
    if (!this.currentUser) return false;
    const codigos = [this.currentUser.rol, ...(this.currentUser.roles ?? []), ...(this.currentUser.authorities ?? [])]
      .map(normalizarCodigoRol)
      .filter(Boolean);
    return codigos.length > 0 && codigos.every((codigo) => (ROLES_LINEA_ALMA as readonly string[]).includes(codigo));
  }

  isSpbAnalista(): boolean {
    return this.hasRole('SPB_ANALISTA');
  }

  isSpbCentral(): boolean {
    return this.hasRole('SPB_CENTRAL');
  }

  isSpbVigilante(): boolean {
    return this.hasRole('SPB_VIGILANTE');
  }

  isSpbCoordinacion(): boolean {
    return this.hasRole('SPB_COORDINACION');
  }

  isSeguridadPyB(): boolean {
    return this.hasAnyRole(['ADMIN', 'SPB_ANALISTA', 'SPB_CENTRAL', 'SPB_VIGILANTE', 'SPB_COORDINACION']);
  }

  /**
   * Algún rol del módulo UAD, o ADMIN (misma regla general que `hasAnyRole`). Sin efectos secundarios:
   * no pasa por `isAuthenticated()`, que cierra la sesión si el token expiró, porque se evalúa en las
   * plantillas del menú en cada ciclo de detección de cambios. La sesión la validan los guards.
   */
  puedeVerUad(): boolean {
    return this.isAdmin() || ROLES_UAD.some((rol) => this.hasRole(rol));
  }

  /**
   * P-12: especialidad de la cuenta de prueba PROFESIONAL activa, o
   * `undefined` fuera de esas cuentas. Sostiene el aislamiento VBG-08-10 en
   * `SeccionSeguimientosComponent` y el predicado DSH-08-01 del panel.
   */
  getEspecialidadActual(): MockUserProfile['especialidad'] {
    const email = this.currentUser?.email?.toLowerCase();
    if (!email || !cuentasPruebaHabilitadas()) return undefined;
    return Object.values(MOCK_USERS).find((u) => u.email.toLowerCase() === email)?.especialidad;
  }

  isMockUser(): boolean {
    if (!this.currentUser || !cuentasPruebaHabilitadas()) return false;
    const token = this.currentUser.token || '';
    return (
      token.includes(FIRMA_TOKEN_PRUEBA) ||
      token.startsWith('mock-') ||
      Object.values(MOCK_USERS).some((u) => u.email.toLowerCase() === this.currentUser?.email.toLowerCase())
    );
  }

  hasRole(role: string): boolean {
    if (!this.currentUser) return false;
    const target = normalizarCodigoRol(role);
    if (!target) return false;
    const rolesSesion = [
      this.currentUser.rol,
      ...(this.currentUser.roles ?? []),
      ...(this.currentUser.authorities ?? [])
    ];
    return rolesSesion.some((rol) => normalizarCodigoRol(rol) === target);
  }

  hasAnyRole(roles: string[]): boolean {
    if (!this.isAuthenticated()) return false;
    // Regla de negocio fundamental: El administrador tiene acceso a todo
    if (this.isAdmin()) return true;
    if (!roles || roles.length === 0) return true;
    return roles.some((r) => this.hasRole(r));
  }

  getDefaultRoute(): string {
    return '/inicio';
  }

  listarVinculosUdea(): Observable<MaestroDto[]> {
    return this.http.get<MaestroDto[]>(`${this.apiUrl}/vinculos-udea`);
  }

  registrarUsuario(datos: AuthRegisterRequest): Observable<AuthRegisterResponse> {
    return this.http.post<AuthRegisterResponse>(`${this.apiUrl}/register`, datos);
  }

  loginWithCredentials(email: string, password: string): Observable<AuthLoginResponse> {
    const emailNorm = email.trim().toLowerCase();
    const mockUser = cuentasPruebaHabilitadas()
      ? Object.values(MOCK_USERS).find((u) => u.email.toLowerCase() === emailNorm)
      : undefined;

    // Si es un usuario mockeado reconocido, permitir autenticación inmediata para pruebas
    if (mockUser && (password === mockUser.password || password === '123456' || password === 'password123')) {
      const mockResponse: AuthLoginResponse = {
        nombre: mockUser.nombre,
        email: mockUser.email,
        rol: mockUser.rol,
        roles: [...mockUser.roles],
        authorities: [...mockUser.authorities],
        foto: mockUser.foto,
        token: createMockToken(mockUser.email, mockUser.roles[0])
      };
      this.currentUser = mockResponse;
      localStorage.setItem('userSession', JSON.stringify(mockResponse));
      return of(mockResponse);
    }

    // Intentar autenticación con el backend real
    return this.http.post<AuthLoginResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap((response) => {
        const fullResponse: AuthLoginResponse = {
          nombre: response.nombre,
          email: response.email,
          rol: response.rol,
          roles: response.roles || [response.rol.toUpperCase()],
          authorities: response.authorities || [`ROLE_${response.rol.toUpperCase()}`],
          foto: response.foto || null,
          token: response.token
        };
        this.currentUser = fullResponse;
        localStorage.setItem('userSession', JSON.stringify(fullResponse));
      }),
      catchError((error) => {
        // Fallback para desarrollo/testing si el backend no responde y el email coincide con un rol
        if (mockUser) {
          const fallbackResponse: AuthLoginResponse = {
            nombre: mockUser.nombre,
            email: mockUser.email,
            rol: mockUser.rol,
            roles: [...mockUser.roles],
            authorities: [...mockUser.authorities],
            foto: mockUser.foto,
            token: createMockToken(mockUser.email, mockUser.roles[0])
          };
          this.currentUser = fallbackResponse;
          localStorage.setItem('userSession', JSON.stringify(fallbackResponse));
          return of(fallbackResponse);
        }
        throw error;
      })
    );
  }

  loginAsMock(roleCodeOrKey: string): Observable<AuthLoginResponse> {
    if (!cuentasPruebaHabilitadas()) {
      return throwError(() => new Error('Las cuentas de prueba están deshabilitadas fuera del modo de demostración.'));
    }
    const key = roleCodeOrKey.toLowerCase().replace(/^role_/, '');
    const user =
      MOCK_USERS[key] ||
      Object.values(MOCK_USERS).find(
        (u) =>
          u.roles[0].toLowerCase() === key ||
          u.rol.toLowerCase() === key ||
          u.email.toLowerCase() === key
      ) ||
      MOCK_USERS['admin'];

    const response: AuthLoginResponse = {
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      roles: [...user.roles],
      authorities: [...user.authorities],
      foto: user.foto,
      token: createMockToken(user.email, user.roles[0])
    };

    this.currentUser = response;
    localStorage.setItem('userSession', JSON.stringify(response));
    return of(response);
  }

  logout(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  private loadStoredSession(): UserSession | null {
    const saved = localStorage.getItem('userSession');
    if (!saved) return null;

    try {
      const session: unknown = JSON.parse(saved);
      // Una sesión de prueba guardada antes de apagar el modo de demostración
      // no se reutiliza: su token no lo acepta el backend.
      if (
        this.isValidSession(session) &&
        !this.isTokenExpired(session.token) &&
        (cuentasPruebaHabilitadas() || !session.token.endsWith(FIRMA_TOKEN_PRUEBA))
      ) {
        return session;
      }
    } catch {
      // La sesión corrupta se elimina de forma segura más abajo.
    }

    this.clearSession();
    return null;
  }

  private isValidSession(value: unknown): value is UserSession {
    if (!value || typeof value !== 'object') return false;
    const session = value as Partial<UserSession>;
    // Se revisan `rol` (nombre) y `roles` (código); `authorities` no basta para validar la sesión.
    const rolesSesion = [session.rol, ...(Array.isArray(session.roles) ? session.roles : [])];
    return (
      typeof session.email === 'string' &&
      typeof session.nombre === 'string' &&
      typeof session.token === 'string' &&
      session.token.length > 0 &&
      rolesSesion.some((rol) => Boolean(normalizarCodigoRol(rol)))
    );
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payloadPart = token.split('.')[1];
      if (!payloadPart) return true;
      const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(normalized)) as JwtPayload;
      return typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  private clearSession(): void {
    this.currentUser = null;
    localStorage.removeItem('userSession');
  }
}
