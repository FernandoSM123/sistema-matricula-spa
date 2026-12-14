import { existsSync } from 'node:fs';
import { defineConfig, devices, type Project } from '@playwright/test';

// E2E_PASSWORD: de la variable de entorno o de e2e/.env, que no se versiona (Alcance 4).
if (existsSync('e2e/.env')) process.loadEnvFile('e2e/.env');

// Los procesos que corren las pruebas no reciben la línea de comandos, pero sí el entorno: la marca de
// --project se pasa por una variable, o no encontrarían el navegador elegido.
if (process.argv.some((arg) => arg.startsWith('--project'))) process.env['E2E_ALL_PROJECTS'] = '1';

const PROJECTS: Project[] = [
  { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  { name: 'webkit', use: { ...devices['Desktop Safari'] } },
];

/**
 * Pruebas e2e (SPEC-19-e2e): el SPA en un navegador real, contra la API en marcha.
 * La API no se arranca aquí: la preparación global comprueba que responde.
 */
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  // Supuesto 2: en serie, porque comparten las cuentas fijas de la siembra.
  workers: 1,
  // La API de desarrollo a veces tarda más de los 5 s por defecto en un listado (8 s medidos en Firefox,
  // T8): las comprobaciones esperan hasta 10 s.
  expect: { timeout: 10_000 },
  // Decisión 7: un reintento. La API de desarrollo a veces se detiene 10 s o más; una prueba que pasa al
  // segundo intento queda como "flaky" en la salida y en el reporte, con el trace del primero.
  retries: 1,
  fullyParallel: false,
  forbidOnly: true,
  // Supuesto 3: lo que consume la siembra solo corre con --grep @semilla.
  grepInvert: process.argv.some((arg) => arg.includes('@semilla')) ? undefined : /@semilla/,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    locale: 'es-CR',
    timezoneId: 'America/Costa_Rica',
    // Solo cuando una prueba falla: el trace guarda el token y lo escrito en los campos.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  // Decisión 4: Chromium por defecto; Firefox y WebKit solo con --project.
  projects: process.env['E2E_ALL_PROJECTS'] === '1' ? PROJECTS : PROJECTS.slice(0, 1),
  webServer: {
    command: 'pnpm start',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
