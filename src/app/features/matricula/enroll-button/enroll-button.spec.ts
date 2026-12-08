import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router } from '@angular/router';
import {
  GRUPO_DESTINO,
  GRUPO_DETAIL_ABIERTO,
  MATRICULA_ACTIVA,
  MATRICULA_ACTIVA_OTRO_CURSO,
  pageOf,
} from '../../../../testing/matriculas';
import { API_URL } from '../../../api/api-url';
import type { MatriculaResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { NotificationService } from '../../../shared/ui/notification-service';
import type { MyMatriculasState } from '../my-matriculas/my-matriculas';
import { EnrollButton } from './enroll-button';
import type { EnrollGrupo } from './enroll-state';

const API = 'http://api.prueba/api/v1';
const GRUPO: EnrollGrupo = { grupoId: GRUPO_DETAIL_ABIERTO.id, nrc: '1001', cuposDisponibles: 7 };

@Component({ template: '' })
class MyMatriculasStub {}

@Component({
  imports: [EnrollButton],
  template: `<sm-enroll-button [grupo]="grupo()" [activas]="activas()" />`,
})
class Host {
  readonly grupo = signal<EnrollGrupo>(GRUPO);
  readonly activas = signal<readonly MatriculaResponse[] | null>([]);
}

describe('EnrollButton (RFF-30)', () => {
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'mis-matriculas', component: MyMatriculasStub }]),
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

  function create() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, host: fixture.componentInstance, text: () => element.textContent?.trim(), element };
  }

  const dialogButton = (dialog: string, label: string) =>
    [...overlay.querySelectorAll<HTMLButtonElement>(`${dialog} button`)].find((b) => b.textContent?.trim() === label)!;

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  it('según enrollState: "Matricular", "Ya matriculado" o "—"', () => {
    const { fixture, host, text, element } = create();
    expect(element.querySelector('button')?.textContent?.trim()).toBe('Matricular');

    host.activas.set([{ ...MATRICULA_ACTIVA, grupoId: GRUPO.grupoId }]);
    fixture.detectChanges();
    expect(text()).toBe('Ya matriculado');

    host.activas.set([]);
    host.grupo.set({ ...GRUPO, cuposDisponibles: 0 });
    fixture.detectChanges();
    expect(text()).toBe('—');
  });

  it('abre V-32 con el grupo; con éxito, avisa y abre V-31 con la matrícula nueva en el estado (supuesto 5)', async () => {
    const { element } = create();

    element.querySelector('button')!.click();
    await settle();
    http().expectOne(`${API}/grupos/${GRUPO.grupoId}`).flush(GRUPO_DETAIL_ABIERTO);
    await settle();
    const matricular = [...overlay.querySelectorAll<HTMLButtonElement>('sm-enroll-dialog button')].find(
      (b) => b.textContent?.trim() === 'Matricular',
    )!;
    matricular.click();
    await settle();
    http()
      .expectOne(`${API}/me/matriculas`)
      .flush({ ...MATRICULA_ACTIVA, id: 310, nrc: '1001' }, { status: 201, statusText: 'Created' });
    await settle();

    const router = TestBed.inject(Router);
    expect(notified).toEqual(['Matrícula registrada en el grupo 1001']);
    expect(router.url).toBe('/mis-matriculas');
    expect(router.lastSuccessfulNavigation()?.extras.state as MyMatriculasState).toEqual({ nueva: 310 });
  });

  it('409 RN-05 (decisión 3): "Cambiar de grupo" cierra V-32 y abre V-33 con este grupo elegido; con el cambio, avisa y abre V-31', async () => {
    const { fixture, host, element } = create();
    // Activa en otro grupo del mismo curso y periodo que el 1001 (EXC-110, 2026-III).
    host.activas.set([MATRICULA_ACTIVA_OTRO_CURSO]);
    fixture.detectChanges();

    element.querySelector('button')!.click();
    await settle();
    http().expectOne(`${API}/grupos/${GRUPO.grupoId}`).flush(GRUPO_DETAIL_ABIERTO);
    await settle();
    dialogButton('sm-enroll-dialog', 'Matricular').click();
    await settle();
    http()
      .expectOne(`${API}/me/matriculas`)
      .flush(
        { status: 409, code: 'RN-05', detail: 'Ya tiene una matrícula activa en EXC-110 en el periodo 2026-III.' },
        { status: 409, statusText: 'Conflict' },
      );
    await settle();
    dialogButton('sm-enroll-dialog', 'Cambiar de grupo').click();
    await settle();

    expect(overlay.querySelector('sm-enroll-dialog')).toBeNull();
    http()
      .expectOne((r) => r.url === `${API}/cursos/${MATRICULA_ACTIVA_OTRO_CURSO.cursoId}/grupos`)
      .flush(pageOf([{ ...GRUPO_DESTINO, id: GRUPO.grupoId, nrc: '1001' }]));
    await settle();
    dialogButton('sm-change-grupo-dialog', 'Cambiar al grupo 1001').click();
    await settle();
    const request = http().expectOne(`${API}/matriculas/${MATRICULA_ACTIVA_OTRO_CURSO.id}/cambio-grupo`);
    expect(request.request.body).toEqual({ grupoDestinoId: GRUPO.grupoId });
    request.flush({ ...MATRICULA_ACTIVA_OTRO_CURSO, id: 311, grupoId: GRUPO.grupoId, nrc: '1001' });
    await settle();

    const router = TestBed.inject(Router);
    expect(notified).toEqual(['Cambio al grupo 1001 realizado']);
    expect(router.url).toBe('/mis-matriculas');
    expect(router.lastSuccessfulNavigation()?.extras.state as MyMatriculasState).toEqual({ nueva: 311 });
  });

  it('al cancelar la ventana, no avisa ni navega', async () => {
    const { element } = create();

    element.querySelector('button')!.click();
    await settle();
    http().expectOne(`${API}/grupos/${GRUPO.grupoId}`).flush(GRUPO_DETAIL_ABIERTO);
    await settle();
    [...overlay.querySelectorAll<HTMLButtonElement>('sm-enroll-dialog button')]
      .find((b) => b.textContent?.trim() === 'Cancelar')!
      .click();
    await settle();

    expect(notified).toEqual([]);
    expect(TestBed.inject(Router).url).toBe('/');
  });
});
