import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MATRICULA_ACTIVA, PERIODO_VIGENTE } from '../../../../testing/matriculas';
import { ESTUDIANTE_ACTIVO, ESTUDIANTE_DEMO, ESTUDIANTE_INACTIVO } from '../../../../testing/personas';
import { ADMINISTRADOR_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { EstudianteResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { EnrollAction } from '../../matricula';
import { EstudianteDetail } from './estudiante-detail';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Estudiantes</h1>' })
class EstudiantesStub {}

@Component({ template: '<h1>Origen</h1>' })
class OriginStub {}

describe('EstudianteDetail (V-16, RFF-14 a RFF-17)', () => {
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
            { path: 'estudiantes', component: EstudiantesStub },
            { path: 'estudiantes/:id', component: EstudianteDetail },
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
  const enrollDialog = () => overlay.querySelector<HTMLElement>('sm-enroll-dialog');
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

  async function open(estudiante: EstudianteResponse = ESTUDIANTE_ACTIVO, query = '') {
    harness = await RouterTestingHarness.create(`/estudiantes/${estudiante.id}${query}`);
    http().expectOne(`${API}/estudiantes/${estudiante.id}`).flush(estudiante);
    await settle();
  }

  /** Llega al detalle como desde el registro, con el aviso de `correoEnviado: false` (supuesto 4). */
  async function openAfterSignUp(
    estudiante: EstudianteResponse = ESTUDIANTE_ACTIVO,
    state: object = { correoNoEnviado: true },
  ) {
    harness = await RouterTestingHarness.create('/origen');
    await TestBed.inject(Router).navigate(['/estudiantes', estudiante.id], { state });
    TestBed.tick();
    http().expectOne(`${API}/estudiantes/${estudiante.id}`).flush(estudiante);
    await settle();
  }

  const noContent = { status: 204, statusText: 'No Content' };

  it('el encabezado: el nombre completo, la miga y la etiqueta de estado', async () => {
    await open();

    expect(text('h1')).toBe('María Fernanda Quesada Rojas');
    expect(page().querySelector('sm-detail-header nav a')?.getAttribute('href')).toBe('/estudiantes');
    expect(text('sm-detail-header nav [aria-current]')).toBe('Detalle');
    expect(text('sm-detail-header sm-status-badge')).toBe('Activo');
  });

  it('"Datos personales" y "Cuenta", con las fechas formateadas, en la pestaña "Datos"', async () => {
    await open();

    expect(section('Datos personales')).toEqual([
      ['Cédula', '1-1789-0345'],
      ['Nombre', 'María Fernanda'],
      ['Apellidos', 'Quesada Rojas'],
      ['Teléfono', '8812-3456'],
      ['Fecha de nacimiento', '22/05/2002'],
      ['Dirección', 'Barrio Escalante, San José'],
    ]);
    expect(section('Cuenta')).toEqual([
      ['Correo', 'maria.quesada@correo.test'],
      ['Estado', 'Activo'],
      ['Fecha de registro', '03/07/2026'],
      ['Cuenta creada', '03/07/2026 9:12 a. m.'],
      ['Último ingreso', '19/11/2026 8:15 a. m.'],
    ]);
    expect(tabs()).toEqual(['Datos', 'Matrículas', 'Horario']);
    expect(activeTab()).toBe('Datos');
  });

  it('sin los datos opcionales, "—" y "Nunca ha ingresado"', async () => {
    await open(ESTUDIANTE_INACTIVO);

    expect(section('Datos personales')).toContainEqual(['Fecha de nacimiento', '—']);
    expect(section('Datos personales')).toContainEqual(['Dirección', '—']);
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
    expect(page().querySelector('sm-detail-header a[href="/estudiantes/21/editar"]')).not.toBeNull();
  });

  it('el estudiante de demostración: la marca, la nota y solo los historiales (RN-53, SPEC-20-modo-demo)', async () => {
    await open(ESTUDIANTE_DEMO);

    expect([...page().querySelectorAll('sm-detail-header sm-status-badge')].map((b) => b.textContent?.trim())).toEqual([
      'Demo',
      'Activo',
    ]);
    expect(actions()).toEqual(['Ver historial de cambios', 'Ver historial de la cuenta']);
    expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
      'Esta es una cuenta de demostración: no se puede modificar.',
    );
    // Los datos relacionados no se protegen: las pestañas siguen (matrículas y horario).
    expect(tabs()).toEqual(['Datos', 'Matrículas', 'Horario']);
  });

  it('inactivo: Editar, Reactivar y Eliminar', async () => {
    await open(ESTUDIANTE_INACTIVO);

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
    it('Desactivar: el aviso y la recarga del estudiante', async () => {
      await open();
      pageButton('Desactivar').click();
      await settle();
      dialogButton('Desactivar estudiante').click();
      http().expectOne(`${API}/estudiantes/21/desactivar`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Estudiante desactivado']);
      http()
        .expectOne(`${API}/estudiantes/21`)
        .flush({ ...ESTUDIANTE_ACTIVO, activo: false });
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
      await open(ESTUDIANTE_INACTIVO);
      pageButton('Reactivar').click();
      await settle();
      dialogButton('Reactivar estudiante').click();
      http().expectOne(`${API}/estudiantes/22/reactivar`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Estudiante reactivado']);
      http().expectOne(`${API}/estudiantes/22`).flush(ESTUDIANTE_INACTIVO);
      await settle();
    });

    it('Eliminar: vuelve a /estudiantes con "Estudiante eliminado"', async () => {
      await open();
      pageButton('Eliminar').click();
      await settle();
      dialogButton('Eliminar estudiante').click();
      http().expectOne(`${API}/estudiantes/21`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Estudiante eliminado']);
      expect(TestBed.inject(Router).url).toBe('/estudiantes');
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
      await openAfterSignUp(ESTUDIANTE_ACTIVO, { correoNoEnviado: true, topeCorreoAlcanzado: true });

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
      http().expectOne(`${API}/usuarios/221/reenviar-temporal`).flush({ correoEnviado: true });
      await settle();

      expect(notified).toEqual(['Contraseña temporal enviada']);
      expect(banner()).toBeNull();
      http().expectOne(`${API}/estudiantes/21`).flush(ESTUDIANTE_ACTIVO);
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
    const matriculasUrl = `${API}/estudiantes/21/matriculas`;
    const horarioUrl = `${API}/estudiantes/21/horario`;
    const emptyPage = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 };

    /** La lista de matrículas pide el vigente antes que las matrículas: empieza en él (COR-SPA-02 C-03). */
    async function flushVigente() {
      http().expectOne(`${API}/periodos/vigente`).flush(PERIODO_VIGENTE);
      await settle();
    }

    it('"Datos" no pide matrículas, periodos ni horario', async () => {
      await open();

      http().expectNone((r) => r.url === matriculasUrl || r.url === horarioUrl || r.url.includes('/periodos'));
    });

    it('?pestana=matriculas: la lista del estudiante, con su página en la URL, y su vacío', async () => {
      await open(ESTUDIANTE_ACTIVO, '?pestana=matriculas&pageSize=50');
      await flushVigente();

      expect(activeTab()).toBe('Matrículas');
      const request = http().expectOne((r) => r.url === matriculasUrl);
      expect(request.request.params.get('pageSize')).toBe('50');
      expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
      request.flush(emptyPage);
      http().expectOne(`${API}/periodos?pageSize=100`).flush(emptyPage);
      await settle();
      expect(text('sm-matricula-table .empty .title')).toBe(
        `Este estudiante no tiene matrículas en el periodo ${PERIODO_VIGENTE.nombre}.`,
      );
    });

    it('"Matricular" abre V-32 del administrador con el nombre completo; al cancelar, no recarga', async () => {
      await open(ESTUDIANTE_ACTIVO, '?pestana=matriculas');
      await flushVigente();
      http()
        .expectOne((r) => r.url === matriculasUrl)
        .flush(emptyPage);
      http().expectOne(`${API}/periodos?pageSize=100`).flush(emptyPage);
      await settle();

      pageButton('Matricular').click();
      await settle();
      expect(normalizeWhitespace(enrollDialog()?.querySelector('h2')?.textContent ?? '').trim()).toBe(
        'Matricular a María Fernanda Quesada Rojas',
      );
      http().match((r) => r.url.includes('/periodos'));
      [...enrollDialog()!.querySelectorAll<HTMLButtonElement>('button')]
        .find((b) => b.textContent?.trim() === 'Cancelar')!
        .click();
      await settle();

      expect(enrollDialog()).toBeNull();
      http().expectNone((r) => r.url === matriculasUrl);
    });

    it('"Matricular" con éxito: la lista de matrículas se recarga', async () => {
      const enroll = vi.spyOn(TestBed.inject(EnrollAction), 'enroll').mockResolvedValue(MATRICULA_ACTIVA);
      await open(ESTUDIANTE_ACTIVO, '?pestana=matriculas');
      await flushVigente();
      http()
        .expectOne((r) => r.url === matriculasUrl)
        .flush(emptyPage);
      http().expectOne(`${API}/periodos?pageSize=100`).flush(emptyPage);
      await settle();

      pageButton('Matricular').click();
      await settle();

      expect(enroll).toHaveBeenCalledWith({ id: 21, nombreCompleto: 'María Fernanda Quesada Rojas' });
      http()
        .expectOne((r) => r.url === matriculasUrl)
        .flush(emptyPage);
      await settle();
    });

    it('?pestana=horario: el horario del estudiante', async () => {
      await open(ESTUDIANTE_ACTIVO, '?pestana=horario');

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
      await open(ESTUDIANTE_ACTIVO, '?pestana=matriculas&estado=Activa&page=2');
      http().match((r) => r.url === matriculasUrl || r.url.includes('/periodos'));

      tabElements()[2].click();
      await settle();
      expect(TestBed.inject(Router).url).toBe('/estudiantes/21?pestana=horario');
      http().match((r) => r.url.includes('/periodos') || r.url === horarioUrl);

      tabElements()[0].click();
      await settle();
      expect(TestBed.inject(Router).url).toBe('/estudiantes/21');
    });

    it('Desactivar con 409 RN-36: "Ver sus matrículas" abre la pestaña "Matrículas"', async () => {
      await open();
      pageButton('Desactivar').click();
      await settle();
      dialogButton('Desactivar estudiante').click();
      http()
        .expectOne(`${API}/estudiantes/21/desactivar`)
        .flush(
          { status: 409, code: 'RN-36', detail: 'Tiene matrículas activas.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();
      dialogButton('Ver sus matrículas').click();
      await settle();

      expect(dialog()).toBeNull();
      expect(TestBed.inject(Router).url).toBe('/estudiantes/21?pestana=matriculas');
      expect(activeTab()).toBe('Matrículas');
      expect(notified).toEqual([]);
      http().match((r) => r.url === matriculasUrl || r.url.includes('/periodos'));
    });
  });

  describe('no existe (RUI-03)', () => {
    it('404: "El estudiante que busca no existe." con "Ir a Estudiantes"', async () => {
      harness = await RouterTestingHarness.create('/estudiantes/999');
      http()
        .expectOne(`${API}/estudiantes/999`)
        .flush({ status: 404, detail: 'No existe.' }, { status: 404, statusText: 'Not Found' });
      await settle();

      expect(text('.not-found .title')).toBe('El estudiante que busca no existe.');
      expect(page().querySelector('.not-found a')?.getAttribute('href')).toBe('/estudiantes');
    });

    it('un id inválido, sin pedir nada a la API', async () => {
      harness = await RouterTestingHarness.create('/estudiantes/abc');
      await settle();

      expect(text('.state .title')).toBe('El estudiante que busca no existe.');
      expect(page().querySelector('.state a')?.getAttribute('href')).toBe('/estudiantes');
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
        ['Ver historial de cambios', '/auditoria?entidad=Estudiante&entidadId=21'],
        ['Ver historial de la cuenta', '/auditoria?entidad=Usuario&entidadId=221'],
      ]);
      links()[0].click();
      expect(navigate.mock.calls[0][1]?.state).toEqual({
        auditRecord: { entidad: 'Estudiante', entidadId: 21, name: 'María Fernanda Quesada Rojas' },
      });
      links()[1].click();
      expect(navigate.mock.calls[1][1]?.state).toEqual({
        auditRecord: { entidad: 'Usuario', entidadId: 221, name: 'María Fernanda Quesada Rojas' },
      });
    });
  });
});
