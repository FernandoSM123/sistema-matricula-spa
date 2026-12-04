import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  GRUPO_DETAIL_ABIERTO,
  GRUPO_DETAIL_CANCELADO,
  GRUPO_DETAIL_CERRADO,
  GRUPO_DETAIL_EN_CURSO,
  GRUPO_DETAIL_FINALIZADO,
  GRUPO_DETAIL_NUEVO,
  GRUPO_DETAIL_PLANIFICADO,
  GRUPO_DETAIL_VIRTUAL,
} from '../../../../testing/grupos';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { GrupoDetailResponse, Rol } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { GrupoDetail } from './grupo-detail';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Sin permiso</h1>' })
class ForbiddenStub {}

@Component({ template: '<h1>Grupos</h1>' })
class ListStub {}

describe('GrupoDetail (V-30, RFF-25)', () => {
  let harness: RouterTestingHarness;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'grupos', component: ListStub },
            { path: 'grupos/:id', component: GrupoDetail },
            { path: 'sin-permiso', component: ForbiddenStub },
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
    signIn('Administrador');
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((e) => normalizeWhitespace(e.textContent ?? '').trim());

  function signIn(rol: Rol) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol, nombre: null }));
  }

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(grupo: GrupoDetailResponse = GRUPO_DETAIL_ABIERTO) {
    harness = await RouterTestingHarness.create(`/grupos/${grupo.id}`);
    http().expectOne(`${API}/grupos/${grupo.id}`).flush(grupo);
    await settle();
  }

  /** Los pares de una lista de datos (`dl`), por el título de su sección. */
  function data(heading: string): string[][] {
    const section = [...page().querySelectorAll('section')].find((s) => s.querySelector('h2')?.textContent === heading);
    return [...(section?.querySelectorAll('dl > div') ?? [])].map((d) => [
      d.querySelector('dt')?.textContent?.trim() ?? '',
      normalizeWhitespace(d.querySelector('dd')?.textContent ?? '').trim(),
    ]);
  }

  it('un grupo presencial: el encabezado, los datos, los cupos y los horarios', async () => {
    await open();

    expect(text('h1')).toBe('Grupo 1001 · Excel para la oficina');
    expect(text('sm-detail-header sm-status-badge')).toBe('Abierto');
    expect(data('Datos del grupo')).toEqual([
      ['NRC', '1001'],
      ['Curso', 'EXC-110 · Excel para la oficina'],
      ['Profesor', 'Laura Jiménez Mora'],
      ['Periodo', '2026-III'],
      ['Modalidad', 'Presencial'],
      ['Aula', 'B-201'],
    ]);
    expect(data('Cupos')).toEqual([
      ['Total', '25'],
      ['Ocupados', '18'],
      ['Disponibles', '7'],
    ]);
    expect(texts('.horarios th')).toEqual(['Día', 'Inicio', 'Fin']);
    expect(
      [...page().querySelectorAll('.horarios tbody tr')].map((tr) =>
        [...tr.querySelectorAll('td')].map((td) => td.textContent?.trim()),
      ),
    ).toEqual([
      ['Lunes', '6:00 p. m.', '8:00 p. m.'],
      ['Miércoles', '6:00 p. m.', '8:00 p. m.'],
    ]);
    expect(page().querySelector('sm-banner')).toBeNull();
  });

  it('un grupo virtual: el aula con "—"', async () => {
    await open(GRUPO_DETAIL_VIRTUAL);

    expect(data('Datos del grupo')).toContainEqual(['Modalidad', 'Virtual']);
    expect(data('Datos del grupo')).toContainEqual(['Aula', '—']);
  });

  it.each<[Rol, string, string]>([
    ['Administrador', 'Grupos', '/grupos'],
    ['Profesor', 'Mis grupos', '/mis-grupos'],
    ['Estudiante', 'Excel para la oficina', `/cursos/${GRUPO_DETAIL_ABIERTO.cursoId}`],
  ])('la miga del %s: "%s"', async (rol, label, href) => {
    signIn(rol);
    await open();

    const link = page().querySelector('sm-detail-header nav a');
    expect(link?.textContent?.trim()).toBe(label);
    expect(link?.getAttribute('href')).toBe(href);
  });

  it.each<Rol>(['Profesor', 'Estudiante'])('%s: sin acciones', async (rol) => {
    signIn(rol);
    await open();
    expect(page().querySelectorAll('sm-detail-header .actions a, sm-detail-header .actions button')).toHaveLength(0);
  });

  it('el administrador: "Editar" lleva al formulario', async () => {
    await open();
    const edit = [...page().querySelectorAll('sm-detail-header a')].find((l) => l.textContent?.trim() === 'Editar');
    expect(edit?.getAttribute('href')).toBe(`/grupos/${GRUPO_DETAIL_ABIERTO.id}/editar`);
  });

  it.each([GRUPO_DETAIL_FINALIZADO, GRUPO_DETAIL_CANCELADO])('$estado: sin "Editar"', async (grupo) => {
    await open(grupo);
    expect([...page().querySelectorAll('sm-detail-header a')].map((l) => l.textContent?.trim())).not.toContain(
      'Editar',
    );
  });

  describe('las acciones del administrador (RFF-26 a RFF-28)', () => {
    const overlay = () => TestBed.inject(OverlayContainer).getContainerElement();
    const actions = () =>
      [...page().querySelectorAll<HTMLElement>('sm-detail-header .actions a, sm-detail-header .actions button')].map(
        (b) => (b.hasAttribute('disabled') ? `${b.textContent?.trim()} (deshabilitada)` : b.textContent?.trim()),
      );
    const action = (label: string) =>
      [...page().querySelectorAll<HTMLButtonElement>('sm-detail-header button')].find(
        (b) => b.textContent?.trim() === label,
      )!;
    const dialogButton = (label: string) =>
      [...overlay().querySelectorAll<HTMLButtonElement>('sm-confirm-dialog button')].find(
        (b) => b.textContent?.trim() === label,
      )!;

    it.each<[GrupoDetailResponse, string[]]>([
      [GRUPO_DETAIL_NUEVO, ['Abrir grupo (deshabilitada)', 'Editar', 'Cancelar grupo', 'Eliminar']],
      [GRUPO_DETAIL_PLANIFICADO, ['Abrir grupo', 'Editar', 'Cancelar grupo', 'Eliminar']],
      [GRUPO_DETAIL_ABIERTO, ['Cerrar grupo', 'Editar', 'Cancelar grupo', 'Eliminar']],
      [GRUPO_DETAIL_CERRADO, ['Iniciar clases', 'Editar', 'Cancelar grupo', 'Eliminar']],
      [GRUPO_DETAIL_EN_CURSO, ['Finalizar grupo', 'Editar', 'Cancelar grupo', 'Eliminar']],
      [GRUPO_DETAIL_FINALIZADO, ['Eliminar']],
      [GRUPO_DETAIL_CANCELADO, ['Eliminar']],
    ])('$estado (NRC $nrc): %#', async (grupo, expected) => {
      await open(grupo);
      expect(actions()).toEqual(expected);
    });

    it('después de un cambio de estado, recarga el detalle', async () => {
      await open(GRUPO_DETAIL_ABIERTO);
      action('Cerrar grupo').click();
      await settle();
      dialogButton('Cerrar grupo').click();
      http()
        .expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}/estado`)
        .flush(null, { status: 204, statusText: 'No Content' });
      await settle();
      http().expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}`).flush(GRUPO_DETAIL_CERRADO);
      await settle();

      expect(notified).toEqual(['Grupo cerrado']);
      expect(text('sm-detail-header sm-status-badge')).toBe('Cerrado');
    });

    it('después de eliminar, vuelve a V-28', async () => {
      await open(GRUPO_DETAIL_NUEVO);
      action('Eliminar').click();
      await settle();
      dialogButton('Eliminar grupo').click();
      http().expectOne(`${API}/grupos/${GRUPO_DETAIL_NUEVO.id}`).flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Grupo eliminado']);
      expect(TestBed.inject(Router).url).toBe('/grupos');
    });
  });

  describe('los avisos fijos', () => {
    it('Planificado sin horarios: el aviso para agregar uno y el vacío de la tabla', async () => {
      await open(GRUPO_DETAIL_NUEVO);
      expect(text('sm-banner')).toContain('El grupo se creó en estado Planificado.');
      expect(text('sm-banner')).toContain('Para abrirlo a matrícula, agréguele al menos un horario.');
      expect(text('.empty')).toBe('El grupo todavía no tiene horarios.');
      expect(page().querySelector('.horarios')).toBeNull();
    });

    it('Planificado con horarios: sin aviso', async () => {
      await open(GRUPO_DETAIL_PLANIFICADO);
      expect(page().querySelector('sm-banner')).toBeNull();
    });

    it('Cancelado: el aviso de las matrículas retiradas', async () => {
      await open(GRUPO_DETAIL_CANCELADO);
      expect(text('sm-banner')).toBe('Este grupo fue cancelado. Sus matrículas se retiraron.');
    });
  });

  describe('los errores', () => {
    it.each<[Rol, string, string]>([
      ['Administrador', 'Ir a Grupos', '/grupos'],
      ['Profesor', 'Ir a Mis grupos', '/mis-grupos'],
      ['Estudiante', 'Ir a Mis matrículas', '/mis-matriculas'],
    ])('404 con el %s: "no existe" y "%s"', async (rol, label, href) => {
      signIn(rol);
      harness = await RouterTestingHarness.create('/grupos/999');
      http()
        .expectOne(`${API}/grupos/999`)
        .flush({ status: 404, detail: 'No existe el grupo 999.' }, { status: 404, statusText: 'Not Found' });
      await settle();

      expect(text('.not-found .title')).toBe('El grupo que busca no existe.');
      const link = page().querySelector('.not-found a');
      expect(link?.textContent?.trim()).toBe(label);
      expect(link?.getAttribute('href')).toBe(href);
    });

    it('un id inválido: "no existe", sin pedir nada', async () => {
      harness = await RouterTestingHarness.create('/grupos/abc');
      await settle();
      expect(text('.state .title')).toBe('El grupo que busca no existe.');
      expect(page().querySelector('.state a')?.getAttribute('href')).toBe('/grupos');
    });

    it('403 RN-18: el aviso de V-09', async () => {
      signIn('Profesor');
      harness = await RouterTestingHarness.create('/grupos/61');
      http()
        .expectOne(`${API}/grupos/61`)
        .flush(
          { status: 403, code: 'RN-18', detail: 'No tiene permiso para ver este grupo.' },
          { status: 403, statusText: 'Forbidden' },
        );
      await settle();
      expect(text('h1')).toBe('Sin permiso');
    });
  });
});
