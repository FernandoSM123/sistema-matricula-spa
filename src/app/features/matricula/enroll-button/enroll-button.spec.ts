import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router } from '@angular/router';
import { GRUPO_DETAIL_ABIERTO, MATRICULA_ACTIVA } from '../../../../testing/matriculas';
import { API_URL } from '../../../api/api-url';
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
  template: `<sm-enroll-button [grupo]="grupo()" [activos]="activos()" />`,
})
class Host {
  readonly grupo = signal<EnrollGrupo>(GRUPO);
  readonly activos = signal<ReadonlySet<number> | null>(new Set());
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

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  it('según enrollState: "Matricular", "Ya matriculado" o "—"', () => {
    const { fixture, host, text, element } = create();
    expect(element.querySelector('button')?.textContent?.trim()).toBe('Matricular');

    host.activos.set(new Set([GRUPO.grupoId]));
    fixture.detectChanges();
    expect(text()).toBe('Ya matriculado');

    host.activos.set(new Set());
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
