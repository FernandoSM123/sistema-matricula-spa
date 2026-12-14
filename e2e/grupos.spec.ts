import { type Page } from '@playwright/test';
import { cancelE2eGrupos, createCurso, createGrupoAbierto, e2eProfesorId, getPeriodoVigente } from './support/api-data';
import { expect, test } from './support/fixtures';
import { chooseOption, field } from './support/form-checks';
import { unique } from './support/unique';

/**
 * El administrador y un grupo (`V-28`, `V-29`): registrarlo en el periodo vigente, agregarle un horario que
 * choca con otro grupo del mismo profesor (`409 RN-07`), corregirlo y abrirlo. El curso y el otro grupo
 * los prepara la prueba por la API, con el profesor de las pruebas; sus grupos se cancelan al terminar.
 */

let profesorId: number;

test.afterEach(async ({ adminToken }) => {
  if (profesorId !== undefined) await cancelE2eGrupos(adminToken, profesorId);
});

/** El aviso de éxito (`MatSnackBar`). */
function notification(page: Page, text: string) {
  return page.locator('mat-snack-bar-container').getByText(text);
}

/** Escribe en un campo de búsqueda con sugerencias (`sm-search-select`) y elige la opción que contiene `text`. */
async function searchAndPick(page: Page, label: string, search: string, text: string): Promise<void> {
  await page.getByRole('combobox', { name: label, exact: true }).fill(search);
  await page.getByRole('option').filter({ hasText: text }).first().click();
}

test('registrar un grupo, chocar con el horario de otro grupo del profesor y abrirlo', async ({
  asAdministrador: page,
  adminToken,
}) => {
  profesorId = await e2eProfesorId(adminToken);
  await cancelE2eGrupos(adminToken, profesorId);
  const periodo = await getPeriodoVigente();
  const curso = await createCurso(adminToken);
  const otro = await createGrupoAbierto(adminToken, {
    cursoId: curso.id,
    periodoId: periodo.id,
    profesorId,
    horario: { dia: 'Domingo', horaInicio: '06:00', horaFin: '08:00' },
  });

  await page.goto('/grupos/nuevo');
  await expect(page.getByRole('heading', { level: 1, name: 'Registrar grupo' })).toBeVisible();
  // El periodo empieza en el vigente.
  await expect(page.getByRole('combobox', { name: 'Periodo', exact: true })).toHaveValue(new RegExp(periodo.nombre));

  const nrc = unique();
  await field(page, 'NRC').fill(nrc);
  await searchAndPick(page, 'Curso', curso.codigo, curso.codigo);
  await searchAndPick(page, 'Profesor', 'E2E-PROFESOR', 'Pruebas E2E');
  await chooseOption(page, 'Modalidad', 'Virtual');
  await page.getByRole('spinbutton', { name: 'Cupo', exact: true }).fill('15');
  await page.getByRole('button', { name: 'Registrar grupo' }).click();

  // El aviso, primero: dura 5 s desde que se guarda, y el detalle puede tardar en cargar.
  await expect(notification(page, 'Grupo registrado')).toBeVisible();
  await expect(page).toHaveURL(/\/grupos\/\d+$/);
  await expect(page.getByRole('heading', { level: 1, name: `Grupo ${nrc} · ${curso.nombre}` })).toBeVisible();
  await expect(page.getByText('El grupo se creó en estado Planificado.')).toBeVisible();
  // Sin horarios no se puede abrir (RF-47).
  await expect(page.getByRole('button', { name: 'Abrir grupo' })).toBeDisabled();

  // Un bloque que se traslapa con el del otro grupo del mismo profesor: 409 RN-07 con su NRC.
  await page.getByRole('button', { name: 'Agregar horario' }).first().click();
  const dialog = page.getByRole('dialog', { name: `Agregar horario al grupo ${nrc}` });
  await chooseOption(page, 'Día', 'Domingo');
  await dialog.getByRole('combobox', { name: 'Hora de inicio' }).fill('7:00');
  await dialog.getByRole('combobox', { name: 'Hora de fin' }).fill('9:00');
  await dialog.getByRole('button', { name: 'Agregar horario' }).click();
  await expect(dialog.getByRole('alert')).toContainText(otro.nrc);
  await expect(dialog).toBeVisible();

  // Contiguo al otro (08:00 a 09:00) no se traslapa (RN-14).
  await dialog.getByRole('combobox', { name: 'Hora de inicio' }).fill('8:00');
  await dialog.getByRole('button', { name: 'Agregar horario' }).click();
  await expect(dialog).toBeHidden();
  const horarios = page.getByRole('region', { name: 'Horarios' }).getByRole('row').filter({ hasText: 'Domingo' });
  await expect(horarios).toHaveCount(1);

  await page.getByRole('button', { name: 'Abrir grupo' }).click();
  const confirm = page.getByRole('dialog', { name: `¿Abrir el grupo ${nrc}?` });
  await confirm.getByRole('button', { name: 'Abrir grupo' }).click();
  await expect(notification(page, 'Grupo abierto')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cerrar grupo' })).toBeVisible();
});
