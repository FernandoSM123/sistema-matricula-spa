import {
  cancelE2eGrupos,
  createCurso,
  createGrupoAbierto,
  e2eEstudianteSession,
  e2eProfesorId,
  getPeriodoVigente,
  withdrawMatriculasActivas,
} from './support/api-data';
import { expect, test } from './support/fixtures';
import { useSession } from './support/session';

/**
 * El estudiante se matricula y se retira (RFF-30 a RFF-36): desde `V-01`, en un grupo abierto que prepara
 * la prueba por la API, lo ve en `V-31` y en `V-34`, y se retira desde `V-31`. Usa la cuenta de estudiante
 * de las pruebas (decisión 6 de SPEC-19-e2e), sin las matrículas de la siembra.
 */

let profesorId: number;

test.afterEach(async ({ adminToken }) => {
  if (profesorId !== undefined) await cancelE2eGrupos(adminToken, profesorId);
});

test('el estudiante se matricula desde la oferta, lo ve en sus matrículas y su horario, y se retira', async ({
  page,
  adminToken,
}) => {
  profesorId = await e2eProfesorId(adminToken);
  await cancelE2eGrupos(adminToken, profesorId);
  const session = await e2eEstudianteSession();
  await withdrawMatriculasActivas(session.accessToken);

  const periodo = await getPeriodoVigente();
  const curso = await createCurso(adminToken);
  const grupo = await createGrupoAbierto(adminToken, {
    cursoId: curso.id,
    periodoId: periodo.id,
    profesorId,
    horario: { dia: 'Lunes', horaInicio: '08:00', horaFin: '10:00' },
    cupo: 5,
  });
  await useSession(page, session);

  // V-01: "Matricular" abre la ventana con el resumen del grupo.
  await page.goto(`/oferta?search=${grupo.nrc}`);
  const row = page.getByRole('table', { name: 'Oferta académica' }).getByRole('row').filter({ hasText: grupo.nrc });
  await expect(row).toContainText('5 de 5');
  await row.getByRole('button', { name: 'Matricular' }).click();
  const dialog = page.getByRole('dialog', { name: 'Matricular en un grupo' });
  await expect(dialog.getByRole('region', { name: 'Resumen del grupo' })).toContainText(grupo.nrc);
  await dialog.getByRole('button', { name: 'Matricular' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('mat-snack-bar-container')).toContainText(`Matrícula registrada en el grupo ${grupo.nrc}`);

  // Con éxito, lleva a V-31, con la matrícula nueva marcada en las actuales.
  await expect(page).toHaveURL(/\/mis-matriculas/);
  const matricula = page.getByRole('table', { name: 'Matrículas' }).getByRole('row').filter({ hasText: grupo.nrc });
  await expect(matricula).toContainText(curso.nombre);
  await expect(matricula).toContainText('Nueva');

  // De vuelta en V-01: "Ya matriculado" y un cupo menos.
  await page.goto(`/oferta?search=${grupo.nrc}`);
  await expect(row).toContainText('Ya matriculado');
  await expect(row).toContainText('4 de 5');

  // V-34: el bloque del lunes, en la lista del horario (la que leen los lectores de pantalla).
  await page.goto('/mi-horario');
  await expect(page.getByRole('region', { name: 'Lunes' })).toContainText(curso.nombre);

  // V-31: "Retirarme", con su confirmación.
  await page.goto('/mis-matriculas');
  await matricula.getByRole('button', { name: `Acciones de la matrícula en el grupo ${grupo.nrc}` }).click();
  await page.getByRole('menuitem', { name: 'Retirarme' }).click();
  const confirm = page.getByRole('dialog', { name: `¿Retirarse de ${curso.codigo}, grupo ${grupo.nrc}?` });
  await confirm.getByRole('button', { name: 'Retirarme' }).click();
  await expect(page.locator('mat-snack-bar-container')).toContainText(`Se retiró del grupo ${grupo.nrc}`);
  await expect(matricula).toHaveCount(0);

  // El retiro libera el cupo (RF-52).
  await page.goto(`/oferta?search=${grupo.nrc}`);
  await expect(row).toContainText('5 de 5');
  await expect(row.getByRole('button', { name: 'Matricular' })).toBeVisible();
});
