# Spec: oferta

Módulo `oferta` del [mapa de módulos](mapa-modulos.md). Depende de `componentes` (y, a través de él, de `nucleo` y la corrección [`sesiones`](SPEC-07-sesiones.md)). Usa el inicio de sesión de `acceso` para la vuelta a la oferta.

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Aprobada** | [Aprobado](../tasks/10-oferta/plan.md) | [Aprobadas](../tasks/10-oferta/todo.md) | 6/6 tareas completadas. Módulo completado |

**Historial:**
- 2026-11-30: v1 en revisión, en la rama `oferta`.
- 2026-11-30: v1 aprobada por el usuario, que resuelve las dos preguntas abiertas: la barra del periodo se muestra siempre que haya periodo vigente (decisión 1) y el componente se llama `OfertaList` (decisión 2). Plan y tareas en revisión.
- 2026-11-30: plan y tareas aprobados (6 tareas). T1 completada: los clientes de la API; la API acepta los parámetros en minúscula (supuesto 1) y responde `400` con una modalidad desconocida (supuesto 3). T2 completada: `formatSchedule` y `smSchedule`, en su propio archivo para no entrar en la carga inicial. T3 completada: `V-01` con datos y `withComponentInputBinding()`; la carga inicial pasa a 496,62 kB, y el usuario decide mantener el enlace de los parámetros (opción A). T4 completada: filtros y paginación en la URL. T5 completada: las acciones del visitante y el aviso "Cerró sesión".
- 2026-11-30: T6 completada y módulo completado, versión 0.5.0. Los 9 criterios de éxito se cumplen (ver el resultado de T6 en `todo.md`). La carga inicial queda en 496,62 kB. El pull request a `main` lo abre el usuario.

## Objetivo

Construir `V-01` Oferta académica (RFF-07): la página de inicio del visitante y una entrada del menú de los demás roles, con los grupos `Abierto` del periodo vigente y sus cupos disponibles. Es la primera vista de listado del SPA: estrena `PaginatedList`, `FilterBar` y `ContentState` con datos reales, el estado del listado en la URL (§3.4 de la arquitectura) y `withComponentInputBinding()` (verificación heredada de `componentes`).

**Usuarios:** todos. El visitante, sin sesión, consulta y va a iniciar sesión; el estudiante, el profesor y el administrador solo consultan en este módulo ("Matricular" y "Ya matriculado" los agrega `matricula`, decisión 2 del mapa).

**Requerimientos que cubre:** RFF-07, y la parte de RFF-04 que toca a `V-01` (el aviso "Cerró sesión", supuesto 3 de `SPEC-05-nucleo`). Reglas de interfaz: RUI-10, RUI-11, RUI-13, RUI-14, RUI-15, RUI-17, RUI-19, RUI-20 y RUI-22. Backend: RF-38, RF-50 y la consulta 9.

### Alcance

1. **Clientes de `api/`** (supuesto 1 de `SPEC-05-nucleo`), con sus alias en `models.ts`:
   - `OfertaApi` (nuevo, `oferta-api.ts`): `listResource(filters)` (`GET /oferta-academica` como `httpResource`, `Page<OfertaAcademicaResponse>`), con `OfertaFilters` = `ListParams` sin `incluirInactivos` + `modalidad`.
   - `PeriodosApi` (nuevo, `periodos-api.ts`): `vigenteResource()` (`GET /periodos/vigente`, `PeriodoResponse`). `catalogos` le agrega el resto.
   - Alias: `OfertaAcademicaResponse`, `HorarioResponse`, `PeriodoResponse`, `Modalidad`, `DiaSemana`.
2. **Router:** `withComponentInputBinding()` en `provideRouter` (`app.config.ts`, §3.4). Se quita la verificación heredada del mapa.
3. **Ruta** `/oferta` en `app.routes.ts`, con `path: 'oferta'` y `loadChildren` (el área tiene un prefijo propio, no necesita matcher), `provideMaterialDefaults()` en la ruta raíz de `oferta.routes.ts`, sin guardas y con `title` "Oferta académica · Sistema de Matrícula".
4. **`V-01` Oferta académica** (`OfertaList`, `features/oferta/oferta-list/`):
   - **Parámetros de la URL** como `input()`: `search`, `modalidad`, `page`, `pageSize` (los nombres de la API) y `aviso`. Los valores inválidos se normalizan (supuesto 3). Aplicar la búsqueda o la modalidad navega a `/oferta` con los parámetros nuevos y `page=1`; cambiar de página o de tamaño, solo esos (RUI-11). "Limpiar filtros" quita `search` y `modalidad`.
   - **Encabezado:** "Oferta académica" y el subtítulo del wireframe. El visitante ve además "Iniciar sesión" (principal) y "Registrarse".
   - **Barra del periodo** con `vigenteResource()`: nombre del periodo y "Matrícula del dd/mm/aaaa al dd/mm/aaaa" (`smDate`, `inicioMatricula` y `finMatricula`). Con `404` no se muestra, y tampoco con otro error ni mientras carga (supuesto 2).
   - **Filtros** con `FilterBar`: búsqueda ("Curso, código o NRC") y un `mat-select` de modalidad proyectado ("Todas", Presencial, Virtual, Híbrida con `toLabel`), que se aplica al cambiar (RUI-11). Sin "Incluir inactivos".
   - **Listado** con `ContentState` y `PaginatedList`, columnas del wireframe:
     - Curso (principal): "ING-101 · Inglés conversacional I".
     - NRC, Profesor, Modalidad (`smLabel`) y Aula (`aulaCodigo` o "—").
     - Horario: los bloques agrupados por rango de horas, una línea por rango: "Lunes y miércoles" y debajo "6:00 p. m. – 8:00 p. m." (supuesto 4). Sin bloques, "—".
     - Cupos disponibles: "7 de 25"; con 0, además la etiqueta "Sin cupo" (`StatusBadge`, marca `sinCupo`).
     - Acciones, solo para el visitante: "Inicie sesión para matricular", que lleva a `/iniciar-sesion?volver=<la oferta con sus filtros, sin aviso>`. Para los demás roles la columna no existe; `matricula` la agrega (decisión 2 del mapa).
     - Sin enlace por fila: la oferta no tiene detalle para el visitante, y `V-30` llega con `grupos` (fuera de alcance).
   - **Estados** (RUI-13): cargando, error con "Reintentar", vacío con filtros ("No hay resultados para los filtros aplicados" y "Limpiar filtros", lo da `ContentState`) y vacío sin filtros: "No hay oferta disponible en este momento." (proyectado con `smEmpty`).
   - **Aviso "Cerró sesión"** (RFF-04): con `aviso=sesion-cerrada`, un `Banner` arriba: "Cerró sesión. La sesión se cerró en todos sus dispositivos.", con "Cerrar", que quita `aviso` de la dirección con `replaceUrl` (supuesto 5).
5. **Formateador de horarios** en `shared/formatting/schedule.ts` (`formatSchedule(horarios)`, función pura, y su pipe `smSchedule`; en su propio archivo para no entrar en la carga inicial, T2): ordena por día (lunes a domingo) y hora, agrupa los días con el mismo rango y los une con `Intl.ListFormat` (`es-CR`). Lo reutilizan `grupos` (`V-22`, `V-30`) y `matricula`. Se agrega su ejemplo al catálogo de componentes (decisión 7 del mapa).
6. **Cierre:**
   - La carga inicial sigue en 500 kB o menos, y el área `oferta` no entra en ella (verificación heredada).
   - Revisión manual contra `publico/V-01-oferta.html` con los cuatro roles y los seis estados del wireframe.
   - La versión sube a `0.5.0` (§11.3).
7. **Pruebas** (§9): las de *Testing Strategy*.

### Fuera de alcance
- "Matricular" y "Ya matriculado" del estudiante (RFF-30, `GET /me/matriculas`): los agrega `matricula` (decisión 2 del mapa).
- El filtro `cursoId` que admite la API: RFF-07 no lo pide y el wireframe no lo muestra.
- Enlace de cada grupo a su detalle (`V-30`): no lo pide RFF-07, y para el visitante no existe.
- Lighthouse y el CLS de una vista con listado: siguen en la verificación heredada de `sistema`.
- Pruebas e2e: siguen diferidas.

## Tech Stack

Lo de `docs/arquitectura.md` §1, ya instalado. **No agrega dependencias.** Usa `httpResource`, `mat-select` y las piezas de `shared/`: `PaginatedList` (con `smColumn`), `FilterBar`, `ContentState` (con `smContent` y `smEmpty`), `StatusBadge`, `Banner` y los pipes `smDate`, `smTime` y `smLabel`.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm start                         # http://localhost:5173/oferta, con la API en http://localhost:5022
pnpm test --watch=false
pnpm lint
pnpm format:check
pnpm build
pnpm audit
```

**Cierre del módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`. Después, la revisión de `V-01` contra su wireframe con la API en marcha y la base sembrada por `datos-prueba`.

## Project Structure

```
src/app/
  api/
    oferta-api.ts              nuevo: listResource y OfertaFilters
    periodos-api.ts            nuevo: vigenteResource
    models.ts                  + los alias de la oferta y el periodo
  shared/formatting/
    schedule.ts                formatSchedule (no en formatters.ts, que está en la carga inicial)
    schedule-pipe.ts           smSchedule
  core/pages/component-catalog/examples/
                               + el ejemplo de formatSchedule
  features/
    oferta/
      oferta.routes.ts
      oferta-list/             V-01 (+ oferta-params.ts: normalizar y construir los parámetros)
  app.config.ts                + withComponentInputBinding()
  app.routes.ts                + el área oferta
src/testing/                   + una OfertaAcademicaResponse y un PeriodoResponse de ejemplo
```

## Code Style

El de `docs/arquitectura.md` §3.3, §3.4 y §6: standalone, `OnPush`, signals, `inject()`, los parámetros de la URL como `input()` y el recurso que los lee:

```ts
// features/oferta/oferta-list/oferta-list.ts
export class OfertaList {
  readonly search = input<string>();
  readonly modalidad = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();
  readonly aviso = input<string>();

  private readonly router = inject(Router);
  protected readonly session = inject(SessionService);

  protected readonly filters = computed(() =>
    toOfertaFilters({ search: this.search(), modalidad: this.modalidad(), page: this.page(), pageSize: this.pageSize() }),
  );
  protected readonly oferta = inject(OfertaApi).listResource(this.filters);
  protected readonly periodo = inject(PeriodosApi).vigenteResource();

  /** RUI-11: un filtro nuevo vuelve a la página 1. */
  protected applyFilters(change: Partial<OfertaFilters>): void {
    void this.router.navigate([], { queryParams: toQueryParams({ ...this.filters(), ...change, page: 1 }) });
  }
}
```

## Testing Strategy

- **Unitarias (Vitest, `TestBed`)**:
  - **Clientes de `api/`** (`HttpTestingController`): `listResource` con su URL y parámetros (sin los vacíos), y `vigenteResource`.
  - **`formatSchedule`:** días agrupados con el mismo rango ("Lunes y miércoles"), tres días ("Lunes, miércoles y viernes"), rangos distintos en líneas separadas, el orden lunes a domingo aunque la API los mande desordenados, las horas con RUI-17 y la lista vacía.
  - **Parámetros:** la normalización (`page` inválida a 1, `pageSize` fuera de 10, 20 y 50 a 20, `modalidad` desconocida a ninguna, `search` en blanco a ninguna) y los `queryParams` sin los valores por defecto.
  - **`V-01`:**
    - Las columnas y una fila completa; "—" sin aula y sin horario; "Sin cupo" con 0 disponibles.
    - La barra del periodo con el vigente, y sin ella con `404`.
    - El vacío sin filtros ("No hay oferta disponible en este momento") y con filtros.
    - Buscar y cambiar la modalidad navegan con `page=1`; cambiar de página conserva los filtros; "Limpiar filtros".
    - Visitante: "Iniciar sesión", "Registrarse" y "Inicie sesión para matricular" con `volver` que conserva los filtros. Con sesión (cada rol): sin esas acciones y sin la columna.
    - El `Banner` con `aviso=sesion-cerrada`, y "Cerrar" lo quita de la dirección.
  - **Rutas:** `/oferta` carga el área sin guardas y con su título.
- **Manual**, con la API en marcha y los datos de `datos-prueba`, contra `publico/V-01-oferta.html`, en escritorio y a 360 px (tarjetas, RUI-14):
  - Con los cuatro roles, los seis estados del wireframe (para "sin oferta", con un periodo vigente sin grupos abiertos o sin periodo vigente, según lo que permita la base).
  - Recargar y volver atrás conservan los filtros y la página (RUI-11).
  - "Inicie sesión para matricular" vuelve a la oferta filtrada después de iniciar sesión.
  - Cerrar sesión desde el menú de la cuenta muestra el aviso.

## Boundaries

- **Siempre:**
  - Las reglas de `AGENTS.md` y de la arquitectura §2.3: solo `api/` usa `HttpClient`; la vista usa los clientes directamente (§2.1).
  - El estado del listado en la URL, con los nombres de la API (§3.4).
  - Las horas y fechas con los formateadores de `shared/formatting`; las `DateOnly` nunca pasan por `new Date('yyyy-MM-dd')`.
  - Commit después de cada tarea, en la rama `oferta` (decisión 5 del mapa).
- **Preguntar antes:**
  - Cambiar `SessionService`, los interceptores, las guardas o las piezas de `shared/ui` más allá de lo que pida la vista (por ejemplo, si `PaginatedList` necesita una columna condicional que no admite).
  - Una dependencia o un ícono nuevo.
  - Si la API responde algo que esta spec no prevé (decisión 4 del mapa).
- **Nunca:**
  - Mostrar del profesor algo más que su nombre (lo que da la API).
  - Pedir `GET /me/matriculas` o mostrar "Matricular" en este módulo.
  - Modificar la API.

## Success Criteria

1. `/oferta` muestra `V-01`, cargada en diferido en el área `oferta`, sin guardas, para el visitante y los tres roles.
2. `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` pasan; la carga inicial sigue en 500 kB o menos, y el área `oferta` no entra en ella.
3. Las pruebas de la estrategia pasan.
4. Con la API en marcha, la oferta muestra los grupos abiertos del periodo vigente con las columnas de RFF-07, y la barra del periodo con su rango de matrícula; sin periodo vigente, el mensaje "No hay oferta disponible en este momento" sin la barra.
5. La búsqueda, la modalidad y la página viven en la URL: se aplican según RUI-11 y se conservan al recargar y al volver atrás.
6. El visitante llega a `V-02` desde "Inicie sesión para matricular" y, después de iniciar sesión, vuelve a la oferta con sus filtros. Al cerrar sesión, `V-01` muestra el aviso "Cerró sesión".
7. La vista coincide con su wireframe en escritorio y a 360 px (tarjetas, sin desplazamiento horizontal), y se usa con el teclado.
8. `pnpm audit` no tiene hallazgos altos ni críticos, o quedan anotados con su justificación.
9. La versión es `0.5.0`, y el mapa quita la verificación heredada de `withComponentInputBinding()`.

## Supuestos

1. **Los parámetros de la URL van en minúscula** (`search`, `modalidad`, `page`, `pageSize`), como fija §3.4, aunque el OpenAPI los declara con mayúscula inicial (`Search`, `Modalidad`…): ASP.NET Core los enlaza sin distinguir mayúsculas. Se comprueba en T1 con la API en marcha; si no fuera así, se detiene y se pregunta.
2. **La barra del periodo solo se muestra con el periodo cargado.** Con `404` (sin vigente) no se muestra (RFF-07), y tampoco con otro error de `GET /periodos/vigente` (un `500`, sin respuesta): el listado ya muestra su propio error con "Reintentar", y un segundo mensaje para la misma vista sería ruido. Con un periodo vigente sin grupos abiertos, la barra **sí** se muestra junto al mensaje de vacío (decisión 1).
3. **Parámetros inválidos en la URL** (escritos a mano o de un enlace viejo) no llegan a la API: `page` que no es un entero positivo pasa a 1, `pageSize` fuera de 10, 20 y 50 pasa a 20 (RUI-10), y una `modalidad` desconocida se ignora. Así no se muestra un `400` por una dirección mal escrita.
4. **El horario se agrupa por rango de horas**, como el wireframe ("Lunes y miércoles · 6:00 p. m. – 8:00 p. m."): los días con la misma hora de inicio y fin se unen en una línea, y cada rango distinto va en su línea. El formateador vive en `shared/formatting` porque `V-22`, `V-30` y las vistas de `matricula` muestran los horarios de un grupo igual.
5. **El aviso "Cerró sesión" se quita al cerrarlo**, reemplazando la dirección (sin `aviso`), para que no reaparezca al recargar ni al volver atrás. También desaparece al aplicar un filtro, porque la navegación no conserva `aviso`.

## Decisiones

1. **La barra del periodo se muestra siempre que haya periodo vigente** (2026-11-30, decidido por el usuario), también cuando no hay ningún grupo abierto: dice qué periodo es y cuándo se matricula. Solo se oculta sin periodo vigente (`404`), como pide RFF-07. Se aparta del estado "Sin oferta" del wireframe, que la oculta en los dos casos; la nota del wireframe se ajusta en el cierre.
2. **Nombre del componente: `OfertaList`** (2026-11-30, aprobado por el usuario), en la carpeta `oferta-list/`, como lo nombra §2.6 de la arquitectura: "oferta" es un dato del instituto, en español, y "list", la parte técnica (§10.1).

## Preguntas abiertas

Ninguna.
