import { type Page } from '@playwright/test';
import { createCurso } from './support/api-data';
import { expect, test } from './support/fixtures';
import { chooseOption, expectStableRowHeights, field } from './support/form-checks';
import { unique } from './support/unique';

/**
 * El ciclo de un curso como administrador (`V-20` a `V-22`): registrar, el código repetido, editar con los
 * cambios sin guardar (RUI-09), desactivar y reactivar con el filtro "Estado", y eliminar. Cada prueba usa
 * un curso propio, creado por la pantalla o por la API.
 */

/** Los campos numéricos del formulario son `spinbutton`, no `textbox`. */
function numberField(page: Page, label: string) {
  return page.getByRole('spinbutton', { name: label, exact: true });
}

/** El aviso de éxito (`MatSnackBar`), que se anuncia en una región `status`. */
function notification(page: Page, text: string) {
  return page.locator('mat-snack-bar-container').getByText(text);
}

async function fillCurso(page: Page, data: { codigo: string; nombre: string }): Promise<void> {
  await field(page, 'Código').fill(data.codigo);
  await chooseOption(page, 'Nivel', 'Intermedio');
  await field(page, 'Nombre').fill(data.nombre);
  await numberField(page, 'Duración (horas)').fill('24');
  await numberField(page, 'Costo').fill('35000');
  await field(page, 'Descripción').fill('Curso de las pruebas e2e.');
}

test('registrar un curso: los errores del cliente, el alto de las filas y el detalle con su aviso', async ({
  asAdministrador: page,
}) => {
  await page.goto('/cursos/nuevo');
  await expect(page.getByRole('heading', { level: 1, name: 'Registrar curso' })).toBeVisible();

  // Con el nivel elegido, el error del código no debe estirar el nivel, que está en su misma fila. Hoy no
  // puede: el código ya tiene su texto de ayuda, que ocupa el lugar del error. La revisión queda por si
  // el formulario cambia; la que detecta la grilla rota es la de `V-05`, en acceso.spec.ts.
  await chooseOption(page, 'Nivel', 'Básico');
  await expectStableRowHeights(field(page, 'Código'), () =>
    page.getByRole('button', { name: 'Registrar curso' }).click(),
  );
  for (const message of ['Indique el código.', 'Indique el nombre.', 'Indique la duración.', 'Indique el costo.']) {
    await expect(page.getByText(message, { exact: true })).toBeVisible();
  }
  await expect(page).toHaveURL('/cursos/nuevo');

  const codigo = unique();
  const nombre = `Curso ${codigo}`;
  // El código se escribe en minúsculas y el formulario lo pasa a mayúsculas.
  await fillCurso(page, { codigo: codigo.toLowerCase(), nombre });
  await expect(field(page, 'Código')).toHaveValue(codigo);
  await page.getByRole('button', { name: 'Registrar curso' }).click();

  // El aviso, primero: dura 5 s desde que se guarda, y el detalle puede tardar en cargar.
  await expect(notification(page, 'Curso registrado')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: `${codigo} · ${nombre}` })).toBeVisible();
  await expect(page).toHaveURL(/\/cursos\/\d+$/);
  await expect(page.getByText('Intermedio', { exact: true })).toBeVisible();
  await expect(page.getByText('24 horas', { exact: true })).toBeVisible();
});

test('un código repetido muestra el 409 de la API y conserva lo escrito', async ({
  asAdministrador: page,
  adminToken,
}) => {
  const existente = await createCurso(adminToken);
  await page.goto('/cursos/nuevo');

  await fillCurso(page, { codigo: existente.codigo, nombre: `Otro ${existente.codigo}` });
  const response = page.waitForResponse((r) => r.url().endsWith('/cursos') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Registrar curso' }).click();
  expect((await response).status()).toBe(409);

  await expect(page.getByRole('alert')).toContainText(`Ya existe un curso con el código ${existente.codigo}.`);
  await expect(page).toHaveURL('/cursos/nuevo');
  await expect(field(page, 'Código')).toHaveValue(existente.codigo);
  await expect(field(page, 'Nombre')).toHaveValue(`Otro ${existente.codigo}`);
});

test('editar un curso, con la pregunta por los cambios sin guardar al salir', async ({
  asAdministrador: page,
  adminToken,
}) => {
  const curso = await createCurso(adminToken);
  await page.goto(`/cursos/${curso.id}/editar`);
  await expect(page.getByRole('heading', { level: 1, name: 'Editar curso' })).toBeVisible();
  await expect(field(page, 'Nombre')).toHaveValue(curso.nombre);

  // Salir con cambios pregunta; "Seguir editando" se queda con lo escrito.
  const nombre = `Editado ${curso.codigo}`;
  await field(page, 'Nombre').fill(nombre);
  await page.getByRole('navigation', { name: 'Migas de pan' }).getByRole('link', { name: 'Cursos' }).click();
  const dialog = page.getByRole('dialog', { name: '¿Descartar los cambios?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Seguir editando' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(`/cursos/${curso.id}/editar`);
  await expect(field(page, 'Nombre')).toHaveValue(nombre);

  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(notification(page, 'Cambios guardados')).toBeVisible();
  await expect(page).toHaveURL(`/cursos/${curso.id}`);
  await expect(page.getByRole('heading', { level: 1, name: `${curso.codigo} · ${nombre}` })).toBeVisible();

  // "Descartar cambios" sale sin guardar.
  await page.getByRole('link', { name: 'Editar' }).click();
  await expect(field(page, 'Nombre')).toHaveValue(nombre);
  await field(page, 'Nombre').fill('Un nombre que no se guarda');
  await page.getByRole('link', { name: 'Cancelar' }).click();
  await dialog.getByRole('button', { name: 'Descartar cambios' }).click();
  await expect(page).toHaveURL(`/cursos/${curso.id}`);
  await expect(page.getByRole('heading', { level: 1, name: `${curso.codigo} · ${nombre}` })).toBeVisible();
});

test('desactivar un curso, verlo en "Inactivos" y reactivarlo', async ({ asAdministrador: page, adminToken }) => {
  const curso = await createCurso(adminToken);
  await page.goto(`/cursos?search=${curso.codigo}`);
  const table = page.getByRole('table', { name: 'Cursos' });
  const row = table.getByRole('row').filter({ hasText: curso.codigo });
  await expect(row).toContainText('Activo');

  await row.getByRole('button', { name: `Acciones de ${curso.codigo}` }).click();
  await page.getByRole('menuitem', { name: 'Desactivar' }).click();
  const deactivate = page.getByRole('dialog', { name: `¿Desactivar el curso ${curso.codigo}?` });
  await deactivate.getByRole('button', { name: 'Desactivar curso' }).click();
  await expect(notification(page, 'Curso desactivado')).toBeVisible();
  // El listado muestra los activos: el curso sale.
  await expect(row).toHaveCount(0);

  await chooseOption(page, 'Estado', 'Inactivos');
  await expect(page).toHaveURL(/estado=Inactivos/);
  await expect(row).toContainText('Inactivo');

  await row.getByRole('button', { name: `Acciones de ${curso.codigo}` }).click();
  await page.getByRole('menuitem', { name: 'Reactivar' }).click();
  const reactivate = page.getByRole('dialog', { name: `¿Reactivar el curso ${curso.codigo}?` });
  await reactivate.getByRole('button', { name: 'Reactivar curso' }).click();
  await expect(notification(page, 'Curso reactivado')).toBeVisible();
  await expect(row).toHaveCount(0);

  await chooseOption(page, 'Estado', 'Activos');
  await expect(row).toContainText('Activo');
});

test('eliminar un curso sin grupos', async ({ asAdministrador: page, adminToken }) => {
  const curso = await createCurso(adminToken);
  await page.goto(`/cursos/${curso.id}`);
  await expect(page.getByRole('heading', { level: 1, name: `${curso.codigo} · ${curso.nombre}` })).toBeVisible();

  await page.getByRole('button', { name: 'Eliminar' }).click();
  const dialog = page.getByRole('dialog', { name: `¿Eliminar el curso ${curso.codigo}?` });
  await expect(dialog.getByText('Esta acción no se puede deshacer.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Eliminar curso' }).click();

  await expect(page).toHaveURL('/cursos');
  await expect(notification(page, 'Curso eliminado')).toBeVisible();
  await page.goto(`/cursos/${curso.id}`);
  await expect(page.getByText('El curso que busca no existe.')).toBeVisible();
});
