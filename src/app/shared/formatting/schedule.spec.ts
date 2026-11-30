import { normalizeWhitespace } from '../../../testing/whitespace';
import { formatSchedule, ScheduleLine } from './schedule';

describe('schedule', () => {
  describe('formatSchedule (RUI-17)', () => {
    const block = (dia: string, horaInicio: string, horaFin: string) => ({ dia, horaInicio, horaFin });
    const normalized = (lines: ScheduleLine[]) =>
      lines.map((l) => ({ days: l.days, hours: normalizeWhitespace(l.hours) }));

    it('une los días con el mismo rango, en orden de la semana', () => {
      const lines = formatSchedule([
        block('Miercoles', '18:00:00', '20:00:00'),
        block('Lunes', '18:00:00', '20:00:00'),
      ]);
      expect(normalized(lines)).toEqual([{ days: 'Lunes y miércoles', hours: '6:00 p. m. – 8:00 p. m.' }]);
    });

    it('tres días: con comas y "y"', () => {
      const lines = formatSchedule([
        block('Viernes', '07:00:00', '09:00:00'),
        block('Lunes', '07:00:00', '09:00:00'),
        block('Miercoles', '07:00:00', '09:00:00'),
      ]);
      expect(normalized(lines)).toEqual([{ days: 'Lunes, miércoles y viernes', hours: '7:00 a. m. – 9:00 a. m.' }]);
    });

    it('un rango distinto va en su propia línea, ordenadas por el primer día', () => {
      const lines = formatSchedule([block('Sabado', '09:00:00', '12:00:00'), block('Martes', '17:00:00', '19:00:00')]);
      expect(normalized(lines)).toEqual([
        { days: 'Martes', hours: '5:00 p. m. – 7:00 p. m.' },
        { days: 'Sábado', hours: '9:00 a. m. – 12:00 p. m.' },
      ]);
    });

    it('el mismo día con dos rangos: dos líneas, en orden de hora', () => {
      const lines = formatSchedule([block('Lunes', '18:00:00', '20:00:00'), block('Lunes', '08:00:00', '10:00:00')]);
      expect(normalized(lines)).toEqual([
        { days: 'Lunes', hours: '8:00 a. m. – 10:00 a. m.' },
        { days: 'Lunes', hours: '6:00 p. m. – 8:00 p. m.' },
      ]);
    });

    it('mediodía y medianoche con RUI-17', () => {
      const lines = formatSchedule([block('Domingo', '12:00:00', '00:00:00')]);
      expect(normalized(lines)).toEqual([{ days: 'Domingo', hours: '12:00 p. m. – 12:00 a. m.' }]);
    });

    it('sin bloques, ninguna línea', () => {
      expect(formatSchedule([])).toEqual([]);
      expect(formatSchedule(null)).toEqual([]);
      expect(formatSchedule(undefined)).toEqual([]);
    });

    it('un día desconocido se muestra tal cual, al final', () => {
      const lines = formatSchedule([block('Feriado', '08:00:00', '10:00:00'), block('Lunes', '08:00:00', '10:00:00')]);
      expect(lines.map((l) => l.days)).toEqual(['Lunes y Feriado']);
    });
  });
});
