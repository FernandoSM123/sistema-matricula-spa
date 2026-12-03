import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { normalizeWhitespace } from '../../../testing/whitespace';
import { ConfirmService } from '../../shared/ui/confirm-service';
import { confirmCorreoChange, correoChanged } from './correo-change';

describe('correo-change (RFF-13, RUI-07)', () => {
  describe('correoChanged', () => {
    it('distinto: true', () => {
      expect(correoChanged('maria.quesada@correo.test', 'mafer.quesada@correo.test')).toBe(true);
    });

    it('igual, o solo con otras mayúsculas o espacios en los extremos: false', () => {
      expect(correoChanged('maria.quesada@correo.test', 'maria.quesada@correo.test')).toBe(false);
      expect(correoChanged('maria.quesada@correo.test', '  Maria.Quesada@Correo.test ')).toBe(false);
    });
  });

  describe('confirmCorreoChange', () => {
    let overlay: HTMLElement;

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [MatIconTestingModule],
        providers: [{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }],
      });
      overlay = TestBed.inject(OverlayContainer).getContainerElement();
    });

    afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

    const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
    const dialogButton = (label: string) =>
      [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find(
        (b) => b.textContent?.trim() === label,
      )!;

    async function settle() {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
    }

    function open() {
      return confirmCorreoChange(
        TestBed.inject(ConfirmService),
        'María Fernanda Quesada Rojas',
        'maria.quesada@correo.test',
        ' mafer.quesada@correo.test ',
      );
    }

    it('la ventana del wireframe; confirmar da true', async () => {
      const result = open();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Cambiar el correo de María Fernanda Quesada Rojas?');
      const text = normalizeWhitespace(dialog()?.textContent ?? '');
      expect(text).toContain('De maria.quesada@correo.test a mafer.quesada@correo.test.');
      expect(text).toContain(
        'Iniciará sesión con el correo nuevo, y las contraseñas temporales llegarán ahí. Su sesión actual no se cierra.',
      );
      dialogButton('Cambiar correo y guardar').click();
      await settle();
      await expect(result).resolves.toBe(true);
    });

    it('cancelar da false', async () => {
      const result = open();
      await settle();
      dialogButton('Cancelar').click();
      await settle();
      await expect(result).resolves.toBe(false);
    });
  });
});
