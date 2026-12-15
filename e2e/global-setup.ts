import { API_ORIGIN, type Rol, seedPassword } from './support/api';
import {
  createSession,
  SEED_ACCOUNTS,
  saveSessions,
  type StoredSession,
  toStoredSession,
  tryLogin,
} from './support/session';

/**
 * Preparación de la corrida (SPEC-19-e2e): la contraseña de las cuentas de prueba existe, la API responde
 * y se inicia sesión una vez por rol (decisión 3). Si falta algo, la corrida termina aquí con un mensaje
 * claro, antes de la primera prueba.
 */
export default async function globalSetup(): Promise<void> {
  if (!process.env['E2E_PASSWORD']) {
    throw new Error(
      'Falta E2E_PASSWORD: la contraseña de las cuentas de prueba (TestData:Password de la API). ' +
        'Defínala como variable de entorno o en e2e/.env (vea e2e/.env.example).',
    );
  }

  try {
    const response = await fetch(`${API_ORIGIN}/health`);
    if (!response.ok) throw new Error(`respondió ${response.status}`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `La API no responde en ${API_ORIGIN} (${reason}). Arránquela con la base sembrada ` +
        '(TestData:Enabled) antes de correr las pruebas e2e.',
      { cause: error },
    );
  }

  // En serie: son 3 de los 10 inicios de sesión por minuto que acepta la API.
  const sessions = {} as Record<Rol, StoredSession>;
  for (const [rol, correo] of Object.entries(SEED_ACCOUNTS) as [Rol, string][]) {
    if (rol === 'Administrador') {
      sessions[rol] = await administradorSession(correo);
      continue;
    }
    sessions[rol] = await createSession(correo, seedPassword());
  }
  saveSessions(sessions);
}

/**
 * El administrador de las pruebas es el propietario de la API, que se crea con `AdminSeed:Password` y no con
 * `TestData:Password` (decisión 3 de SPEC-20-modo-demo). En desarrollo las dos llevan el mismo valor; si no
 * coinciden, la corrida termina aquí con la causa, en lugar de fallar en cada prueba del administrador.
 */
async function administradorSession(correo: string): Promise<StoredSession> {
  const token = await tryLogin(correo, seedPassword());
  if (token === null) {
    throw new Error(
      `${correo} no inicia sesión con E2E_PASSWORD. Es el propietario del sistema: la API lo crea con ` +
        'AdminSeed:Password, no con TestData:Password. En los user-secrets de la API, las dos deben llevar ' +
        'el mismo valor que E2E_PASSWORD; si se cambió después de crear la base, recréela.',
    );
  }
  return toStoredSession(token);
}
