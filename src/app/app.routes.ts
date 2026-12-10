import { inject } from '@angular/core';
import { Routes, UrlMatcher } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { rolGuard } from './core/guards/rol-guard';
import { homeRoute } from './core/session/home-route';
import { SessionService } from './core/session/session-service';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Los primeros segmentos de las áreas sin un prefijo común en la dirección (§2.4, §2.5). Deben
 * coincidir con las rutas de su `<area>.routes.ts`; una prueba lo comprueba.
 */
export const AREA_SEGMENTS = {
  acceso: ['iniciar-sesion', 'cambio-obligatorio', 'olvido-contrasena', 'registro'],
  cuenta: ['mi-perfil', 'cambiar-contrasena', 'mis-datos-contacto'],
  catalogos: ['cursos', 'periodos', 'aulas'],
  personas: ['administradores', 'estudiantes', 'profesores'],
  matricula: ['mis-matriculas', 'mi-horario', 'mis-grupos'],
  sistema: ['auditoria', 'errores'],
} as const satisfies Record<string, readonly string[]>;

/**
 * Acepta la dirección si su primer segmento está en la lista, sin consumir ninguno: las rutas hijas
 * del área la resuelven completa. Así el área se descarga solo al abrir una de sus vistas, cosa que
 * no lograría una ruta `path: ''` con `loadChildren` (§2.5).
 */
export function firstSegmentIn(segments: readonly string[]): UrlMatcher {
  return (url) => (url.length > 0 && segments.includes(url[0].path) ? { consumed: [] } : null);
}

/**
 * Rutas de la aplicación (§2.4, §2.5). Cada área agrega aquí la suya, con `loadChildren`, cuando se
 * construye (supuesto 4 de SPEC-05-nucleo). Hasta entonces, sus rutas caen en `**` y muestran V-10.
 */
export const routes: Routes = [
  // Inicio: la página de inicio del rol, el cambio obligatorio o la oferta (§2.2 de los requerimientos).
  { path: '', pathMatch: 'full', redirectTo: () => homeRoute(inject(SessionService)) },
  {
    path: 'sin-permiso',
    title: `Sin permiso · ${APP_NAME}`,
    canActivate: [authGuard],
    loadComponent: () => import('./core/pages/forbidden/forbidden').then((m) => m.Forbidden),
  },
  {
    // Catálogo de componentes, para las pruebas visuales (decisión 1 de SPEC-08-componentes). Sin
    // sesión y sin enlaces desde la aplicación: solo se abre escribiendo la dirección.
    path: 'componentes',
    title: `Catálogo de componentes · ${APP_NAME}`,
    loadChildren: () => import('./core/pages/component-catalog/component-catalog.routes'),
  },
  {
    // Vista previa del rediseño del login, con la paleta morada (decisión del usuario, 2026-12-04).
    // Como el catálogo: sin sesión y sin enlaces desde la aplicación.
    path: 'vista-previa/login',
    title: `Vista previa del inicio de sesión · ${APP_NAME}`,
    loadChildren: () => import('./core/pages/login-preview/login-preview.routes'),
  },
  {
    // Área acceso: V-02 a V-05.
    matcher: firstSegmentIn(AREA_SEGMENTS.acceso),
    loadChildren: () => import('./features/acceso/acceso.routes'),
  },
  {
    // Área cuenta: V-06 a V-08.
    matcher: firstSegmentIn(AREA_SEGMENTS.cuenta),
    loadChildren: () => import('./features/cuenta/cuenta.routes'),
  },
  {
    // Área oferta: V-01, pública.
    path: 'oferta',
    loadChildren: () => import('./features/oferta/oferta.routes'),
  },
  {
    // Área catalogos: V-20 a V-27, en /cursos, /periodos y /aulas.
    matcher: firstSegmentIn(AREA_SEGMENTS.catalogos),
    loadChildren: () => import('./features/catalogos/catalogos.routes'),
  },
  {
    // Área personas: V-11 a V-19, en /administradores, /estudiantes y /profesores.
    matcher: firstSegmentIn(AREA_SEGMENTS.personas),
    loadChildren: () => import('./features/personas/personas.routes'),
  },
  {
    // Área grupos: V-28 a V-30, en /grupos.
    path: 'grupos',
    loadChildren: () => import('./features/grupos/grupos.routes'),
  },
  {
    // Área matricula: V-31, V-34 y V-35, en /mis-matriculas, /mi-horario y /mis-grupos.
    matcher: firstSegmentIn(AREA_SEGMENTS.matricula),
    loadChildren: () => import('./features/matricula/matricula.routes'),
  },
  {
    // Área sistema: V-36 a V-38, en /auditoria y /errores. De un solo rol: con canMatch, su código
    // no se descarga para los demás (§2.5, supuesto 1 de SPEC-16-sistema).
    matcher: firstSegmentIn(AREA_SEGMENTS.sistema),
    canMatch: [rolGuard('Administrador')],
    loadChildren: () => import('./features/sistema/sistema.routes'),
  },
  {
    path: '**',
    title: `Página no encontrada · ${APP_NAME}`,
    loadComponent: () => import('./core/pages/not-found/not-found').then((m) => m.NotFound),
  },
];
