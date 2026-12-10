import { GRUPO_DESTINO, GRUPO_DESTINO_SIN_CUPO, GRUPO_ORIGEN, MATRICULA_ACTIVA } from '../../../../testing/matriculas';
import { grupoSummary, toDestinos } from './destinos';

describe('toDestinos (RFF-34, supuesto 3 de SPEC-15-matricula)', () => {
  it('separa el grupo actual de los destinos, que conservan su orden y marcan los sin cupo', () => {
    expect(toDestinos([GRUPO_ORIGEN, GRUPO_DESTINO, GRUPO_DESTINO_SIN_CUPO], GRUPO_ORIGEN.id)).toEqual({
      actual: GRUPO_ORIGEN,
      destinos: [
        { grupo: GRUPO_DESTINO, sinCupo: false },
        { grupo: GRUPO_DESTINO_SIN_CUPO, sinCupo: true },
      ],
      elegibles: [GRUPO_DESTINO.id],
    });
  });

  it('sin el grupo de origen en la lista (el estudiante, si ya no está Abierto): actual en null', () => {
    expect(toDestinos([GRUPO_DESTINO], GRUPO_ORIGEN.id)).toEqual({
      actual: null,
      destinos: [{ grupo: GRUPO_DESTINO, sinCupo: false }],
      elegibles: [GRUPO_DESTINO.id],
    });
  });

  it('solo el grupo de origen: sin destinos ni elegibles', () => {
    expect(toDestinos([GRUPO_ORIGEN], GRUPO_ORIGEN.id)).toEqual({ actual: GRUPO_ORIGEN, destinos: [], elegibles: [] });
  });

  it('todos sin cupo: destinos, pero ninguno elegible', () => {
    expect(toDestinos([GRUPO_DESTINO_SIN_CUPO], GRUPO_ORIGEN.id).elegibles).toEqual([]);
  });
});

describe('grupoSummary', () => {
  it('"1001 · Laura Jiménez Mora · Presencial, A-101"', () => {
    expect(grupoSummary(GRUPO_ORIGEN)).toBe('1001 · Laura Jiménez Mora · Presencial, A-101');
  });

  it('sin aula, solo la modalidad', () => {
    expect(grupoSummary(GRUPO_DESTINO_SIN_CUPO)).toBe('1002 · Laura Jiménez Mora · Virtual');
  });

  it('de la matrícula, cuando el grupo actual no llegó en la lista: sin aula', () => {
    expect(grupoSummary(MATRICULA_ACTIVA)).toBe('1001 · Laura Jiménez Mora · Presencial');
  });
});
