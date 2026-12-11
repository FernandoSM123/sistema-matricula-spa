import { type Locator, type Page } from '@playwright/test';
import {
  cancelE2eGrupos,
  createCurso,
  createGrupoAbierto,
  createGrupoPlanificado,
  e2eProfesorId,
  getPeriodoVigente,
} from './support/api-data';
import { expect, test } from './support/fixtures';

/**
 * `V-39` Cambios de estado (RF-61), solo la vista previa: la prueba **no ejecuta** ningún proceso (Alcance 6
 * de SPEC-19-e2e). Prepara por la API, en el periodo vigente y con el profesor de las pruebas, dos grupos
 * planificados con horario, uno sin horario y uno abierto; el periodo puede tener otros grupos, así que la
 * prueba solo cuenta los suyos. Los cancela al terminar.
 */

let profesorId: number;

test.afterEach(async ({ adminToken }) => {
  if (profesorId !== undefined) await cancelE2eGrupos(adminToken, profesorId);
});

/** La fila de un grupo en una de las tablas de la vista previa. */
function grupoRow(table: Locator, nrc: string): Locator {
  return table.getByRole('row').filter({ hasText: nrc });
}

/** "X de Y grupos elegidos", junto al botón de ejecutar. */
async function elegidos(page: Page): Promise<number> {
  const text = (await page.locator('#execute-help').textContent()) ?? '';
  const match = /(\d+) de \d+/.exec(text);
  if (match === null) throw new Error(`No se lee cuántos grupos hay elegidos en "${text.trim()}".`);
  return Number(match[1]);
}

test('desde Periodos se abre la vista previa de cada proceso y se quita un grupo, sin ejecutar', async ({
  asAdministrador: page,
  adminToken,
}) => {
  profesorId = await e2eProfesorId(adminToken);
  await cancelE2eGrupos(adminToken, profesorId);
  const periodo = await getPeriodoVigente();
  const curso = await createCurso(adminToken);
  const base = { cursoId: curso.id, periodoId: periodo.id, profesorId };
  const planificado1 = await createGrupoPlanificado(adminToken, {
    ...base,
    horario: { dia: 'Martes', horaInicio: '06:00', horaFin: '07:00' },
  });
  const planificado2 = await createGrupoPlanificado(adminToken, {
    ...base,
    horario: { dia: 'Martes', horaInicio: '07:00', horaFin: '08:00' },
  });
  const sinHorario = await createGrupoPlanificado(adminToken, base);
  const abierto = await createGrupoAbierto(adminToken, {
    ...base,
    horario: { dia: 'Martes', horaInicio: '08:00', horaFin: '09:00' },
  });

  // V-23: "Cambiar estados" de la fila del periodo abre V-39 con ese periodo.
  await page.goto(`/periodos?search=${encodeURIComponent(periodo.nombre)}`);
  const periodoRow = page.getByRole('table', { name: 'Periodos' }).getByRole('row').filter({ hasText: periodo.nombre });
  await periodoRow.getByRole('button', { name: `Acciones de ${periodo.nombre}` }).click();
  await page.getByRole('menuitem', { name: 'Cambiar estados' }).click();
  await expect(page).toHaveURL(`/grupos/cambios-estado?periodoId=${periodo.id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Cambios de estado' })).toBeVisible();

  // Abrir matrícula: los planificados con horario pasan a Abierto; el que no tiene horario no puede cambiar.
  // Puede ser ya el proceso que sugieren las fechas del periodo: elegirlo de nuevo no cambia la URL.
  const apertura = page.getByRole('radio', { name: /Abrir matrícula/ });
  await apertura.click();
  await expect(apertura).toBeChecked();
  const aAbrir = page.getByRole('table', { name: 'Grupos que pasarán a Abierto' });
  await expect(grupoRow(aAbrir, planificado1.nrc)).toBeVisible();
  await expect(grupoRow(aAbrir, planificado2.nrc)).toBeVisible();
  const excluidos = page.getByRole('table', { name: 'Grupos que no pueden cambiar' });
  await expect(grupoRow(excluidos, sinHorario.nrc)).toContainText('El grupo no tiene horarios');

  // Quitar un grupo baja la cuenta de elegidos y el número del botón.
  const antes = await elegidos(page);
  const include = page.getByRole('checkbox', { name: `Incluir el grupo ${planificado1.nrc}` });
  await expect(include).toBeChecked();
  await include.uncheck();
  await expect(include).not.toBeChecked();
  expect(await elegidos(page)).toBe(antes - 1);
  await expect(page.getByRole('button', { name: new RegExp(`^Abrir ${antes - 1} grupos?$`) })).toBeEnabled();

  // Cerrar matrícula: el abierto pasa a Cerrado.
  await page.getByRole('radio', { name: /Cerrar matrícula/ }).click();
  await expect(page).toHaveURL(/proceso=cierre/);
  await expect(grupoRow(page.getByRole('table', { name: 'Grupos que pasarán a Cerrado' }), abierto.nrc)).toBeVisible();

  // Iniciar clases y Finalizar: la vista previa del periodo, tenga o no grupos en ese estado.
  for (const [label, proceso] of [
    ['Iniciar clases', 'inicio'],
    ['Finalizar', 'finalizacion'],
  ] as const) {
    await page.getByRole('radio', { name: new RegExp(label) }).click();
    await expect(page).toHaveURL(new RegExp(`proceso=${proceso}`));
    await expect(
      page
        .getByText(periodo.nombre, { exact: true })
        .or(page.getByText(/No hay grupos en estado/))
        .first(),
    ).toBeVisible();
  }

  // Nada se ejecutó: los grupos siguen en su estado.
  await page.getByRole('radio', { name: /Abrir matrícula/ }).click();
  await expect(grupoRow(aAbrir, planificado1.nrc)).toBeVisible();
});
