import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { AccessCard } from './access-card';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AccessCard],
  template: `
    <sm-access-card icon="lock" heading="Iniciar sesión" [subtitle]="subtitle()" [gradient]="gradient()">
      <p class="body">Contenido</p>
      <a accessCardFooter href="/registro">Regístrese</a>
    </sm-access-card>
  `,
})
class Host {
  readonly subtitle = signal<string | undefined>('Ingrese con su correo.');
  readonly gradient = signal(false);
}

describe('AccessCard (SPEC-apariencia, punto 12)', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [MatIconTestingModule] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    return { fixture, host: fixture.componentInstance, root };
  }

  it('el título es el h1 y da nombre a la card', () => {
    const { root } = create();
    const h1 = root.querySelector('h1')!;
    expect(h1.textContent?.trim()).toBe('Iniciar sesión');
    expect(root.querySelector('section')?.getAttribute('aria-labelledby')).toBe(h1.id);
  });

  it('el subtítulo solo si lo hay', () => {
    const { fixture, host, root } = create();
    expect(root.querySelector('.subtitle')?.textContent?.trim()).toBe('Ingrese con su correo.');
    host.subtitle.set(undefined);
    fixture.detectChanges();
    expect(root.querySelector('.subtitle')).toBeNull();
  });

  it('el ícono va en el círculo, oculto a los lectores de pantalla', () => {
    const { root } = create();
    const badge = root.querySelector('.badge')!;
    expect(badge.getAttribute('aria-hidden')).toBe('true');
    expect(badge.querySelector('mat-icon')?.getAttribute('data-mat-icon-name')).toBe('lock');
  });

  it('el contenido va en el cuerpo y lo marcado, en el pie', () => {
    const { root } = create();
    expect(root.querySelector('.card-body .body')).not.toBeNull();
    expect(root.querySelector('.card-footer a')?.textContent?.trim()).toBe('Regístrese');
    expect(root.querySelector('.card-body a')).toBeNull();
  });

  it('el degradado solo con gradient (decisión 5)', () => {
    const { fixture, host, root } = create();
    const card = root.querySelector('sm-access-card')!;
    expect(card.classList).not.toContain('gradient');
    host.gradient.set(true);
    fixture.detectChanges();
    expect(card.classList).toContain('gradient');
  });
});
