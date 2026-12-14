import { createCurso } from './support/api-data';
import { expect, test } from './support/fixtures';

/**
 * `V-36` a `V-38` como administrador: la auditoría de un curso que crea la prueba, y el detalle de uno de
 * los errores de prueba de la siembra (marcados `[DATO DE PRUEBA]`, `RegistroErrorSeeder` de la API).
 */

test('la auditoría muestra la creación de un curso, con su autor y sus valores', async ({
  asAdministrador: page,
  adminToken,
}) => {
  const curso = await createCurso(adminToken);
  await page.goto(`/cursos/${curso.id}`);
  await page.getByRole('link', { name: 'Ver historial de cambios' }).click();

  await expect(page).toHaveURL(/\/auditoria\?/);
  await expect(page.getByRole('heading', { level: 1, name: 'Auditoría' })).toBeVisible();
  const registro = page
    .getByRole('button')
    .filter({ hasText: 'Creación' })
    .filter({ hasText: `Curso #${curso.id}` });
  await expect(registro).toHaveCount(1);
  await expect(registro).toContainText('admin@instituto.local');

  await registro.click();
  const cambios = page.locator('table.changes');
  await expect(cambios.getByRole('row').filter({ hasText: 'Código' })).toContainText(curso.codigo);
  await expect(cambios.getByRole('row').filter({ hasText: 'Nombre' })).toContainText(curso.nombre);
});

test('un error de prueba de la siembra se abre desde el listado', async ({ asAdministrador: page }) => {
  await page.goto('/errores');
  await expect(page.getByRole('heading', { level: 1, name: 'Errores' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Buscar' }).fill('[DATO DE PRUEBA]');
  // Sin filtro, la lista ya muestra errores de prueba: se espera el resultado de la búsqueda antes de abrir
  // el menú de una fila, o la lista se redibuja con el menú abierto.
  const searched = page.waitForResponse((r) => r.url().includes('/errores?') && r.url().includes('search='));
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await searched;
  await expect(page).toHaveURL(/search=/);

  const row = page
    .getByRole('table', { name: 'Errores' })
    .getByRole('row')
    .filter({ hasText: '[DATO DE PRUEBA]' })
    .first();
  const descripcion = ((await row.getByRole('cell').nth(2).textContent()) ?? '').trim();
  expect(descripcion).toContain('[DATO DE PRUEBA]');

  await row.getByRole('button', { name: `Acciones del error: ${descripcion}` }).click();
  await page.getByRole('menuitem', { name: 'Ver detalle' }).click();
  await expect(page).toHaveURL(/\/errores\/\d+$/);
  await expect(page.getByRole('heading', { level: 1, name: descripcion })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Datos del error' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Detalle técnico' })).toBeVisible();
});
