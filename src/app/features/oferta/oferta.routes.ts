import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `oferta` (§2.4): `V-01`, pública y sin guardas. Se carga en diferido desde `app.routes.ts`
 * con `path: 'oferta'`, y registra las opciones de Material, como cada área (§2.5, §6.1).
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [
      {
        path: '',
        title: `Oferta académica · ${APP_NAME}`,
        loadComponent: () => import('./oferta-list/oferta-list').then((m) => m.OfertaList),
      },
    ],
  },
] satisfies Routes;
