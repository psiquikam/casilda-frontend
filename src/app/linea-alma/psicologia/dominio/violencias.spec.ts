import { ItemCatalogo } from '../../shared/types/alma.types';
import {
  TIPOLOGIA_VACIA,
  agruparSubtipos,
  alternarSubtipo,
  alternarTipo,
  errorTipologia,
  responderEntrada,
  subtiposDe,
  validarTipologiaContraCatalogo
} from './violencias';

const item = (codigo: string, extra: Partial<ItemCatalogo> = {}): ItemCatalogo => ({ codigo, etiqueta: codigo, activo: true, ...extra }) as ItemCatalogo;

const TIPOS = [item('PSICOLOGICA'), item('FISICA')];
const SUBTIPOS = [
  item('INTIMIDACION', { padre: 'PSICOLOGICA', etiqueta: 'Intimidación' }),
  item('MANIPULACION', { padre: 'PSICOLOGICA', etiqueta: 'Manipulación' }),
  item('CIBERACOSO', { padre: 'PSICOLOGICA', grupo: 'NUEVAS_TECNOLOGIAS', etiqueta: 'Ciberacoso' }),
  item('NO_APLICA', { padre: 'PSICOLOGICA', etiqueta: 'No aplica' })
];

describe('tipología de violencias', () => {
  it('pide responder la pregunta de entrada y, con «sí», al menos un tipo', () => {
    expect(errorTipologia(TIPOLOGIA_VACIA)).toBe('relacionada');
    const si = responderEntrada(TIPOLOGIA_VACIA, true);
    expect(errorTipologia(si)).toBe('tipos');
    expect(errorTipologia(alternarTipo(si, 'FISICA', true))).toBeNull();
    expect(errorTipologia(responderEntrada(TIPOLOGIA_VACIA, false))).toBeNull();
  });

  it('responder «no» borra los tipos marcados', () => {
    const conTipo = alternarTipo(responderEntrada(TIPOLOGIA_VACIA, true), 'FISICA', true);
    expect(responderEntrada(conTipo, false).tipos).toEqual([]);
  });

  it('no admite un subtipo de un tipo en «no» y lo pierde al desmarcar el tipo', () => {
    const si = responderEntrada(TIPOLOGIA_VACIA, true);
    expect(alternarSubtipo(si, 'PSICOLOGICA', 'INTIMIDACION', true).tipos).toEqual([]);

    const conSubtipo = alternarSubtipo(alternarTipo(si, 'PSICOLOGICA', true), 'PSICOLOGICA', 'INTIMIDACION', true);
    expect(subtiposDe(conSubtipo, 'PSICOLOGICA')).toEqual(['INTIMIDACION']);
    const otraVez = alternarTipo(alternarTipo(conSubtipo, 'PSICOLOGICA', false), 'PSICOLOGICA', true);
    expect(subtiposDe(otraVez, 'PSICOLOGICA')).toEqual([]);
  });

  it('«No aplica» excluye a los demás subtipos, y marcar otro lo quita', () => {
    let valor = alternarTipo(responderEntrada(TIPOLOGIA_VACIA, true), 'PSICOLOGICA', true);
    valor = alternarSubtipo(valor, 'PSICOLOGICA', 'INTIMIDACION', true);
    valor = alternarSubtipo(valor, 'PSICOLOGICA', 'NO_APLICA', true);
    expect(subtiposDe(valor, 'PSICOLOGICA')).toEqual(['NO_APLICA']);
    valor = alternarSubtipo(valor, 'PSICOLOGICA', 'MANIPULACION', true);
    expect(subtiposDe(valor, 'PSICOLOGICA')).toEqual(['MANIPULACION']);
  });

  it('agrupa los subtipos de nuevas tecnologías aparte y busca sin tildes', () => {
    const grupos = agruparSubtipos(SUBTIPOS, 'PSICOLOGICA');
    expect(grupos.generales.map((s) => s.codigo)).toEqual(['INTIMIDACION', 'MANIPULACION', 'NO_APLICA']);
    expect(grupos.tecnologias.map((s) => s.codigo)).toEqual(['CIBERACOSO']);
    expect(agruparSubtipos(SUBTIPOS, 'PSICOLOGICA', 'intimidacion').generales.map((s) => s.codigo)).toEqual(['INTIMIDACION']);
    expect(agruparSubtipos(SUBTIPOS, 'FISICA').generales).toEqual([]);
  });

  it('valida contra el catálogo: tipo desconocido, repetido, subtipo ajeno y «No aplica» combinado', () => {
    expect(validarTipologiaContraCatalogo([{ tipo: 'PSICOLOGICA', subtipos: ['INTIMIDACION'] }], TIPOS, SUBTIPOS)).toBeNull();
    expect(validarTipologiaContraCatalogo([{ tipo: 'OTRA', subtipos: [] }], TIPOS, SUBTIPOS)).toContain('no existe');
    expect(validarTipologiaContraCatalogo([{ tipo: 'FISICA', subtipos: [] }, { tipo: 'FISICA', subtipos: [] }], TIPOS, SUBTIPOS)).toContain('repetido');
    expect(validarTipologiaContraCatalogo([{ tipo: 'FISICA', subtipos: ['INTIMIDACION'] }], TIPOS, SUBTIPOS)).toContain('no pertenece');
    expect(validarTipologiaContraCatalogo([{ tipo: 'PSICOLOGICA', subtipos: ['NO_APLICA', 'INTIMIDACION'] }], TIPOS, SUBTIPOS)).toContain('No aplica');
  });
});
