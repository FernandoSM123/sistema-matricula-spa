import { type Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { expectStableRowHeights, field } from './support/form-checks';
import { unique } from './support/unique';

/**
 * El administrador y un estudiante (`V-15` a `V-17`): registrarlo, con la validación de la cédula y el alto
 * de su fila; ver su detalle, editarlo y desactivarlo. El estudiante es nuevo en cada corrida.
 */

/** El aviso de éxito (`MatSnackBar`). */
function notification(page: Page, text: string) {
  return page.locator('mat-snack-bar-container').getByText(text);
}

/** Un dato del detalle, por su rótulo (`<dt>`). */
function detailValue(page: Page, label: string) {
  return page
    .locator('dl.data > div')
    .filter({ has: page.locator('dt', { hasText: label }) })
    .locator('dd');
}

test('el administrador registra un estudiante, lo edita y lo desactiva', async ({ asAdministrador: page }) => {
  // La API responde al registro después de intentar enviar la contraseña temporal por correo.
  test.setTimeout(90_000);
  await page.goto('/estudiantes/nuevo');
  await expect(page.getByRole('heading', { level: 1, name: 'Registrar estudiante' })).toBeVisible();

  // Cédula, Fecha de nacimiento, Nombre y Apellidos comparten fila; la fecha es opcional y no muestra error.
  await expectStableRowHeights(field(page, 'Cédula'), async () => {
    await field(page, 'Cédula').fill('E2E 12/34');
    await page.getByRole('button', { name: 'Registrar estudiante' }).click();
  });
  await expect(page.getByText('La cédula solo admite letras, números y guiones.', { exact: true })).toBeVisible();
  for (const message of [
    'Indique el nombre.',
    'Indique los apellidos.',
    'Indique el correo.',
    'Indique el teléfono.',
  ]) {
    await expect(page.getByText(message, { exact: true })).toBeVisible();
  }
  await expect(page).toHaveURL('/estudiantes/nuevo');

  const cedula = unique();
  const nombre = 'Ana';
  const apellidos = `Pruebas ${cedula}`;
  await field(page, 'Cédula').fill(cedula);
  await field(page, 'Nombre').fill(nombre);
  await field(page, 'Apellidos').fill(apellidos);
  await field(page, 'Correo').fill(`${cedula.toLowerCase()}@prueba.test`);
  await field(page, 'Teléfono').fill('8888-1234');
  await page.getByRole('button', { name: 'Registrar estudiante' }).click();

  // El aviso, primero: dura 5 s desde que se guarda, y el detalle puede tardar en cargar.
  await expect(notification(page, 'Estudiante registrado')).toBeVisible({ timeout: 45_000 });
  await expect(page).toHaveURL(/\/estudiantes\/\d+$/);
  await expect(page.getByRole('heading', { level: 1, name: `${nombre} ${apellidos}` })).toBeVisible();
  await expect(detailValue(page, 'Cédula')).toHaveText(cedula);
  await expect(detailValue(page, 'Teléfono')).toHaveText('8888-1234');
  await expect(detailValue(page, 'Estado')).toHaveText('Activo');

  await page.getByRole('link', { name: 'Editar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Editar estudiante' })).toBeVisible();
  await expect(field(page, 'Teléfono')).toHaveValue('8888-1234');
  await field(page, 'Teléfono').fill('8888-5678');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(notification(page, 'Cambios guardados')).toBeVisible();
  await expect(detailValue(page, 'Teléfono')).toHaveText('8888-5678');

  await page.getByRole('button', { name: 'Desactivar' }).click();
  const dialog = page.getByRole('dialog', { name: `¿Desactivar a ${nombre} ${apellidos}?` });
  await dialog.getByRole('button', { name: 'Desactivar estudiante' }).click();
  await expect(notification(page, 'Estudiante desactivado')).toBeVisible();
  await expect(detailValue(page, 'Estado')).toHaveText('Inactivo');
  await expect(page.getByRole('button', { name: 'Reactivar' })).toBeVisible();
});
