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

/** Lo que se usa del periodo vigente (`GET /periodos/vigente`, anónimo). */
export interface Periodo {
  id: number;
  nombre: string;
}

/** El periodo vigente. Sin él, la oferta está vacía y las pruebas que crean grupos no pueden correr. */
export async function getPeriodoVigente(): Promise<Periodo> {
  return apiFetch<Periodo>('/periodos/vigente');
}

/**
 * El profesor propio de las pruebas: los grupos de las pruebas se le asignan a él, para no chocar con los
 * horarios de los profesores de la siembra (RN-07). Se registra la primera vez y después se reutiliza.
 */
export const E2E_PROFESOR = {
  cedula: 'E2E-PROFESOR',
  nombre: 'Profesor',
  apellidos: 'Pruebas E2E',
  telefono: '8888-0001',
  correo: 'e2e.profesor@prueba.test',
  especialidad: null,
  fechaContratacion: null,
} as const;

interface ListPage<T> {
  items: T[];
  totalCount: number;
}

/** El id del profesor de las pruebas, registrándolo antes si no existe (`POST /profesores`). */
export async function e2eProfesorId(token: string): Promise<number> {
  const found = await apiFetch<ListPage<{ id: number; cedula: string }>>(
    `/profesores?search=${E2E_PROFESOR.cedula}&pageSize=10`,
    { token },
  );
  const existing = found.items.find((p) => p.cedula === E2E_PROFESOR.cedula);
  if (existing !== undefined) return existing.id;
  const created = await apiFetch<{ profesor: { id: number } }>('/profesores', {
    method: 'POST',
    token,
    body: E2E_PROFESOR,
  });
  return created.profesor.id;
}

/** Lo que se usa de `GrupoResponse`. */
export interface Grupo {
  id: number;
  nrc: string;
  estado: string;
}

/** Un bloque de horario (`AddHorarioRequest`), con las horas en `HH:mm`. */
export interface Horario {
  dia: 'Lunes' | 'Martes' | 'Miercoles' | 'Jueves' | 'Viernes' | 'Sabado' | 'Domingo';
  horaInicio: string;
  horaFin: string;
}

/** Los datos de un grupo de las pruebas. */
export interface GrupoData {
  cursoId: number;
  periodoId: number;
  profesorId: number;
  /** Sin horario, el grupo no se puede abrir (RF-47). */
  horario?: Horario;
  cupo?: number;
}

/**
 * Un grupo virtual `Planificado` (RF-42, RF-48), con su bloque si se da. Virtual, para no depender de un
 * aula (RN-08, RN-09).
 */
export async function createGrupoPlanificado(token: string, data: GrupoData): Promise<Grupo> {
  const grupo = await apiFetch<Grupo>('/grupos', {
    method: 'POST',
    token,
    body: {
      nrc: unique(),
      cursoId: data.cursoId,
      profesorId: data.profesorId,
      periodoId: data.periodoId,
      aulaId: null,
      cupo: data.cupo ?? 20,
      modalidad: 'Virtual',
    },
  });
  if (data.horario !== undefined) {
    await apiFetch(`/grupos/${grupo.id}/horarios`, { method: 'POST', token, body: data.horario });
  }
  return grupo;
}

/** Un grupo virtual `Abierto` (RF-47): planificado, con su bloque, y abierto, que exige un horario. */
export async function createGrupoAbierto(token: string, data: GrupoData & { horario: Horario }): Promise<Grupo> {
  const grupo = await createGrupoPlanificado(token, data);
  await apiFetch(`/grupos/${grupo.id}/estado`, { method: 'POST', token, body: { estado: 'Abierto' } });
  return { ...grupo, estado: 'Abierto' };
}

/**
 * Cancela los grupos del profesor de las pruebas que no estén `Cancelado` ni `Finalizado`: los de esta
 * prueba al terminar y, antes de empezar, los que haya dejado una corrida interrumpida. Los cancelados
 * salen de la oferta y no cuentan para los traslapes (supuesto 3 de SPEC-06-grupos de la API).
 */
export async function cancelE2eGrupos(token: string, profesorId: number): Promise<void> {
  for (const estado of ['Planificado', 'Abierto', 'Cerrado', 'EnCurso']) {
    // Cada vuelta pide la primera página otra vez: los cancelados ya no aparecen con este estado.
    for (;;) {
      const page = await apiFetch<ListPage<Grupo>>(`/grupos?profesorId=${profesorId}&estado=${estado}&pageSize=50`, {
        token,
      });
      if (page.items.length === 0) break;
      for (const grupo of page.items) {
        await apiFetch(`/grupos/${grupo.id}/estado`, { method: 'POST', token, body: { estado: 'Cancelado' } });
      }
    }
  }
}

/**
 * Retira las matrículas activas de la sesión de un estudiante (`GET /me/matriculas`, `POST
 * /matriculas/{id}/retiro`) en grupos `Abierto`, por si una corrida interrumpida dejó alguna: chocaría con
 * el horario del grupo nuevo (RN-06). Las de los grupos de las pruebas ya las retira `cancelE2eGrupos`
 * (RN-12).
 */
export async function withdrawMatriculasActivas(token: string): Promise<void> {
  const page = await apiFetch<ListPage<{ id: number; estadoGrupo: string }>>(
    '/me/matriculas?estado=Activa&pageSize=100',
    { token },
  );
  for (const matricula of page.items.filter((m) => m.estadoGrupo === 'Abierto')) {
    await apiFetch(`/matriculas/${matricula.id}/retiro`, { method: 'POST', token });
  }
}
