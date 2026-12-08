import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Component } from '@angular/core';
import {
  CURSO_ACTIVO,
  CURSO_INACTIVO,
  GRUPOS_CURSO_PAGE,
  PERIODOS_PAGE,
  PERIODO_VIGENTE,
} from '../../../../testing/catalogos';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { CursoResponse, Rol } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { CursoDetail } from './curso-detail';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Cursos</h1>' })
class CursosStub {}

describe('CursoDetail (V-22, RFF-20)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'cursos', component: CursosStub },
            { path: 'cursos/:id', component: CursoDetail },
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
    signIn('Administrador');
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    // La sección "Grupos" tiene sus propias pruebas (curso-grupos.spec.ts), también las matrículas
    // activas del estudiante para "Ya matriculado".
    http().match(
      (r) => r.url.startsWith(`${API}/periodos`) || r.url.endsWith('/grupos') || r.url === `${API}/me/matriculas`,
    );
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
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim() === label)!;

  function signIn(rol: Rol) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol, nombre: null }));
  }

  /**
   * Deja correr las tareas pendientes. Sin `whenStable()`: con la ventana abierta, la acción que la
   * abrió sigue pendiente y la espera no termina.
   */
  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(curso: CursoResponse = CURSO_ACTIVO, fragment = '') {
    harness = await RouterTestingHarness.create(`/cursos/${curso.id}${fragment}`);
    http().expectOne(`${API}/cursos/${curso.id}`).flush(curso);
    await settle();
    // La sección "Grupos": los periodos del filtro, el vigente y sus grupos.
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    http().expectOne(`${API}/periodos/vigente`).flush(PERIODO_VIGENTE);
    await settle();
    http()
      .expectOne((r) => r.url === `${API}/cursos/${curso.id}/grupos`)
      .flush(GRUPOS_CURSO_PAGE);
    await settle();
  }

  const expectCurso = (curso: CursoResponse): TestRequest => http().expectOne(`${API}/cursos/${curso.id}`);
  const conflict = (code: string, detail: string) =>
    [
      { status: 409, code, detail },
      { status: 409, statusText: 'Conflict' },
    ] as const;

  it('muestra el encabezado, las migas y los datos del curso', async () => {
    await open();

    expect(text('h1')).toBe('EXC-110 · Excel para la oficina');
    expect(page().querySelector('sm-detail-header nav a')?.getAttribute('href')).toBe('/cursos');
    expect(page().querySelector('#grupos sm-curso-grupos')).not.toBeNull();
    const datos = [...page().querySelectorAll('.data > div')].map((d) => [
      d.querySelector('dt')?.textContent?.trim(),
      normalizeWhitespace(d.querySelector('dd')?.textContent ?? '').trim(),
    ]);
    expect(datos).toEqual([
      ['Código', 'EXC-110'],
      ['Nivel', 'Básico'],
      ['Duración', '32 horas'],
      ['Costo', '₡35 000,00'],
      ['Descripción', 'Fórmulas, tablas y gráficos para el trabajo diario.'],
    ]);
  });

  it('sin descripción, "—"', async () => {
    await open(CURSO_INACTIVO);
    expect(text('.full dd')).toBe('—');
  });

  it('el administrador: con el curso activo, Editar, Desactivar y Eliminar, y la etiqueta "Activo"', async () => {
    await open();

    expect(actions()).toEqual(['Editar', 'Desactivar', 'Eliminar', 'Ver historial de cambios']);
    expect(page().querySelector('sm-detail-header a[href="/cursos/11/editar"]')).not.toBeNull();
    expect(text('sm-detail-header sm-status-badge')).toBe('Activo');
  });

  it('el administrador: con el curso inactivo, Reactivar en lugar de Desactivar', async () => {
    await open(CURSO_INACTIVO);

    expect(actions()).toEqual(['Editar', 'Reactivar', 'Eliminar', 'Ver historial de cambios']);
    expect(text('sm-detail-header sm-status-badge')).toBe('Inactivo');
  });

  it.each<Rol>(['Estudiante', 'Profesor'])('%s: solo los datos, sin acciones ni etiqueta', async (rol) => {
    signIn(rol);
    await open(CURSO_INACTIVO);

    expect(actions()).toEqual([]);
    expect(page().querySelector('sm-detail-header sm-status-badge')).toBeNull();
    expect(text('h1')).toBe('FRA-100 · Francés básico');
  });

  it('404: "El curso que busca no existe." con el enlace a Cursos', async () => {
    harness = await RouterTestingHarness.create('/cursos/999');
    http()
      .expectOne(`${API}/cursos/999`)
      .flush({ status: 404, detail: 'El curso no existe.' }, { status: 404, statusText: 'Not Found' });
    await settle();

    expect(text('sm-content-state .title')).toBe('El curso que busca no existe.');
    expect(page().querySelector('sm-content-state a')?.getAttribute('href')).toBe('/cursos');
  });

  it.each(['abc', '0', '-1'])('un id inválido (%s) muestra "no existe" sin llamar a la API', async (id) => {
    harness = await RouterTestingHarness.create(`/cursos/${id}`);
    await settle();

    http().expectNone(() => true);
    expect(text('.state .title')).toBe('El curso que busca no existe.');
    expect(page().querySelector('.state a')?.getAttribute('href')).toBe('/cursos');
  });

  describe('acciones del administrador (RUI-07)', () => {
    it('Desactivar: confirma, desactiva, avisa y recarga el curso', async () => {
      await open();
      pageButton('Desactivar').click();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar el curso EXC-110?');
      dialogButton('Desactivar curso').click();
      const request = http().expectOne(`${API}/cursos/11/desactivar`);
      expect(request.request.method).toBe('POST');
      request.flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Curso desactivado']);
      expectCurso(CURSO_ACTIVO).flush({ ...CURSO_ACTIVO, activo: false });
      await settle();
      expect(actions()).toEqual(['Editar', 'Reactivar', 'Eliminar', 'Ver historial de cambios']);
    });

    it('con #grupos ("Ver sus grupos" desde el listado), el foco va a la sección Grupos al cargar', async () => {
      await open(CURSO_ACTIVO, '#grupos');
      expect(document.activeElement?.id).toBe('grupos');
    });

    it('sin #grupos, el foco no se mueve', async () => {
      await open();
      expect(document.activeElement?.id).not.toBe('grupos');
    });

    it('Desactivar con 409 RN-37: el mensaje y "Ver sus grupos", que lleva a la sección Grupos sin filtro de estado', async () => {
      await open();
      await TestBed.inject(Router).navigateByUrl('/cursos/11?estado=Abierto');
      await settle();
      pageButton('Desactivar').click();
      await settle();
      dialogButton('Desactivar curso').click();
      http()
        .expectOne(`${API}/cursos/11/desactivar`)
        .flush(...conflict('RN-37', 'No se puede desactivar el curso porque tiene grupos vigentes.'));
      await settle();

      expect(normalizeWhitespace(dialog()?.textContent ?? '')).toContain(
        'No se puede desactivar el curso porque tiene grupos vigentes.',
      );
      dialogButton('Ver sus grupos').click();
      await settle();

      expect(dialog()).toBeNull();
      expect(TestBed.inject(Router).url).toBe('/cursos/11#grupos');
      expect(document.activeElement?.id).toBe('grupos');
      expect(notified).toEqual([]);
    });

    it('Reactivar: confirma, reactiva, avisa y recarga', async () => {
      await open(CURSO_INACTIVO);
      pageButton('Reactivar').click();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Reactivar el curso FRA-100?');
      dialogButton('Reactivar curso').click();
      http().expectOne(`${API}/cursos/12/reactivar`).flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Curso reactivado']);
      expectCurso(CURSO_INACTIVO).flush({ ...CURSO_INACTIVO, activo: true });
      await settle();
    });

    it('Eliminar: la reforzada; con éxito, vuelve a Cursos con el aviso', async () => {
      await open();
      pageButton('Eliminar').click();
      await settle();

      expect(dialog()?.textContent).toContain('Esta acción no se puede deshacer.');
      dialogButton('Eliminar curso').click();
      const request = http().expectOne(`${API}/cursos/11`);
      expect(request.request.method).toBe('DELETE');
      request.flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Curso eliminado']);
      expect(TestBed.inject(Router).url).toBe('/cursos');
    });

    it('Eliminar con 409 RN-34: "Desactivar en su lugar" abre la confirmación de desactivar', async () => {
      await open();
      pageButton('Eliminar').click();
      await settle();
      dialogButton('Eliminar curso').click();
      http()
        .expectOne(`${API}/cursos/11`)
        .flush(...conflict('RN-34', 'No se puede eliminar el curso porque tiene grupos registrados.'));
      await settle();

      expect(normalizeWhitespace(dialog()?.textContent ?? '')).toContain(
        'No se puede eliminar el curso porque tiene grupos registrados.',
      );
      dialogButton('Desactivar en su lugar').click();
      await settle();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar el curso EXC-110?');
      dialogButton('Desactivar curso').click();
      http().expectOne(`${API}/cursos/11/desactivar`).flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Curso desactivado']);
      expectCurso(CURSO_ACTIVO).flush({ ...CURSO_ACTIVO, activo: false });
      await settle();
    });

    it('cancelar no llama a la API', async () => {
      await open();
      pageButton('Eliminar').click();
      await settle();
      dialogButton('Cancelar').click();
      await settle();

      expect(dialog()).toBeNull();
      expect(notified).toEqual([]);
    });
  });
  describe('el historial de cambios (RFF-40)', () => {
    const links = () =>
      [...page().querySelectorAll<HTMLAnchorElement>('sm-detail-header .actions a')].filter((a) =>
        a.getAttribute('href')?.startsWith('/auditoria'),
      );

    it('"Ver historial de cambios" abre V-36 con el nombre en el estado', async () => {
      signIn('Administrador');
      await open();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

      expect(links().map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
        ['Ver historial de cambios', '/auditoria?entidad=Curso&entidadId=11'],
      ]);
      links()[0].click();
      expect(navigate.mock.calls[0][1]?.state).toEqual({
        auditRecord: { entidad: 'Curso', entidadId: 11, name: 'EXC-110 · Excel para la oficina' },
      });
    });
  });
});
