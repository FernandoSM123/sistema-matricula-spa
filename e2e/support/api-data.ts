import { apiFetch, seedPassword } from './api';
import { type StoredSession, toStoredSession, tryLogin } from './session';
import { unique } from './unique';

/**
 * Los datos que preparan las pruebas por la API (decisión 2 de SPEC-19-e2e): con nombres únicos, para que
 * la suite se repita sin volver a sembrar. Cada tarea agrega lo suyo.
 */

/**
 * La cuenta de estudiante propia de las pruebas (decisión 6 de SPEC-19-e2e). El registro público acepta 10
 * por cada 15 minutos por IP, así que no se registra un estudiante por prueba: esta cuenta se registra la
 * primera vez y después se reutiliza. Su contraseña es la de la siembra.
 */
export const E2E_ESTUDIANTE = {
  cedula: 'E2E-ESTUDIANTE',
  nombre: 'Estudiante',
  apellidos: 'Pruebas E2E',
  correo: 'e2e.estudiante@prueba.test',
} as const;

/**
 * Una sesión nueva de la cuenta de las pruebas, registrándola antes si no existe (después de volver a
 * sembrar). Cada llamada es un inicio de sesión, y solo la primera vez, un registro.
 */
export async function e2eEstudianteSession(): Promise<StoredSession> {
  const contrasena = seedPassword();
  let token = await tryLogin(E2E_ESTUDIANTE.correo, contrasena);
  if (token === null) {
    await apiFetch('/estudiantes/registro', {
      method: 'POST',
      body: {
        ...E2E_ESTUDIANTE,
        telefono: '8888-0000',
        fechaNacimiento: null,
        direccion: null,
        contrasena,
        confirmacion: contrasena,
      },
    });
    token = await tryLogin(E2E_ESTUDIANTE.correo, contrasena);
    if (token === null) throw new Error(`${E2E_ESTUDIANTE.correo} no puede iniciar sesión después de registrarse.`);
  }
  return toStoredSession(token);
}

/** La cédula de un estudiante (`GET /estudiantes/{id}`), por ejemplo para provocar un `409 RN-21`. */
export async function getEstudianteCedula(token: string, estudianteId: number): Promise<string> {
  const estudiante = await apiFetch<{ cedula: string }>(`/estudiantes/${estudianteId}`, { token });
  return estudiante.cedula;
}

/** Lo que se usa de `CursoResponse`. */
export interface Curso {
  id: number;
  codigo: string;
  nombre: string;
}

/** `POST /cursos` como administrador: un curso activo, con código y nombre únicos. */
export async function createCurso(token: string): Promise<Curso> {
  const codigo = unique();
  return apiFetch<Curso>('/cursos', {
    method: 'POST',
    token,
    body: {
      codigo,
      nombre: `Curso ${codigo}`,
      descripcion: null,
      duracionHoras: 40,
      costo: 0,
      nivel: 'Basico',
    },
  });
}
