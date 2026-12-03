/**
 * El nombre completo de una persona: "María Fernanda Quesada Rojas". Lo usan la celda principal de
 * los listados, el encabezado de los detalles y los títulos de las ventanas (RFF-11, RFF-14).
 */
export function nombreCompleto(persona: { nombre: string; apellidos: string }): string {
  return `${persona.nombre.trim()} ${persona.apellidos.trim()}`;
}
