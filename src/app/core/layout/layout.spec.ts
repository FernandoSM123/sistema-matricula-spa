import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { MatTooltip } from '@angular/material/tooltip';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { NOW, PASSWORD_CHANGE_TOKEN, ESTUDIANTE_TOKEN } from '../../../testing/session';
import { API_URL } from '../../api/api-url';
import { Rol, TokenResponse } from '../../api/models';
import { CLOCK } from '../session/clock';
import { ThemeService } from '../theme/theme-service';
import { SESSION_KEY } from '../session/session-service';
import { Layout } from './layout';
import { activeNavPath, navFor } from './nav-items';

const API = 'http://api.prueba/api/v1';

describe('Layout (§6.1, RUI-23)', () => {
  async function create(
    options: {
      wide?: boolean;
      token?: TokenResponse;
      rol?: Rol;
      nombre?: string | null;
      /** El estado en que se dejan los bloques diferidos: por omisión, cargados. */
      defer?: DeferBlockState;
    } = {},
  ) {
    sessionStorage.clear();
    if (options.token) {
      const { token, rol = token.rol, nombre = null } = options;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...token, rol, nombre }));
    }
    const state: BreakpointState = { matches: options.wide ?? true, breakpoints: {} };
    TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      imports: [Layout, MatIconTestingModule],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: BreakpointObserver, useValue: { observe: () => of(state) } },
      ],
    });
    const fixture = TestBed.createComponent(Layout);
    fixture.detectChanges();
    const deferState = options.defer ?? DeferBlockState.Complete;
    for (const block of await fixture.getDeferBlocks()) await block.render(deferState);
    const root = fixture.nativeElement as HTMLElement;
    const texts = (selector: string) => Array.from(root.querySelectorAll(selector), (e) => e.textContent?.trim() ?? '');
    return { fixture, root, texts };
  }

  describe('visitante', () => {
    it('en pantalla ancha, los enlaces en la barra y sin menú lateral', async () => {
      const { root, texts } = await create();
      expect(texts('.toolbar nav a')).toEqual(['Oferta académica', 'Iniciar sesión', 'Registrarse']);
      expect(root.querySelector('mat-sidenav')?.classList).toContain('hidden');
      expect(root.querySelector('.menu-button')).toBeNull();
      expect(root.querySelector('sm-user-menu')).toBeNull();
    });

    it('en celular, los mismos enlaces en el menú plegable', async () => {
      const { root, texts } = await create({ wide: false });
      expect(root.querySelector('.toolbar nav')).toBeNull();
      expect(root.querySelector('.menu-button')).not.toBeNull();
      expect(texts('mat-sidenav a')).toEqual(['Oferta académica', 'Iniciar sesión', 'Registrarse']);
    });
  });

  describe('con rol', () => {
    /** Abre el menú de la cuenta, que se dibuja fuera del layout (en el overlay). */
    async function openMenu(fixture: ComponentFixture<Layout>, root: HTMLElement) {
      root.querySelector<HTMLButtonElement>('.account')?.click();
      await fixture.whenStable();
      fixture.detectChanges();
    }
    const menuTexts = (selector: string) =>
      Array.from(document.querySelectorAll(`.mat-mdc-menu-panel ${selector}`), (e) => e.textContent?.trim());

    it('el estudiante ve su menú lateral fijo y el menú de la cuenta, sin enlaces del visitante', async () => {
      const { fixture, root, texts } = await create({
        token: ESTUDIANTE_TOKEN,
        nombre: 'María Fernanda Quesada Rojas',
      });
      expect(texts('mat-sidenav a')).toEqual(['Mis matrículas', 'Mi horario', 'Oferta académica', 'Cursos']);
      expect(root.querySelector('mat-sidenav')?.classList).not.toContain('hidden');
      expect(root.querySelector('.menu-button')).toBeNull();
      expect(root.querySelector('.toolbar nav')).toBeNull();
      // En la barra solo el avatar y la flecha; el nombre y el rol, arriba del menú (2026-12-07).
      expect(root.querySelector('.account')?.textContent?.trim()).toBe('');
      expect(root.querySelector('.account')?.getAttribute('aria-label')).toBe('Menú de usuario');
      await openMenu(fixture, root);
      expect(menuTexts('.who .name')).toEqual(['María Fernanda Quesada Rojas']);
      expect(menuTexts('.who .rol')).toEqual(['Estudiante']);
    });

    it('el administrador ve las secciones del menú (§2.3)', async () => {
      const { texts } = await create({ token: ESTUDIANTE_TOKEN, rol: 'Administrador' });
      expect(texts('mat-sidenav .section')).toEqual(['Académico', 'Personas', 'Sistema']);
      expect(texts('mat-sidenav a')).toHaveLength(11);
    });

    it('marca solo la opción de la ruta más larga: Cambios de estado, no Grupos', async () => {
      const { fixture, texts } = await create({ token: ESTUDIANTE_TOKEN, rol: 'Administrador' });
      const router = TestBed.inject(Router);

      await router.navigateByUrl('/grupos/cambios-estado?periodoId=2');
      await fixture.whenStable();
      fixture.detectChanges();
      expect(texts('mat-sidenav a.active')).toEqual(['Cambios de estado']);
      expect(texts('mat-sidenav a[aria-current="page"]')).toEqual(['Cambios de estado']);

      await router.navigateByUrl('/grupos/61');
      await fixture.whenStable();
      fixture.detectChanges();
      expect(texts('mat-sidenav a.active')).toEqual(['Grupos']);
    });

    it('en celular, el menú se pliega y se abre con el botón', async () => {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN, wide: false });
      const button = root.querySelector<HTMLButtonElement>('.menu-button');
      expect(button?.getAttribute('aria-expanded')).toBe('false');
      button?.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(button?.getAttribute('aria-expanded')).toBe('true');
    });

    it('en celular, el menú se cierra al navegar', async () => {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN, wide: false });
      const button = root.querySelector<HTMLButtonElement>('.menu-button');
      button?.click();
      await fixture.whenStable();
      await TestBed.inject(Router).navigateByUrl('/mi-horario');
      await fixture.whenStable();
      fixture.detectChanges();
      expect(button?.getAttribute('aria-expanded')).toBe('false');
    });

    it('sin el nombre (GET /me falló), muestra solo el rol', async () => {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN, rol: 'Profesor' });
      await openMenu(fixture, root);
      expect(menuTexts('.who .name')).toEqual([]);
      expect(menuTexts('.who .rol')).toEqual(['Profesor']);
    });

    it('el menú de la cuenta ofrece Mi perfil, Cambiar contraseña, el modo oscuro y Cerrar sesión', async () => {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN });
      root.querySelector<HTMLButtonElement>('.account')?.click();
      await fixture.whenStable();
      const items = Array.from(document.querySelectorAll('.mat-mdc-menu-item'), (e) => e.textContent?.trim());
      expect(items).toEqual(['Mi perfil', 'Cambiar contraseña', 'Modo oscuro', 'Cerrar sesión']);
    });

    it('con una cuenta de demostración, sin "Cambiar contraseña" (RN-53, SPEC-20-modo-demo)', async () => {
      const { fixture, root } = await create({ token: { ...ESTUDIANTE_TOKEN, proteccion: 'Demo' } as TokenResponse });
      root.querySelector<HTMLButtonElement>('.account')?.click();
      await fixture.whenStable();
      const items = Array.from(document.querySelectorAll('.mat-mdc-menu-item'), (e) => e.textContent?.trim());
      expect(items).toEqual(['Mi perfil', 'Modo oscuro', 'Cerrar sesión']);
    });

    it('cada opción del menú lleva su ícono (2026-12-07)', async () => {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN });
      root.querySelector<HTMLButtonElement>('.account')?.click();
      await fixture.whenStable();
      const icons = Array.from(document.querySelectorAll('.mat-mdc-menu-item'), (e) =>
        e.querySelector('mat-icon')?.getAttribute('data-mat-icon-name'),
      );
      expect(icons).toEqual(['person', 'key', 'light-mode', 'logout']);
    });

    it('el botón lleva el avatar, y la flecha gira con el menú abierto (2026-12-07)', async () => {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN });
      const button = root.querySelector<HTMLButtonElement>('.account')!;
      const icon = (name: string) => button.querySelector(`mat-icon[data-mat-icon-name="${name}"]`);
      expect(icon('account-circle')?.getAttribute('aria-hidden')).toBe('true');
      const tooltip = fixture.debugElement.query(By.css('.account')).injector.get(MatTooltip);
      expect(tooltip.message).toBe('Menú de usuario');
      expect(icon('expand-more')?.classList).not.toContain('open');
      expect(button.getAttribute('aria-expanded')).toBe('false');

      button.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(icon('expand-more')?.classList).toContain('open');
      expect(button.getAttribute('aria-expanded')).toBe('true');
    });

    it('"Cerrar sesión" llama al logout y lleva a la oferta con el aviso (RFF-04)', async () => {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN });
      root.querySelector<HTMLButtonElement>('.account')?.click();
      await fixture.whenStable();
      const logoutItem = Array.from(document.querySelectorAll<HTMLElement>('.mat-mdc-menu-item')).at(-1);
      logoutItem?.click();
      TestBed.inject(HttpTestingController).expectOne(`${API}/auth/logout`).flush(null);
      await fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/oferta?aviso=sesion-cerrada');
    });
  });

  it('con un cambio pendiente, solo "Cerrar sesión": sin menú ni enlace de inicio (RFF-02)', async () => {
    const { root } = await create({ token: PASSWORD_CHANGE_TOKEN });
    expect(root.querySelector('mat-sidenav')?.classList).toContain('hidden');
    expect(root.querySelector('sm-user-menu')).toBeNull();
    expect(root.querySelector('a.app-name')).toBeNull();
    // Y el botón del modo, que está en los tres layouts (SPEC-14-apariencia).
    expect(
      Array.from(
        root.querySelectorAll('.toolbar button'),
        (b) => b.getAttribute('aria-label') ?? b.textContent?.trim(),
      ),
    ).toEqual(['Cambiar a modo oscuro', 'Cerrar sesión']);
  });

  it('el nombre del sistema lleva a la página de inicio del rol', async () => {
    const { root } = await create({ token: ESTUDIANTE_TOKEN, rol: 'Profesor' });
    expect(root.querySelector('a.app-name')?.getAttribute('href')).toBe('/mis-grupos');
  });

  it.each<[string, Parameters<typeof create>[0], boolean]>([
    ['con rol en pantalla ancha, sí', { token: ESTUDIANTE_TOKEN }, true],
    ['con rol en celular, no', { token: ESTUDIANTE_TOKEN, wide: false }, false],
    ['con el visitante en pantalla ancha, sí', {}, true],
    ['con el visitante en celular, no', { wide: false }, false],
    ['con el cambio pendiente en pantalla ancha, sí', { token: PASSWORD_CHANGE_TOKEN }, true],
  ])('el birrete antes del nombre del sistema: %s (2026-12-07)', async (_case, options, shown) => {
    const { root } = await create(options);
    const icon = root.querySelector('.app-name .brand-icon');
    expect(icon !== null).toBe(shown);
    if (icon) {
      expect(icon.getAttribute('data-mat-icon-name')).toBe('school');
      expect(icon.getAttribute('aria-hidden')).toBe('true');
    }
    expect(root.querySelector('.app-name')?.textContent?.trim()).toBe('Sistema de Matrícula');
  });

  it('el pie lleva el sistema, el instituto, el año en Costa Rica y la versión (RUI-23)', async () => {
    const { texts } = await create();
    const [identification, version] = texts('sm-footer span');
    expect(identification).toBe('Sistema de Matrícula · Instituto de Cursos Libres · © 2026');
    expect(version).toMatch(/^Versión \d+\.\d+\.\d+/);
  });

  it('el pie va dentro del área que se desplaza, después de la vista: no queda fijo (RUI-23)', async () => {
    const { root } = await create({ token: ESTUDIANTE_TOKEN });
    const content = root.querySelector('mat-sidenav-content');
    expect(content?.querySelector('main + sm-footer')).not.toBeNull();
    expect(root.querySelector('header')?.closest('mat-sidenav-content')).toBeNull();
  });

  describe('el desplazamiento del contenido (decisión del usuario, 2026-12-04)', () => {
    async function scrolledTo(from: string, to: string): Promise<number> {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN });
      const router = TestBed.inject(Router);
      await router.navigateByUrl(from);
      await fixture.whenStable();
      const content = root.querySelector<HTMLElement>('mat-sidenav-content')!;
      content.scrollTop = 400;
      await router.navigateByUrl(to);
      await fixture.whenStable();
      return content.scrollTop;
    }

    it('al cambiar de vista, vuelve arriba', async () => {
      expect(await scrolledTo('/grupos', '/grupos/61')).toBe(0);
    });

    it('al cambiar los filtros o la página, se queda donde estaba', async () => {
      expect(await scrolledTo('/grupos', '/grupos?page=2')).toBe(400);
    });

    it('con un #fragmento, lo deja a la vista', async () => {
      expect(await scrolledTo('/aulas/21', '/aulas/22#ocupacion')).toBe(400);
    });
  });

  describe('el botón del modo (RUI-24, SPEC-14-apariencia)', () => {
    afterEach(() => {
      document.documentElement.classList.remove('sm-dark');
      localStorage.clear();
    });

    /** Los botones de la barra, en orden, por su nombre accesible o su texto. */
    const toolbarButtons = (root: HTMLElement) =>
      Array.from(
        root.querySelectorAll('.toolbar button, .toolbar nav a'),
        (e) => e.getAttribute('aria-label') ?? e.textContent?.trim(),
      );

    it('con el visitante, va después de los enlaces', async () => {
      const { root } = await create();
      expect(toolbarButtons(root)).toEqual([
        'Oferta académica',
        'Iniciar sesión',
        'Registrarse',
        'Cambiar a modo oscuro',
      ]);
    });

    it('con rol, no está en la barra: va en el menú de la cuenta como interruptor (2026-12-07)', async () => {
      const { fixture, root } = await create({ token: ESTUDIANTE_TOKEN });
      expect(toolbarButtons(root)).not.toContain('Cambiar a modo oscuro');
      expect(root.querySelector('sm-theme-toggle')).toBeNull();

      root.querySelector<HTMLButtonElement>('.account')?.click();
      await fixture.whenStable();
      fixture.detectChanges();
      const item = () => document.querySelector<HTMLButtonElement>('.mat-mdc-menu-panel button.theme')!;
      const icon = () => item().querySelector('mat-icon')?.getAttribute('data-mat-icon-name');
      expect(item().getAttribute('role')).toBe('menuitemcheckbox');
      expect(item().getAttribute('aria-checked')).toBe('false');
      expect(icon()).toBe('light-mode');
      expect(item().querySelector('.switch')?.classList).not.toContain('on');

      item().click();
      await fixture.whenStable();
      fixture.detectChanges();
      TestBed.tick();
      expect(TestBed.inject(ThemeService).mode()).toBe('dark');
      expect(document.documentElement.classList).toContain('sm-dark');
      expect(item().getAttribute('aria-checked')).toBe('true');
      expect(icon()).toBe('dark-mode');
      expect(item().querySelector('.switch')?.classList).toContain('on');
      // El menú sigue abierto, para ver el cambio.
      expect(root.querySelector('.account')?.getAttribute('aria-expanded')).toBe('true');
    });

    it('con el cambio pendiente, va antes de "Cerrar sesión"', async () => {
      const { root } = await create({ token: PASSWORD_CHANGE_TOKEN });
      expect(toolbarButtons(root)).toEqual(['Cambiar a modo oscuro', 'Cerrar sesión']);
    });

    it('mientras carga, el marcador es el mismo botón sin el tooltip, y cambia el modo', async () => {
      const { fixture, root } = await create({ defer: DeferBlockState.Placeholder });
      expect(root.querySelector('sm-theme-toggle')).toBeNull();
      const button = root.querySelector<HTMLButtonElement>('.toolbar button[aria-label="Cambiar a modo oscuro"]')!;

      button.click();
      fixture.detectChanges();
      TestBed.tick();
      expect(TestBed.inject(ThemeService).mode()).toBe('dark');
      expect(document.documentElement.classList).toContain('sm-dark');
      expect(toolbarButtons(root)).toContain('Cambiar a modo claro');
    });
  });
});

describe('navFor (§2.3)', () => {
  it('cada rol tiene su orden', async () => {
    const paths = (rol: Rol | null) => navFor(rol).flatMap((g) => g.items.map((o) => o.path));
    expect(paths(null)).toEqual(['/oferta', '/iniciar-sesion', '/registro']);
    expect(paths('Estudiante')).toEqual(['/mis-matriculas', '/mi-horario', '/oferta', '/cursos']);
    expect(paths('Profesor')).toEqual(['/mis-grupos', '/mi-horario', '/oferta', '/cursos', '/aulas']);
    expect(paths('Administrador')).toEqual([
      '/grupos',
      '/grupos/cambios-estado',
      '/cursos',
      '/periodos',
      '/aulas',
      '/oferta',
      '/estudiantes',
      '/profesores',
      '/administradores',
      '/auditoria',
      '/errores',
    ]);
  });
});

describe('activeNavPath', () => {
  const items = [{ path: '/grupos' }, { path: '/grupos/cambios-estado' }, { path: '/cursos' }];

  it('elige la ruta más larga que contiene la dirección', () => {
    expect(activeNavPath('/grupos', items)).toBe('/grupos');
    expect(activeNavPath('/grupos/61/editar', items)).toBe('/grupos');
    expect(activeNavPath('/grupos/cambios-estado', items)).toBe('/grupos/cambios-estado');
    expect(activeNavPath('/grupos/cambios-estado?periodoId=2#x', items)).toBe('/grupos/cambios-estado');
  });

  it('no confunde un prefijo de texto con una ruta, y sin coincidencia da null', () => {
    expect(activeNavPath('/gruposx', items)).toBeNull();
    expect(activeNavPath('/auditoria', items)).toBeNull();
  });
});

describe('Layout: menú de la cuenta en diferido (§8.3)', () => {
  it('mientras carga muestra el avatar y la flecha, sin el menú', async () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: null }));
    TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      imports: [Layout, MatIconTestingModule],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    const fixture = TestBed.createComponent(Layout);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const loading = root.querySelector('.account-loading');
    expect(
      Array.from(loading?.querySelectorAll('mat-icon') ?? [], (i) => i.getAttribute('data-mat-icon-name')),
    ).toEqual(['account-circle', 'expand-more']);
    expect(root.querySelector('sm-user-menu')).toBeNull();
  });
});
