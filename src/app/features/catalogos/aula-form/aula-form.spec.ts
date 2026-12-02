import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AULA_ACTIVA, AULA_INACTIVA } from '../../../../testing/catalogos';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { AulaForm, toAulaRequest } from './aula-form';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

describe('AulaForm (V-26, RFF-21)', () => {
  let harness: RouterTestingHarness;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'aulas', component: View },
            { path: 'aulas/nueva', component: AulaForm },
            { path: 'aulas/:id/editar', component: AulaForm },
            { path: 'aulas/:id', component: View },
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
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const component = () => harness.routeDebugElement!.componentInstance as AulaForm;
  const url = () => TestBed.inject(Router).url;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const field = (name: string) => page().querySelector<HTMLInputElement>(`[formcontrolname="${name}"]`)!;
  const fieldError = (name: string) =>
    normalizeWhitespace(
      page().querySelector(`mat-form-field:has([formcontrolname="${name}"]) mat-error`)?.textContent ?? '',
    ).trim();
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(address: string) {
    harness = await RouterTestingHarness.create(address);
    await settle();
  }

  async function openEdit() {
    await open(`/aulas/${AULA_ACTIVA.id}/editar`);
    http().expectOne(`${API}/aulas/${AULA_ACTIVA.id}`).flush(AULA_ACTIVA);
    await settle();
  }

  function type(name: string, value: string) {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
    harness.detectChanges();
  }

  function fillValid() {
    type('codigo', 'd-105');
    type('capacidad', '22');
    type('ubicacion', '  ');
  }

  async function submit() {
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
  }

  async function respond(request: TestRequest, body: object | null, status = 200) {
    request.flush(body, { status, statusText: status < 300 ? 'OK' : 'Error' });
    await settle();
  }

  const conflict = (code: string, detail: string, extra: object = {}) => ({
    title: 'Conflict',
    status: 409,
    code,
    detail,
    traceId: TRACE_ID,
    ...extra,
  });

  it('toAulaRequest(): recorta, pasa el código a mayúsculas y la ubicación vacía es null', () => {
    expect(toAulaRequest({ codigo: ' d-105 ', capacidad: 22, ubicacion: ' ' })).toEqual({
      codigo: 'D-105',
      capacidad: 22,
      ubicacion: null,
    });
  });

  describe('registro (/aulas/nueva)', () => {
    it('el título, las migas, "Cancelar" al listado y la ayuda de la capacidad', async () => {
      await open('/aulas/nueva');

      expect(text('h1')).toBe('Registrar aula');
      expect(text('.breadcrumb')).toBe('AulasRegistrar');
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/aulas');
      expect(button('Registrar aula')).toBeDefined();
      expect(text('mat-form-field:has([formcontrolname="capacidad"]) mat-hint')).toBe(
        'Cantidad de estudiantes. No puede ser menor que el cupo de los grupos del aula.',
      );
      expect(component().hasUnsavedChanges()).toBe(false);
    });

    it('con éxito: el código en mayúsculas, el cuerpo, "Aula registrada" y el detalle', async () => {
      await open('/aulas/nueva');
      fillValid();
      expect(field('codigo').value).toBe('D-105');
      await submit();

      const request = http().expectOne(`${API}/aulas`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ codigo: 'D-105', capacidad: 22, ubicacion: null });
      await respond(request, { ...AULA_INACTIVA, id: 23, codigo: 'D-105', capacidad: 22, activo: true }, 201);

      expect(notified).toEqual(['Aula registrada']);
      expect(url()).toBe('/aulas/23');
    });

    it('sin datos no envía nada y marca los obligatorios (RUI-06)', async () => {
      await open('/aulas/nueva');
      await submit();

      http().expectNone(`${API}/aulas`);
      expect(fieldError('codigo')).toBe('Indique el código.');
      expect(fieldError('capacidad')).toBe('Indique la capacidad.');
    });

    it.each([
      ['0', 'Use un valor mayor que 0.'],
      ['2.5', 'Use un número entero, sin decimales.'],
    ])('capacidad = %s: "%s"', async (value, message) => {
      await open('/aulas/nueva');
      type('capacidad', value);
      await submit();

      http().expectNone(`${API}/aulas`);
      expect(fieldError('capacidad')).toBe(message);
    });

    it('400: cada error en su campo (RUI-02)', async () => {
      await open('/aulas/nueva');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/aulas`),
        {
          title: 'Bad Request',
          status: 400,
          traceId: TRACE_ID,
          errors: { Ubicacion: ['La ubicación admite hasta 150 caracteres.'] },
        },
        400,
      );

      expect(fieldError('ubicacion')).toBe('La ubicación admite hasta 150 caracteres.');
      expect(url()).toBe('/aulas/nueva');
    });

    it('409 RN-13: el detail arriba, sin perder lo escrito', async () => {
      await open('/aulas/nueva');
      fillValid();
      await submit();
      await respond(http().expectOne(`${API}/aulas`), conflict('RN-13', 'Ya existe un aula con ese código.'), 409);

      expect(text('sm-action-error')).toContain('Ya existe un aula con ese código.');
      expect(page().querySelector('.note')).toBeNull();
      expect(field('codigo').value).toBe('D-105');
      expect(component().hasUnsavedChanges()).toBe(true);
    });

    it('409 RN-39: la aclaración y "Reactivar aula", que reactiva la inactiva y abre su detalle', async () => {
      await open('/aulas/nueva');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/aulas`),
        conflict('RN-39', 'Ya existe un aula inactiva con el código C-001.', { aulaId: 22 }),
        409,
      );

      expect(text('sm-action-error')).toContain('Ya existe un aula inactiva con el código C-001.');
      expect(text('.note')).toBe(
        'Al reactivarla se recuperan sus datos anteriores, no los de este formulario. Después puede editarlos.',
      );
      button('Reactivar aula')!.click();
      await settle();
      const request = http().expectOne(`${API}/aulas/22/reactivar`);
      expect(request.request.method).toBe('POST');
      await respond(request, null, 204);

      expect(notified).toEqual(['Aula reactivada']);
      expect(url()).toBe('/aulas/22');
    });
  });

  describe('edición (/aulas/:id/editar)', () => {
    it('carga el aula, la pone en el formulario sin cambios pendientes, y "Cancelar" va al detalle', async () => {
      await openEdit();

      expect(text('h1')).toBe('Editar aula');
      expect(field('codigo').value).toBe('B-201');
      expect(field('capacidad').value).toBe('18');
      expect(field('ubicacion').value).toBe('Edificio B, laboratorio de cómputo');
      expect(component().hasUnsavedChanges()).toBe(false);
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/aulas/21');
    });

    it('con éxito: PUT con el cuerpo, "Cambios guardados" y el detalle', async () => {
      await openEdit();
      type('capacidad', '20');
      await submit();

      const request = http().expectOne(`${API}/aulas/21`);
      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        codigo: 'B-201',
        capacidad: 20,
        ubicacion: 'Edificio B, laboratorio de cómputo',
      });
      await respond(request, { ...AULA_ACTIVA, capacidad: 20 });

      expect(notified).toEqual(['Cambios guardados']);
      expect(url()).toBe('/aulas/21');
    });

    it('409 RN-09: el detail arriba, sin perder lo escrito', async () => {
      await openEdit();
      type('capacidad', '15');
      await submit();
      await respond(
        http().expectOne(`${API}/aulas/21`),
        conflict('RN-09', 'La capacidad no puede ser menor que el cupo de los grupos que usan el aula.'),
        409,
      );

      expect(text('sm-action-error')).toContain(
        'La capacidad no puede ser menor que el cupo de los grupos que usan el aula.',
      );
      expect(field('capacidad').value).toBe('15');
      expect(url()).toBe('/aulas/21/editar');
    });

    it('404: "El aula que busca no existe." con "Ir a Aulas"', async () => {
      await open('/aulas/999/editar');
      await respond(
        http().expectOne(`${API}/aulas/999`),
        { title: 'Not Found', status: 404, detail: 'El aula no existe.', traceId: TRACE_ID },
        404,
      );

      expect(text('sm-content-state .title')).toBe('El aula que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });

    it('un id inválido muestra "no existe" sin llamar a la API', async () => {
      await open('/aulas/abc/editar');

      http().expectNone(() => true);
      expect(text('.state .title')).toBe('El aula que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });
  });
});
