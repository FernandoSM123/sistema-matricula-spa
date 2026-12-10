/**
 * El estado de la navegación al abrir el detalle de una persona desde su registro: con
 * `correoEnviado: false`, el detalle muestra el aviso fijo de RFF-12 (supuesto 4 de SPEC-12-personas).
 */
export interface PersonaDetailState {
  correoNoEnviado?: boolean;
}
