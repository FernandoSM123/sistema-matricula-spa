import { EnrollGrupo, enrollState } from './enroll-state';

const ABIERTO: EnrollGrupo = { grupoId: 67, nrc: '1007', estado: 'Abierto', cuposDisponibles: 6 };

describe('enrollState (RFF-30, supuesto 6 de SPEC-15-matricula)', () => {
  it('Abierto, con cupo y sin matrícula activa suya: "Matricular"', () => {
    expect(enrollState(ABIERTO, new Set([61, 64]))).toBe('enroll');
  });

  it('con una matrícula activa suya en el grupo: "Ya matriculado", aunque no tenga cupo', () => {
    expect(enrollState(ABIERTO, new Set([67]))).toBe('enrolled');
    expect(enrollState({ ...ABIERTO, cuposDisponibles: 0 }, new Set([67]))).toBe('enrolled');
  });

  it('sin cupo: nada', () => {
    expect(enrollState({ ...ABIERTO, cuposDisponibles: 0 }, new Set())).toBe('none');
  });

  it.each(['Planificado', 'Cerrado', 'EnCurso', 'Finalizado', 'Cancelado'] as const)('%s: nada', (estado) => {
    expect(enrollState({ ...ABIERTO, estado }, new Set())).toBe('none');
  });

  it('sin estado (la oferta, que solo trae grupos Abierto): como Abierto', () => {
    const oferta: EnrollGrupo = { grupoId: 67, nrc: '1007', cuposDisponibles: 6 };
    expect(enrollState(oferta, new Set())).toBe('enroll');
  });

  it('mientras no se saben sus matrículas (null): nada, para no ofrecer "Matricular" de más', () => {
    expect(enrollState(ABIERTO, null)).toBe('none');
  });
});
