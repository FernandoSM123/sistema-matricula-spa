import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import {
  GRUPO_DETAIL_ABIERTO,
  GRUPO_DETAIL_CANCELADO,
  GRUPO_DETAIL_CERRADO,
  GRUPO_DETAIL_EN_CURSO,
  GRUPO_DETAIL_FINALIZADO,
  GRUPO_DETAIL_NUEVO,
  GRUPO_DETAIL_PLANIFICADO,
} from '../../../testing/grupos';
import { normalizeWhitespace } from '../../../testing/whitespace';
import { API_URL } from '../../api/api-url';
import type { EstadoGrupo, GrupoDetailResponse } from '../../api/models';
import { errorInterceptor } from '../../core/http/error-interceptor';
import { NotificationService } from '../../shared/ui/notification-service';
import { canAdvance, canCancel, canEdit, GrupoActions, NEXT_ESTADO } from './grupo-actions';

const API = 'http://api.prueba/api/v1';
const NO_CONTENT = { status: 204, statusText: 'No Content' };
const conflict = (code: string, detail: string) =>
  [
    { status: 409, code, detail },
    { status: 409, statusText: 'Conflict' },
  ] as const;

describe('NEXT_ESTADO, canEdit, canCancel y canAdvance (RF-47)', () => {
  it('una sola acción de avance por estado, en orden', () => {
    const next = (estado: EstadoGrupo) => NEXT_ESTADO[estado]?.estado ?? null;
    expect(next('Planificado')).toBe('Abierto');
    expect(next('Abierto')).toBe('Cerrado');
    expect(next('Cerrado')).toBe('EnCurso');
    expect(next('EnCurso')).toBe('Finalizado');
    expect(next('Finalizado')).toBeNull();
    expect(next('Cancelado')).toBeNull();
  });

  it('los botones y sus íconos', () => {
    expect(
      (['Planificado', 'Abierto', 'Cerrado', 'EnCurso'] as const).map((e) => [
        NEXT_ESTADO[e]?.label,
        NEXT_ESTADO[e]?.icon,
      ]),
    ).toEqual([
      ['Abrir grupo', 'lock-open'],
      ['Cerrar grupo', 'lock'],
      ['Iniciar clases', 'play'],
      ['Finalizar grupo', 'flag'],
    ]);
  });

  it.each<[EstadoGrupo, boolean]>([
    ['Planificado', true],
    ['Abierto', true],
    ['Cerrado', true],
    ['EnCurso', true],
    ['Finalizado', false],
    ['Cancelado', false],
  ])('%s: editar y cancelar, %s', (estado, allowed) => {
    expect(canEdit(estado)).toBe(allowed);
    expect(canCancel(estado)).toBe(allowed);
  });

  it('abrir necesita al menos un horario; los demás avances, no', () => {
    expect(canAdvance(GRUPO_DETAIL_NUEVO)).toBe(false);
    expect(canAdvance(GRUPO_DETAIL_PLANIFICADO)).toBe(true);
    expect(canAdvance({ ...GRUPO_DETAIL_ABIERTO, horarios: [] })).toBe(true);
    expect(canAdvance(GRUPO_DETAIL_FINALIZADO)).toBe(false);
  });
});

describe('GrupoActions (RFF-26 a RFF-28)', () => {
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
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
  const actions = () => TestBed.inject(GrupoActions);
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogTitle = () => dialog()?.querySelector('h2')?.textContent?.trim();
  const dialogText = () => normalizeWhitespace(dialog()?.textContent ?? '');
  const dialogButtons = () =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button:not(.close)') ?? [])].map((b) => b.textContent?.trim());
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button:not(.close)') ?? [])].find(
      (b) => b.textContent?.trim() === label,
    )!;

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  describe('los cambios de estado (ventana simple)', () => {
    it.each<[GrupoDetailResponse, string, string, string, EstadoGrupo, string]>([
      [
        GRUPO_DETAIL_PLANIFICADO,
        '¿Abrir el grupo 1009?',
        'Los estudiantes podrán matricularse. No se puede volver a Planificado.',
        'Abrir grupo',
        'Abierto',
        'Grupo abierto',
      ],
      [
        GRUPO_DETAIL_ABIERTO,
        '¿Cerrar el grupo 1001?',
        'No se aceptarán matrículas nuevas. No se puede volver a Abierto.',
        'Cerrar grupo',
        'Cerrado',
        'Grupo cerrado',
      ],
      [
        GRUPO_DETAIL_CERRADO,
        '¿Iniciar las clases del grupo 1005?',
        'El grupo pasa a En curso. No se puede volver a Cerrado.',
        'Iniciar clases',
        'EnCurso',
        'Clases iniciadas',
      ],
      [
        GRUPO_DETAIL_EN_CURSO,
        '¿Finalizar el grupo 1006?',
        'El grupo queda cerrado para siempre: no admite cambios de datos ni de horarios. No se puede volver a En curso.',
        'Finalizar grupo',
        'Finalizado',
        'Grupo finalizado',
      ],
    ])('%#: "%s" envía su estado y avisa', async (grupo, title, message, action, estado, notice) => {
      const result = actions().advance(grupo);
      await settle();

      expect(dialogTitle()).toBe(title);
      expect(dialogText()).toContain(message);
      expect(dialogText()).not.toContain('Esta acción no se puede deshacer.');
      expect(dialogButtons()).toEqual(['Cancelar', action]);
      dialogButton(action).click();
      const request = http().expectOne({ method: 'POST', url: `${API}/grupos/${grupo.id}/estado` });
      expect(request.request.body).toEqual({ estado });
      request.flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual([notice]);
    });

    it('409 RF-47: el detail; cerrar da null', async () => {
      const result = actions().advance(GRUPO_DETAIL_PLANIFICADO);
      await settle();
      dialogButton('Abrir grupo').click();
      http()
        .expectOne(`${API}/grupos/${GRUPO_DETAIL_PLANIFICADO.id}/estado`)
        .flush(...conflict('RF-47', 'El grupo necesita al menos un horario para abrirse.'));
      await settle();

      expect(dialogText()).toContain('El grupo necesita al menos un horario para abrirse.');
      expect(dialogButtons()).toEqual(['Cerrar']);
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
      expect(notified).toEqual([]);
    });

    it('sin acción de avance (Finalizado): null, sin ventana', async () => {
      await expect(actions().advance(GRUPO_DETAIL_FINALIZADO)).resolves.toBeNull();
      expect(dialog()).toBeNull();
    });
  });

  describe('cancelar (ventana reforzada, RN-12)', () => {
    it('con matrículas: la cantidad, "Volver" y "Grupo cancelado"', async () => {
      const result = actions().cancel(GRUPO_DETAIL_ABIERTO);
      await settle();

      expect(dialogTitle()).toBe('¿Cancelar el grupo 1001?');
      expect(dialogText()).toContain('Esta acción no se puede deshacer.');
      expect(dialogText()).toContain('Se retirarán las 18 matrículas activas del grupo (RN-12).');
      expect(dialogButtons()).toEqual(['Volver', 'Cancelar grupo']);
      dialogButton('Cancelar grupo').click();
      const request = http().expectOne({ method: 'POST', url: `${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}/estado` });
      expect(request.request.body).toEqual({ estado: 'Cancelado' });
      request.flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Grupo cancelado']);
    });

    it('sin matrículas: "El grupo no tiene matrículas activas."', async () => {
      const result = actions().cancel(GRUPO_DETAIL_NUEVO);
      await settle();
      expect(dialogText()).toContain('El grupo no tiene matrículas activas.');
      dialogButton('Volver').click();
      await settle();
      await expect(result).resolves.toBeNull();
    });

    it('una sola matrícula, en singular', async () => {
      const result = actions().cancel({ ...GRUPO_DETAIL_ABIERTO, cuposOcupados: 1 });
      await settle();
      expect(dialogText()).toContain('Se retirará la matrícula activa del grupo (RN-12).');
      dialogButton('Volver').click();
      await settle();
      await result;
    });
  });

  describe('eliminar (ventana reforzada, RFF-28)', () => {
    it('con 204: "Grupo eliminado" y removed', async () => {
      const result = actions().remove(GRUPO_DETAIL_NUEVO);
      await settle();

      expect(dialogTitle()).toBe('¿Eliminar el grupo 1003?');
      expect(dialogText()).toContain('Esta acción no se puede deshacer.');
      expect(dialogText()).toContain('También se eliminan sus horarios.');
      expect(dialogText()).toContain('Para dejar de ofrecerlo, cancélelo.');
      expect(dialogButtons()).toEqual(['Volver', 'Eliminar grupo']);
      dialogButton('Eliminar grupo').click();
      const request = http().expectOne({ method: 'DELETE', url: `${API}/grupos/${GRUPO_DETAIL_NUEVO.id}` });
      request.flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('removed');
      expect(notified).toEqual(['Grupo eliminado']);
    });

    it('409 RN-34: "Cancelar el grupo en su lugar" cierra y abre la ventana de cancelar (decisión 4)', async () => {
      const result = actions().remove(GRUPO_DETAIL_ABIERTO);
      await settle();
      dialogButton('Eliminar grupo').click();
      http()
        .expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}`)
        .flush(...conflict('RN-34', 'No se puede eliminar el grupo porque tiene matrículas registradas.'));
      await settle();

      expect(dialogText()).toContain('No se puede eliminar el grupo porque tiene matrículas registradas.');
      dialogButton('Cancelar el grupo en su lugar').click();
      await settle();

      expect(overlay.querySelectorAll('sm-confirm-dialog')).toHaveLength(1);
      expect(dialogTitle()).toBe('¿Cancelar el grupo 1001?');
      dialogButton('Cancelar grupo').click();
      http().expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}/estado`).flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Grupo cancelado']);
    });

    it('409 RN-34 en un grupo cancelado: cerrar da null, sin ofrecer cancelarlo', async () => {
      const result = actions().remove(GRUPO_DETAIL_CANCELADO);
      await settle();
      dialogButton('Eliminar grupo').click();
      http()
        .expectOne(`${API}/grupos/${GRUPO_DETAIL_CANCELADO.id}`)
        .flush(...conflict('RN-34', 'No se puede eliminar el grupo porque tiene matrículas registradas.'));
      await settle();
      expect(dialogButtons()).toEqual(['Cerrar']);
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
    });
  });
});
