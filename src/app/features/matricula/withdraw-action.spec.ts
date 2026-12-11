import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { MATRICULA_ACTIVA_OTRO_CURSO } from '../../../testing/matriculas';
import { normalizeWhitespace } from '../../../testing/whitespace';
import { API_URL } from '../../api/api-url';
import { errorInterceptor } from '../../core/http/error-interceptor';
import { NotificationService } from '../../shared/ui/notification-service';
import { WithdrawAction, WithdrawContext, WithdrawTarget, withdrawTexts } from './withdraw-action';

const API = 'http://api.prueba/api/v1';
const NO_CONTENT = { status: 204, statusText: 'No Content' };
const conflict = (code: string, detail: string) =>
  [
    { status: 409, code, detail },
    { status: 409, statusText: 'Conflict' },
  ] as const;

/** EXC-110, grupo 1004, de María Fernanda. */
const TARGET: WithdrawTarget = { ...MATRICULA_ACTIVA_OTRO_CURSO, estudianteNombre: 'María Fernanda' };

describe('withdrawTexts (punto 6 de SPEC-15-matricula)', () => {
  it('el estudiante: "Retirarme", con cómo volver', () => {
    expect(withdrawTexts(TARGET, 'estudiante')).toEqual({
      title: '¿Retirarse de EXC-110, grupo 1004?',
      message:
        'Se libera su cupo y no se puede deshacer. Para volver, tendría que matricularse de nuevo, si todavía hay ' +
        'cupo y está en fechas de matrícula.',
      action: 'Retirarme',
      notice: 'Se retiró del grupo 1004',
    });
  });

  it('el administrador en V-16: con el nombre, el curso y que no se le aplican las restricciones', () => {
    expect(withdrawTexts(TARGET, 'estudiante-admin')).toEqual({
      title: '¿Retirar a María Fernanda de EXC-110, grupo 1004?',
      message:
        'Se libera su cupo y no se puede deshacer. Para volver, habría que hacer la matrícula de nuevo. Como ' +
        'administrador, no se le aplican la fecha límite de retiro ni el estado del grupo.',
      action: 'Retirar',
      notice: 'Matrícula del grupo 1004 retirada',
    });
  });

  it('el administrador en V-30: con el nombre completo y el grupo, sin cómo volver', () => {
    const inscrito: WithdrawTarget = { id: 306, nrc: '1001', estudianteNombre: 'José Pablo Araya Brenes' };
    expect(withdrawTexts(inscrito, 'grupo-admin')).toEqual({
      title: '¿Retirar a José Pablo Araya Brenes del grupo 1001?',
      message:
        'Se libera su cupo y no se puede deshacer. Como administrador, no se le aplican la fecha límite de retiro ' +
        'ni el estado del grupo.',
      action: 'Retirar',
      notice: 'Matrícula retirada',
    });
  });
});

describe('WithdrawAction (RFF-33, RF-52)', () => {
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
  const action = () => TestBed.inject(WithdrawAction);
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogText = () => normalizeWhitespace(dialog()?.textContent ?? '');
  const dialogButtons = () =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button:not(.close)') ?? [])].map((b) => b.textContent?.trim());
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button:not(.close)') ?? [])].find(
      (b) => b.textContent?.trim() === label,
    )!;
  const errorParagraphs = () =>
    [...(dialog()?.querySelectorAll('sm-action-error p') ?? [])].map((p) =>
      normalizeWhitespace(p.textContent ?? '').trim(),
    );

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  it.each<[WithdrawContext, string, string]>([
    ['estudiante', 'Retirarme', 'Se retiró del grupo 1004'],
    ['estudiante-admin', 'Retirar', 'Matrícula del grupo 1004 retirada'],
    ['grupo-admin', 'Retirar', 'Matrícula retirada'],
  ])('%s: confirmación simple; con 204, avisa y da true', async (context, button, notice) => {
    const result = action().withdraw(TARGET, context);
    await settle();

    expect(dialog()?.querySelector('h2')?.textContent).toBe(withdrawTexts(TARGET, context).title);
    expect(dialogText()).not.toContain('Esta acción no se puede deshacer.');
    expect(dialogButtons()).toEqual(['Cancelar', button]);

    dialogButton(button).click();
    const request = http().expectOne({ method: 'POST', url: `${API}/matriculas/${TARGET.id}/retiro` });
    request.flush(null, NO_CONTENT);
    await settle();

    await expect(result).resolves.toBe(true);
    expect(notified).toEqual([notice]);
  });

  it('cancelar: no envía nada y da false', async () => {
    const result = action().withdraw(TARGET, 'estudiante');
    await settle();

    dialogButton('Cancelar').click();
    await settle();

    await expect(result).resolves.toBe(false);
    expect(notified).toEqual([]);
  });

  it.each([
    [
      'RN-10',
      'Fuera de la fecha límite de retiro',
      'La fecha límite para retirarse del periodo 2026-III fue el 11/12/2026.',
    ],
    ['RF-52', 'La matrícula ya no está activa', 'La matrícula ya está retirada.'],
    ['RN-11', 'El grupo no está abierto', 'El grupo 1004 no está abierto.'],
  ])('409 %s: el título y el detail en la ventana, que queda abierta con "Cerrar"', async (code, heading, detail) => {
    const result = action().withdraw(TARGET, 'estudiante');
    await settle();

    dialogButton('Retirarme').click();
    http()
      .expectOne(`${API}/matriculas/${TARGET.id}/retiro`)
      .flush(...conflict(code, detail));
    await settle();

    expect(errorParagraphs()).toEqual([heading, detail]);
    expect(dialogButtons()).toEqual(['Cerrar']);
    dialogButton('Cerrar').click();
    await settle();
    await expect(result).resolves.toBe(false);
    expect(notified).toEqual([]);
  });
});
