import type { ApiError } from '../../api/api-error';

/**
 * El título de cada rechazo de matrícula, retiro o cambio de grupo (RFF-30, RUI-04, tabla del
 * punto 4 de SPEC-15-matricula). Va arriba del `detail` de la API, que sigue siendo el texto del error.
 */
const HEADINGS: Record<string, string> = {
  'RN-01': 'Estudiante inactivo',
  'RN-02': 'El grupo no está abierto',
  'RN-11': 'El grupo no está abierto',
  'RN-03': 'Sin cupo',
  'RN-04': 'Fuera de las fechas de matrícula',
  'RN-05': 'Ya matriculado en el curso',
  'RN-06': 'Choque de horario',
  'RN-10': 'Fuera de la fecha límite de retiro',
  'RF-52': 'La matrícula ya no está activa',
  CONCURRENCIA: 'Otra persona tomó el cupo',
};

/** El título del rechazo según su `code`, o `null` sin error, sin `code` o con uno sin título (`RF-53`). */
export function matriculaErrorHeading(error: ApiError | null): string | null {
  const code = error?.code;
  return code === undefined ? null : (HEADINGS[code] ?? null);
}
