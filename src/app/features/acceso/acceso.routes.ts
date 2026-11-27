import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';

/**
 * Área `acceso` (§2.4): `V-02` a `V-05`. Se carga en diferido desde `app.routes.ts` con el matcher
 * de sus primeros segmentos, que deben coincidir con las rutas de aquí. Registra las opciones de
 * Material, como cada área (§2.5, §6.1). Cada vista agrega su ruta con su tarea (SPEC-acceso).
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [],
  },
] satisfies Routes;
