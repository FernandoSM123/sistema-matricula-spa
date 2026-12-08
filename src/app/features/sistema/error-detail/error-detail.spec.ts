import { Clipboard } from '@angular/cdk/clipboard';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ERROR_CORREO_DETAIL, ERROR_DETAIL } from '../../../../testing/registros';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { RegistroErrorDetailResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { ErrorDetail } from './error-detail';

const API = 'http://api.prueba/api/v1';

describe('ErrorDetail (V-38, RFF-41)', () => {
  let harness: RouterTestingHarness;
  let notified: string[];
  let copied: string[];
  let copyWorks: boolean;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    notified = [];
    copied = [];
    copyWorks = true;
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'errores/:id', component: ErrorDetail }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
        {
          provide: Clipboard,
          useValue: {
            copy: (text: string) => {
              copied.push(text);
              return copyWorks;
            },
          },
        },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const clean = (value: string | null | undefined) =>
    normalizeWhitespace(value ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  const text = (selector: string) => clean(page().querySelector(selector)?.textContent);
  const data = () =>
    [...page().querySelectorAll('.data > div')].map((d) => [
      clean(d.querySelector('dt')?.textContent),
      clean(d.querySelector('dd')?.textContent),
    ]);
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => clean(b.textContent) === label)!;

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(error: RegistroErrorDetailResponse = ERROR_DETAIL) {
    harness = await RouterTestingHarness.create(`/errores/${error.id}`);
    http().expectOne(`${API}/errores/${error.id}`).flush(error);
    await settle();
  }

  it('una solicitud: la descripción como título, las migas y los datos del error', async () => {
    await open();

    expect(text('h1')).toBe('Error no controlado en GET /api/v1/aulas');
    expect([...page().querySelectorAll('sm-detail-header .breadcrumb > *')].map((e) => clean(e.textContent))).toEqual([
      'Errores',
      'Detalle',
    ]);
    expect(page().querySelector('sm-detail-header .breadcrumb a')?.getAttribute('href')).toBe('/errores');
    expect(data()).toEqual([
      ['Fecha y hora', '18/11/2026 4:15 p. m.'],
      ['Origen', 'Solicitud'],
      ['Tipo de error', 'Npgsql.PostgresException'],
      ['Método y ruta', 'GET /api/v1/aulas'],
      ['Usuario', 'Usuario #3 · Profesor'],
      ['Código de error', '4bf92f3577b34da6a3ce929d0e0e4736 Copiar código'],
      ['Mensaje', '42703: column a.nombre does not exist'],
    ]);
  });

  it('un correo sin sesión: "—" en la ruta y "Sin sesión" en el usuario', async () => {
    await open({ ...ERROR_CORREO_DETAIL, usuarioId: null, usuarioRol: null });

    expect(data()[3]).toEqual(['Método y ruta', '—']);
    expect(data()[4]).toEqual(['Usuario', 'Sin sesión']);
  });

  it('el detalle técnico va como texto en un <pre> con su desplazamiento', async () => {
    await open({ ...ERROR_DETAIL, detalle: '<script>alert(1)</script>\n<b>negrita</b>' });

    const pre = page().querySelector<HTMLElement>('pre.technical')!;
    expect(pre.textContent).toBe('<script>alert(1)</script>\n<b>negrita</b>');
    expect(pre.querySelector('script, b')).toBeNull();
    expect(pre.getAttribute('tabindex')).toBe('0');
    expect(pre.getAttribute('aria-labelledby')).toBe('detalle-heading');
  });

  it('"Copiar código" y "Copiar detalle" copian y avisan (RUI-21)', async () => {
    await open();

    button('Copiar código').click();
    button('Copiar detalle').click();

    expect(copied).toEqual([ERROR_DETAIL.traceId, ERROR_DETAIL.detalle]);
    expect(notified).toEqual(['Código copiado', 'Detalle copiado']);
  });

  it('si el navegador no deja copiar, avisa "No se pudo copiar."', async () => {
    await open();
    copyWorks = false;

    button('Copiar código').click();

    expect(notified).toEqual(['No se pudo copiar.']);
  });

  it('"Ver cambios de esta operación" abre V-36 con el código como operacionId', async () => {
    await open();

    const link = [...page().querySelectorAll('sm-detail-header .actions a')].map((a) => [
      clean(a.textContent),
      a.getAttribute('href'),
    ]);
    expect(link).toEqual([
      ['Ver cambios de esta operación', '/auditoria?operacionId=4bf92f3577b34da6a3ce929d0e0e4736'],
    ]);
  });

  it('404 (no existe o ya se depuró): "Este error ya no existe." y "Volver a Errores"', async () => {
    harness = await RouterTestingHarness.create('/errores/999');
    http()
      .expectOne(`${API}/errores/999`)
      .flush({ status: 404, detail: 'El error no existe.' }, { status: 404, statusText: 'Not Found' });
    await settle();

    expect([...page().querySelectorAll('.not-found p')].map((p) => clean(p.textContent))).toEqual([
      'Este error ya no existe.',
      'Los errores se depuran a los 90 días, o el enlace no es válido.',
    ]);
    expect(page().querySelector('.not-found a')?.getAttribute('href')).toBe('/errores');
  });

  it.each(['abc', '0'])('un id inválido (%s) muestra "no existe" sin llamar a la API', async (id) => {
    harness = await RouterTestingHarness.create(`/errores/${id}`);
    await settle();

    http().expectNone(() => true);
    expect(text('.state .title')).toBe('Este error ya no existe.');
  });
});
