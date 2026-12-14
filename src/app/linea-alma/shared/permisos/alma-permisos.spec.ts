import { PERMISOS_ALMA, PermisoAlma, permisosDeRoles, rolesConPermiso } from './alma-permisos';

/**
 * F1-06: la matriz de permisos acordada con Backend el 2026-12-14, con sus casos negativos. Cada
 * permiso de edición de la interfaz corresponde a operaciones que el servidor acepta a ese rol: un
 * permiso de más aquí es un botón visible que termina en `403`.
 */
describe('permisos de Línea Alma', () => {
  const tiene = (rol: string, permiso: PermisoAlma) => permisosDeRoles([rol]).has(permiso);
  const ESCRITURA = /\.(crear|editar|cerrar|exportar)$/;

  describe('ALMA_APH', () => {
    it('puede crear, consultar, editar y cerrar atenciones APH y ver la bandeja de remisiones', () => {
      for (const permiso of ['alma.aph.crear', 'alma.aph.consultar', 'alma.aph.editar', 'alma.aph.cerrar', 'alma.aph.bandeja'] as const) {
        expect(tiene('ALMA_APH', permiso)).withContext(permiso).toBeTrue();
      }
    });

    it('solo recibe la alerta informativa de seguimiento: sin notas clínicas, sin PDF, sin Psicología, sin auditoría', () => {
      const negados: PermisoAlma[] = [
        'alma.notasClinicas.consultar',
        'alma.pdf.consultar',
        'alma.pdf.exportar',
        'alma.psicologia.crear',
        'alma.psicologia.consultar',
        'alma.psicologia.editar',
        'alma.psicologia.cerrar',
        'alma.auditoria.consultar'
      ];
      for (const permiso of negados) {
        expect(tiene('ALMA_APH', permiso)).withContext(permiso).toBeFalse();
      }
      expect(tiene('ALMA_APH', 'alma.alertaSeguimiento.consultar')).toBeTrue();
    });
  });

  describe('ALMA_PSICOLOGIA', () => {
    it('trabaja en Psicología y solo consulta en APH', () => {
      for (const permiso of ['alma.psicologia.crear', 'alma.psicologia.consultar', 'alma.psicologia.editar', 'alma.psicologia.cerrar', 'alma.notasClinicas.consultar', 'alma.pdf.exportar'] as const) {
        expect(tiene('ALMA_PSICOLOGIA', permiso)).withContext(permiso).toBeTrue();
      }
      expect(tiene('ALMA_PSICOLOGIA', 'alma.aph.consultar')).toBeTrue();
      expect(tiene('ALMA_PSICOLOGIA', 'alma.aph.crear')).toBeFalse();
      expect(tiene('ALMA_PSICOLOGIA', 'alma.aph.editar')).toBeFalse();
      expect(tiene('ALMA_PSICOLOGIA', 'alma.aph.cerrar')).toBeFalse();
    });

    it('no ve la bandeja de remisiones de APH ni la auditoría: el servidor responde 403', () => {
      expect(tiene('ALMA_PSICOLOGIA', 'alma.aph.bandeja')).toBeFalse();
      expect(tiene('ALMA_PSICOLOGIA', 'alma.auditoria.consultar')).toBeFalse();
    });
  });

  describe('ALMA_COORDINACION', () => {
    it('lee todo el módulo, incluida la auditoría', () => {
      for (const permiso of ['alma.aph.consultar', 'alma.aph.bandeja', 'alma.psicologia.consultar', 'alma.notasClinicas.consultar', 'alma.pdf.consultar', 'alma.alertaSeguimiento.consultar', 'alma.auditoria.consultar'] as const) {
        expect(tiene('ALMA_COORDINACION', permiso)).withContext(permiso).toBeTrue();
      }
    });

    it('no escribe nada', () => {
      for (const permiso of permisosDeRoles(['ALMA_COORDINACION'])) {
        expect(ESCRITURA.test(permiso)).withContext(permiso).toBeFalse();
      }
    });
  });

  describe('REVISOR', () => {
    it('solo consulta: ninguna clave de crear, editar, cerrar ni exportar', () => {
      for (const permiso of permisosDeRoles(['REVISOR'])) {
        expect(ESCRITURA.test(permiso)).withContext(permiso).toBeFalse();
      }
      expect(tiene('REVISOR', 'alma.aph.consultar')).toBeTrue();
      expect(tiene('REVISOR', 'alma.aph.bandeja')).toBeTrue();
      expect(tiene('REVISOR', 'alma.psicologia.consultar')).toBeTrue();
      expect(tiene('REVISOR', 'alma.notasClinicas.consultar')).toBeTrue();
    });

    it('ve la auditoría: es un rol auditor (decisión del Tech Lead, 2026-12-14)', () => {
      expect(tiene('REVISOR', 'alma.auditoria.consultar')).toBeTrue();
    });

    it('lee exactamente lo mismo que Coordinación', () => {
      expect([...permisosDeRoles(['REVISOR'])].sort()).toEqual([...permisosDeRoles(['ALMA_COORDINACION'])].sort());
    });
  });

  describe('ADMIN', () => {
    it('tiene todos los permisos', () => {
      expect(permisosDeRoles(['ADMIN']).size).toBe(PERMISOS_ALMA.length);
    });
  });

  describe('roles sin acceso', () => {
    it('Coordinador y Profesional del Equipo de Atención salen de Línea Alma', () => {
      expect(permisosDeRoles(['COORDINADOR']).size).toBe(0);
      expect(permisosDeRoles(['PROFESIONAL']).size).toBe(0);
    });

    it('Usuario (víctima) y Gestor de contenidos no tienen ningún permiso de Línea Alma', () => {
      expect(permisosDeRoles(['USUARIO']).size).toBe(0);
      expect(permisosDeRoles(['GESTOR_CONTENIDO']).size).toBe(0);
    });

    it('un rol desconocido no aporta permisos, tampoco el código anterior `TECNICO_APH`', () => {
      expect(permisosDeRoles(['ROL_INVENTADO']).size).toBe(0);
      // El alias de sesiones viejas lo resuelve `AuthService`, no la matriz.
      expect(permisosDeRoles(['TECNICO_APH']).size).toBe(0);
    });
  });

  it('une los permisos cuando la persona tiene más de un rol', () => {
    const efectivos = permisosDeRoles(['ALMA_APH', 'ALMA_PSICOLOGIA']);
    expect(efectivos.has('alma.aph.crear')).toBeTrue();
    expect(efectivos.has('alma.psicologia.cerrar')).toBeTrue();
  });

  it('`rolesConPermiso` refleja la matriz del servidor para cada permiso', () => {
    const esperado: Record<PermisoAlma, string[]> = {
      'alma.aph.crear': ['ADMIN', 'ALMA_APH'],
      'alma.aph.consultar': ['ADMIN', 'ALMA_APH', 'ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'],
      'alma.aph.editar': ['ADMIN', 'ALMA_APH'],
      'alma.aph.cerrar': ['ADMIN', 'ALMA_APH'],
      'alma.aph.bandeja': ['ADMIN', 'ALMA_APH', 'ALMA_COORDINACION', 'REVISOR'],
      'alma.psicologia.crear': ['ADMIN', 'ALMA_PSICOLOGIA'],
      'alma.psicologia.consultar': ['ADMIN', 'ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'],
      'alma.psicologia.editar': ['ADMIN', 'ALMA_PSICOLOGIA'],
      'alma.psicologia.cerrar': ['ADMIN', 'ALMA_PSICOLOGIA'],
      'alma.notasClinicas.consultar': ['ADMIN', 'ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'],
      'alma.pdf.consultar': ['ADMIN', 'ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'],
      'alma.pdf.exportar': ['ADMIN', 'ALMA_PSICOLOGIA'],
      'alma.alertaSeguimiento.consultar': ['ADMIN', 'ALMA_APH', 'ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'],
      'alma.auditoria.consultar': ['ADMIN', 'ALMA_COORDINACION', 'REVISOR']
    };
    for (const permiso of PERMISOS_ALMA) {
      expect<string[]>([...rolesConPermiso(permiso)].sort()).withContext(permiso).toEqual([...esperado[permiso]].sort());
    }
  });
});
