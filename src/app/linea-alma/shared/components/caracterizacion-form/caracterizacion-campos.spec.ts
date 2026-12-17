import { FormControl } from '@angular/forms';
import { CAMPOS_CARACTERIZACION, campoAplica, correoUdeaValido, camposPara, SIN_DISCAPACIDAD, alternarOpcion, construirPersona, crearGrupoCaracterizacion, edadDesde, fechaNacimientoValida, separarNombre, unirNombre, valoresCaracterizacion, mensajeTelefono, exigirTelefono } from './caracterizacion-campos';

describe('caracterización de la persona', () => {
  it('incluye fecha de nacimiento, identidad de género y vínculo con la universidad', () => {
    const controles = CAMPOS_CARACTERIZACION.map((c) => c.control);
    expect(controles).toEqual(jasmine.arrayContaining(['fechaNacimiento', 'identidadGenero', 'vinculoUniversidad']));
  });

  it('la fecha de nacimiento no puede ser futura ni anterior a 1900', () => {
    expect(fechaNacimientoValida(new FormControl(''))).toBeNull();
    expect(fechaNacimientoValida(new FormControl('2000-05-01'))).toBeNull();
    expect(fechaNacimientoValida(new FormControl('1850-01-01'))).toEqual({ fechaInvalida: true });
    const manana = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    expect(fechaNacimientoValida(new FormControl(manana))).toEqual({ fechaFutura: true });
  });

  it('el teléfono admite de 7 a 10 dígitos y avisa cuántos sobran', () => {
    const telefono = crearGrupoCaracterizacion().controls.telefonoPrincipal;
    for (const valido of ['6041234', '3001234567']) {
      telefono.setValue(valido);
      expect(telefono.valid).withContext(valido).toBeTrue();
    }
    for (const invalido of ['123456', '30012345678', '300 123 4567', '300abc4567']) {
      telefono.setValue(invalido);
      expect(telefono.valid).withContext(invalido).toBeFalse();
    }
    expect(mensajeTelefono('30012345678')).toBe('El número tiene 11 dígitos y el máximo es 10. Revíselo.');
    expect(mensajeTelefono('123456')).toBe('Escriba solo números, de 7 a 10 dígitos.');
  });

  it('construirPersona deja en null lo que está vacío y valoresCaracterizacion devuelve el camino inverso', () => {
    const grupo = crearGrupoCaracterizacion();
    grupo.patchValue({ primerNombre: ' Ana ', segundoNombre: 'María', primerApellido: 'Pérez', identidadGenero: 'MUJER_CIS', estrato: '3' });
    const persona = construirPersona(grupo.getRawValue());
    expect(persona.nombres).toBe('Ana María');
    expect(persona.apellidos).toBe('Pérez');
    expect(persona.fechaNacimiento).toBeNull();
    expect(persona.identidadGenero).toBe('MUJER_CIS');
    expect(persona.estrato).toBe(3);

    const valores = valoresCaracterizacion({ tipoIdentificacion: 'CC', numeroIdentificacion: '1', ...persona });
    expect(valores.primerNombre).toBe('Ana');
    expect(valores.segundoNombre).toBe('María');
    expect(valores.primerApellido).toBe('Pérez');
    expect(valores.segundoApellido).toBe('');
    expect(valores.estrato).toBe('3');
  });

  describe('Formulario Violeta: caracterización ampliada', () => {
    const SENSIBLES = ['sexo', 'orientacionSexual', 'discapacidades', 'regimenSalud', 'eps', 'estadoCivil'];
    const controles = (perfil: 'APH' | 'PSICOLOGIA', extensiones: boolean, ampliada: boolean) => camposPara(perfil, { extensiones, ampliada }).map((c) => c.control as string);

    it('APH nunca ve los campos nuevos, aunque la bandera esté encendida', () => {
      const aph = controles('APH', true, true);
      expect(aph.length).toBe(12);
      for (const sensible of SENSIBLES) expect(aph).not.toContain(sensible);
    });

    it('Psicología los ve todos con la bandera y ninguno sin ella', () => {
      expect(controles('PSICOLOGIA', true, true)).toEqual(CAMPOS_CARACTERIZACION.map((c) => c.control));
      expect(controles('PSICOLOGIA', true, false)).toEqual(controles('APH', true, false));
      for (const sensible of SENSIBLES) expect(controles('PSICOLOGIA', false, false)).not.toContain(sensible);
    });

    it('la bandera también habilita fecha de nacimiento, identidad de género y vínculo, pero solo en Psicología', () => {
      expect(controles('PSICOLOGIA', false, true)).toEqual(jasmine.arrayContaining(['fechaNacimiento', 'identidadGenero', 'vinculoUniversidad']));
      expect(controles('APH', false, true)).not.toContain('fechaNacimiento');
    });

    it('sin la bandera el cuerpo no lleva ninguna clave nueva; con ella las lleva todas', () => {
      const grupo = crearGrupoCaracterizacion();
      grupo.patchValue({ sexo: 'MUJER', departamento: '05', municipio: '05001' });
      const sin = construirPersona(grupo.getRawValue());
      expect(Object.keys(sin).sort()).toEqual(
        ['apellidos', 'ciudad', 'correoInstitucional', 'correoPersonal', 'estrato', 'fechaNacimiento', 'identidadGenero', 'nombres', 'primerApellido', 'primerNombre', 'segundoApellido', 'segundoNombre', 'telefonoPrincipal', 'vinculoUniversidad'].sort()
      );
      const con = construirPersona(grupo.getRawValue(), true);
      expect(con.sexo).toBe('MUJER');
      expect(con.municipio).toBe('05001');
      expect(con.eps).toBeNull();
    });

    it('al cambiar el departamento se limpia el municipio, y al cambiar la unidad académica, el programa', () => {
      const grupo = crearGrupoCaracterizacion();
      grupo.patchValue({ departamento: '05', municipio: '05001', unidadAcademica: 'UA_DEMO_1', programa: 'PRG_DEMO_11' });
      expect(grupo.controls.municipio.value).toBe('05001');
      grupo.controls.departamento.setValue('11');
      expect(grupo.controls.municipio.value).toBe('');
      grupo.controls.unidadAcademica.setValue('UA_DEMO_2');
      expect(grupo.controls.programa.value).toBe('');
    });

    it('sin vínculo con la UdeA no aplican ni se envían sede, unidad académica y programa', () => {
      const grupo = crearGrupoCaracterizacion();
      grupo.patchValue({ vinculoUniversidad: 'ESTUDIANTE_PREGRADO', sede: 'CIUDAD_UNIVERSITARIA', unidadAcademica: 'UA_DEMO_1', programa: 'PRG_DEMO_11' });
      expect(campoAplica('programa', grupo.getRawValue())).toBeTrue();
      grupo.controls.vinculoUniversidad.setValue('EXTERNO');
      expect(campoAplica('sede', grupo.getRawValue())).toBeFalse();
      const persona = construirPersona(grupo.getRawValue(), true);
      expect([persona.sede, persona.unidadAcademica, persona.programa]).toEqual([null, null, null]);
    });

    it('«¿Cuál?» es obligatorio (3 a 100) solo si entre las discapacidades está «Otra»', () => {
      const grupo = crearGrupoCaracterizacion();
      const otra = grupo.controls.discapacidadOtra;
      expect(otra.valid).toBeTrue();
      grupo.controls.discapacidades.setValue(['CIEGA', 'OTRA']);
      expect(campoAplica('discapacidadOtra', grupo.getRawValue())).toBeTrue();
      expect(otra.hasError('required')).toBeTrue();
      otra.setValue('ab');
      expect(otra.hasError('minlength')).toBeTrue();
      otra.setValue('Condición de prueba');
      expect(otra.valid).toBeTrue();
      grupo.controls.discapacidades.setValue(['CIEGA']);
      expect(otra.value).toBe('');
      expect(otra.valid).toBeTrue();
      expect(campoAplica('discapacidadOtra', grupo.getRawValue())).toBeFalse();
    });

    it('la discapacidad admite varias opciones y «No tiene discapacidad» no convive con las demás', () => {
      expect(alternarOpcion([], 'CIEGA', true, SIN_DISCAPACIDAD)).toEqual(['CIEGA']);
      expect(alternarOpcion(['CIEGA'], 'HIPOACUSIA', true, SIN_DISCAPACIDAD)).toEqual(['CIEGA', 'HIPOACUSIA']);
      expect(alternarOpcion(['CIEGA', 'HIPOACUSIA'], 'CIEGA', true, SIN_DISCAPACIDAD)).toEqual(['CIEGA', 'HIPOACUSIA']);
      expect(alternarOpcion(['CIEGA', 'HIPOACUSIA'], 'CIEGA', false, SIN_DISCAPACIDAD)).toEqual(['HIPOACUSIA']);
      expect(alternarOpcion(['CIEGA', 'HIPOACUSIA'], SIN_DISCAPACIDAD, true, SIN_DISCAPACIDAD)).toEqual([SIN_DISCAPACIDAD]);
      expect(alternarOpcion([SIN_DISCAPACIDAD], 'CIEGA', true, SIN_DISCAPACIDAD)).toEqual(['CIEGA']);
    });

    it('las discapacidades viajan como lista y un registro anterior, con un solo código, se lee igual', () => {
      const grupo = crearGrupoCaracterizacion();
      expect(construirPersona(grupo.getRawValue(), true).discapacidades).toEqual([]);
      expect(Object.keys(construirPersona(grupo.getRawValue(), true))).not.toContain('discapacidad');
      grupo.controls.discapacidades.setValue(['CIEGA', 'HIPOACUSIA']);
      const persona = construirPersona(grupo.getRawValue(), true);
      expect(persona.discapacidades).toEqual(['CIEGA', 'HIPOACUSIA']);

      const base = { tipoIdentificacion: 'CC', numeroIdentificacion: '1', ...construirPersona(crearGrupoCaracterizacion().getRawValue()) };
      expect(valoresCaracterizacion({ ...base, ...persona }).discapacidades).toEqual(['CIEGA', 'HIPOACUSIA']);
      expect(valoresCaracterizacion({ ...base, discapacidad: 'CIEGA' }).discapacidades).toEqual(['CIEGA']);
      expect(valoresCaracterizacion(base).discapacidades).toEqual([]);
    });

    it('la edad se calcula para mostrarla y no hace parte del cuerpo', () => {
      const hoy = new Date(2026, 11, 4);
      expect(edadDesde('2000-12-04', hoy)).toBe(26);
      expect(edadDesde('2000-12-05', hoy)).toBe(25);
      expect(edadDesde('', hoy)).toBeNull();
      expect(edadDesde('2030-01-01', hoy)).toBeNull();
      expect(Object.keys(construirPersona(crearGrupoCaracterizacion().getRawValue(), true))).not.toContain('edad');
    });
  });

  it('primer y segundo nombre se unen y se separan sin perder texto', () => {
    expect(unirNombre('Ana', '')).toBe('Ana');
    expect(unirNombre(' ', ' ')).toBeNull();
    expect(separarNombre('Ana María')).toEqual({ primero: 'Ana', segundo: 'María' });
    expect(separarNombre('De la Cruz')).toEqual({ primero: 'De', segundo: 'la Cruz' });
    expect(separarNombre(null)).toEqual({ primero: '', segundo: '' });
  });

  it('el correo institucional solo acepta dominios @udea.edu.co y es opcional', () => {
    expect(correoUdeaValido(new FormControl(''))).toBeNull();
    expect(correoUdeaValido(new FormControl('ana.perez@udea.edu.co'))).toBeNull();
    expect(correoUdeaValido(new FormControl('ana@medicina.udea.edu.co'))).toBeNull();
    expect(correoUdeaValido(new FormControl('ana@gmail.com'))).toEqual({ correoUdea: true });
    expect(correoUdeaValido(new FormControl('ana@udea.edu.co.falso.com'))).toEqual({ correoUdea: true });
  });

  it('APH ve el correo institucional solo con extensiones', () => {
    const con = camposPara('APH', { extensiones: true, ampliada: false }).map((c) => c.control);
    const sin = camposPara('APH', { extensiones: false, ampliada: false }).map((c) => c.control);
    expect(con).toContain('correoInstitucional');
    expect(sin).not.toContain('correoInstitucional');
  });
});

describe('exigirTelefono', () => {
  it('deja atender sin celular a quien solo dejó correo, sin perder la validación de formato', () => {
    const grupo = crearGrupoCaracterizacion();
    const telefono = grupo.controls.telefonoPrincipal;
    expect(telefono.hasError('required')).toBeTrue();

    exigirTelefono(grupo, false);
    expect(telefono.valid).toBeTrue();
    telefono.setValue('12');
    expect(telefono.valid).toBeFalse();

    telefono.setValue('');
    exigirTelefono(grupo, true);
    expect(telefono.hasError('required')).toBeTrue();
  });
});
