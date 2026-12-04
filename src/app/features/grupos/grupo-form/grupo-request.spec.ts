import { GrupoFormValue, toGrupoRequest } from './grupo-request';

const VALUE: GrupoFormValue = {
  nrc: ' 1010a ',
  periodoId: 2,
  cursoId: 11,
  profesorId: 31,
  modalidad: 'Presencial',
  aulaId: 21,
  cupo: 18,
};

describe('toGrupoRequest', () => {
  it('el NRC recortado y en mayúsculas, y los ids tal cual', () => {
    expect(toGrupoRequest(VALUE)).toEqual({
      nrc: '1010A',
      periodoId: 2,
      cursoId: 11,
      profesorId: 31,
      modalidad: 'Presencial',
      aulaId: 21,
      cupo: 18,
    });
  });

  it('virtual: aulaId null, aunque el control conserve un valor', () => {
    expect(toGrupoRequest({ ...VALUE, modalidad: 'Virtual' }).aulaId).toBeNull();
  });

  it('el cupo como número', () => {
    expect(toGrupoRequest({ ...VALUE, cupo: '25' as unknown as number }).cupo).toBe(25);
  });
});
