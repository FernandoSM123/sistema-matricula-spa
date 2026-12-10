import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, Routes, UrlSegment, UrlSegmentGroup, withComponentInputBinding } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { RouterTestingHarness } from '@angular/router/testing';
import { NOW, PASSWORD_CHANGE_TOKEN, ESTUDIANTE_TOKEN } from '../testing/session';
import { API_URL } from './api/api-url';
import { Rol, TokenResponse } from './api/models';
import { AREA_SEGMENTS, firstSegmentIn, routes } from './app.routes';
import { unsavedChangesGuard } from './core/guards/unsaved-changes-guard';
import { CLOCK } from './core/session/clock';
import { SESSION_KEY } from './core/session/session-service';

describe('rutas de la aplicación (§2.4, §2.5)', () => {
  // Las rutas de las áreas traen las opciones de Material y date-fns: en frío, su primera
  // importación tarda más que el tiempo de una prueba (como el catálogo de componentes).
  beforeAll(
    () =>
      Promise.all([
        import('./features/acceso/acceso.routes'),
        import('./features/cuenta/cuenta.routes'),
        import('./features/oferta/oferta.routes'),
        import('./features/catalogos/catalogos.routes'),
        import('./features/personas/personas.routes'),
        import('./features/grupos/grupos.routes'),
        import('./features/sistema/sistema.routes'),
      ]),
    30_000,
  );

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        // Como app.config.ts: los parámetros de la ruta llegan como input() (§3.4).
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://api.prueba/api/v1' },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
  });

  const withSession = (token: TokenResponse, rol: Rol = token.rol) =>
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...token, rol, nombre: null }));

  async function go(url: string) {
    const harness = await RouterTestingHarness.create(url);
    return {
      url: TestBed.inject(Router).url,
      heading: (harness.routeNativeElement?.querySelector('h1')?.textContent ?? '').trim(),
    };
  }

  describe('inicio (/)', () => {
    it.each<[string, () => void, string]>([
      ['sin sesión, la oferta', () => undefined, '/oferta'],
      ['el estudiante, Mis matrículas', () => withSession(ESTUDIANTE_TOKEN), '/mis-matriculas'],
      ['el profesor, Mis grupos', () => withSession(ESTUDIANTE_TOKEN, 'Profesor'), '/mis-grupos'],
      ['el administrador, Grupos', () => withSession(ESTUDIANTE_TOKEN, 'Administrador'), '/grupos'],
      [
        'con un cambio pendiente, el cambio obligatorio',
        () => withSession(PASSWORD_CHANGE_TOKEN),
        '/cambio-obligatorio',
      ],
    ])('%s', async (_case, prepare, expected) => {
      prepare();
      expect((await go('/')).url).toBe(expected);
    });
  });

  it('una dirección que no existe muestra V-10 sin cambiar la dirección', async () => {
    expect(await go('/no/existe?x=1')).toEqual({ url: '/no/existe?x=1', heading: 'No encontramos esta página' });
  });

  it('/sin-permiso con sesión muestra V-09', async () => {
    withSession(ESTUDIANTE_TOKEN);
    expect(await go('/sin-permiso')).toEqual({
      url: '/sin-permiso',
      heading: 'No tiene permiso para ver esta página',
    });
  });

  describe('catálogo de componentes (decisión 1 de SPEC-08-componentes)', () => {
    // La primera importación de sus rutas trae las opciones de Material y date-fns, y en frío
    // tarda más que el tiempo de una prueba.
    beforeAll(() => import('./core/pages/component-catalog/component-catalog.routes'), 30_000);

    it.each<[string, () => void]>([
      ['sin sesión', () => undefined],
      ['con sesión', () => withSession(ESTUDIANTE_TOKEN)],
      ['con un cambio pendiente', () => withSession(PASSWORD_CHANGE_TOKEN)],
    ])('/componentes abre %s', async (_case, prepare) => {
      prepare();
      expect(await go('/componentes')).toEqual({ url: '/componentes', heading: 'Catálogo de componentes' });
    });

    it('/componentes/formulario abre el formulario de ejemplo, con unsavedChangesGuard', async () => {
      expect(await go('/componentes/formulario')).toEqual({
        url: '/componentes/formulario',
        heading: 'Registrar estudiante',
      });
    });
  });

  describe('vista previa del login (decisión 7 de SPEC-14-apariencia)', () => {
    beforeAll(() => import('./core/pages/login-preview/login-preview.routes'), 30_000);

    it.each<[string, () => void]>([
      ['sin sesión', () => undefined],
      ['con sesión', () => withSession(ESTUDIANTE_TOKEN)],
    ])('/vista-previa/login abre %s', async (_case, prepare) => {
      prepare();
      expect(await go('/vista-previa/login')).toEqual({ url: '/vista-previa/login', heading: 'Iniciar sesión' });
    });
  });

  it('/sin-permiso sin sesión lleva al inicio de sesión', async () => {
    expect((await go('/sin-permiso')).url).toBe('/iniciar-sesion?volver=%2Fsin-permiso');
  });
  describe('área acceso', () => {
    it('/iniciar-sesion sin sesión muestra V-02', async () => {
      expect(await go('/iniciar-sesion')).toEqual({ url: '/iniciar-sesion', heading: 'Iniciar sesión' });
    });
    it('/iniciar-sesion con sesión lleva al inicio del rol (guestGuard)', async () => {
      withSession(ESTUDIANTE_TOKEN);
      expect((await go('/iniciar-sesion')).url).toBe('/mis-matriculas');
    });
    it('/cambio-obligatorio con un cambio pendiente muestra V-03', async () => {
      withSession(PASSWORD_CHANGE_TOKEN);
      expect(await go('/cambio-obligatorio')).toEqual({ url: '/cambio-obligatorio', heading: 'Defina su contraseña' });
    });
    it('/cambio-obligatorio sin un cambio pendiente lleva al inicio del rol (passwordChangeGuard)', async () => {
      withSession(ESTUDIANTE_TOKEN);
      expect((await go('/cambio-obligatorio')).url).toBe('/mis-matriculas');
    });
    it('/olvido-contrasena sin sesión muestra V-04', async () => {
      expect((await go('/olvido-contrasena')).heading).toBe('¿Olvidó su contraseña?');
    });
    it('/olvido-contrasena con sesión lleva al inicio del rol (guestGuard)', async () => {
      withSession(ESTUDIANTE_TOKEN);
      expect((await go('/olvido-contrasena')).url).toBe('/mis-matriculas');
    });
    it('/registro sin sesión muestra V-05', async () => {
      expect((await go('/registro')).heading).toBe('Registrarse como estudiante');
    });
    it('/registro con sesión lleva al inicio del rol (guestGuard)', async () => {
      withSession(ESTUDIANTE_TOKEN);
      expect((await go('/registro')).url).toBe('/mis-matriculas');
    });
  });
  describe('área oferta', () => {
    it.each<[string, () => void]>([
      ['sin sesión', () => undefined],
      ['con el estudiante', () => withSession(ESTUDIANTE_TOKEN)],
      ['con el administrador', () => withSession(ESTUDIANTE_TOKEN, 'Administrador')],
    ])('/oferta muestra V-01 %s, sin guardas', async (_case, prepare) => {
      prepare();
      expect(await go('/oferta?search=ing')).toEqual({ url: '/oferta?search=ing', heading: 'Oferta académica' });
    });
    it('/oferta tiene su título', async () => {
      await go('/oferta');
      expect(TestBed.inject(Title).getTitle()).toBe('Oferta académica · Sistema de Matrícula');
    });
  });
  describe('área catalogos', () => {
    it.each<[string, Rol]>([
      ['el estudiante', 'Estudiante'],
      ['el profesor', 'Profesor'],
      ['el administrador', 'Administrador'],
    ])('/cursos con %s muestra V-20', async (_case, rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect(await go('/cursos?nivel=Basico')).toEqual({ url: '/cursos?nivel=Basico', heading: 'Cursos' });
      expect(TestBed.inject(Title).getTitle()).toBe('Cursos · Sistema de Matrícula');
    });
    it('/cursos/:id con sesión muestra V-22, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Estudiante');
      expect(await go('/cursos/abc')).toEqual({ url: '/cursos/abc', heading: '' });
      expect(TestBed.inject(Title).getTitle()).toBe('Detalle de curso · Sistema de Matrícula');
    });
    it.each([
      ['/cursos/nuevo', 'Registrar curso'],
      ['/cursos/11/editar', 'Editar curso'],
      ['/aulas/nueva', 'Registrar aula'],
      ['/aulas/21/editar', 'Editar aula'],
      ['/periodos/nuevo', 'Registrar periodo'],
      ['/periodos/2/editar', 'Editar periodo'],
    ])('%s con el administrador muestra su formulario, con su título', async (url, heading) => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go(url)).toEqual({ url, heading });
      expect(TestBed.inject(Title).getTitle()).toBe(`${heading} · Sistema de Matrícula`);
    });
    it.each<[string, Rol]>([
      ['/cursos/nuevo', 'Estudiante'],
      ['/cursos/11/editar', 'Profesor'],
      ['/aulas/nueva', 'Profesor'],
      ['/aulas/21/editar', 'Profesor'],
      ['/periodos/nuevo', 'Profesor'],
      ['/periodos/2/editar', 'Estudiante'],
    ])('%s con %s lleva a /sin-permiso (rolGuard)', async (url, rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go(url)).url).toBe('/sin-permiso');
    });
    it('los formularios preguntan antes de salir con cambios (unsavedChangesGuard)', async () => {
      const area = (await import('./features/catalogos/catalogos.routes')).default[0].children;
      const paths = [
        'cursos/nuevo',
        'cursos/:id/editar',
        'periodos/nuevo',
        'periodos/:id/editar',
        'aulas/nueva',
        'aulas/:id/editar',
      ];
      const forms = area.filter((r) => paths.includes(r.path ?? ''));
      expect(forms.map((r) => r.path)).toEqual(paths);
      expect(forms.every((r) => r.canDeactivate?.length === 1 && r.canDeactivate[0] === unsavedChangesGuard)).toBe(
        true,
      );
    });
    it('/periodos con el administrador muestra V-23, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go('/periodos')).toEqual({ url: '/periodos', heading: 'Periodos' });
      expect(TestBed.inject(Title).getTitle()).toBe('Periodos · Sistema de Matrícula');
    });
    it.each<Rol>(['Estudiante', 'Profesor'])('/periodos con %s lleva a /sin-permiso (rolGuard)', async (rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go('/periodos')).url).toBe('/sin-permiso');
    });
    it.each<Rol>(['Administrador', 'Profesor'])('/aulas con %s muestra V-25, con su título', async (rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect(await go('/aulas')).toEqual({ url: '/aulas', heading: 'Aulas' });
      expect(TestBed.inject(Title).getTitle()).toBe('Aulas · Sistema de Matrícula');
    });
    it('/aulas/:id con el profesor muestra V-27, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Profesor');
      expect((await go('/aulas/21')).url).toBe('/aulas/21');
      expect(TestBed.inject(Title).getTitle()).toBe('Detalle de aula · Sistema de Matrícula');
    });
    it('/aulas/:id con el estudiante lleva a /sin-permiso (rolGuard)', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Estudiante');
      expect((await go('/aulas/21')).url).toBe('/sin-permiso');
    });
    it('/aulas con el estudiante lleva a /sin-permiso (rolGuard)', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Estudiante');
      expect((await go('/aulas')).url).toBe('/sin-permiso');
    });
    it('/cursos/:id sin sesión lleva al inicio de sesión (authGuard)', async () => {
      expect((await go('/cursos/11')).url).toBe('/iniciar-sesion?volver=%2Fcursos%2F11');
    });
    it('/cursos sin sesión lleva al inicio de sesión (authGuard)', async () => {
      expect((await go('/cursos')).url).toBe('/iniciar-sesion?volver=%2Fcursos');
    });
  });
  describe('área grupos', () => {
    it('/grupos con el administrador muestra V-28, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go('/grupos?estado=Abierto')).toEqual({ url: '/grupos?estado=Abierto', heading: 'Grupos' });
      expect(TestBed.inject(Title).getTitle()).toBe('Grupos · Sistema de Matrícula');
    });
    it.each<Rol>(['Estudiante', 'Profesor'])('/grupos con %s lleva a /sin-permiso (rolGuard)', async (rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go('/grupos')).url).toBe('/sin-permiso');
    });
    it('/grupos/nuevo con el administrador muestra V-29, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go('/grupos/nuevo')).toEqual({ url: '/grupos/nuevo', heading: 'Registrar grupo' });
      expect(TestBed.inject(Title).getTitle()).toBe('Registrar grupo · Sistema de Matrícula');
    });
    it.each<Rol>(['Estudiante', 'Profesor'])('/grupos/nuevo con %s lleva a /sin-permiso (rolGuard)', async (rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go('/grupos/nuevo')).url).toBe('/sin-permiso');
    });
    it('/grupos/:id/editar con el administrador muestra V-29, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect((await go('/grupos/abc/editar')).url).toBe('/grupos/abc/editar');
      expect(TestBed.inject(Title).getTitle()).toBe('Editar grupo · Sistema de Matrícula');
    });
    it.each<Rol>(['Estudiante', 'Profesor'])('/grupos/:id/editar con %s lleva a /sin-permiso', async (rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go('/grupos/61/editar')).url).toBe('/sin-permiso');
    });
    it.each<Rol>(['Administrador', 'Profesor', 'Estudiante'])(
      '/grupos/:id con %s muestra V-30, con su título y sin pedir un id inválido',
      async (rol) => {
        withSession(ESTUDIANTE_TOKEN, rol);
        expect((await go('/grupos/abc')).url).toBe('/grupos/abc');
        expect(TestBed.inject(Title).getTitle()).toBe('Grupo · Sistema de Matrícula');
        TestBed.inject(HttpTestingController).expectNone(() => true);
      },
    );
    it('/grupos/:id sin sesión lleva al inicio de sesión (authGuard)', async () => {
      expect((await go('/grupos/61')).url).toBe('/iniciar-sesion?volver=%2Fgrupos%2F61');
    });
    it('/grupos sin sesión lleva al inicio de sesión', async () => {
      expect((await go('/grupos')).url).toBe('/iniciar-sesion?volver=%2Fgrupos');
    });
  });
  describe('área personas', () => {
    it('/estudiantes con el administrador muestra V-14, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go('/estudiantes?search=rojas')).toEqual({
        url: '/estudiantes?search=rojas',
        heading: 'Estudiantes',
      });
      expect(TestBed.inject(Title).getTitle()).toBe('Estudiantes · Sistema de Matrícula');
    });
    it.each<Rol>(['Estudiante', 'Profesor'])('/estudiantes con %s lleva a /sin-permiso (rolGuard)', async (rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go('/estudiantes')).url).toBe('/sin-permiso');
    });
    it('/estudiantes/:id con el administrador muestra V-16, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect((await go('/estudiantes/abc')).url).toBe('/estudiantes/abc');
      expect(TestBed.inject(Title).getTitle()).toBe('Detalle de estudiante · Sistema de Matrícula');
    });
    it.each([
      ['/estudiantes/nuevo', 'Registrar estudiante'],
      ['/estudiantes/21/editar', 'Editar estudiante'],
      ['/profesores/nuevo', 'Registrar profesor'],
      ['/profesores/31/editar', 'Editar profesor'],
      ['/administradores/nuevo', 'Registrar administrador'],
      ['/administradores/3/editar', 'Editar administrador'],
    ])('%s con el administrador muestra su formulario, con su título', async (url, heading) => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go(url)).toEqual({ url, heading });
      expect(TestBed.inject(Title).getTitle()).toBe(`${heading} · Sistema de Matrícula`);
    });
    it.each<[string, Rol]>([
      ['/estudiantes/nuevo', 'Profesor'],
      ['/estudiantes/21/editar', 'Estudiante'],
      ['/profesores/nuevo', 'Estudiante'],
      ['/profesores/31/editar', 'Profesor'],
      ['/administradores/nuevo', 'Profesor'],
      ['/administradores/3/editar', 'Estudiante'],
    ])('%s con %s lleva a /sin-permiso (rolGuard)', async (url, rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go(url)).url).toBe('/sin-permiso');
    });
    it('los formularios de personas preguntan antes de salir con cambios (unsavedChangesGuard)', async () => {
      const area = (await import('./features/personas/personas.routes')).default[0].children;
      const paths = [
        'administradores/nuevo',
        'administradores/:id/editar',
        'estudiantes/nuevo',
        'estudiantes/:id/editar',
        'profesores/nuevo',
        'profesores/:id/editar',
      ];
      const forms = area.filter((r) => paths.includes(r.path ?? ''));
      expect(forms.map((r) => r.path)).toEqual(paths);
      expect(forms.every((r) => r.canDeactivate?.length === 1 && r.canDeactivate[0] === unsavedChangesGuard)).toBe(
        true,
      );
    });
    it('/estudiantes/:id con el profesor lleva a /sin-permiso (rolGuard)', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Profesor');
      expect((await go('/estudiantes/21')).url).toBe('/sin-permiso');
    });
    it('/profesores con el administrador muestra V-17, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go('/profesores')).toEqual({ url: '/profesores', heading: 'Profesores' });
      expect(TestBed.inject(Title).getTitle()).toBe('Profesores · Sistema de Matrícula');
    });
    it('/profesores/:id con el administrador muestra V-19, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect((await go('/profesores/abc')).url).toBe('/profesores/abc');
      expect(TestBed.inject(Title).getTitle()).toBe('Detalle de profesor · Sistema de Matrícula');
    });
    it.each<[string, Rol]>([
      ['/profesores', 'Profesor'],
      ['/profesores/31', 'Estudiante'],
    ])('%s con %s lleva a /sin-permiso (rolGuard)', async (url, rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go(url)).url).toBe('/sin-permiso');
    });
    it('/administradores con el administrador muestra V-11, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go('/administradores')).toEqual({ url: '/administradores', heading: 'Administradores' });
      expect(TestBed.inject(Title).getTitle()).toBe('Administradores · Sistema de Matrícula');
    });
    it('/administradores/:id con el administrador muestra V-13, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect((await go('/administradores/abc')).url).toBe('/administradores/abc');
      expect(TestBed.inject(Title).getTitle()).toBe('Detalle de administrador · Sistema de Matrícula');
    });
    it.each<[string, Rol]>([
      ['/administradores', 'Profesor'],
      ['/administradores/1', 'Estudiante'],
    ])('%s con %s lleva a /sin-permiso (rolGuard)', async (url, rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go(url)).url).toBe('/sin-permiso');
    });
    it('/estudiantes sin sesión lleva al inicio de sesión', async () => {
      expect((await go('/estudiantes')).url).toBe('/iniciar-sesion?volver=%2Festudiantes');
    });
  });

  describe('área sistema', () => {
    it('/auditoria con el administrador muestra V-36, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go('/auditoria?accion=Creacion')).toEqual({
        url: '/auditoria?accion=Creacion',
        heading: 'Auditoría',
      });
      expect(TestBed.inject(Title).getTitle()).toBe('Auditoría · Sistema de Matrícula');
    });
    it.each<Rol>(['Estudiante', 'Profesor'])('/auditoria con %s lleva a /sin-permiso (canMatch)', async (rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go('/auditoria')).url).toBe('/sin-permiso');
    });
    it('/errores con el administrador muestra V-37, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect(await go('/errores?origen=Correo')).toEqual({ url: '/errores?origen=Correo', heading: 'Errores' });
      expect(TestBed.inject(Title).getTitle()).toBe('Errores · Sistema de Matrícula');
    });
    it('/errores/:id con el administrador muestra V-38, con su título', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Administrador');
      expect((await go('/errores/abc')).url).toBe('/errores/abc');
      expect(TestBed.inject(Title).getTitle()).toBe('Detalle de error · Sistema de Matrícula');
    });
    it.each<Rol>(['Estudiante', 'Profesor'])('/errores con %s lleva a /sin-permiso (canMatch)', async (rol) => {
      withSession(ESTUDIANTE_TOKEN, rol);
      expect((await go('/errores')).url).toBe('/sin-permiso');
    });
    it('/auditoria sin sesión lleva al inicio de sesión', async () => {
      expect((await go('/auditoria')).url).toBe('/iniciar-sesion?volver=%2Fauditoria');
    });
    it('el área se protege con canMatch, para no descargarla con otro rol (§2.5)', () => {
      const url = [new UrlSegment('auditoria', {})];
      const area = routes.find((route) => route.matcher?.(url, new UrlSegmentGroup(url, {}), route));
      expect(area?.canMatch).toHaveLength(1);
    });
  });

  describe('área cuenta', () => {
    it('/mi-perfil con sesión muestra V-06', async () => {
      withSession(ESTUDIANTE_TOKEN);
      expect(await go('/mi-perfil')).toEqual({ url: '/mi-perfil', heading: 'Mi perfil' });
    });
    it('/mi-perfil sin sesión lleva al inicio de sesión (authGuard)', async () => {
      expect((await go('/mi-perfil')).url).toBe('/iniciar-sesion?volver=%2Fmi-perfil');
    });
    it('/cambiar-contrasena con sesión muestra V-07', async () => {
      withSession(ESTUDIANTE_TOKEN);
      expect(await go('/cambiar-contrasena')).toEqual({ url: '/cambiar-contrasena', heading: 'Cambiar contraseña' });
    });
    it('/mis-datos-contacto con el estudiante muestra V-08', async () => {
      withSession(ESTUDIANTE_TOKEN);
      expect((await go('/mis-datos-contacto')).heading).toBe('Editar mis datos de contacto');
    });
    it('/mis-datos-contacto con el profesor lleva a /sin-permiso (rolGuard)', async () => {
      withSession(ESTUDIANTE_TOKEN, 'Profesor');
      expect((await go('/mis-datos-contacto')).url).toBe('/sin-permiso');
    });
  });
});

describe('áreas sin prefijo común (§2.5)', () => {
  const segments = (...paths: string[]) => paths.map((path) => new UrlSegment(path, {}));
  const match = (url: UrlSegment[]) =>
    firstSegmentIn(AREA_SEGMENTS.acceso)(url, new UrlSegmentGroup(url, {}), { path: undefined });

  it('el matcher acepta los primeros segmentos del área sin consumirlos', () => {
    expect(match(segments('iniciar-sesion'))).toEqual({ consumed: [] });
    expect(match(segments('registro', 'algo'))).toEqual({ consumed: [] });
  });

  it('el matcher rechaza otras direcciones y la raíz', () => {
    expect(match(segments('oferta'))).toBeNull();
    expect(match(segments('iniciar-sesion-x'))).toBeNull();
    expect(match([])).toBeNull();
  });

  it.each([
    ['acceso', () => import('./features/acceso/acceso.routes')],
    ['cuenta', () => import('./features/cuenta/cuenta.routes')],
    ['catalogos', () => import('./features/catalogos/catalogos.routes')],
    ['personas', () => import('./features/personas/personas.routes')],
    ['matricula', () => import('./features/matricula/matricula.routes')],
    ['sistema', () => import('./features/sistema/sistema.routes')],
  ] as const)('cada ruta del área %s está en la lista de su matcher', async (area, load) => {
    const [root]: Routes = (await load()).default;
    const firstSegments = (root.children ?? []).map((route) => (route.path ?? '').split('/')[0]);
    for (const segment of firstSegments) expect(AREA_SEGMENTS[area]).toContain(segment);
  });
});
