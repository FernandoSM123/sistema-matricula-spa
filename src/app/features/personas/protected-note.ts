import type { ProteccionCuenta } from '../../api/models';
import type { Marca } from '../../shared/ui/status-badge/status-badge';

/** La marca de una cuenta protegida en los listados y detalles de personas; `null` sin protección. */
export function proteccionMarca(proteccion: ProteccionCuenta): Marca | null {
  switch (proteccion) {
    case 'Demo':
      return 'demo';
    case 'Propietario':
      return 'propietario';
    case 'Ninguna':
      return null;
  }
}

/**
 * La nota que explica por qué una cuenta protegida no tiene acciones de cuenta (RN-53, decisión 2 de
 * SPEC-20-modo-demo), en los detalles y en los formularios de edición de personas. `null` sin protección.
 * En la cuenta del propietario vista por él mismo no se muestra: quien llama la pide solo si
 * `SessionService.canChange()` es falso.
 */
export function protectedNote(proteccion: ProteccionCuenta): string | null {
  switch (proteccion) {
    case 'Demo':
      return 'Esta es una cuenta de demostración: no se puede modificar.';
    case 'Propietario':
      return 'Esta es la cuenta del propietario del sistema: solo la puede modificar él mismo.';
    case 'Ninguna':
      return null;
  }
}
