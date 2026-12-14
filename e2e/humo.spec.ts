import type { Page } from '@playwright/test';
import type { Rol } from './support/api';
import { expect, test } from './support/fixtures';

/**
 * Prueba de humo de la sesión por rol (T2 de SPEC-19-e2e, decisión 3): la sesión de la preparación global,
 * escrita en `sessionStorage`, la toma `SessionService` como propia. Si su forma cambia, falla aquí.
 */
const HOME: Record<Rol, { path: string; title: string }> = {
  Administrador: { path: '/grupos', title: 'Grupos' },
  Profesor: { path: '/mis-grupos', title: 'Mis grupos' },
  Estudiante: { path: '/mis-matriculas', title: 'Mis matrículas' },
};

async function expectHome(page: Page, rol: Rol, nombre: string | null): Promise<void> {
  await test.step('llega a su página de inicio sin pasar por el inicio de sesión', async () => {
    await page.goto('/');
    await expect(page).toHaveURL(HOME[rol].path);
    await expect(page.getByRole('heading', { level: 1, name: HOME[rol].title })).toBeVisible();
  });

  await test.step('el menú de la cuenta muestra su nombre', async () => {
    await page.getByRole('button', { name: 'Menú de usuario' }).click();
    await expect(page.getByRole('menu')).toContainText(nombre ?? rol);
    await page.keyboard.press('Escape');
  });

  await test.step('recargar mantiene la sesión', async () => {
    await page.reload();
    await expect(page).toHaveURL(HOME[rol].path);
    await expect(page.getByRole('button', { name: 'Menú de usuario' })).toBeVisible();
  });
}

test('el administrador entra con su sesión', async ({ asAdministrador, sessions }) => {
  await expectHome(asAdministrador, 'Administrador', sessions.Administrador.nombre);
});

test('el profesor entra con su sesión', async ({ asProfesor, sessions }) => {
  await expectHome(asProfesor, 'Profesor', sessions.Profesor.nombre);
});

test('el estudiante entra con su sesión', async ({ asEstudiante, sessions }) => {
  await expectHome(asEstudiante, 'Estudiante', sessions.Estudiante.nombre);
});
