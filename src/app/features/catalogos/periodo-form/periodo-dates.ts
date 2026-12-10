import { AbstractControl, FormGroupDirective, NgForm, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';

/** Las fechas que marca `periodoDates`: la que falla en cada condición de RN-16. */
export type PeriodoDateField = 'finMatricula' | 'finClases' | 'fechaLimiteRetiro';

/** El error de `periodoDates`: el mensaje de cada fecha que falla. */
export type PeriodoDatesErrors = Partial<Record<PeriodoDateField, string>>;

/** Los mensajes, del wireframe de `V-24`, en la fecha que se marca. */
export const PERIODO_DATE_MESSAGES = {
  matriculaOrder: 'Debe ser posterior al inicio de la matrícula.',
  clasesOrder: 'Debe ser posterior al inicio de clases.',
  matriculaWithinClases: 'No puede ser anterior al fin de la matrícula.',
  retiroWithinPeriodo: 'Debe estar entre el inicio de la matrícula y el fin de clases.',
} as const;

/**
 * Las cuatro condiciones de RN-16 (decisión 5 de `SPEC-05-catalogos` de la API, `PeriodoRules`), sobre
 * el grupo con las cinco fechas del periodo:
 *
 * 1. El fin de la matrícula, posterior a su inicio (marca el fin de la matrícula).
 * 2. El fin de clases, posterior a su inicio (marca el fin de clases).
 * 3. La matrícula no termina después del fin de clases (marca el fin de clases). Sí puede terminar
 *    después del inicio de clases: la matrícula tardía es válida.
 * 4. El límite de retiro, entre el inicio de la matrícula y el fin de clases, ambos incluidos (marca
 *    el límite de retiro).
 *
 * Como la API, cada condición se revisa solo si tiene sus fechas: las que faltan las marca `required`
 * y las que no se leyeron, el selector. Deja `{ periodoDates: { fecha: mensaje } }` en el grupo, que
 * cada fecha muestra con `periodoDatesMatcher`. La API vuelve a validarlas (`400` por campo).
 */
export const periodoDates: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const date = (name: string) => toDay(group.get(name)?.value);
  const inicioMatricula = date('inicioMatricula');
  const finMatricula = date('finMatricula');
  const inicioClases = date('inicioClases');
  const finClases = date('finClases');
  const fechaLimiteRetiro = date('fechaLimiteRetiro');

  const errors: PeriodoDatesErrors = {};
  if (inicioMatricula !== null && finMatricula !== null && !(inicioMatricula < finMatricula)) {
    errors.finMatricula = PERIODO_DATE_MESSAGES.matriculaOrder;
  }
  if (inicioClases !== null && finClases !== null && !(inicioClases < finClases)) {
    errors.finClases = PERIODO_DATE_MESSAGES.clasesOrder;
  } else if (finMatricula !== null && finClases !== null && !(finMatricula <= finClases)) {
    errors.finClases = PERIODO_DATE_MESSAGES.matriculaWithinClases;
  }
  if (
    fechaLimiteRetiro !== null &&
    inicioMatricula !== null &&
    finClases !== null &&
    !(inicioMatricula <= fechaLimiteRetiro && fechaLimiteRetiro <= finClases)
  ) {
    errors.fechaLimiteRetiro = PERIODO_DATE_MESSAGES.retiroWithinPeriodo;
  }
  return Object.keys(errors).length > 0 ? { periodoDates: errors } : null;
};

/** El mensaje de `periodoDates` para una fecha, o `null` si esa fecha no falla. */
export function periodoDateError(group: AbstractControl, field: string): string | null {
  const errors = group.getError('periodoDates') as Record<string, string> | null;
  return errors?.[field] ?? null;
}

/**
 * Pone en error la fecha que marca `periodoDates`, además de sus errores propios. Como `mat-error`
 * por defecto (RUI-06), al salir del campo o al enviar.
 */
export function periodoDatesMatcher(field: string): ErrorStateMatcher {
  return {
    isErrorState(control: AbstractControl | null, form: FormGroupDirective | NgForm | null): boolean {
      if (control === null) return false;
      const marked = control.parent !== null && periodoDateError(control.parent, field) !== null;
      return (control.invalid || marked) && (control.touched || form?.submitted === true);
    },
  };
}

/**
 * Una fecha del selector (`Date` a medianoche local) como número `yyyymmdd`, que se compara sin
 * zonas horarias; `null` si falta o no es válida.
 */
function toDay(value: unknown): number | null {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return null;
  return value.getFullYear() * 10000 + (value.getMonth() + 1) * 100 + value.getDate();
}
