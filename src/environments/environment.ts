import { version } from '../../package.json';

// Todo lo de este archivo llega al navegador: nunca van secretos (docs/arquitectura.md §11.3).
export const environment = {
  // La API publicada en Render (§3.1, SPEC-21-despliegue).
  apiUrl: 'https://sistema-matricula-api.onrender.com/api/v1',
  // El plazo de las peticiones a la API (REQUEST_TIMEOUT, §3.1): la API publicada tarda cerca de un
  // minuto en despertar (decisión 3 de SPEC-21-despliegue).
  requestTimeout: 90_000,
  // RUI-23
  instituteName: 'Instituto de Cursos Libres',
  version,
};
