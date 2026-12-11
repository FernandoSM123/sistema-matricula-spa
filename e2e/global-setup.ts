import { API_ORIGIN, type Rol, seedPassword } from './support/api';
import { createSession, SEED_ACCOUNTS, saveSessions, type StoredSession } from './support/session';

/**
 * Preparación de la corrida (SPEC-19-e2e): la contraseña de las cuentas de prueba existe, la API responde
 * y se inicia sesión una vez por rol (decisión 3). Si falta algo, la corrida termina aquí con un mensaje
 * claro, antes de la primera prueba.
 */
export default async function globalSetup(): Promise<void> {
  if (!process.env['E2E_PASSWORD']) {
    throw new Error(
      'Falta E2E_PASSWORD: la contraseña de las cuentas de prueba (DatosPrueba:Contrasena de la API). ' +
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
        '(DatosPrueba:Habilitado) antes de correr las pruebas e2e.',
      { cause: error },
    );
  }

  // En serie: son 3 de los 10 inicios de sesión por minuto que acepta la API.
  const sessions = {} as Record<Rol, StoredSession>;
  for (const [rol, correo] of Object.entries(SEED_ACCOUNTS) as [Rol, string][]) {
    sessions[rol] = await createSession(correo, seedPassword());
  }
  saveSessions(sessions);
}
