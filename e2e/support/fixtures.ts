import { test as base, type Page } from '@playwright/test';
import type { Rol } from './api';
import { readSessions, type StoredSession, useSession } from './session';

export { expect } from '@playwright/test';

interface Fixtures {
  /** La sesión de las tres cuentas de la siembra, de la preparación global (decisión 3 de SPEC-19-e2e). */
  sessions: Record<Rol, StoredSession>;
  /** La página con la sesión del administrador inicial (`admin@instituto.local`). */
  asAdministrador: Page;
  /** La página con la sesión de `profesor1@prueba.test`. */
  asProfesor: Page;
  /** La página con la sesión de `estudiante1@prueba.test`. */
  asEstudiante: Page;
  /** El token del administrador, para preparar datos por la API (`api-data.ts`). */
  adminToken: string;
}

/** `test` de Playwright con las sesiones por rol. Las pruebas lo importan de aquí, no de `@playwright/test`. */
export const test = base.extend<Fixtures>({
  // eslint-disable-next-line no-empty-pattern -- Playwright exige desestructurar las dependencias del fixture.
  sessions: async ({}, use) => {
    await use(readSessions());
  },
  asAdministrador: async ({ page, sessions }, use) => {
    await useSession(page, sessions.Administrador);
    await use(page);
  },
  asProfesor: async ({ page, sessions }, use) => {
    await useSession(page, sessions.Profesor);
    await use(page);
  },
  asEstudiante: async ({ page, sessions }, use) => {
    await useSession(page, sessions.Estudiante);
    await use(page);
  },
  adminToken: async ({ sessions }, use) => {
    await use(sessions.Administrador.accessToken);
  },
});
