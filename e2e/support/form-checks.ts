import { expect, type Locator } from '@playwright/test';

/**
 * La regla de la grilla de los formularios (`AGENTS.md`, `docs/arquitectura.md` §5.1): el error de un
 * campo no cambia el alto de los demás de su fila. Mide los `mat-form-field` del formulario que empiezan a
 * la misma altura que el del campo, provoca el error con `provokeError` y vuelve a medirlos.
 */
export async function expectStableRowHeights(field: Locator, provokeError: () => Promise<void>): Promise<void> {
  const own = field.locator('xpath=ancestor::mat-form-field[1]');
  const fields = field.locator('xpath=ancestor::form[1]').locator('mat-form-field');

  const ownBox = await own.boundingBox();
  if (ownBox === null) throw new Error('El campo no está visible.');

  const row: number[] = [];
  const before: number[] = [];
  for (let i = 0; i < (await fields.count()); i++) {
    const box = await fields.nth(i).boundingBox();
    const isOwn = await fields.nth(i).evaluate((node, ownNode) => node === ownNode, await own.elementHandle());
    if (box !== null && !isOwn && Math.abs(box.y - ownBox.y) < 2) {
      row.push(i);
      before.push(Math.round(box.height));
    }
  }

  await provokeError();
  await expect(own.locator('mat-error')).toBeVisible();

  const after: number[] = [];
  for (const i of row) after.push(Math.round((await fields.nth(i).boundingBox())?.height ?? -1));
  expect(after, 'el alto de los demás campos de la fila').toEqual(before);
}
