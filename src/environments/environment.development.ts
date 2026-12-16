import { version } from '../../package.json';

// Reemplaza a environment.ts en desarrollo (fileReplacements de angular.json).
export const environment = {
  apiUrl: 'http://localhost:5022/api/v1',
  // El plazo de las peticiones a la API (REQUEST_TIMEOUT, §3.1).
  requestTimeout: 30_000,
  instituteName: 'Instituto de Cursos Libres',
  version,
};
