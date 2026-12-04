import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { PERIODO_PASADO, PERIODO_VIGENTE, PERIODOS_PAGE } from '../../../../testing/catalogos';
import { PeriodoSelect, PeriodoValue, TODOS_PERIODOS } from './periodo-select';

describe('PeriodoSelect (RFF-29, docs/arquitectura.md §6.3)', () => {
  function create(inputs: { value?: PeriodoValue; allowAll?: boolean; vigenteId?: number | null } = {}) {
    TestBed.configureTestingModule({
      providers: [{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }],
    });
    const fixture = TestBed.createComponent(PeriodoSelect);
    fixture.componentRef.setInput('periodos', PERIODOS_PAGE.items);
    fixture.componentRef.setInput('vigenteId', 'vigenteId' in inputs ? inputs.vigenteId : PERIODO_VIGENTE.id);
    fixture.componentRef.setInput('value', inputs.value ?? null);
    fixture.componentRef.setInput('allowAll', inputs.allowAll ?? false);
    fixture.detectChanges();
    const changes: PeriodoValue[] = [];
    fixture.componentInstance.valueChange.subscribe((value) => changes.push(value));
    return { fixture, changes };
  }

  /** El texto del valor: mat-select inicializa la selección en una microtarea, y la dibuja después. */
  async function shown(fixture: ComponentFixture<PeriodoSelect>) {
    await fixture.whenStable();
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('.mat-mdc-select-value')?.textContent?.trim();
  }

  function open(fixture: ComponentFixture<PeriodoSelect>): HTMLElement[] {
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.mat-mdc-select-trigger')?.click();
    fixture.detectChanges();
    return [...document.querySelectorAll<HTMLElement>('mat-option')];
  }

  it('lleva la etiqueta "Periodo" y marca el vigente con "(vigente)"', async () => {
    const { fixture } = create({ value: PERIODO_VIGENTE.id });
    expect((fixture.nativeElement as HTMLElement).querySelector('mat-label')?.textContent).toBe('Periodo');
    expect(await shown(fixture)).toBe('2026-III (vigente)');
    expect(open(fixture).map((o) => o.textContent?.trim())).toEqual(['2027-I', '2026-III (vigente)', '2026-II']);
  });

  it('con allowAll, "Todos los periodos" va primero', async () => {
    const { fixture } = create({ value: TODOS_PERIODOS, allowAll: true });
    expect(await shown(fixture)).toBe('Todos los periodos');
    expect(open(fixture)[0].textContent?.trim()).toBe('Todos los periodos');
  });

  it('sin valor muestra "Elija un periodo"', async () => {
    const { fixture } = create({ vigenteId: null });
    expect(await shown(fixture)).toBe('Elija un periodo');
  });

  it('avisa el periodo elegido', () => {
    const { fixture, changes } = create({ value: PERIODO_VIGENTE.id, allowAll: true });
    const options = open(fixture);
    options.find((o) => o.textContent?.trim() === PERIODO_PASADO.nombre)?.click();
    open(fixture)[0].click();
    expect(changes).toEqual([PERIODO_PASADO.id, TODOS_PERIODOS]);
  });
});
