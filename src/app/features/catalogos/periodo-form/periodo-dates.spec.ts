import { FormControl, FormGroup } from '@angular/forms';
import { PERIODO_DATE_MESSAGES, PeriodoDatesErrors, periodoDates, periodoDatesMatcher } from './periodo-dates';

type Fechas = Partial<
  Record<'inicioMatricula' | 'finMatricula' | 'inicioClases' | 'finClases' | 'fechaLimiteRetiro', string>
>;

/** Un `Date` a medianoche local, como lo entrega el selector de fecha. */
function day(value: string): Date {
  const [year, month, date] = value.split('-').map(Number);
  return new Date(year, month - 1, date);
}

const VALID: Fechas = {
  inicioMatricula: '2027-02-01',
  finMatricula: '2027-02-19',
  inicioClases: '2027-03-01',
  finClases: '2027-05-28',
  fechaLimiteRetiro: '2027-03-12',
};

function group(fechas: Fechas): FormGroup {
  const control = (value?: string) => new FormControl<Date | null>(value ? day(value) : null);
  return new FormGroup(
    {
      inicioMatricula: control(fechas.inicioMatricula),
      finMatricula: control(fechas.finMatricula),
      inicioClases: control(fechas.inicioClases),
      finClases: control(fechas.finClases),
      fechaLimiteRetiro: control(fechas.fechaLimiteRetiro),
    },
    { validators: periodoDates },
  );
}

const errors = (fechas: Fechas) => group(fechas).getError('periodoDates') as PeriodoDatesErrors | null;

describe('periodoDates (RN-16, decisión 5 de SPEC-05-catalogos de la API)', () => {
  it('fechas coherentes: sin errores', () => {
    expect(errors(VALID)).toBeNull();
  });

  it('el fin de la matrícula no posterior a su inicio marca el fin de la matrícula', () => {
    expect(errors({ ...VALID, finMatricula: '2027-01-25' })).toEqual({
      finMatricula: PERIODO_DATE_MESSAGES.matriculaOrder,
    });
    // `<`: el mismo día tampoco es válido.
    expect(errors({ ...VALID, finMatricula: VALID.inicioMatricula })).toEqual({
      finMatricula: PERIODO_DATE_MESSAGES.matriculaOrder,
    });
  });

  it('el fin de clases no posterior a su inicio marca el fin de clases', () => {
    expect(errors({ ...VALID, finClases: '2027-02-27', fechaLimiteRetiro: '2027-02-20' })).toEqual({
      finClases: PERIODO_DATE_MESSAGES.clasesOrder,
    });
    expect(errors({ ...VALID, finClases: VALID.inicioClases, fechaLimiteRetiro: '2027-02-20' })).toEqual({
      finClases: PERIODO_DATE_MESSAGES.clasesOrder,
    });
  });

  it('la matrícula que termina después del fin de clases marca el fin de clases', () => {
    expect(errors({ ...VALID, finMatricula: '2027-06-01', fechaLimiteRetiro: '2027-03-12' })).toEqual({
      finClases: PERIODO_DATE_MESSAGES.matriculaWithinClases,
    });
  });

  it('el mismo día de fin de matrícula y de clases es válido (`≤`)', () => {
    expect(errors({ ...VALID, finMatricula: VALID.finClases })).toBeNull();
  });

  it('la matrícula tardía (termina después del inicio de clases) es válida', () => {
    expect(errors({ ...VALID, finMatricula: '2027-03-10' })).toBeNull();
  });

  it('el límite de retiro fuera del periodo marca el límite de retiro', () => {
    const message = { fechaLimiteRetiro: PERIODO_DATE_MESSAGES.retiroWithinPeriodo };
    expect(errors({ ...VALID, fechaLimiteRetiro: '2027-06-15' })).toEqual(message);
    expect(errors({ ...VALID, fechaLimiteRetiro: '2027-01-31' })).toEqual(message);
  });

  it('el límite de retiro en los extremos es válido (`≤`), también durante la matrícula', () => {
    expect(errors({ ...VALID, fechaLimiteRetiro: VALID.inicioMatricula })).toBeNull();
    expect(errors({ ...VALID, fechaLimiteRetiro: VALID.finClases })).toBeNull();
    expect(errors({ ...VALID, fechaLimiteRetiro: '2027-02-10' })).toBeNull();
  });

  it('varias condiciones a la vez: cada una en su fecha; el fin de clases, con la primera', () => {
    expect(
      errors({
        inicioMatricula: '2027-02-01',
        finMatricula: '2027-01-25',
        inicioClases: '2027-03-01',
        finClases: '2027-01-20',
        fechaLimiteRetiro: '2027-06-15',
      }),
    ).toEqual({
      finMatricula: PERIODO_DATE_MESSAGES.matriculaOrder,
      finClases: PERIODO_DATE_MESSAGES.clasesOrder,
      fechaLimiteRetiro: PERIODO_DATE_MESSAGES.retiroWithinPeriodo,
    });
  });

  it('sin errores mientras falte una fecha de la condición, como la API', () => {
    expect(errors({})).toBeNull();
    expect(errors({ inicioMatricula: '2027-02-01' })).toBeNull();
    // Solo se revisa lo que tiene sus fechas: la matrícula, sí; el retiro, sin fin de clases, no.
    expect(
      errors({ inicioMatricula: '2027-02-01', finMatricula: '2027-01-25', fechaLimiteRetiro: '2026-01-01' }),
    ).toEqual({ finMatricula: PERIODO_DATE_MESSAGES.matriculaOrder });
  });

  it('una fecha inválida (Invalid Date) cuenta como faltante', () => {
    const form = group(VALID);
    form.controls['finMatricula'].setValue(new Date(Number.NaN));
    expect(form.getError('periodoDates')).toBeNull();
  });

  it('los mensajes son los del wireframe de V-24', () => {
    expect(PERIODO_DATE_MESSAGES).toEqual({
      matriculaOrder: 'Debe ser posterior al inicio de la matrícula.',
      clasesOrder: 'Debe ser posterior al inicio de clases.',
      matriculaWithinClases: 'No puede ser anterior al fin de la matrícula.',
      retiroWithinPeriodo: 'Debe estar entre el inicio de la matrícula y el fin de clases.',
    });
  });

  describe('periodoDatesMatcher', () => {
    it('la fecha marcada está en error al tocarla o al enviar; las demás, no', () => {
      const form = group({ ...VALID, finMatricula: '2027-01-25' });
      const fin = form.controls['finMatricula'];
      const inicio = form.controls['inicioMatricula'];
      const matcher = periodoDatesMatcher('finMatricula');

      expect(matcher.isErrorState(fin, null)).toBe(false);
      fin.markAsTouched();
      expect(matcher.isErrorState(fin, null)).toBe(true);
      inicio.markAsTouched();
      expect(periodoDatesMatcher('inicioMatricula').isErrorState(inicio, null)).toBe(false);
    });

    it('también muestra el error propio del campo (obligatorio)', () => {
      const control = new FormControl<Date | null>(null, (c) => (c.value ? null : { required: true }));
      control.markAsTouched();
      expect(periodoDatesMatcher('finClases').isErrorState(control, null)).toBe(true);
    });
  });
});
