import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { field } from './form-checks';

/**
 * Llena y envía `V-02`. Cada envío cuenta para el límite de 10 inicios de sesión por minuto por IP: ante el
 * `429`, hace lo que haría una persona (RUI-03): espera a que termine la cuenta regresiva y envía de nuevo.
 */
export async function submitLogin(page: Page, correo: string, contrasena: string): Promise<void> {
  const button = page.getByRole('button', { name: 'Iniciar sesión' });
  for (let attempt = 1; attempt <= 2; attempt++) {
    await field(page, 'Correo').fill(correo);
    // Después de un error, la vista borra la contraseña (§4.5): se escribe en cada intento.
    await field(page, 'Contraseña').fill(contrasena);
    const response = page.waitForResponse((r) => r.url().endsWith('/auth/login'));
    await button.click();
    if ((await response).status() !== 429) return;

    await expect(page.getByRole('alert')).toContainText('Demasiados intentos.');
    test.info().setTimeout(test.info().timeout + 70_000);
    await expect(button).toBeEnabled({ timeout: 65_000 });
  }
}
