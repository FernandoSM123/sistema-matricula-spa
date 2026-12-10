import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';
import { rolGuard } from '../../core/guards/rol-guard';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `matricula` (§2.4): `V-31`, `V-34` y `V-35`, en `/mis-matriculas`, `/mi-horario` y
 * `/mis-grupos`. Se carga en diferido desde `app.routes.ts`, con un matcher, porque sus rutas no
 * comparten prefijo. `V-32` y `V-33` son ventanas, sin ruta. Registra las opciones de Material,
 * como cada área (§2.5, §6.1). Cada vista agrega su ruta con su tarea (SPEC-15-matricula).
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [
      {
        path: 'mis-matriculas',
        title: `Mis matrículas · ${APP_NAME}`,
        canActivate: [rolGuard('Estudiante')],
        loadComponent: () => import('./my-matriculas/my-matriculas').then((m) => m.MyMatriculas),
      },
      {
        path: 'mi-horario',
        title: `Mi horario · ${APP_NAME}`,
        canActivate: [rolGuard('Estudiante', 'Profesor')],
        loadComponent: () => import('./my-horario/my-horario').then((m) => m.MyHorario),
      },
      {
        path: 'mis-grupos',
        title: `Mis grupos · ${APP_NAME}`,
        canActivate: [rolGuard('Profesor')],
        loadComponent: () => import('./my-grupos/my-grupos').then((m) => m.MyGrupos),
      },
    ],
  },
] satisfies Routes;
