import { expect, test } from '@playwright/test';

// Prueba trivial de T1 (SPEC-19-e2e): la infraestructura corre. La reemplaza el flujo de la oferta en T4.
test('un visitante abre la oferta académica', async ({ page }) => {
  await page.goto('/oferta');
  await expect(page.getByRole('heading', { level: 1, name: 'Oferta académica' })).toBeVisible();
});
