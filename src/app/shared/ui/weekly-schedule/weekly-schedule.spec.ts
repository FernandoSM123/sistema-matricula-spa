import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { WeeklySchedule } from './weekly-schedule';
import { ScheduleBlock } from './weekly-schedule-config';

const BLOCKS: ScheduleBlock[] = [
  {
    dia: 'Miercoles',
    horaInicio: '18:00:00',
    horaFin: '20:00:00',
    grupoId: 61,
    nrc: '1001',
    curso: 'Inglés I',
    detail: 'A-101',
  },
  {
    dia: 'Lunes',
    horaInicio: '17:30:00',
    horaFin: '20:30:00',
    grupoId: 62,
    nrc: '1005',
    curso: 'Programación en Python',
    detail: 'Carlos Vargas',
  },
];

describe('WeeklySchedule (RFF-29, docs/arquitectura.md §6.3)', () => {
  function create(narrow: boolean, blocks: ScheduleBlock[] = BLOCKS) {
    const state: BreakpointState = { matches: narrow, breakpoints: {} };
    TestBed.configureTestingModule({
      providers: [{ provide: BreakpointObserver, useValue: { observe: () => of(state) } }],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    const fixture = TestBed.createComponent(WeeklySchedule);
    fixture.componentRef.setInput('blocks', blocks);
    fixture.componentRef.setInput('emptyMessage', {
      text: 'El aula no tiene clases en 2026-III.',
      detail: 'Cambie el periodo para ver la ocupación de otros periodos.',
    });
    fixture.detectChanges();
    const selected: number[] = [];
    fixture.componentInstance.grupoSelect.subscribe((id) => selected.push(id));
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element, selected };
  }

  const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();

  it('en pantalla angosta dibuja la lista por día, sin el calendario', async () => {
    const { fixture, element } = create(true);
    expect(await fixture.getDeferBlocks()).toEqual([]);
    expect(element.querySelector('sm-weekly-schedule-calendar')).toBeNull();
    const list = element.querySelector('.day-list');
    expect(list?.classList).not.toContain('cdk-visually-hidden');
    expect([...element.querySelectorAll('.day-list h3')].map(text)).toEqual(['Lunes', 'Miércoles']);
    expect(text(element.querySelector('.day-list button'))).toBe(
      '5:30 p. m. – 8:30 p. m. · 1005 Programación en Python · Carlos Vargas',
    );
  });

  it('avisa el grupo al elegir un bloque de la lista', () => {
    const { element, selected } = create(true);
    element.querySelectorAll<HTMLButtonElement>('.day-list button')[1].click();
    expect(selected).toEqual([61]);
  });

  it('sin bloques muestra el vacío', () => {
    const { element } = create(true, []);
    expect(element.querySelector('.day-list')).toBeNull();
    expect([...element.querySelectorAll('.empty p')].map(text)).toEqual([
      'El aula no tiene clases en 2026-III.',
      'Cambie el periodo para ver la ocupación de otros periodos.',
    ]);
  });

  it('en pantalla ancha carga el calendario en diferido y deja la lista solo para los lectores de pantalla', async () => {
    const { fixture, element } = create(false);
    const [block] = await fixture.getDeferBlocks();
    expect(block).toBeDefined();
    expect(element.querySelector('.day-list')?.classList).toContain('cdk-visually-hidden');
    await block.render(DeferBlockState.Placeholder);
    expect(element.querySelector('sm-weekly-schedule-calendar')).toBeNull();
  });
});
