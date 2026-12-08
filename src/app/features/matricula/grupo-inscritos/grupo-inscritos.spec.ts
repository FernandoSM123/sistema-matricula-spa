import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { INSCRITO_ACTIVO, INSCRITOS_PAGE, pageOf, RETIRADOS_PAGE } from '../../../../testing/matriculas';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { EstadoGrupo, EstudianteGrupoResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { NotificationService } from '../../../shared/ui/notification-service';
import { GrupoInscritos } from './grupo-inscritos';

const API = 'http://api.prueba/api/v1';
const LIST_URL = `${API}/grupos/61/estudiantes`;

let isAdmin = true;
let estadoGrupo: EstadoGrupo = 'Abierto';
let withdrawn = 0;

/** El detalle, reducido a la sección: recibe los parámetros de la URL y los pasa. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GrupoInscritos],
  template: `<sm-grupo-inscritos
    [grupoId]="61"
    nrc="1001"
    [estadoGrupo]="estadoGrupo"
    [isAdmin]="isAdmin"
    [search]="search()"
    [estado]="estado()"
    [page]="page()"
    [pageSize]="pageSize()"
    (withdrawn)="onWithdrawn()"
  />`,
})
class Host {
  readonly search = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();
  protected readonly isAdmin = isAdmin;
  protected readonly estadoGrupo = estadoGrupo;
  protected onWithdrawn(): void {
    withdrawn++;
  }
}

describe('GrupoInscritos (sección de V-30, RFF-38)', () => {
  let harness: RouterTestingHarness;
  let notified: string[];

  beforeEach(() => {
    isAdmin = true;
    estadoGrupo = 'Abierto';
    withdrawn = 0;
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'grupos/:id', component: Host }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const url = () => TestBed.inject(Router).url;
  const headers = () => [...page().querySelectorAll('th')].map((th) => th.textContent?.trim());
  const firstRow = () => {
    const names = headers();
    return Object.fromEntries(
      [...(page().querySelector('tr.mat-mdc-row')?.querySelectorAll('td') ?? [])].map((td, i) => [
        names[i] ?? '',
        normalizeWhitespace(td.textContent ?? '').trim(),
      ]),
    );
  };
  const listRequest = (): TestRequest => http().expectOne((r) => r.url === LIST_URL);

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(address = '/grupos/61', inscritos: Page<EstudianteGrupoResponse> = INSCRITOS_PAGE) {
    harness = await RouterTestingHarness.create(address);
    const request = listRequest();
    request.flush(inscritos);
    await render();
    return request;
  }

  function openMenu(): HTMLElement[] {
    page().querySelector<HTMLButtonElement>('.row-menu')!.click();
    harness.detectChanges();
    return [...document.querySelectorAll<HTMLElement>('.mat-mdc-menu-item')];
  }

  it('pide las activas por defecto; el título, los filtros y las columnas', async () => {
    const request = await open();

    expect(request.request.params.get('estado')).toBe('Activa');
    expect(text('h2')).toBe('Estudiantes inscritos');
    expect(text('.mat-mdc-select-value')).toBe('Activas');
    expect(headers()).toEqual(['Cédula', 'Nombre', 'Apellidos', 'Correo', 'Matriculado el', 'Acciones']);
    expect(firstRow()).toMatchObject({
      Cédula: INSCRITO_ACTIVO.cedula,
      Nombre: INSCRITO_ACTIVO.nombre,
      Apellidos: INSCRITO_ACTIVO.apellidos,
      Correo: INSCRITO_ACTIVO.correo,
      'Matriculado el': '10/11/2026',
    });
  });

  it('"Retiradas": la columna Retiro con la fecha y el motivo', async () => {
    const request = await open('/grupos/61?estado=Retirada', RETIRADOS_PAGE);

    expect(request.request.params.get('estado')).toBe('Retirada');
    expect(headers()).toContain('Retiro');
    expect(firstRow()['Retiro']).toBe('30/11/2026 · Cancelación del grupo');
  });

  it('la búsqueda y la página de la URL llegan a la API', async () => {
    const request = await open('/grupos/61?search=araya&page=2&pageSize=50');

    expect(request.request.params.get('search')).toBe('araya');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('50');
  });

  it('elegir "Retiradas" lo pone en la URL, con la página 1', async () => {
    await open('/grupos/61?page=2');

    page().querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    await render();
    [...document.querySelectorAll<HTMLElement>('mat-option')]
      .find((o) => o.textContent?.trim() === 'Retiradas')!
      .click();
    await render();

    expect(url()).toBe('/grupos/61?estado=Retirada');
    listRequest().flush(RETIRADOS_PAGE);
    await render();
  });

  it('el administrador: "Ver estudiante" y "Retirar" en las activas', async () => {
    await open();

    const items = openMenu();
    expect(items.map((i) => i.textContent?.trim())).toEqual(['Ver estudiante', 'Retirar']);
    expect(items[0].getAttribute('href')).toBe(`/estudiantes/${INSCRITO_ACTIVO.estudianteId}`);
  });

  it('en las retiradas, solo "Ver estudiante"', async () => {
    await open('/grupos/61?estado=Retirada', RETIRADOS_PAGE);

    expect(openMenu().map((i) => i.textContent?.trim())).toEqual(['Ver estudiante']);
  });

  it('"Retirar" (contexto de V-30): confirma, retira, avisa, recarga y avisa al detalle', async () => {
    await open();

    openMenu()
      .find((i) => i.textContent?.trim() === 'Retirar')!
      .click();
    await render();
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    expect(overlay.querySelector('sm-confirm-dialog h2')?.textContent).toBe(
      '¿Retirar a María Fernanda Quesada Rojas del grupo 1001?',
    );
    [...overlay.querySelectorAll<HTMLButtonElement>('sm-confirm-dialog button')]
      .find((b) => b.textContent?.trim() === 'Retirar')!
      .click();
    http()
      .expectOne({ method: 'POST', url: `${API}/matriculas/${INSCRITO_ACTIVO.matriculaId}/retiro` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await render();

    expect(notified).toEqual(['Matrícula retirada']);
    expect(withdrawn).toBe(1);
    listRequest().flush(pageOf<EstudianteGrupoResponse>([]));
    await render();
  });

  it('el profesor: sin la columna Acciones', async () => {
    isAdmin = false;
    await open();

    expect(headers()).not.toContain('Acciones');
  });

  describe('los vacíos', () => {
    it('sin inscritos: "Todavía no hay estudiantes inscritos."', async () => {
      await open(undefined, pageOf([]));
      expect(text('.empty .title')).toBe('Todavía no hay estudiantes inscritos.');
    });

    it('un grupo Cancelado, en las activas: el motivo y la sugerencia de "Retiradas"', async () => {
      estadoGrupo = 'Cancelado';
      await open(undefined, pageOf([]));

      expect(text('.empty .title')).toBe('No hay matrículas activas: se retiraron al cancelar el grupo.');
      expect(text('.empty .hint')).toBe('Elija "Retiradas" para verlas, con el motivo "Cancelación del grupo".');
    });

    it('"Retiradas" sin ninguna', async () => {
      await open('/grupos/61?estado=Retirada', pageOf([]));
      expect(text('.empty .title')).toBe('No hay matrículas retiradas en este grupo.');
    });
  });
});
