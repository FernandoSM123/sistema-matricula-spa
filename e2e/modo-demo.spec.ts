import type { Browser, Locator, Page } from '@playwright/test';
import { API_URL, demoPassword, type Rol } from './support/api';
import { expect, test } from './support/fixtures';
import { submitLogin } from './support/login-form';
import { DEMO_ACCOUNTS, SEED_ACCOUNTS, tryLogin } from './support/session';

/**
 * Las cuentas de demostración (RF-62, RN-53, RN-52; SPEC-20-modo-demo, Alcance 4). Entran por `V-02`, como
 * cualquier usuario, con `E2E_DEMO_PASSWORD` (la de `Demo:Password`). Sin esa variable, o si la API no tiene
 * las cuentas (`Demo:Enabled`), las pruebas se saltan.
 */

const NOTE = 'Esta es una cuenta de demostración: no se puede modificar.';

/** La página de inicio de cada rol (§2.2 de los requerimientos). */
const HOME: Record<Rol, string> = {
  Administrador: '/grupos',
  Profesor: '/mis-grupos',
  Estudiante: '/mis-matriculas',
};

let available = false;

test.beforeAll(async () => {
  const password = demoPassword();
  // Un solo inicio de sesión de los 10 por minuto: confirma que la API tiene las cuentas demo.
  available = password !== null && (await tryLogin(DEMO_ACCOUNTS.Administrador, password)) !== null;
});

test.beforeEach(() => {
  test.skip(!available, 'Sin E2E_DEMO_PASSWORD o sin las cuentas de demostración en la API (Demo:Enabled).');
});

/** Entra con la cuenta demo del rol por el formulario y espera su página de inicio. */
async function loginDemo(page: Page, rol: Rol): Promise<void> {
  await page.goto('/iniciar-sesion');
  await submitLogin(page, DEMO_ACCOUNTS[rol], demoPassword()!);
  await expect(page).toHaveURL(HOME[rol]);
}

/** Las opciones del menú de acciones de una fila. */
async function rowActions(page: Page, row: Locator): Promise<string[]> {
  await row.getByRole('button', { name: /^Acciones de / }).click();
  const items = await page.getByRole('menuitem').allTextContents();
  await page.keyboard.press('Escape');
  return items.map((text) => text.trim());
}

test.describe('Cuentas de demostración (SPEC-20-modo-demo)', () => {
  test('el administrador demo ve su cuenta y la del propietario con su marca y sin acciones de cuenta', async ({
    page,
  }) => {
    await loginDemo(page, 'Administrador');

    await page.goto('/administradores?search=demo.local');
    const own = page.getByRole('row').filter({ hasText: DEMO_ACCOUNTS.Administrador });
    await expect(own).toContainText('Demo');
    expect(await rowActions(page, own)).toEqual(['Ver detalle']);

    await page.goto(`/administradores?search=${SEED_ACCOUNTS.Administrador}`);
    const owner = page.getByRole('row').filter({ hasText: SEED_ACCOUNTS.Administrador });
    await expect(owner).toContainText('Propietario');
    expect(await rowActions(page, owner)).toEqual(['Ver detalle']);

    await page.goto(`/estudiantes?search=${DEMO_ACCOUNTS.Estudiante}`);
    const estudiante = page.getByRole('row').filter({ hasText: DEMO_ACCOUNTS.Estudiante });
    await expect(estudiante).toContainText('Demo');
    expect(await rowActions(page, estudiante)).toEqual(['Ver detalle']);

    await page.goto(`/administradores?search=${SEED_ACCOUNTS.Administrador}`);
    await owner.getByRole('button', { name: /^Acciones de / }).click();
    await page.getByRole('menuitem', { name: 'Ver detalle' }).click();
    await expect(page.getByText('solo la puede modificar él mismo')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Editar' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Eliminar' })).toHaveCount(0);
  });

  test('el estudiante demo no ve "Cambiar contraseña" ni en Mi perfil ni en el menú', async ({ page }) => {
    await loginDemo(page, 'Estudiante');

    await page.getByRole('button', { name: 'Menú de usuario' }).click();
    await expect(page.getByRole('menuitem', { name: 'Mi perfil' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Cambiar contraseña' })).toHaveCount(0);
    await page.getByRole('menuitem', { name: 'Mi perfil' }).click();

    await expect(page).toHaveURL('/mi-perfil');
    await expect(page.getByText(NOTE)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Cambiar contraseña' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Editar mis datos de contacto' })).toHaveCount(0);

    await page.goto('/cambiar-contrasena');
    await expect(page.getByText(NOTE)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver a Mi perfil' })).toBeVisible();
  });

  test('cerrar sesión en una ventana no cierra la otra de la misma cuenta demo (RN-52)', async ({ browser }) => {
    const first = await openWindow(browser);
    const second = await openWindow(browser);
    try {
      await loginDemo(first, 'Profesor');
      await loginDemo(second, 'Profesor');

      await first.getByRole('button', { name: 'Menú de usuario' }).click();
      await first.getByRole('menuitem', { name: 'Cerrar sesión' }).click();
      await expect(first).toHaveURL(/\/oferta/);
      await expect(first.getByText('Cerró sesión.', { exact: true })).toBeVisible();

      // La otra ventana sigue: su refresh token todavía vale, y la aplicación renueva con él (RN-51).
      const refreshToken = await second.evaluate(
        () =>
          (JSON.parse(sessionStorage.getItem('matricula.session') ?? '{}') as { refreshToken?: string }).refreshToken,
      );
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      expect(response.status).toBe(200);
    } finally {
      await first.context().close();
      await second.context().close();
    }
  });
});

/** Una ventana aparte, con su propio `sessionStorage`, como una ventana privada. */
async function openWindow(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  return context.newPage();
}
