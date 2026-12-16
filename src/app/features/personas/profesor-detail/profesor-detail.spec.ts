import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PERIODO_VIGENTE } from '../../../../testing/matriculas';
import { PROFESOR_ACTIVO, PROFESOR_DEMO, PROFESOR_INACTIVO } from '../../../../testing/personas';
import { ADMINISTRADOR_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { ProfesorResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { ProfesorDetail } from './profesor-detail';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Profesores</h1>' })
class ProfesoresStub {}

@Component({ template: '<h1>Origen</h1>' })
class OriginStub {}

describe('ProfesorDetail (V-19, RFF-14 a RFF-17)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ADMINISTRADOR_TOKEN, nombre: null }));
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'origen', component: OriginStub },
            { path: 'profesores', component: ProfesoresStub },
            { path: 'profesores/:id', component: ProfesorDetail },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const actions = () =>
    [...page().querySelectorAll('sm-detail-header .actions a, sm-detail-header .actions button')].map((b) =>
      b.textContent?.trim(),
    );
  const pageButton = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label)!;
  const tabElements = () => [...page().querySelectorAll<HTMLElement>('[role="tab"]')];
  const tabs = () => tabElements().map((t) => normalizeWhitespace(t.textContent ?? '').trim());
  const activeTab = () =>
    normalizeWhitespace(page().querySelector('[role="tab"][aria-selected="true"]')?.textContent ?? '').trim();
  const banner = () => page().querySelector<HTMLElement>('sm-banner');
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim() === label)!;

  /** Los pares término y valor de una sección, por su título. */
  function section(heading: string): string[][] {
    const box = [...page().querySelectorAll('section')].find((s) => s.querySelector('h2')?.textContent === heading);
    return [...(box?.querySelectorAll('dl > div') ?? [])].map((d) => [
      d.querySelector('dt')?.textContent?.trim() ?? '',
      normalizeWhitespace(d.querySelector('dd')?.textContent ?? '').trim(),
    ]);
  }

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(profesor: ProfesorResponse = PROFESOR_ACTIVO, query = '') {
    harness = await RouterTestingHarness.create(`/profesores/${profesor.id}${query}`);
    http().expectOne(`${API}/profesores/${profesor.id}`).flush(profesor);
    await settle();
  }

  /** Llega al detalle como desde el registro, con el aviso de `correoEnviado: false` (supuesto 4). */
  async function openAfterSignUp(
    profesor: ProfesorResponse = PROFESOR_ACTIVO,
    state: object = { correoNoEnviado: true },
  ) {
    harness = await RouterTestingHarness.create('/origen');
    await TestBed.inject(Router).navigate(['/profesores', profesor.id], { state });
    TestBed.tick();
    http().expectOne(`${API}/profesores/${profesor.id}`).flush(profesor);
    await settle();
  }

  const noContent = { status: 204, statusText: 'No Content' };

  it('el encabezado: el nombre completo, la miga y la etiqueta de estado', async () => {
    await open();

    expect(text('h1')).toBe('Laura Jiménez Mora');
    expect(page().querySelector('sm-detail-header nav a')?.getAttribute('href')).toBe('/profesores');
    expect(text('sm-detail-header nav [aria-current]')).toBe('Detalle');
    expect(text('sm-detail-header sm-status-badge')).toBe('Activo');
  });

  it('"Datos personales y laborales" y "Cuenta", con las fechas formateadas, en la pestaña "Datos"', async () => {
    await open();

    expect(section('Datos personales y laborales')).toEqual([
      ['Cédula', '1-1023-0456'],
      ['Nombre', 'Laura'],
      ['Apellidos', 'Jiménez Mora'],
      ['Teléfono', '8890-1234'],
      ['Especialidad', 'Inglés'],
      ['Fecha de contratación', '15/01/2020'],
    ]);
    expect(section('Cuenta')).toEqual([
      ['Correo', 'laura.jimenez@correo.test'],
      ['Estado', 'Activo'],
      ['Cuenta creada', '15/01/2020 10:30 a. m.'],
      ['Último ingreso', '18/11/2026 5:40 p. m.'],
    ]);
    expect(tabs()).toEqual(['Datos', 'Grupos', 'Horario']);
    expect(activeTab()).toBe('Datos');
  });

  it('sin los datos opcionales, "—" y "Nunca ha ingresado"', async () => {
    await open(PROFESOR_INACTIVO);

    expect(section('Datos personales y laborales')).toContainEqual(['Especialidad', '—']);
    expect(section('Datos personales y laborales')).toContainEqual(['Fecha de contratación', '—']);
    expect(section('Cuenta')).toContainEqual(['Último ingreso', 'Nunca ha ingresado']);
    expect(section('Cuenta')).toContainEqual(['Estado', 'Inactivo']);
  });

  it('activo: Editar, Reenviar temporal, Desactivar y Eliminar (RFF-14)', async () => {
    await open();

    expect(actions()).toEqual([
      'Editar',
      'Reenviar temporal',
      'Desactivar',
      'Eliminar',
      'Ver historial de cambios',
      'Ver historial de la cuenta',
    ]);
    expect(page().querySelector('sm-detail-header a[href="/profesores/31/editar"]')).not.toBeNull();
  });

  it('el profesor de demostración: la marca, la nota y solo los historiales (RN-53, SPEC-20-modo-demo)', async () => {
    await open(PROFESOR_DEMO);

    expect([...page().querySelectorAll('sm-detail-header sm-status-badge')].map((b) => b.textContent?.trim())).toEqual([
      'Demo',
      'Activo',
    ]);
    expect(actions()).toEqual(['Ver historial de cambios', 'Ver historial de la cuenta']);
    expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
      'Esta es una cuenta de demostración: no se puede modificar.',
    );
    // Los datos relacionados no se protegen: las pestañas siguen (grupos y horario).
    expect(tabs()).toEqual(['Datos', 'Grupos', 'Horario']);
  });

  it('inactivo: Editar, Reactivar y Eliminar', async () => {
    await open(PROFESOR_INACTIVO);

    expect(actions()).toEqual([
      'Editar',
      'Reactivar',
      'Eliminar',
      'Ver historial de cambios',
      'Ver historial de la cuenta',
    ]);
    expect(text('sm-detail-header sm-status-badge')).toBe('Inactivo');
  });

  describe('después de cada acción', () => {
    it('Desactivar: el aviso y la recarga del profesor', async () => {
      await open();
      pageButton('Desactivar').click();
      await settle();
      dialogButton('Desactivar profesor').click();
      http().expectOne(`${API}/profesores/31/desactivar`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Profesor desactivado']);
      http()
        .expectOne(`${API}/profesores/31`)
        .flush({ ...PROFESOR_ACTIVO, activo: false });
      await settle();
      expect(actions()).toEqual([
        'Editar',
        'Reactivar',
        'Eliminar',
        'Ver historial de cambios',
        'Ver historial de la cuenta',
      ]);
    });

    it('Reactivar: el aviso y la recarga', async () => {
      await open(PROFESOR_INACTIVO);
      pageButton('Reactivar').click();
      await settle();
      dialogButton('Reactivar profesor').click();
      http().expectOne(`${API}/profesores/32/reactivar`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Profesor reactivado']);
      http().expectOne(`${API}/profesores/32`).flush(PROFESOR_INACTIVO);
      await settle();
    });

    it('Eliminar: vuelve a /profesores con "Profesor eliminado"', async () => {
      await open();
      pageButton('Eliminar').click();
      await settle();
      dialogButton('Eliminar profesor').click();
      http().expectOne(`${API}/profesores/31`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Profesor eliminado']);
      expect(TestBed.inject(Router).url).toBe('/profesores');
    });
  });

  describe('el aviso fijo de correoEnviado: false (RFF-12, RUI-21)', () => {
    it('sin el estado de la navegación, no aparece', async () => {
      await open();
      expect(banner()).toBeNull();
    });

    it('con el estado, el aviso con "Reenviar temporal" y "Cerrar"', async () => {
      await openAfterSignUp();

      expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
        'La cuenta se creó, pero no se pudo enviar la contraseña temporal.',
      );
      expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
        'Revise que el correo sea correcto y reenvíela.',
      );
      expect([...banner()!.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual([
        'Reenviar temporal',
        'Cerrar',
      ]);
    });

    it('con el tope de correos (RN-54), el aviso del tope solo con "Cerrar" (COR-SPA-04 C-02)', async () => {
      await openAfterSignUp(PROFESOR_ACTIVO, { correoNoEnviado: true, topeCorreoAlcanzado: true });

      expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
        'La cuenta se creó, pero no se envió la contraseña temporal.',
      );
      expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
        'Se alcanzó el límite diario de correos para este destinatario. Reenvíela mañana desde «Reenviar temporal».',
      );
      expect([...banner()!.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual(['Cerrar']);
    });

    it('"Cerrar" lo quita', async () => {
      await openAfterSignUp();
      [...banner()!.querySelectorAll<HTMLButtonElement>('button')]
        .find((b) => b.textContent?.trim() === 'Cerrar')!
        .click();
      await settle();

      expect(banner()).toBeNull();
    });

    it('reenviar con éxito desde el aviso lo quita y recarga', async () => {
      await openAfterSignUp();
      banner()!.querySelector<HTMLButtonElement>('button')!.click();
      await settle();
      dialogButton('Reenviar temporal').click();
      http().expectOne(`${API}/usuarios/331/reenviar-temporal`).flush({ correoEnviado: true });
      await settle();

      expect(notified).toEqual(['Contraseña temporal enviada']);
      expect(banner()).toBeNull();
      http().expectOne(`${API}/profesores/31`).flush(PROFESOR_ACTIVO);
      await settle();
    });

    it('si se cancela el reenvío, el aviso sigue', async () => {
      await openAfterSignUp();
      banner()!.querySelector<HTMLButtonElement>('button')!.click();
      await settle();
      dialogButton('Cancelar').click();
      await settle();

      expect(banner()).not.toBeNull();
    });
  });

  describe('las pestañas (SPEC-15-matricula)', () => {
    const gruposUrl = `${API}/profesores/31/grupos`;
    const horarioUrl = `${API}/profesores/31/horario`;
    const emptyPage = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 };

    it('"Datos" no pide grupos, periodos ni horario', async () => {
      await open();

      http().expectNone((r) => r.url === gruposUrl || r.url === horarioUrl || r.url.includes('/periodos'));
    });

    it('?pestana=grupos: los grupos del profesor, con su página en la URL; sin periodo, su vacío', async () => {
      await open(PROFESOR_ACTIVO, '?pestana=grupos&periodoId=todos&pageSize=50');

      expect(activeTab()).toBe('Grupos');
      http().expectOne(`${API}/periodos?pageSize=100`).flush(emptyPage);
      http().expectOne(`${API}/periodos/vigente`).flush(PERIODO_VIGENTE);
      await settle();
      const request = http().expectOne((r) => r.url === gruposUrl);
      expect(request.request.params.get('pageSize')).toBe('50');
      expect(request.request.params.has('periodoId')).toBe(false);
      request.flush(emptyPage);
      await settle();
      expect(text('sm-profesor-grupos .empty .title')).toBe('Este profesor todavía no tiene grupos.');
    });

    it('?pestana=horario: el horario del profesor', async () => {
      await open(PROFESOR_ACTIVO, '?pestana=horario');

      expect(activeTab()).toBe('Horario');
      http().expectOne(`${API}/periodos?pageSize=100`).flush(emptyPage);
      http().expectOne(`${API}/periodos/vigente`).flush(PERIODO_VIGENTE);
      await settle();
      http()
        .expectOne((r) => r.url === horarioUrl)
        .flush([]);
      await settle();
    });

    it('cambiar de pestaña deja solo la pestaña en la URL (supuesto 8)', async () => {
      await open(PROFESOR_ACTIVO, '?pestana=grupos&periodoId=todos&page=2');
      http().match((r) => r.url === gruposUrl || r.url.includes('/periodos'));

      tabElements()[2].click();
      await settle();
      expect(TestBed.inject(Router).url).toBe('/profesores/31?pestana=horario');
      http().match((r) => r.url.includes('/periodos') || r.url === horarioUrl);
      await settle();
      http().match((r) => r.url === horarioUrl);

      tabElements()[0].click();
      await settle();
      expect(TestBed.inject(Router).url).toBe('/profesores/31');
    });

    it('Desactivar con 409 RN-37: "Ver sus grupos" abre la pestaña "Grupos"', async () => {
      await open();
      pageButton('Desactivar').click();
      await settle();
      dialogButton('Desactivar profesor').click();
      http()
        .expectOne(`${API}/profesores/31/desactivar`)
        .flush(
          { status: 409, code: 'RN-37', detail: 'Tiene grupos vigentes.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();
      dialogButton('Ver sus grupos').click();
      await settle();

      expect(dialog()).toBeNull();
      expect(TestBed.inject(Router).url).toBe('/profesores/31?pestana=grupos');
      expect(activeTab()).toBe('Grupos');
      expect(notified).toEqual([]);
      http().match((r) => r.url.includes('/periodos'));
      await settle();
      http().match((r) => r.url === gruposUrl);
    });
  });

  describe('no existe (RUI-03)', () => {
    it('404: "El profesor que busca no existe." con "Ir a Profesores"', async () => {
      harness = await RouterTestingHarness.create('/profesores/999');
      http()
        .expectOne(`${API}/profesores/999`)
        .flush({ status: 404, detail: 'No existe.' }, { status: 404, statusText: 'Not Found' });
      await settle();

      expect(text('.not-found .title')).toBe('El profesor que busca no existe.');
      expect(page().querySelector('.not-found a')?.getAttribute('href')).toBe('/profesores');
    });

    it('un id inválido, sin pedir nada a la API', async () => {
      harness = await RouterTestingHarness.create('/profesores/abc');
      await settle();

      expect(text('.state .title')).toBe('El profesor que busca no existe.');
      expect(page().querySelector('.state a')?.getAttribute('href')).toBe('/profesores');
    });
  });
  describe('el historial de cambios (RFF-40)', () => {
    const links = () =>
      [...page().querySelectorAll<HTMLAnchorElement>('sm-detail-header .actions a')].filter((a) =>
        a.getAttribute('href')?.startsWith('/auditoria'),
      );

    it('"Ver historial de cambios" y "Ver historial de la cuenta" abren V-36 con el nombre en el estado', async () => {
      await open();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

      expect(links().map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
        ['Ver historial de cambios', '/auditoria?entidad=Profesor&entidadId=31'],
        ['Ver historial de la cuenta', '/auditoria?entidad=Usuario&entidadId=331'],
      ]);
      links()[0].click();
      expect(navigate.mock.calls[0][1]?.state).toEqual({
        auditRecord: { entidad: 'Profesor', entidadId: 31, name: 'Laura Jiménez Mora' },
      });
      links()[1].click();
      expect(navigate.mock.calls[1][1]?.state).toEqual({
        auditRecord: { entidad: 'Usuario', entidadId: 331, name: 'Laura Jiménez Mora' },
      });
    });
  });
});
