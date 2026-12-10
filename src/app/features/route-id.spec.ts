import { toId } from './route-id';

describe('toId (supuesto 4 de SPEC-11-catalogos)', () => {
  it.each([
    ['11', 11],
    ['1', 1],
    ['2147483647', 2147483647],
  ])('%s es el id %s', (value, expected) => {
    expect(toId(value)).toBe(expected);
  });

  it.each([undefined, '', 'abc', '0', '-3', '1.5', '1e3', ' 7', '2147483648', '00x'])(
    '%s no es un id: null',
    (value) => {
      expect(toId(value)).toBeNull();
    },
  );
});
