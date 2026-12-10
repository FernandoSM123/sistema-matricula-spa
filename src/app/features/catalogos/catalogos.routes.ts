import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';
import { authGuard } from '../../core/guards/auth-guard';
import { rolGuard } from '../../core/guards/rol-guard';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes-guard';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `catalogos` (§2.4): `V-20` a `V-27`, en `/cursos`, `/periodos` y `/aulas`. Se carga en
 * diferido desde `app.routes.ts` con el matcher de sus primeros segmentos, que deben coincidir con
 * las rutas de aquí. Registra las opciones de Material, como cada área (§2.5, §6.1). Cada vista
 * agrega su ruta con su tarea (SPEC-11-catalogos).
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [
      {
        path: 'cursos',
        title: `Cursos · ${APP_NAME}`,
        canActivate: [authGuard],
        loadComponent: () => import('./curso-list/curso-list').then((m) => m.CursoList),
      },
      // Antes de `cursos/:id`, para que "nuevo" no se lea como un id.
      {
        path: 'cursos/nuevo',
        title: `Registrar curso · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./curso-form/curso-form').then((m) => m.CursoForm),
      },
      {
        path: 'cursos/:id/editar',
        title: `Editar curso · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./curso-form/curso-form').then((m) => m.CursoForm),
      },
      {
        path: 'cursos/:id',
        title: `Detalle de curso · ${APP_NAME}`,
        canActivate: [authGuard],
        loadComponent: () => import('./curso-detail/curso-detail').then((m) => m.CursoDetail),
      },
      {
        path: 'periodos',
        title: `Periodos · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./periodo-list/periodo-list').then((m) => m.PeriodoList),
      },
      {
        path: 'periodos/nuevo',
        title: `Registrar periodo · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./periodo-form/periodo-form').then((m) => m.PeriodoForm),
      },
      {
        path: 'periodos/:id/editar',
        title: `Editar periodo · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./periodo-form/periodo-form').then((m) => m.PeriodoForm),
      },
      {
        path: 'aulas',
        title: `Aulas · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador', 'Profesor')],
        loadComponent: () => import('./aula-list/aula-list').then((m) => m.AulaList),
      },
      // Antes de `aulas/:id`, para que "nueva" no se lea como un id.
      {
        path: 'aulas/nueva',
        title: `Registrar aula · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./aula-form/aula-form').then((m) => m.AulaForm),
      },
      {
        path: 'aulas/:id/editar',
        title: `Editar aula · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./aula-form/aula-form').then((m) => m.AulaForm),
      },
      {
        path: 'aulas/:id',
        title: `Detalle de aula · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador', 'Profesor')],
        loadComponent: () => import('./aula-detail/aula-detail').then((m) => m.AulaDetail),
      },
    ],
  },
] satisfies Routes;
