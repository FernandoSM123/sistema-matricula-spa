import { Rol } from '../../api/models';
import { IconName } from '../config/icons';

/** Quién ve una opción: un rol con sesión, o el visitante sin ella. */
export type Audience = Rol | 'Visitante';

export interface NavItem {
  path: string;
  label: string;
  /** Ícono que acompaña la opción en el menú lateral (decisión del usuario, 2026-12-01). */
  icon: IconName;
  roles: readonly Audience[];
  /** Sección del menú; solo el del administrador las tiene (§2.3). */
  section?: string;
}

export interface NavSection {
  title?: string;
  items: readonly NavItem[];
}

const E = 'Estudiante';
const P = 'Profesor';
const A = 'Administrador';
const V = 'Visitante';

/**
 * La lista única de opciones del menú principal (§4.4 de la arquitectura), con las rutas de §2.4.
 * El orden de la lista da el de cada rol en §2.3 de los requerimientos. "Oferta académica" va dos
 * veces porque el administrador la ve al final de "Académico", y los demás, antes de "Cursos".
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { path: '/mis-matriculas', label: 'Mis matrículas', roles: [E], icon: 'enrollment' },
  { path: '/mis-grupos', label: 'Mis grupos', roles: [P], icon: 'groups' },
  { path: '/mi-horario', label: 'Mi horario', roles: [E, P], icon: 'timetable' },
  { path: '/oferta', label: 'Oferta académica', roles: [V, E, P], icon: 'catalog' },
  { path: '/grupos', label: 'Grupos', roles: [A], section: 'Académico', icon: 'groups' },
  {
    path: '/grupos/cambios-estado',
    label: 'Cambios de estado',
    roles: [A],
    section: 'Académico',
    icon: 'published-with-changes',
  },
  { path: '/cursos', label: 'Cursos', roles: [E, P, A], section: 'Académico', icon: 'school' },
  { path: '/periodos', label: 'Periodos', roles: [A], section: 'Académico', icon: 'date-range' },
  { path: '/aulas', label: 'Aulas', roles: [P, A], section: 'Académico', icon: 'room' },
  { path: '/oferta', label: 'Oferta académica', roles: [A], section: 'Académico', icon: 'catalog' },
  { path: '/estudiantes', label: 'Estudiantes', roles: [A], section: 'Personas', icon: 'person' },
  { path: '/profesores', label: 'Profesores', roles: [A], section: 'Personas', icon: 'teacher' },
  { path: '/administradores', label: 'Administradores', roles: [A], section: 'Personas', icon: 'admin' },
  { path: '/auditoria', label: 'Auditoría', roles: [A], section: 'Sistema', icon: 'history' },
  { path: '/errores', label: 'Errores', roles: [A], section: 'Sistema', icon: 'bug' },
  { path: '/iniciar-sesion', label: 'Iniciar sesión', roles: [V], icon: 'login' },
  { path: '/registro', label: 'Registrarse', roles: [V], icon: 'person-add' },
];

/**
 * El menú del rol, o el del visitante sin sesión, en secciones consecutivas. Solo tiene lo que el
 * rol puede usar (§4.4). Las secciones solo se muestran al administrador.
 */
export function navFor(rol: Rol | null): readonly NavSection[] {
  const audience: Audience = rol ?? V;
  const withSections = audience === A;
  const sections: { title?: string; items: NavItem[] }[] = [];
  for (const item of NAV_ITEMS) {
    if (!item.roles.includes(audience)) continue;
    const title = withSections ? item.section : undefined;
    const last = sections.at(-1);
    if (last && last.title === title) last.items.push(item);
    else sections.push({ title, items: [item] });
  }
  return sections;
}

/**
 * La opción activa del menú para una ruta: la de la ruta más larga que la contiene. Así
 * `/grupos/61` marca "Grupos", pero `/grupos/cambios-estado` marca solo "Cambios de estado" (con
 * `routerLinkActive` se marcarían las dos). Sin coincidencia, `null`.
 */
export function activeNavPath(url: string, items: readonly Pick<NavItem, 'path'>[]): string | null {
  const [path] = url.split(/[?#]/);
  let active: string | null = null;
  for (const item of items) {
    const matches = path === item.path || path.startsWith(item.path + '/');
    if (matches && (active === null || item.path.length > active.length)) active = item.path;
  }
  return active;
}

/**
 * El menú de la cuenta, para cualquier rol con sesión (§2.3). "Cerrar sesión" es una acción aparte.
 * Cada opción lleva su ícono, como "Cerrar sesión" (decisión del usuario, 2026-12-07).
 */
export const USER_MENU_ITEMS: readonly Pick<NavItem, 'path' | 'label' | 'icon'>[] = [
  { path: '/mi-perfil', label: 'Mi perfil', icon: 'person' },
  { path: '/cambiar-contrasena', label: 'Cambiar contraseña', icon: 'key' },
];
