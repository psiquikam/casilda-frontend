export interface CompromisoRegistrado {
  id: string | null;
  compromisos: string;
  fecha: Date | string;
  idgrupoprofesional?: number | null;
  profesional?: string;
}

export interface CompromisoNarrativoDto {
  id: string | null;
  responsable: 'PERSONA' | 'PROFESIONAL';
  descripcion: string;
  fechaCompromiso: string;
  idGrupoProfesional: number | null;
  nombreGrupoProfesional?: string | null;
}

export function prepararCompromisos(
  persona: CompromisoRegistrado[],
  profesional: CompromisoRegistrado[],
  formatearFecha: (fecha: unknown) => string | null
): CompromisoNarrativoDto[] {
  const preparar = (items: CompromisoRegistrado[], responsable: 'PERSONA' | 'PROFESIONAL') =>
    items.filter(item => item.id !== null).map(item => {
      const fechaCompromiso = formatearFecha(item.fecha);
      if (!item.id || !fechaCompromiso || !item.compromisos.trim()
          || (responsable === 'PROFESIONAL' && !item.idgrupoprofesional)) {
        throw new Error('El compromiso no contiene datos válidos.');
      }
      return {
        id: item.id,
        responsable,
        descripcion: item.compromisos.trim(),
        fechaCompromiso,
        idGrupoProfesional: responsable === 'PROFESIONAL' ? item.idgrupoprofesional! : null
      };
    });
  return [...preparar(persona, 'PERSONA'), ...preparar(profesional, 'PROFESIONAL')];
}

export function combinarCompromisos(
  existentes: CompromisoNarrativoDto[],
  actuales: CompromisoRegistrado[],
  responsable: 'PERSONA' | 'PROFESIONAL'
): CompromisoRegistrado[] {
  const ids = new Set(actuales.map(item => item.id).filter(Boolean));
  const recuperados = existentes.filter(item => item.responsable === responsable && (!item.id || !ids.has(item.id)))
    .map(item => ({
      id: item.id,
      compromisos: item.descripcion,
      fecha: item.fechaCompromiso,
      idgrupoprofesional: item.idGrupoProfesional,
      profesional: item.nombreGrupoProfesional ?? ''
    }));
  return [...recuperados, ...actuales];
}
