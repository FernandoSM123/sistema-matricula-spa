import { PREVIEW_APERTURA, PREVIEW_INICIO } from '../../../../testing/cambios-estado';
import { GruposSelection, MAX_GRUPOS } from './cambio-estado-selection';

describe('GruposSelection (RFF-42)', () => {
  const ids = (preview: typeof PREVIEW_INICIO) => [...preview.aCambiar, ...preview.aCancelar].map((g) => g.grupoId);

  it('al cargar, todos los grupos a cambiar y a cancelar están elegidos (supuesto 1)', () => {
    const selection = GruposSelection.of(PREVIEW_INICIO);
    expect(selection.ids()).toEqual([65, 71]);
    expect(selection.allSelected([65])).toBe(true);
    expect(selection.someSelected([65])).toBe(false);
  });

  it('los excluidos no se eligen', () => {
    const selection = GruposSelection.of(PREVIEW_APERTURA);
    expect(selection.ids()).toEqual([70, 63]);
    expect(selection.has(69)).toBe(false);
  });

  it('marcar y desmarcar uno', () => {
    const selection = GruposSelection.of(PREVIEW_APERTURA);
    selection.toggle(70);
    expect(selection.has(70)).toBe(false);
    expect(selection.ids()).toEqual([63]);
    expect(selection.someSelected([70, 63])).toBe(true);
    expect(selection.allSelected([70, 63])).toBe(false);

    selection.toggle(70);
    expect(selection.ids()).toEqual([70, 63]);
  });

  it('la casilla de una tabla desmarca todos si estaban todos, y si no, los marca', () => {
    const selection = GruposSelection.of(PREVIEW_APERTURA);
    selection.toggleAll([70, 63]);
    expect(selection.ids()).toEqual([]);
    expect(selection.someSelected([70, 63])).toBe(false);

    selection.toggle(63);
    selection.toggleAll([70, 63]);
    expect(selection.ids()).toEqual([70, 63]);
  });

  it('la casilla de una tabla no toca la otra', () => {
    const selection = GruposSelection.of(PREVIEW_INICIO);
    selection.toggleAll([71]);
    expect(selection.ids()).toEqual([65]);
  });

  it('cuenta los elegidos de cada sección, para el botón', () => {
    const selection = GruposSelection.of(PREVIEW_INICIO);
    expect(selection.count([65])).toBe(1);
    expect(selection.count([71])).toBe(1);
    selection.toggle(71);
    expect(selection.count([71])).toBe(0);
  });

  it('los ids se envían en el orden de la vista previa, no en el que se marcaron', () => {
    const selection = GruposSelection.of(PREVIEW_INICIO);
    selection.toggle(65);
    selection.toggle(65);
    expect(selection.ids()).toEqual(ids(PREVIEW_INICIO));
  });

  it('una vista previa nueva empieza otra vez con todos elegidos', () => {
    const first = GruposSelection.of(PREVIEW_APERTURA);
    first.toggleAll([70, 63]);
    expect(GruposSelection.of(PREVIEW_APERTURA).ids()).toEqual([70, 63]);
  });

  it('el límite de la API es de 500 grupos por ejecución (supuesto 3)', () => {
    expect(MAX_GRUPOS).toBe(500);
  });
});
