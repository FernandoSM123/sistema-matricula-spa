import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Page } from '@playwright/test';
import { API_URL, apiFetch, type ProfileResponse, type Rol, type TokenResponse } from './api';

/**
 * La sesión por rol (decisión 3 de SPEC-19-e2e): se inicia por la API y se escribe en `sessionStorage`
 * antes de que arranque la aplicación, con la forma que guarda `SessionService`
 * (`src/app/core/session/session-service.ts`). Si esa forma cambia, la prueba de humo falla y se corrige aquí.
 */

/** `SESSION_KEY` de `SessionService`. */
const SESSION_KEY = 'matricula.session';
/** Marca propia de las pruebas: la sesión ya se escribió en esta pestaña (ver `useSession`). */
const INJECTED_KEY = 'e2e.session-injected';

/** Las cuentas fijas de la siembra que usan las pruebas (supuesto 4). */
export const SEED_ACCOUNTS: Readonly<Record<Rol, string>> = {
  Administrador: 'admin@instituto.local',
  Profesor: 'profesor1@prueba.test',
  Estudiante: 'estudiante1@prueba.test',
};

/** Las sesiones de la preparación global, fuera del repositorio (`.gitignore`). */
export const SESSIONS_FILE = 'playwright/.auth/sesiones.json';

/** La sesión como la guarda `SessionService` (`Session`), más `tabOpen`. */
export interface StoredSession extends TokenResponse {
  nombre: string | null;
  usuarioId: number | null;
  personaId: number | null;
  tabOpen: boolean;
}

/**
 * `POST /auth/login`. El login acepta 10 por minuto por IP (`SPEC-02-acceso` de la API): ante un `429`,
 * espera lo que dice `Retry-After` y reintenta una vez.
 */
export async function login(correo: string, contrasena: string): Promise<TokenResponse> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo, contrasena }),
    });
    if (response.status === 429 && attempt === 1) {
      const seconds = Number(response.headers.get('Retry-After') ?? '60');
      await new Promise((resolve) => setTimeout(resolve, (seconds + 1) * 1000));
      continue;
    }
    if (!response.ok) {
      throw new Error(`No se pudo iniciar sesión como ${correo}: la API respondió ${response.status}.`);
    }
    return (await response.json()) as TokenResponse;
  }
}

/** Inicia sesión y arma la sesión como `SessionService.start()`: el token y, de `GET /me`, nombre e identidad. */
export async function createSession(correo: string, contrasena: string): Promise<StoredSession> {
  const token = await login(correo, contrasena);
  const session: StoredSession = { ...token, nombre: null, usuarioId: null, personaId: null, tabOpen: false };
  if (token.debeCambiarContrasena) return session; // GET /me respondería 403 RN-24.

  const profile = await apiFetch<ProfileResponse>('/me', { token: token.accessToken });
  const datos = profile.datosPersonales;
  return {
    ...session,
    nombre: datos ? `${datos.nombre} ${datos.apellidos}` : null,
    usuarioId: profile.usuarioId,
    personaId: profile.personaId,
  };
}

export function saveSessions(sessions: Record<Rol, StoredSession>): void {
  mkdirSync(dirname(SESSIONS_FILE), { recursive: true });
  writeFileSync(SESSIONS_FILE, JSON.stringify(sessions));
}

export function readSessions(): Record<Rol, StoredSession> {
  return JSON.parse(readFileSync(SESSIONS_FILE, 'utf8')) as Record<Rol, StoredSession>;
}

/**
 * Escribe la sesión en `sessionStorage` antes de que cargue la aplicación, **una sola vez por pestaña**:
 * al recargar, la aplicación sigue con la que tiene, que pudo renovarse (RN-51) o cerrarse.
 * `tabOpen: false` evita que `SessionService` la tome por la copia de una pestaña duplicada.
 */
export async function useSession(page: Page, session: StoredSession): Promise<void> {
  await page.addInitScript(
    ({ sessionKey, injectedKey, value }) => {
      if (sessionStorage.getItem(injectedKey) !== null) return;
      sessionStorage.setItem(injectedKey, '1');
      sessionStorage.setItem(sessionKey, value);
    },
    { sessionKey: SESSION_KEY, injectedKey: INJECTED_KEY, value: JSON.stringify({ ...session, tabOpen: false }) },
  );
}
