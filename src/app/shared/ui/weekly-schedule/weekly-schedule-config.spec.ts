import { ScheduleBlock, slotLabel, toCalendarOptions, toDayList } from './weekly-schedule-config';

function block(dia: string, horaInicio: string, horaFin: string, grupoId = 1): ScheduleBlock {
  return {
    dia,
    horaInicio,
    horaFin,
    grupoId,
    nrc: `${1000 + grupoId}`,
    curso: 'Programación en Python',
    detail: 'A-101',
  };
}

describe('toCalendarOptions (docs/arquitectura.md §6.3)', () => {
  it('traduce Lunes…Domingo a 1…0 y repite cada bloque cada semana', () => {
    const days = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];
    const config = toCalendarOptions(days.map((dia) => block(dia, '08:00:00', '10:00:00')));
    expect(config.events.map((e) => e.daysOfWeek)).toEqual([[1], [2], [3], [4], [5], [6], [0]]);
    expect(config.events[0]).toMatchObject({ startTime: '08:00:00', endTime: '10:00:00' });
  });

  it('lleva el bloque en el evento, para el clic y el contenido', () => {
    const lunes = block('Lunes', '18:00:00', '20:00:00', 61);
    const [event] = toCalendarOptions([lunes]).events;
    expect(event.extendedProps.block).toBe(lunes);
    expect(event.title).toBe('1061 Programación en Python');
  });

  it('oculta el domingo salvo que haya bloques ese día', () => {
    expect(toCalendarOptions([block('Lunes', '08:00:00', '10:00:00')]).hiddenDays).toEqual([0]);
    expect(toCalendarOptions([block('Domingo', '08:00:00', '10:00:00')]).hiddenDays).toEqual([]);
  });

  it('va de la hora del primer bloque a la del último, redondeadas a la hora', () => {
    const config = toCalendarOptions([
      block('Lunes', '17:30:00', '20:30:00'),
      block('Martes', '08:15:00', '10:00:00'),
      block('Sabado', '13:00:00', '16:00:00'),
    ]);
    expect(config.slotMinTime).toBe('08:00:00');
    expect(config.slotMaxTime).toBe('21:00:00');
  });

  it('una hora de fin en punto no agrega una fila', () => {
    const config = toCalendarOptions([block('Lunes', '18:00:00', '20:00:00')]);
    expect([config.slotMinTime, config.slotMaxTime]).toEqual(['18:00:00', '20:00:00']);
  });

  it('acepta un bloque que termina a medianoche o casi', () => {
    expect(toCalendarOptions([block('Lunes', '22:00:00', '23:30:00')]).slotMaxTime).toBe('24:00:00');
  });

  it('sin bloques no tiene eventos, oculta el domingo y usa un día laboral', () => {
    expect(toCalendarOptions([])).toEqual({
      events: [],
      hiddenDays: [0],
      slotMinTime: '08:00:00',
      slotMaxTime: '18:00:00',
    });
  });

  it('un día desconocido no se dibuja', () => {
    expect(toCalendarOptions([block('Feriado', '08:00:00', '10:00:00')]).events).toEqual([]);
  });
});

describe('toDayList', () => {
  it('agrupa por día, de lunes a domingo, y ordena por hora', () => {
    const list = toDayList([
      block('Miercoles', '18:00:00', '20:00:00', 1),
      block('Lunes', '18:00:00', '20:00:00', 1),
      block('Domingo', '09:00:00', '12:00:00', 3),
      block('Lunes', '08:00:00', '10:00:00', 2),
    ]);
    expect(list.map((day) => day.label)).toEqual(['Lunes', 'Miércoles', 'Domingo']);
    expect(list[0].blocks.map((b) => b.grupoId)).toEqual([2, 1]);
  });

  it('da las horas del bloque con el formato de RUI-17 y su texto', () => {
    const [day] = toDayList([
      block('Lunes', '17:30:00', '20:30:00'),
      { ...block('Lunes', '18:00:00', '20:00:00', 2), detail: undefined },
    ]);
    expect(day.blocks[0]).toMatchObject({
      hours: '5:30 p. m. – 8:30 p. m.',
      text: '1001 Programación en Python · A-101',
    });
    expect(day.blocks[1].text).toBe('1002 Programación en Python');
  });

  it('sin bloques, una lista vacía', () => {
    expect(toDayList([])).toEqual([]);
  });
});

describe('slotLabel', () => {
  it('da la hora de la fila con el formato de RUI-17', () => {
    expect(slotLabel(8 * 3600_000)).toBe('8:00 a. m.');
    expect(slotLabel(18 * 3600_000 + 30 * 60_000)).toBe('6:30 p. m.');
  });
});
