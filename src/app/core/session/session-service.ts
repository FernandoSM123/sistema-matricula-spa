import { computed, DestroyRef, DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiError, isApiError, toApiError } from '../../api/api-error';
import { AuthApi } from '../../api/auth-api';
import { MeApi } from '../../api/me-api';
import { ProteccionCuenta, Rol, TokenResponse } from '../../api/models';
import { CLOCK } from './clock';

/** Única clave de `sessionStorage` de la aplicación (§4.1). */
export const SESSION_KEY = 'matricula.session';

const ROLES: readonly Rol[] = ['Administrador', 'Profesor', 'Estudiante'];
const PROTECCIONES: readonly ProteccionCuenta[] = ['Ninguna', 'Propietario', 'Demo'];

/** Margen antes de `expiraEn` para renovar: la latencia y una diferencia pequeña de reloj. */
const ACCESS_MARGIN = 30_000;

/**
 * Resultado de `refresh()` (RF-60):
 * - `renewed`: hay un token de acceso vigente (el nuevo, o el de una sesión que lo reemplazó).
 * - `ended`: la sesión ya no se puede renovar (`401`, sin refresh token o terminada): RFF-03.
 * - un `ApiError` (no disponible): sin respuesta, `429` o `5xx`. La sesión sigue y se puede intentar
 *   de nuevo; la petición que esperaba la renovación falla con este error (§3.5).
 */
export type RefreshResult = 'renewed' | 'ended' | ApiError;

/**
 * Lo que se guarda de la sesión: la respuesta con token y, de `GET /me`, el nombre y la identidad
 * (`usuarioId` y `personaId`, decisión 1 de SPEC-12-personas), y la protección de la cuenta (RN-53,
 * SPEC-20-modo-demo).
 */
interface Session extends TokenResponse {
  nombre: string | null;
  usuarioId: number | null;
  personaId: number | null;
  proteccion: ProteccionCuenta;
}

/**
 * La sesión: el único estado compartido y el único que usa `sessionStorage` (§2.7, §4.1).
 * Los componentes la leen con sus signals, nunca del almacenamiento.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly authApi = inject(AuthApi);
  private readonly meApi = inject(MeApi);
  private readonly router = inject(Router);
  private readonly clock = inject(CLOCK);

  /**
   * Decisión 3 de SPEC-07-sesiones: la pestaña está abierta. Se guarda junto a la sesión, pasa a
   * `false` en `pagehide` y vuelve a `true` en `pageshow` desde el historial. Si al arrancar ya
   * estaba en `true`, el almacenamiento es la copia de una pestaña abierta (duplicada).
   */
  private tabOpen = true;
  private readonly session = signal<Session | null>(this.read());
  private readonly wasEnded = signal(false);
  /** Cambia con `start()` y `end()`, no con una renovación: distingue la sesión de una respuesta tardía. */
  private generation = 0;
  private refreshing: Promise<RefreshResult> | null = null;

  readonly token = computed(() => this.session()?.accessToken ?? null);
  readonly rol = computed(() => this.session()?.rol ?? null);
  readonly nombre = computed(() => this.session()?.nombre ?? null);
  /**
   * La cuenta de la sesión (`GET /me`, decisión 1 de SPEC-12-personas): `null` hasta que responde,
   * con un cambio pendiente o en una sesión guardada antes de que se guardara.
   */
  readonly usuarioId = computed(() => this.session()?.usuarioId ?? null);
  /** El id del administrador, estudiante o profesor de la sesión (`GET /me`); `null` si no se conoce. */
  readonly personaId = computed(() => this.session()?.personaId ?? null);
  /**
   * La protección de la cuenta de la sesión (`GET /me`, RN-53): `Ninguna` hasta que responde, si
   * falla o en una sesión guardada antes de SPEC-20-modo-demo. La API rechaza igual lo que no se puede.
   */
  readonly proteccion = computed(() => this.session()?.proteccion ?? 'Ninguna');
  /** Cambio de contraseña pendiente (RN-24): solo `V-03` y cerrar sesión (RFF-02). */
  readonly passwordChangePending = computed(() => this.session()?.debeCambiarContrasena ?? false);
  /** La sesión terminó durante el uso (401, cierre): RUI-09 deja salir sin preguntar. */
  readonly ended = this.wasEnded.asReadonly();

  constructor() {
    // §8.1: un effect para sincronizar con algo externo a Angular, la sesión con sessionStorage.
    effect(() => write(this.session(), this.tabOpen));
    this.watchTab();
  }

  /**
   * Hay sesión y no terminó (§4.3): no pasó `refreshExpiraEn`, o `expiraEn` sin refresh token.
   * El token de acceso puede estar vencido: la siguiente petición lo renueva (RF-60). Lee el reloj,
   * así que es un método.
   */
  isActive(): boolean {
    const session = this.session();
    return session !== null && !this.hasEnded(session);
  }

  /** Hay sesión, pero ya terminó: `authGuard` lo trata como RFF-03. */
  isExpired(): boolean {
    const session = this.session();
    return session !== null && this.hasEnded(session);
  }

  /** El token de acceso venció o vence en menos de `ACCESS_MARGIN`: conviene renovar antes de enviar. */
  accessExpired(): boolean {
    const session = this.session();
    return session !== null && Date.parse(session.expiraEn) - ACCESS_MARGIN <= this.clock();
  }

  /** La sesión no terminó y tiene refresh token: sin él (temporal, RN-52) no hay nada que renovar. */
  canRefresh(): boolean {
    const session = this.session();
    return session?.refreshToken != null && !this.hasEnded(session);
  }

  /**
   * RF-60: cambia el refresh token por un par nuevo. Una sola renovación a la vez por pestaña: las
   * llamadas que llegan mientras tanto reciben la misma promesa, porque reusar un refresh token
   * terminaría la sesión (RN-51). No descarta la sesión ni navega: lo deciden quienes la llaman.
   */
  refresh(): Promise<RefreshResult> {
    this.refreshing ??= this.renew().finally(() => (this.refreshing = null));
    return this.refreshing;
  }

  /**
   * Guarda la sesión de una respuesta con token (login, cambio obligatorio o cambiar contraseña)
   * y, sin un cambio pendiente, pide el nombre y la identidad a `GET /me`, que con el cambio
   * pendiente responde `403 RN-24`. Si `GET /me` falla, la sesión sigue sin ellos (supuesto 2 de
   * SPEC-05-nucleo).
   */
  async start(response: TokenResponse): Promise<void> {
    const session: Session = {
      accessToken: response.accessToken,
      expiraEn: response.expiraEn,
      rol: response.rol,
      debeCambiarContrasena: response.debeCambiarContrasena,
      refreshToken: response.refreshToken,
      refreshExpiraEn: response.refreshExpiraEn,
      nombre: null,
      usuarioId: null,
      personaId: null,
      proteccion: 'Ninguna',
    };
    this.session.set(session);
    this.wasEnded.set(false);
    const generation = ++this.generation;
    if (session.debeCambiarContrasena) return;

    try {
      const profile = await firstValueFrom(this.meApi.getProfile());
      const datos = profile.datosPersonales;
      // Solo si sigue siendo la misma sesión: pudo terminar o reemplazarse mientras tanto. Una
      // renovación no la cambia: conserva el token renovado.
      const current = this.session();
      if (current !== null && this.generation === generation) {
        this.session.set({
          ...current,
          nombre: datos ? `${datos.nombre} ${datos.apellidos}` : null,
          usuarioId: profile.usuarioId,
          personaId: profile.personaId,
          proteccion: profile.proteccion,
        });
      }
    } catch {
      // Sin nombre ni identidad: el menú de la cuenta muestra solo el rol.
    }
  }

  /**
   * La cuenta `usuarioId` es la de la sesión: "Usted", la desactivación de la propia cuenta y
   * "Editar mis datos" (decisión 1 de SPEC-12-personas). Falso si no se conoce la identidad.
   */
  isSelf(usuarioId: number): boolean {
    const own = this.usuarioId();
    return own !== null && own === usuarioId;
  }

  /**
   * RN-53 de la API, para mostrar u ocultar las acciones sobre una cuenta (SPEC-20-modo-demo): una de
   * demostración no la cambia nadie; la del propietario, solo ella misma. La API rechaza igual con
   * `409 RN-53`. Sin identidad, la del propietario cuenta como de otro.
   */
  canChange(cuenta: { usuarioId: number; proteccion: ProteccionCuenta }): boolean {
    switch (cuenta.proteccion) {
      case 'Ninguna':
        return true;
      case 'Propietario':
        return this.isSelf(cuenta.usuarioId);
      case 'Demo':
        return false;
    }
  }

  /** Cambia el nombre del menú de la cuenta, después de "Editar mis datos" (RFF-13). Sin sesión, nada. */
  updateNombre(nombre: string): void {
    const current = this.session();
    if (current !== null) this.session.set({ ...current, nombre });
  }

  /** Descarta la sesión: `401` con sesión (RFF-03), vencimiento o cierre. */
  end(): void {
    this.session.set(null);
    this.wasEnded.set(true);
    this.generation++;
  }

  /**
   * RFF-04: envía `POST /auth/logout` (renovando antes si el token venció), descarta la sesión
   * aunque la llamada falle y abre la oferta con el aviso de sesión cerrada (supuesto 3 de
   * SPEC-05-nucleo). En una cuenta de demostración la API cierra solo esta sesión (RN-52): el aviso
   * es otro (SPEC-20-modo-demo).
   */
  async logout(): Promise<void> {
    const aviso = this.proteccion() === 'Demo' ? 'sesion-cerrada-demo' : 'sesion-cerrada';
    // Decisión 4 de SPEC-07-sesiones: con el token vencido, renueva primero, así el cierre llega a la
    // API y termina también las sesiones de los demás dispositivos. Si no se puede renovar, el
    // logout fallaría igual: solo se descarta la sesión local.
    const renewed = !this.accessExpired() || !this.canRefresh() || (await this.refresh()) === 'renewed';

    // La petición sale al suscribirse, con el token todavía en la sesión. Se descarta antes de
    // la respuesta, así un 401 (sesión ya vencida) no dispara además la navegación de RFF-03.
    const request = renewed ? firstValueFrom(this.authApi.logout()) : null;
    this.end();
    try {
      await request;
    } catch {
      // Igual se cierra la sesión local (RFF-04).
    }
    await this.router.navigateByUrl(`/oferta?aviso=${aviso}`);
  }

  private async renew(): Promise<RefreshResult> {
    const session = this.session();
    if (session?.refreshToken == null || this.hasEnded(session)) return 'ended';
    const generation = this.generation;

    let response: TokenResponse;
    try {
      response = await firstValueFrom(this.authApi.refresh(session.refreshToken));
    } catch (error) {
      // Llega como ApiError, ya convertido por errorInterceptor; toApiError() sobre un ApiError
      // daría status 0. Sin respuesta, 429 o 5xx no terminan la sesión (supuesto 1 de la spec).
      const apiError = isApiError(error) ? error : toApiError(error);
      return apiError.status === 401 ? 'ended' : apiError;
    }

    // La sesión pudo terminar (cierre, 401) o reemplazarse (cambio de contraseña) mientras tanto:
    // la respuesta se descarta y vale lo que haya ahora.
    const current = this.session();
    if (current === null) return 'ended';
    if (this.generation !== generation) return 'renewed';
    this.session.set({
      ...current,
      accessToken: response.accessToken,
      expiraEn: response.expiraEn,
      refreshToken: response.refreshToken,
      refreshExpiraEn: response.refreshExpiraEn,
    });
    return 'renewed';
  }

  /** El fin de la sesión: `refreshExpiraEn`, o `expiraEn` si no hay refresh token (temporal, RN-52). */
  private hasEnded(session: Session): boolean {
    return Date.parse(session.refreshExpiraEn ?? session.expiraEn) <= this.clock();
  }

  /**
   * Lee la sesión guardada; descarta la terminada, la que no tiene la forma esperada y la copiada de
   * una pestaña abierta, sin aviso: esa pestaña empieza como una nueva (decisión 3 de SPEC-07-sesiones).
   * La conservada queda marcada en el acto como de una pestaña abierta.
   */
  private read(): Session | null {
    const text = readStorage();
    const session = toSession(text);
    if (session === null || this.hasEnded(session) || wasTabOpen(text)) {
      write(null, false);
      return null;
    }
    write(session, true);
    return session;
  }

  /** `pagehide` (cierre, recarga, salida) y `pageshow` (vuelta desde el historial) cambian la marca. */
  private watchTab(): void {
    const view = inject(DOCUMENT).defaultView;
    if (view === null) return;

    const mark = (open: boolean) => {
      this.tabOpen = open;
      const session = this.session();
      if (session !== null) write(session, open);
    };
    const onHide = () => mark(false);
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) mark(true);
    };
    view.addEventListener('pagehide', onHide);
    view.addEventListener('pageshow', onShow);
    inject(DestroyRef).onDestroy(() => {
      view.removeEventListener('pagehide', onHide);
      view.removeEventListener('pageshow', onShow);
    });
  }
}

function toSession(text: string | null): Session | null {
  if (text === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;

  const v = value as Record<string, unknown>;
  const { accessToken, expiraEn, rol, debeCambiarContrasena, nombre, usuarioId, personaId, proteccion } = v;
  if (
    typeof accessToken !== 'string' ||
    accessToken === '' ||
    !isDate(expiraEn) ||
    !ROLES.includes(rol as Rol) ||
    typeof debeCambiarContrasena !== 'boolean' ||
    (nombre !== null && nombre !== undefined && typeof nombre !== 'string') ||
    !isOptionalId(usuarioId) ||
    !isOptionalId(personaId) ||
    (proteccion !== undefined && !PROTECCIONES.includes(proteccion as ProteccionCuenta))
  ) {
    return null;
  }

  // Sin refresh token: temporal (RN-52) o una sesión guardada antes de la renovación. Con uno, su fin es obligatorio.
  const refresh = toRefresh(v['refreshToken'] ?? null, v['refreshExpiraEn'] ?? null);
  if (refresh === null) return null;

  return {
    accessToken,
    expiraEn,
    rol: rol as Rol,
    debeCambiarContrasena,
    ...refresh,
    nombre: nombre ?? null,
    // Una sesión guardada antes de la decisión 1 de SPEC-12-personas no los trae: sigue válida, sin identidad.
    usuarioId: usuarioId ?? null,
    personaId: personaId ?? null,
    // Una sesión guardada antes de SPEC-20-modo-demo no la trae: sigue válida, sin protección.
    proteccion: (proteccion as ProteccionCuenta | undefined) ?? 'Ninguna',
  };
}

/** Un id guardado: entero positivo, `null` o ausente. */
function isOptionalId(value: unknown): value is number | null | undefined {
  return value === null || value === undefined || (Number.isInteger(value) && (value as number) > 0);
}

/** Los dos datos del refresh token: los dos con valor o los dos en `null`; si no, `null` (forma inválida). */
function toRefresh(
  refreshToken: unknown,
  refreshExpiraEn: unknown,
): Pick<Session, 'refreshToken' | 'refreshExpiraEn'> | null {
  if (refreshToken === null && refreshExpiraEn === null) return { refreshToken: null, refreshExpiraEn: null };
  if (typeof refreshToken === 'string' && refreshToken !== '' && isDate(refreshExpiraEn)) {
    return { refreshToken, refreshExpiraEn };
  }
  return null;
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

/** La sesión guardada traía `tabOpen: true`: la escribió una pestaña que sigue abierta. */
function wasTabOpen(text: string | null): boolean {
  try {
    const value: unknown = JSON.parse(text ?? 'null');
    return typeof value === 'object' && value !== null && (value as Record<string, unknown>)['tabOpen'] === true;
  } catch {
    return false;
  }
}

function readStorage(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null; // Almacenamiento bloqueado por el navegador: se trabaja sin sesión guardada.
  }
}

function write(session: Session | null, tabOpen: boolean): void {
  try {
    if (session === null) sessionStorage.removeItem(SESSION_KEY);
    else sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, tabOpen }));
  } catch {
    // Almacenamiento lleno o bloqueado: la sesión sigue en memoria hasta recargar.
  }
}
