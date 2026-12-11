# COR-SPA-02: Ajustes de interfaz

| Estado | Fecha | Origen | Módulos afectados |
|---|---|---|---|
| **Cerrado** | 2026-12-11 | Pedido del usuario, después de cerrar `cambios-estado` | `componentes`, `personas`, `catalogos`, `grupos`, `matricula`, `sistema`, `fundacion` |

## Contexto

El usuario pidió nueve ajustes menores de interfaz, sin cambios en la API. Cada uno es un estilo, un texto o un valor por defecto, así que van como un lote de correcciones, con un commit por punto, en la rama `cor-spa-02` (no hay un módulo en curso).

Las cuatro dudas de diseño las resolvió el usuario el 2026-12-11, antes de empezar: "Limpiar filtros" deshabilitado sin filtros (C-01), el periodo vigente por defecto también en el historial de `V-31` (C-03), las ventanas emergentes sin Escape (C-07) y el favicon blanco sobre morado (C-09).

| Punto | Tema | Decisión | Estado |
|---|---|---|---|
| C-01 | "Limpiar filtros" de `FilterBar`, siempre visible | Siempre visible; deshabilitado sin filtros aplicados | Completado |
| C-02 | Autor "Sistema" de la auditoría | Texto normal, como el correo de una persona, sin la marca | Completado |
| C-03 | El periodo de las matrículas de `V-16` y del historial de `V-31` | Empieza en el vigente, marcado "(vigente)"; "Todos los periodos" sigue en la lista | Completado |
| C-04 | Separación entre la etiqueta y el dato de los detalles | 4 px entre `dt` y `dd` | Completado |
| C-05 | Acciones de un registro de la auditoría | Botones de contorno | Completado |
| C-06 | El periodo del formulario de grupo | El vigente, marcado "(vigente)" en la búsqueda y en el campo | Completado |
| C-07 | Cierre de las ventanas emergentes | Una X arriba; solo la X y "Cancelar" las cierran | Completado |
| C-08 | Íconos de los botones, más altos que su texto (`V-30`, `V-36`) | Centrados verticalmente, en toda la aplicación | Completado |
| C-09 | Favicon | El birrete, blanco sobre morado | Completado |

---

## C-01: "Limpiar filtros" siempre visible

**Problema.** "Limpiar filtros" aparece solo con algún filtro aplicado, y al aparecer mueve la barra.

**Verificación en el código.** `src/app/shared/ui/filter-bar/filter-bar.html`: el botón va dentro de `@if (filtered())`.

**Decisión** (usuario, 2026-12-11): siempre visible; sin filtros aplicados, deshabilitado.

**Cambio.** El botón sale del `@if` y queda `[disabled]="!filtered()"`.

**Pruebas:** la de `FilterBar` (deshabilitado sin `filtered`, habilitado con él) y la de `V-01` sin filtros.

**Documentos afectados:** `docs/arquitectura.md` §6.2 (fila 2) y `docs/requerimientos.md` (RUI-11).

**Estado:** Completado.

## C-02: autor "Sistema" sin marca

**Problema.** En `V-36`, el autor de un cambio sin usuario se muestra con la marca "Sistema" (`StatusBadge`), y el de una persona, como texto.

**Verificación en el código.** `src/app/features/sistema/auditoria-list/auditoria-list.html`, columna Autor: `<sm-status-badge kind="marca" value="sistema" />`. Es el único uso de la marca `sistema`.

**Decisión** (usuario, 2026-12-11): "Sistema" en texto normal, como el correo.

**Cambio.** El texto "Sistema" con la clase del correo. La marca `sistema` sale de `StatusBadge` y de su ejemplo del catálogo de componentes.

**Pruebas:** la de `V-36` con el autor "Sistema" (texto, sin marca) y la de las marcas de `StatusBadge`.

**Documentos afectados:** `docs/arquitectura.md` §6.2 (fila 9, las marcas) y el historial de `SPEC-16-sistema`.

**Estado:** Completado.

## C-03: el periodo vigente en las matrículas

**Problema.** La pestaña "Matrículas" de `V-16` y el historial de `V-31` empiezan en "Todos los periodos", y en `V-16` el selector no marca el vigente.

**Verificación en el código.** `src/app/features/matricula/matricula-table/matricula-params.ts` ignora `periodoId=todos` y, sin periodo, no filtra. `estudiante-detail.html` no pasa `vigente` a `MatriculaTable`, así que `PeriodoSelect` no marca "(vigente)".

**Decisión** (usuario, 2026-12-11): en `V-16` y en el historial de `V-31`, el periodo empieza en el vigente, con "(vigente)" en la lista. Sin vigente, todos los periodos. Como en `V-28` y `V-35`: "Todos los periodos" va en la URL como `periodoId=todos`; el periodo no cuenta como filtro aplicado, y "Limpiar filtros" lo conserva.

**Cambio.**
- `MatriculaSelection.periodoId` admite `'todos'`, y `toMatriculaApiFilters` usa el vigente cuando no hay periodo elegido; mientras se averigua, la lista no pide nada.
- En `'admin'` (`V-16`), `MatriculaTable` pide el vigente por su cuenta; en `V-31` sigue llegando de la vista. `V-16` no cambia.
- El vacío con un periodo: "No tiene matrículas en el periodo 2026-III." (en `V-16`, "Este estudiante no tiene matrículas en el periodo 2026-III.") con el botón "Ver todos los periodos". Con "Todos los periodos", los vacíos de antes.

**Pruebas:** las de `matricula-params` (`'todos'`, `toMatriculaApiFilters` e `isFiltered` sin el periodo), las de `MatriculaTable` (el vigente marcado y pedido, sin vigente, "Todos los periodos", los vacíos y "Ver todos los periodos"), y las de `V-31` y `V-16` con el vigente.

**Documentos afectados:** `docs/requerimientos.md` (RFF-32 y RFF-35) y el historial de `SPEC-15-matricula`.

**Estado:** Completado.

## C-04: separación entre la etiqueta y el dato

**Problema.** En los detalles, la etiqueta (`dt`) y su dato (`dd`) van pegados; una marca (`StatusBadge`) casi toca la etiqueta.

**Verificación en el código.** Los ocho detalles con `<dl class="data">` (`V-06`, `V-13`, `V-16`, `V-19`, `V-22`, `V-27`, `V-30` y `V-38`): `dt` sin margen y `dd` con `margin: 0`.

**Decisión** (usuario, 2026-12-11): más separación.

**Cambio.** `margin-bottom: var(--sm-space-1)` (4 px) en el `dt` de los ocho `scss`. Solo estilo: sin pruebas nuevas; se revisa a mano.

**Estado:** Completado.

## C-05: acciones de un registro de la auditoría con borde

**Problema.** "Abrir registro", "Ver los cambios de este autor" y "Ver toda la operación" son botones de texto, sin borde, y se confunden con el contenido.

**Verificación en el código.** `auditoria-list.html`, `.record-actions`: `mat-button`.

**Decisión** (usuario, 2026-12-11): con borde.

**Cambio.** `mat-stroked-button`, el botón secundario (§6.6).

**Pruebas:** la de `V-36` que expande un registro comprueba que las tres acciones son de contorno.

**Documentos afectados:** el historial de `SPEC-16-sistema`.

**Estado:** Completado.

## C-06: el periodo vigente en el formulario de grupo

**Problema.** En `V-29`, el selector de periodo no distingue el vigente.

**Verificación en el código.** `src/app/features/grupos/grupo-form/grupo-form.ts`: `searchPeriodos` da solo el nombre, y el vigente se pide solo al registrar.

**Decisión** (usuario, 2026-12-11): el vigente siempre con "(vigente)", como `PeriodoSelect`.

**Cambio.** El vigente se pide también al editar, cuando llega un grupo que se puede editar; las opciones y el texto inicial del campo llevan "(vigente)" en el periodo vigente.

**Pruebas:** las de `V-29`: las opciones del periodo con "(vigente)", y el campo al registrar y al editar.

**Documentos afectados:** el historial de `SPEC-13-grupos`.

**Estado:** Completado.

## C-07: las ventanas emergentes se cierran con la X o con "Cancelar"

**Problema.** Las ventanas emergentes se cierran también con un clic fuera o con Escape, y se pierde lo escrito (por ejemplo, en "Agregar horario").

**Verificación en el código.** Cuatro ventanas: `ConfirmDialog` (`shared/ui`), `HorarioDialog`, `EnrollDialog` y `ChangeGrupoDialog`. Todas ponen `disableClose` solo mientras trabajan.

**Decisión** (usuario, 2026-12-11): todas llevan una X arriba a la derecha, y solo la X y "Cancelar" (o "Cerrar") las cierran: ni el clic fuera ni Escape. La X se alcanza con el teclado y, como "Cancelar", queda deshabilitada mientras la ventana trabaja. Se descartó `MAT_DIALOG_DEFAULT_OPTIONS` para toda la aplicación: las pruebas de cada ventana no lo cargan, y la regla queda mejor junto a la X.

**Cambio.**
- Una pieza nueva de `shared/ui`, `DialogTitle` (`sm-dialog-title`): el `h2` con `mat-dialog-title` y la X ("Cerrar", con `mat-dialog-close` sin resultado), deshabilitada con `disabled`. Pone `disableClose` en la ventana al crearse, así que la regla va con la pieza: toda ventana que la use se cierra solo con la X o "Cancelar".
- Las cuatro ventanas usan `DialogTitle` y ya no ponen ni quitan `disableClose` al trabajar.
- El foco inicial, como antes y no en la X: "Cancelar" en `ConfirmService` (ahora también en la simple, donde antes era el primer botón, "Cancelar"), en `V-33` y en `V-32` del estudiante; el día en "Agregar horario"; el grupo en `V-32` del administrador.
- El ejemplo de `ConfirmService` del catálogo de componentes ya muestra la X.

**Pruebas:** las de `ConfirmService`: ni Escape ni un clic fuera la cierran, la X la cierra con `false`, la X deshabilitada mientras trabaja y el foco en "Cancelar" de la simple. Los ayudantes de las pruebas que listan los botones de una ventana dejan fuera la X.

**Documentos afectados:** `docs/arquitectura.md` §6.2 (fila 6) y `docs/requerimientos.md` (RUI-07).

**Estado:** Completado.

## C-08: íconos de los botones centrados verticalmente

**Problema.** En el encabezado de `V-30`, el ícono del botón "Ver historial de cambios" no queda centrado.

**Verificación en el código.** La primera hipótesis (el texto del botón que se partía en dos líneas en el encabezado de `V-30`) no era la causa: el usuario mostró lo mismo en las acciones de un registro de `V-36` (C-05), con el texto en una línea. Material da a `.mat-icon` `display: inline-block` y un alto fijo, pero nada al `<svg>` de adentro, que queda en línea: se apoya en la línea base y sube por el espacio de los descendentes. Pasa en todos los botones con ícono.

**Decisión** (usuario, 2026-12-11): centrar el ícono de `V-30` y, después, los de las acciones de `V-36`.

**Cambio.** `mat-icon > svg { display: block; }` en `src/styles.scss`, para toda la aplicación. Se deshace el primer intento (`white-space: nowrap` en `.actions` de `DetailHeader`), que no era la causa.

**Estado:** Completado; verificado por el usuario en el navegador (2026-12-11).

## C-09: favicon del birrete

**Problema.** El favicon es el de Angular por defecto.

**Verificación en el código.** `public/favicon.ico` y `src/index.html`.

**Decisión** (usuario, 2026-12-11): el birrete del encabezado (`public/icons/school.svg`), blanco sobre un cuadro morado (`#6841A6`, el acento de la paleta) de esquinas redondeadas.

**Cambio.** `public/favicon.svg` (64 × 64, esquinas de 14) y `public/favicon.ico` con PNG de 16, 32 y 48 px, dibujado desde el mismo trazo con un script de un solo uso (fuera del repositorio), para los navegadores que no usan el SVG. `src/index.html` enlaza los dos.

**Estado:** Completado.

## Verificación

- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (155 archivos, 1803 pruebas) y `pnpm build` en verde. La carga inicial no cambia: 514,64 kB.
- Las pruebas que se agregan o cambian están en la sección de cada punto.

**Verificación manual**, con la API en marcha, en los dos modos (claro y oscuro):

| Punto | Qué revisar | Resultado |
|---|---|---|
| C-01 | Un listado sin filtros: "Limpiar filtros" visible y deshabilitado; con un filtro, se habilita y limpia | Correcto (usuario, 2026-12-11) |
| C-02 | `V-36`: un cambio sin autor dice "Sistema" como texto, igual que un correo | Correcto (usuario, 2026-12-11) |
| C-03 | `V-16` (pestaña Matrículas) y `V-31` (Historial): empiezan en el vigente con "(vigente)"; "Todos los periodos", el vacío y "Ver todos los periodos" | Correcto (usuario, 2026-12-11) |
| C-04 | Un detalle con una marca (estado del grupo, "Activo"): separada de su etiqueta | Correcto (usuario, 2026-12-11) |
| C-05 | `V-36`, un registro expandido: las tres acciones con borde | Correcto (usuario, 2026-12-11) |
| C-06 | `V-29` al registrar y al editar: el periodo vigente con "(vigente)" en el campo y en las opciones | Correcto (usuario, 2026-12-11) |
| C-07 | Las cuatro ventanas: la X arriba; ni Escape ni un clic fuera las cierran; la X y "Cancelar" deshabilitadas mientras trabajan; el foco inicial en el primer campo o en "Cancelar" | Correcto (usuario, 2026-12-11) |
| C-08 | Los íconos centrados con su texto en `V-30` ("Ver historial de cambios") y en `V-36` (las acciones de un registro); sin cambios raros en los demás íconos (menú lateral, menús de las filas, barra, campos) | Correcto (usuario, 2026-12-11) |
| C-09 | La pestaña del navegador muestra el birrete, en Chrome, Edge, Brave, Firefox y Safari | Correcto (usuario, 2026-12-11) |

## Historial

- 2026-12-11: pedido por el usuario. Las cuatro dudas de diseño, resueltas por el usuario; los nueve puntos, Pendientes. Se trabaja en la rama `cor-spa-02`.
- 2026-12-11: los nueve puntos implementados, un commit por punto, con los comandos de cierre en verde. Ocho completados; C-08, implementado, falta confirmar la causa en `V-30`. Falta la verificación manual del usuario.
- 2026-12-11: el usuario muestra los íconos de las acciones de `V-36` más altos que su texto. Es la causa real de C-08, en toda la aplicación: el `svg` de `mat-icon` queda en línea. Se corrige en `src/styles.scss` y se deshace el primer intento en `DetailHeader`.
- 2026-12-11: el usuario confirma C-08 en el navegador: los íconos quedan centrados. Los nueve puntos, completados.
- 2026-12-11: el usuario completa la verificación manual de los nueve puntos, sin fallas. Corrección cerrada, en la rama `cor-spa-02`; el pull request a `main` lo abre el usuario.
