import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { AccionAuditoria } from '../../../api/models';
import { AUDITORIA_CREACION, AUDITORIA_MODIFICACION } from '../../../../testing/registros';
import { AuditChanges } from './audit-changes';

describe('AuditChanges', () => {
  let fixture: ComponentFixture<AuditChanges>;

  function render(entidad: string, accion: AccionAuditoria, cambios: unknown): HTMLElement {
    fixture = TestBed.createComponent(AuditChanges);
    fixture.componentRef.setInput('entidad', entidad);
    fixture.componentRef.setInput('accion', accion);
    fixture.componentRef.setInput('cambios', cambios);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function texts(element: HTMLElement, selector: string): string[] {
    return Array.from(element.querySelectorAll(selector), (e) => e.textContent?.trim() ?? '');
  }

  it('modificación: Propiedad, Valor anterior y Valor nuevo', () => {
    const element = render('Matricula', 'Modificacion', AUDITORIA_MODIFICACION.cambios);

    expect(texts(element, 'thead th')).toEqual(['Propiedad', 'Valor anterior', 'Valor nuevo']);
    expect(texts(element, 'tbody tr:first-child > *')).toEqual(['Estado', 'Activa', 'Retirada']);
    expect(element.querySelectorAll('tbody tr')).toHaveLength(3);
  });

  it('creación: Propiedad y Valor, con "Valor protegido"', () => {
    const element = render('Usuario', 'Creacion', AUDITORIA_CREACION.cambios);

    expect(texts(element, 'thead th')).toEqual(['Propiedad', 'Valor']);
    expect(texts(element, 'tbody tr:nth-child(5) > *')).toEqual(['Contraseña temporal', 'Valor protegido']);
  });

  it('los valores van como texto, nunca como HTML', () => {
    const element = render('Curso', 'Creacion', { nombre: '<b>Inglés</b>' });

    expect(element.querySelector('tbody b')).toBeNull();
    expect(texts(element, 'tbody td')).toEqual(['<b>Inglés</b>']);
  });

  it('con cambios que no tienen la forma esperada muestra el mensaje, sin tabla', () => {
    const element = render('Curso', 'Creacion', 'texto');

    expect(element.querySelector('table')).toBeNull();
    expect(element.textContent).toContain('No se pueden mostrar los cambios de este registro.');
  });
});
