import { apiFetch } from './api';
import { unique } from './unique';

/**
 * Los datos que preparan las pruebas por la API (decisión 2 de SPEC-19-e2e): con nombres únicos, para que
 * la suite se repita sin volver a sembrar. Cada tarea agrega lo suyo.
 */

/** Un estudiante registrado por la prueba, con su propia contraseña (supuesto 4). */
export interface RegisteredEstudiante {
  cedula: string;
  nombre: string;
  apellidos: string;
  correo: string;
  contrasena: string;
}

/** `POST /estudiantes/registro` (RF-01), anónimo: el estudiante define su contraseña (RN-26). */
export async function registerEstudiante(): Promise<RegisteredEstudiante> {
  const id = unique();
  const estudiante: RegisteredEstudiante = {
    cedula: id,
    nombre: 'Prueba',
    apellidos: `E2E ${id}`,
    correo: `${id.toLowerCase()}@prueba.test`,
    contrasena: `Clave${id}`,
  };
  await apiFetch('/estudiantes/registro', {
    method: 'POST',
    body: {
      cedula: estudiante.cedula,
      nombre: estudiante.nombre,
      apellidos: estudiante.apellidos,
      telefono: '8888-0000',
      correo: estudiante.correo,
      fechaNacimiento: null,
      direccion: null,
      contrasena: estudiante.contrasena,
      confirmacion: estudiante.contrasena,
    },
  });
  return estudiante;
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
