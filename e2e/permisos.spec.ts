import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

/** Las opciones del menú principal de cada rol, en orden (§2.3 de los requerimientos, `nav-items.ts`). */
const MENU = {
  Visitante: ['Oferta académica', 'Iniciar sesión', 'Registrarse'],
  Estudiante: ['Mis matrículas', 'Mi horario', 'Oferta académica', 'Cursos'],
  Profesor: ['Mis grupos', 'Mi horario', 'Oferta académica', 'Cursos', 'Aulas'],
  Administrador: [
    'Grupos',
    'Cambios de estado',
    'Cursos',
    'Periodos',
    'Aulas',
    'Oferta académica',
    'Estudiantes',
    'Profesores',
    'Administradores',
    'Auditoría',
    'Errores',
  ],
};

async function expectMenu(page: Page, items: string[]): Promise<void> {
  await expect(page.getByRole('navigation', { name: 'Menú principal' }).getByRole('link')).toHaveText(items);
}

async function expectForbidden(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1, name: 'No tiene permiso para ver esta página' })).toBeVisible();
}

test.describe('Menú por rol (§2.3)', () => {
  test('el visitante', async ({ page }) => {
    await page.goto('/oferta');
    await expectMenu(page, MENU.Visitante);
  });

  test('el estudiante', async ({ asEstudiante: page }) => {
    await page.goto('/');
    await expectMenu(page, MENU.Estudiante);
  });

  test('el profesor', async ({ asProfesor: page }) => {
    await page.goto('/');
    await expectMenu(page, MENU.Profesor);
  });

  test('el administrador', async ({ asAdministrador: page }) => {
    await page.goto('/');
    await expectMenu(page, MENU.Administrador);
  });
});

test.describe('Rutas de otro rol (V-10)', () => {
  test('el estudiante no registra cursos', async ({ asEstudiante: page }) => {
    await expectForbidden(page, '/cursos/nuevo');
  });

  test('el profesor no ve la auditoría', async ({ asProfesor: page }) => {
    await expectForbidden(page, '/auditoria');
  });

  test('el administrador no tiene matrículas propias', async ({ asAdministrador: page }) => {
    await expectForbidden(page, '/mis-matriculas');
  });
});
