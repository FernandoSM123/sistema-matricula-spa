import { BreakpointObserver } from '@angular/cdk/layout';
import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AULA_ACTIVA, AULA_INACTIVA, OCUPACION, PERIODO_VIGENTE, PERIODOS_PAGE } from '../../../../testing/catalogos';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { AulaResponse, Rol } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { AulaDetail } from './aula-detail';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Aulas</h1>' })
class AulasStub {}

describe('AulaDetail (V-27, RFF-22)', () => {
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
            { path: 'aulas', component: AulasStub },
            { path: 'aulas/:id', component: AulaDetail },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
        // Pantalla angosta: la ocupación como lista por día, sin cargar FullCalendar.
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: true, breakpoints: {} }) } },
      ],
    });
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    signIn('Administrador');
  });

  afterEach(async () => {
    await flushOcupacion();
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
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogText = () => normalizeWhitespace(dialog()?.textContent ?? '');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim() === label);

  function signIn(rol: Rol) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol, nombre: null }));
  }

  /** Deja correr las tareas pendientes; sin `whenStable()`, que no termina con la ventana abierta. */
  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(aula: AulaResponse = AULA_ACTIVA, ocupacion = OCUPACION) {
    harness = await RouterTestingHarness.create(`/aulas/${aula.id}`);
    http().expectOne(`${API}/aulas/${aula.id}`).flush(aula);
    await settle();
    await flushOcupacion(ocupacion);
  }

  /** Responde lo que pide la sección "Ocupación" del administrador: los periodos, el vigente y los bloques. */
  async function flushOcupacion(ocupacion = OCUPACION) {
    http()
      .match(`${API}/periodos?pageSize=100`)
      .forEach((r) => r.flush(PERIODOS_PAGE));
    http()
      .match(`${API}/periodos/vigente`)
      .forEach((r) => r.flush(PERIODO_VIGENTE));
    await settle();
    http()
      .match((r) => r.url.endsWith('/ocupacion'))
      .forEach((r) => r.flush(ocupacion));
    await settle();
  }

  const noContent = { status: 204, statusText: 'No Content' };
  const conflict = (code: string, detail: string) =>
    [
      { status: 409, code, detail },
      { status: 409, statusText: 'Conflict' },
    ] as const;

  it('muestra el encabezado, las migas y los datos del aula', async () => {
    await open();

    expect(text('h1')).toBe('Aula B-201');
    expect(page().querySelector('sm-detail-header nav a')?.getAttribute('href')).toBe('/aulas');
    const datos = [...page().querySelectorAll('.data > div')].map((d) => [
      d.querySelector('dt')?.textContent?.trim(),
      normalizeWhitespace(d.querySelector('dd')?.textContent ?? '').trim(),
    ]);
    expect(datos).toEqual([
      ['Código', 'B-201'],
      ['Capacidad', '18 estudiantes'],
      ['Ubicación', 'Edificio B, laboratorio de cómputo'],
    ]);
  });

  it('sin ubicación, "—"', async () => {
    await open(AULA_INACTIVA);
    expect(text('.full dd')).toBe('—');
  });

  it('el administrador: con el aula activa, Editar, Desactivar y Eliminar, y la etiqueta "Activa"', async () => {
    await open();

    expect(actions()).toEqual(['Editar', 'Desactivar', 'Eliminar', 'Ver historial de cambios']);
    expect(page().querySelector('sm-detail-header a[href="/aulas/21/editar"]')).not.toBeNull();
    expect(text('sm-detail-header sm-status-badge')).toBe('Activa');
  });

  it('el administrador: con el aula inactiva, Reactivar en lugar de Desactivar', async () => {
    await open(AULA_INACTIVA);

    expect(actions()).toEqual(['Editar', 'Reactivar', 'Eliminar', 'Ver historial de cambios']);
    expect(text('sm-detail-header sm-status-badge')).toBe('Inactiva');
  });

  it('el profesor: solo los datos, sin acciones ni etiqueta', async () => {
    signIn('Profesor');
    await open(AULA_INACTIVA);

    expect(actions()).toEqual([]);
    expect(page().querySelector('sm-detail-header sm-status-badge')).toBeNull();
    expect(text('h1')).toBe('Aula C-001');
    expect(page().querySelector('#ocupacion')).toBeNull();
    http().expectNone((r) => r.url.endsWith('/ocupacion'));
  });

  it('el administrador: la sección "Ocupación" con los bloques del aula', async () => {
    await open();
    expect(text('#ocupacion h2')).toBe('Ocupación');
    expect(page().querySelectorAll('#ocupacion button.block')).toHaveLength(OCUPACION.length);
  });

  it('con #ocupacion en la dirección ("Ver la ocupación" desde V-25), la sección recibe el foco', async () => {
    harness = await RouterTestingHarness.create(`/aulas/${AULA_ACTIVA.id}#ocupacion`);
    http().expectOne(`${API}/aulas/${AULA_ACTIVA.id}`).flush(AULA_ACTIVA);
    await settle();
    await flushOcupacion();
    expect(document.activeElement?.id).toBe('ocupacion');
  });

  it('404: "El aula que busca no existe." con el enlace a Aulas', async () => {
    harness = await RouterTestingHarness.create('/aulas/999');
    http()
      .expectOne(`${API}/aulas/999`)
      .flush({ status: 404, detail: 'El aula no existe.' }, { status: 404, statusText: 'Not Found' });
    await settle();

    expect(text('sm-content-state .title')).toBe('El aula que busca no existe.');
    expect(page().querySelector('sm-content-state a')?.getAttribute('href')).toBe('/aulas');
  });

  it.each(['abc', '0'])('un id inválido (%s) muestra "no existe" sin llamar a la API', async (id) => {
    harness = await RouterTestingHarness.create(`/aulas/${id}`);
    await settle();

    http().expectNone(() => true);
    expect(text('.state .title')).toBe('El aula que busca no existe.');
    expect(page().querySelector('.state a')?.getAttribute('href')).toBe('/aulas');
  });

  describe('acciones del administrador (RUI-07)', () => {
    it('Desactivar: confirma, desactiva, avisa "Aula desactivada" y recarga', async () => {
      await open();
      pageButton('Desactivar').click();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar el aula B-201?');
      dialogButton('Desactivar aula')!.click();
      const request = http().expectOne(`${API}/aulas/21/desactivar`);
      expect(request.request.method).toBe('POST');
      request.flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Aula desactivada']);
      http()
        .expectOne(`${API}/aulas/21`)
        .flush({ ...AULA_ACTIVA, activo: false });
      await settle();
      expect(actions()).toEqual(['Editar', 'Reactivar', 'Eliminar', 'Ver historial de cambios']);
    });

    it('Desactivar con 409 RN-37: "Ver la ocupación" cierra la ventana y lleva a la sección (supuesto 8)', async () => {
      await open();
      pageButton('Desactivar').click();
      await settle();
      dialogButton('Desactivar aula')!.click();
      http()
        .expectOne(`${API}/aulas/21/desactivar`)
        .flush(...conflict('RN-37', 'No se puede desactivar el aula porque tiene grupos vigentes.'));
      await settle();

      expect(dialogText()).toContain('No se puede desactivar el aula porque tiene grupos vigentes.');
      dialogButton('Ver la ocupación')!.click();
      await settle();

      expect(dialog()).toBeNull();
      expect(TestBed.inject(Router).url).toBe('/aulas/21#ocupacion');
      expect(document.activeElement?.id).toBe('ocupacion');
      expect(notified).toEqual([]);
    });

    it('Reactivar: confirma, reactiva, avisa "Aula reactivada" y recarga', async () => {
      await open(AULA_INACTIVA);
      pageButton('Reactivar').click();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Reactivar el aula C-001?');
      dialogButton('Reactivar aula')!.click();
      http().expectOne(`${API}/aulas/22/reactivar`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Aula reactivada']);
      http()
        .expectOne(`${API}/aulas/22`)
        .flush({ ...AULA_INACTIVA, activo: true });
      await settle();
    });

    it('Eliminar: la reforzada; con éxito, vuelve a Aulas con "Aula eliminada"', async () => {
      await open();
      pageButton('Eliminar').click();
      await settle();

      expect(dialogText()).toContain('Esta acción no se puede deshacer.');
      dialogButton('Eliminar aula')!.click();
      const request = http().expectOne(`${API}/aulas/21`);
      expect(request.request.method).toBe('DELETE');
      request.flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Aula eliminada']);
      expect(TestBed.inject(Router).url).toBe('/aulas');
    });

    it('Eliminar con 409 RN-34: "Desactivar en su lugar" abre la confirmación de desactivar', async () => {
      await open();
      pageButton('Eliminar').click();
      await settle();
      dialogButton('Eliminar aula')!.click();
      http()
        .expectOne(`${API}/aulas/21`)
        .flush(...conflict('RN-34', 'No se puede eliminar el aula porque tiene grupos registrados.'));
      await settle();

      expect(dialogText()).toContain('No se puede eliminar el aula porque tiene grupos registrados.');
      dialogButton('Desactivar en su lugar')!.click();
      await settle();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar el aula B-201?');
      dialogButton('Desactivar aula')!.click();
      http().expectOne(`${API}/aulas/21/desactivar`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Aula desactivada']);
      http()
        .expectOne(`${API}/aulas/21`)
        .flush({ ...AULA_ACTIVA, activo: false });
      await settle();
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
        ['Ver historial de cambios', '/auditoria?entidad=Aula&entidadId=21'],
      ]);
      links()[0].click();
      expect(navigate.mock.calls[0][1]?.state).toEqual({
        auditRecord: { entidad: 'Aula', entidadId: 21, name: 'Aula B-201' },
      });
    });
  });
});
