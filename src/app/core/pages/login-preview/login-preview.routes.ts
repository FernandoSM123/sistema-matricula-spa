import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../config/material-defaults';

/**
 * Ruta de la vista previa del login. Se carga en diferido desde `app.routes.ts` y registra las
 * opciones de Material como cada área (§2.5, §6.1), para que no entren en la carga inicial.
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('./login-preview').then((m) => m.LoginPreview),
  },
] satisfies Routes;
