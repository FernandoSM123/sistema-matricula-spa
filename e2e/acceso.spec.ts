import type { Page } from '@playwright/test';
import { type Rol, seedPassword } from './support/api';
import { e2eEstudianteSession, getEstudianteCedula } from './support/api-data';
import { expect, test } from './support/fixtures';
import { expectStableRowHeights, field } from './support/form-checks';
import { SEED_ACCOUNTS, useSession } from './support/session';
import { unique } from './support/unique';

/** La página de inicio de cada rol (§2.2 de los requerimientos). */
const HOME: Record<Rol, string> = {
  Administrador: '/grupos',
  Profesor: '/mis-grupos',
  Estudiante: '/mis-matriculas',
};

/**
 * Llena y envía `V-02`. Cada envío cuenta para el límite de 10 inicios de sesión por minuto por IP: ante el
 * `429`, hace lo que haría una persona (RUI-03): espera a que termine la cuenta regresiva y envía de nuevo.
 */
async function submitLogin(page: Page, correo: string, contrasena: string): Promise<void> {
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

test.describe('Inicio de sesión (V-02)', () => {
  for (const rol of Object.keys(HOME) as Rol[]) {
    test(`el ${rol.toLowerCase()} inicia sesión y llega a su página de inicio`, async ({ page }) => {
      await page.goto('/iniciar-sesion');
      await submitLogin(page, SEED_ACCOUNTS[rol], seedPassword());
      await expect(page).toHaveURL(HOME[rol]);
      await expect(page.getByRole('button', { name: 'Menú de usuario' })).toBeVisible();
    });
  }

  test('con credenciales inválidas muestra el mensaje de la API y no conserva la contraseña', async ({ page }) => {
    await page.goto('/iniciar-sesion');
    // Un correo que no existe: así no se acumulan intentos fallidos sobre una cuenta real.
    await submitLogin(page, `${unique().toLowerCase()}@prueba.test`, 'Incorrecta1');
    await expect(page.getByRole('alert')).toContainText('Correo o contraseña incorrectos.');
    await expect(page).toHaveURL(/\/iniciar-sesion/);
    await expect(field(page, 'Contraseña')).toHaveValue('');
  });

  test('con los campos vacíos marca los dos sin llamar a la API', async ({ page }) => {
    let calls = 0;
    page.on('request', (request) => {
      if (request.url().includes('/auth/login')) calls++;
    });
    await page.goto('/iniciar-sesion');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Indique el correo.')).toBeVisible();
    await expect(page.getByText('Indique la contraseña.')).toBeVisible();
    expect(calls).toBe(0);
  });

  test('una ruta protegida pide sesión y vuelve a ella después del login', async ({ page }) => {
    await page.goto('/cursos');
    await expect(page).toHaveURL(/\/iniciar-sesion\?volver=%2Fcursos$/);
    await submitLogin(page, SEED_ACCOUNTS.Administrador, seedPassword());
    await expect(page).toHaveURL('/cursos');
    await expect(page.getByRole('heading', { level: 1, name: 'Cursos' })).toBeVisible();
  });
});

/**
 * Llena y envía `V-05`. El registro acepta 10 por cada 15 minutos por IP (decisión 6): unas 5 corridas
 * de la suite. Si se pasa, la prueba falla con ese motivo en lugar de esperar los minutos que pide la API.
 */
async function submitSignUp(page: Page, id: string, cedula: string, correo: string): Promise<void> {
  await page.goto('/registro');
  await field(page, 'Cédula').fill(cedula);
  await field(page, 'Nombre').fill('Prueba');
  await field(page, 'Apellidos').fill(`E2E ${id}`);
  await field(page, 'Teléfono').fill('8888-0000');
  await field(page, 'Correo').fill(correo);
  await field(page, 'Contraseña').fill(`Clave${id}`);
  await field(page, 'Confirmar contraseña').fill(`Clave${id}`);
  const response = page.waitForResponse((r) => r.url().endsWith('/estudiantes/registro'));
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  const status = (await response).status();
  if (status === 429) {
    const seconds = Number((await response).headers()['retry-after'] ?? '900');
    throw new Error(
      `La API ya recibió 10 registros en 15 minutos desde esta IP (el límite del registro público). ` +
        `Espere ${Math.ceil(seconds / 60)} min o corra las pruebas sin acceso.spec.ts.`,
    );
  }
}

test.describe('Registro de estudiante (V-05)', () => {
  test('valida en el cliente sin cambiar el alto de las filas', async ({ page }) => {
    await page.goto('/registro');

    await test.step('los obligatorios, al intentar enviar', async () => {
      await expectStableRowHeights(field(page, 'Cédula'), () =>
        page.getByRole('button', { name: 'Crear cuenta' }).click(),
      );
      await expect(page.getByText('Indique la cédula.')).toBeVisible();
      await expect(page.getByText('Indique el nombre.')).toBeVisible();
    });

    await test.step('la política de contraseñas (RN-26) y la confirmación', async () => {
      await field(page, 'Contraseña').fill('corta');
      await field(page, 'Confirmar contraseña').fill('otra');
      await field(page, 'Confirmar contraseña').blur();
      await expect(page.getByText('Use al menos 8 caracteres, con una mayúscula y un número.')).toBeVisible();
      await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible();
    });
  });

  test('un registro correcto abre el inicio de sesión con el correo escrito', async ({ page }) => {
    const id = unique();
    const correo = `${id.toLowerCase()}@prueba.test`;
    await submitSignUp(page, id, id, correo);

    await expect(page).toHaveURL(/\/iniciar-sesion/);
    await expect(field(page, 'Correo')).toHaveValue(correo);
  });

  test('una cédula ya registrada da 409 RN-21 con los enlaces de la cuenta', async ({ page, adminToken, sessions }) => {
    // La de estudiante1, sin registrar a nadie: el registro acepta 10 por cada 15 minutos (decisión 6).
    const personaId = sessions.Estudiante.personaId;
    if (personaId === null) throw new Error('La sesión de estudiante1 no trae su personaId.');
    const cedula = await getEstudianteCedula(adminToken, personaId);
    const id = unique();
    await submitSignUp(page, id, cedula, `${id.toLowerCase()}@prueba.test`);

    const alert = page.getByRole('alert').filter({ hasText: 'Ya existe una cuenta con esa cédula o ese correo.' });
    await expect(alert).toBeVisible();
    await expect(alert.getByRole('link', { name: 'Iniciar sesión' })).toBeVisible();
    await expect(alert.getByRole('link', { name: 'Recuperar contraseña' })).toBeVisible();
  });
});

test.describe('Cierre de sesión (RFF-04)', () => {
  test('cierra la sesión, abre la oferta con el aviso y vuelve a pedir sesión', async ({ page }) => {
    // La cuenta de las pruebas: cerrar sesión termina todas las sesiones de la cuenta (RN-52, supuesto 4).
    await useSession(page, await e2eEstudianteSession());
    await page.goto('/mis-matriculas');

    await page.getByRole('button', { name: 'Menú de usuario' }).click();
    await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/oferta/);
    await expect(page.getByText('Cerró sesión. La sesión se cerró en todos sus dispositivos.')).toBeVisible();

    await page.goto('/mis-matriculas');
    await expect(page).toHaveURL(/\/iniciar-sesion\?volver=/);
  });
});

test.describe('Cambio obligatorio (V-03)', () => {
  // @semilla: estudiante2 tiene la temporal de la siembra, y después de este cambio ya no (supuesto 3).
  test('el estudiante con temporal define su contraseña y llega a su inicio @semilla', async ({ page }) => {
    await page.goto('/iniciar-sesion');
    await submitLogin(page, 'estudiante2@prueba.test', seedPassword());
    await expect(page).toHaveURL(/\/cambio-obligatorio/);

    const nueva = `${seedPassword()}N1`;
    await field(page, 'Contraseña nueva').fill(nueva);
    await field(page, 'Confirmar contraseña').fill(nueva);
    await page.getByRole('button', { name: 'Guardar contraseña' }).click();
    await expect(page).toHaveURL(HOME.Estudiante);
  });
});
