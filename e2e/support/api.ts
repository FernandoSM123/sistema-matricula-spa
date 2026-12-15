/**
 * La API de desarrollo, vista desde las pruebas (decisión 2 de SPEC-19-e2e). `e2e/` no importa nada de
 * `src/` (Alcance 7): los tipos que hacen falta se copian aquí, solo con los campos que se usan.
 */

/** El origen de la API (`environments/`). Playwright no la arranca (supuesto 1). */
export const API_ORIGIN = 'http://localhost:5022';
export const API_URL = `${API_ORIGIN}/api/v1`;

export type Rol = 'Administrador' | 'Profesor' | 'Estudiante';

/** `TokenResponse` de la API. */
export interface TokenResponse {
  accessToken: string;
  expiraEn: string;
  rol: Rol;
  debeCambiarContrasena: boolean;
  refreshToken: string | null;
  refreshExpiraEn: string | null;
}

/** Lo que se usa de `ProfileResponse` (`GET /me`). */
export interface ProfileResponse {
  usuarioId: number;
  personaId: number | null;
  datosPersonales: { nombre: string; apellidos: string } | null;
}

/** La contraseña de las cuentas de prueba (`TestData:Password`), que la preparación global comprueba. */
export function seedPassword(): string {
  const password = process.env['E2E_PASSWORD'];
  if (!password) throw new Error('Falta E2E_PASSWORD (vea e2e/.env.example).');
  return password;
}

/**
 * La contraseña de las cuentas de demostración (`Demo:Password` de la API), de `E2E_DEMO_PASSWORD`. Es
 * opcional: sin ella, `modo-demo.spec.ts` se salta (SPEC-20-modo-demo, Alcance 4).
 */
export function demoPassword(): string | null {
  return process.env['E2E_DEMO_PASSWORD'] || null;
}

/** Una petición a la API con `fetch`; con `token`, autenticada. Falla con el código y el cuerpo si no es 2xx. */
export async function apiFetch<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(init.token === undefined ? {} : { Authorization: `Bearer ${init.token}` }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) {
    throw new Error(`${init.method ?? 'GET'} ${path} respondió ${response.status}: ${await response.text()}`);
  }
  const text = await response.text();
  return (text === '' ? undefined : JSON.parse(text)) as T;
}
