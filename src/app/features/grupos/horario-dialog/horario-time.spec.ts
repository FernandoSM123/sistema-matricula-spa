import { toApiTime } from './horario-time';

// Los `Date` se arman con la hora local, como los entrega `mat-timepicker`: las pruebas no dependen
// de la zona de la máquina.
describe('toApiTime', () => {
  it('mediodía', () => expect(toApiTime(new Date(2026, 0, 1, 12, 0))).toBe('12:00:00'));
  it('medianoche', () => expect(toApiTime(new Date(2026, 0, 1, 0, 0))).toBe('00:00:00'));
  it('6:30 p. m.', () => expect(toApiTime(new Date(2026, 0, 1, 18, 30))).toBe('18:30:00'));
  it('sin segundos: se descartan', () => expect(toApiTime(new Date(2026, 0, 1, 8, 15, 42))).toBe('08:15:00'));
});
