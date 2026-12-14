import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Un campo de texto, correo, teléfono o contraseña por su rótulo exacto. `getByLabel` no sirve: también
 * encuentra los botones cuyo nombre contiene el rótulo, como "Mostrar confirmar contraseña".
 */
export function field(page: Page | Locator, label: string): Locator {
  return page.getByRole('textbox', { name: label, exact: true });
}

/**
 * La regla de la grilla de los formularios (`AGENTS.md`, `docs/arquitectura.md` §5.1): el error de un
 * campo no estira los demás de su fila. Mide los `mat-form-field` del formulario que empiezan a la misma
 * altura que el del campo, provoca el error con `provokeError` y compara los que quedaron **sin error**:
 * los que muestran el suyo pueden crecer.
 */
export async function expectStableRowHeights(input: Locator, provokeError: () => Promise<void>): Promise<void> {
  const own = input.locator('xpath=ancestor::mat-form-field[1]');
  const fields = input.locator('xpath=ancestor::form[1]').locator('mat-form-field');

  const ownBox = await own.boundingBox();
  if (ownBox === null) throw new Error('El campo no está visible.');
  const ownHandle = await own.elementHandle();

  const row: { index: number; height: number }[] = [];
  for (let i = 0; i < (await fields.count()); i++) {
    const box = await fields.nth(i).boundingBox();
    const isOwn = await fields.nth(i).evaluate((node, ownNode) => node === ownNode, ownHandle);
    if (box !== null && !isOwn && Math.abs(box.y - ownBox.y) < 2) {
      row.push({ index: i, height: Math.round(box.height) });
    }
  }

  await provokeError();
  await expect(own.locator('mat-error')).toBeVisible();

  const withoutError = [];
  for (const { index, height } of row) {
    const other = fields.nth(index);
    if ((await other.locator('mat-error').count()) > 0) continue;
    withoutError.push({ before: height, after: Math.round((await other.boundingBox())?.height ?? -1) });
  }
  expect(withoutError.length, 'la fila tiene algún campo sin error para comparar').toBeGreaterThan(0);
  for (const { before, after } of withoutError) {
    expect(after, 'el alto de un campo sin error de la misma fila').toBe(before);
  }
}

/**
 * Elige una opción de un `mat-select` por su rótulo. Se abre con el teclado: con el campo vacío, el rótulo
 * flotante de Material queda encima del control y recibe el clic.
 */
export async function chooseOption(page: Page, label: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: label, exact: true }).press('Enter');
  await page.getByRole('option', { name: option, exact: true }).click();
}
