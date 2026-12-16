/**
 * El estado de la navegación al abrir el detalle de una persona desde su registro: con
 * `correoEnviado: false`, el detalle muestra el aviso fijo de RFF-12 (supuesto 4 de SPEC-12-personas).
 * Con `topeCorreoAlcanzado`, el aviso del tope de correos de RN-54, sin "Reenviar temporal"
 * (COR-SPA-04 C-02).
 */
export interface PersonaDetailState {
  correoNoEnviado?: boolean;
  topeCorreoAlcanzado?: boolean;
}

/** El estado para el detalle según la respuesta del registro: nada si el correo salió. */
export function createdState(response: {
  correoEnviado: boolean;
  topeCorreoAlcanzado: boolean;
}): PersonaDetailState | undefined {
  if (response.correoEnviado) return undefined;
  return response.topeCorreoAlcanzado
    ? { correoNoEnviado: true, topeCorreoAlcanzado: true }
    : { correoNoEnviado: true };
}
