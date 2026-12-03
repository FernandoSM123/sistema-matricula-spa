import { ConfirmService } from '../../shared/ui/confirm-service';

/** Normaliza un correo para compararlo: sin espacios en los extremos y en minúsculas. */
function normalize(correo: string): string {
  return correo.trim().toLocaleLowerCase('es-CR');
}

/**
 * Si el correo escrito cambia el guardado (RFF-13). Otras mayúsculas o espacios en los extremos no
 * cuentan como cambio: el correo con el que se inicia sesión es el mismo.
 */
export function correoChanged(anterior: string, nuevo: string): boolean {
  return normalize(anterior) !== normalize(nuevo);
}

/**
 * La confirmación simple del cambio de correo (RFF-13, RUI-07), antes de guardar la edición de una
 * persona: el correo es con el que inicia sesión y al que llegan las temporales. Devuelve si se
 * confirmó; la ventana no guarda, eso lo hace el formulario después.
 */
export function confirmCorreoChange(
  confirmService: ConfirmService,
  nombre: string,
  anterior: string,
  nuevo: string,
): Promise<boolean> {
  return confirmService.confirm({
    title: `¿Cambiar el correo de ${nombre}?`,
    message:
      `De ${anterior.trim()} a ${nuevo.trim()}. Iniciará sesión con el correo nuevo, y las contraseñas ` +
      'temporales llegarán ahí. Su sesión actual no se cierra.',
    action: 'Cambiar correo y guardar',
  });
}
