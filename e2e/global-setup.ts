/** La API de desarrollo (`environments/`); Playwright no la arranca (supuesto 1 de SPEC-19-e2e). */
export const API_ORIGIN = 'http://localhost:5022';

/**
 * Preparación de la corrida: la contraseña de las cuentas de prueba existe y la API responde.
 * Si falta algo, la corrida termina aquí con un mensaje claro, antes de la primera prueba.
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
}
