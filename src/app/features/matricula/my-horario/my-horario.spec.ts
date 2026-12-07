import { BreakpointObserver } from '@angular/cdk/layout';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { HORARIO_PROFESOR, PERIODO_PASADO, PERIODO_VIGENTE, PERIODOS_PAGE } from '../../../../testing/matriculas';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { Rol } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { MyHorario } from './my-horario';

const API = 'http://api.prueba/api/v1';

describe('MyHorario (V-34, RFF-36)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'mi-horario', component: MyHorario }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: true, breakpoints: {} }) } },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const blocks = () =>
    [...page().querySelectorAll('button.block')].map((b) => normalizeWhitespace(b.textContent ?? '').trim());

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre `/mi-horario` con el rol y responde los periodos, el vigente y el horario. */
  async function open(rol: Rol, horario = HORARIO_PROFESOR, address = '/mi-horario') {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol, nombre: null }));
    harness = await RouterTestingHarness.create(address);
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    http().expectOne(`${API}/periodos/vigente`).flush(PERIODO_VIGENTE);
    await settle();
    const request = http().expectOne((r) => r.url === `${API}/me/horario`);
    request.flush(horario);
    await settle();
    return request;
  }

  it('el estudiante: su texto y, en los bloques, el aula y el profesor', async () => {
    await open('Estudiante');

    expect(text('h1')).toBe('Mi horario');
    expect(text('.subtitle')).toBe('Sus clases de la semana. Cada bloque abre el grupo.');
    expect(blocks()).toContain(
      '8:00 a. m. – 11:00 a. m. · 1002 Inglés conversacional I · Virtual · Laura Jiménez Mora',
    );
  });

  it('el profesor: su texto y, en los bloques, el aula o "Virtual"', async () => {
    await open('Profesor');

    expect(text('.subtitle')).toBe('Las clases que imparte en la semana. Cada bloque abre el grupo.');
    expect(blocks()).toContain('8:00 a. m. – 11:00 a. m. · 1002 Inglés conversacional I · Virtual');
  });

  it('el vacío del estudiante lleva "Ver la oferta académica"', async () => {
    await open('Estudiante', []);
    expect(text('.empty a')).toBe('Ver la oferta académica');
  });

  it('el vacío del profesor, sin acción', async () => {
    await open('Profesor', []);
    expect(page().querySelector('.empty a')).toBeNull();
  });

  it('el periodo de la URL llega a la sección', async () => {
    const request = await open('Profesor', [], `/mi-horario?periodoId=${PERIODO_PASADO.id}`);

    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_PASADO.id));
    expect(text('.empty .title')).toBe('No hay clases en el periodo 2026-II.');
  });
});
