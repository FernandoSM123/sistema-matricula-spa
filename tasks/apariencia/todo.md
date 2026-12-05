# Tareas: apariencia

Corrección `apariencia`, previa a `matricula` (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-apariencia.md`](../../specs/SPEC-apariencia.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-05)

Cada tarea termina con:
- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada;
- un solo commit en la rama `apariencia`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Paleta clara y tema | Completada | ✅ | ➖ | ✅ | ✅ |
| T2. Paleta oscura | Completada | ✅ | ➖ | ✅ | ✅ |
| T3. `ThemeService` | Completada | ✅ | ✅ | ➖ | ✅ |
| T4. `ThemeToggle` e íconos | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. Catálogo y vista previa | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. `AccessCard` y `V-02` | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. `V-03` y `V-04` | Completada | ✅ | ✅ | ✅ | ✅ |
| T8. Revisión: acceso, cuenta, oferta y sistema | Completada | ✅ | ➖ | ✅ | ✅ |
| T9. Revisión: catálogos, personas y grupos | Completada | ✅ | ➖ | ✅ | ✅ |
| T10. Modo en toda la aplicación | Completada | ✅ | ✅ | ✅ | ✅ |
| T11. Documentos | En progreso | ⬜ | ➖ | ➖ | ⬜ |
| T12. Cierre | Pendiente | ➖ | ⬜ | ⬜ | ⬜ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** el código está hecho, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅, ➖ o ⏳.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica · ⏳ parte diferida a otro módulo (anotada en sus tareas)

## Verificaciones heredadas

Copiadas del [mapa](../../specs/mapa-modulos.md) al crear esta lista:

| Origen | Verificación | Tarea |
|---|---|---|
| `componentes` | La carga inicial quedó en 507,68 kB al cerrar `grupos`, y en 508,55 kB con el prototipo. La meta es 550 kB (§8.3). Cada tarea mide el build y, si pasa de 550 kB, se decide antes de seguir | Cada tarea; T12 |

Las de Firefox y Safari (destino `sistema`) y la de `cross-spawn` (destino `matricula`) no se mueven (supuestos 2 y 4 de la spec). T11 agrega a la de Firefox y Safari el modo oscuro.

## Detalle

### Fase 1: la base y el catálogo

### T1. Paleta clara y tema
- Acceptance:
  - `src/styles/_palette.scss`: los valores de la tabla del punto 1 de la spec. Cada línea lleva su contraste en el comentario.
  - `src/styles/_theme-colors.scss` se regenera con `ng generate @angular/material:theme-color` desde `#6841A6`. El comentario de `_theme.scss` cita el acento nuevo.
  - `_theme.scss`: `theme-type: color-scheme`, y `html` con `color-scheme: light`. Los `mat.theme-overrides` actuales no cambian.
  - `src/styles.scss`: `a` con `--sm-accent`, y `--sm-accent-hover` al pasar el puntero, también los visitados.
  - La vista previa sigue funcionando: todavía aplica su paleta propia, que T5 le quita.
- Verify:
  - Se anota la carga inicial antes del cambio (508,55 kB) y después.
  - El catálogo completo en modo claro, en Chrome, comparado con capturas tomadas antes del cambio. Solo cambian los colores. Los controles de Material no cambian de forma ni de tamaño.
  - `V-02` y un listado (`/grupos`) con la paleta nueva.
- Files: `src/styles/_palette.scss`, `src/styles/_theme.scss`, `src/styles/_theme-colors.scss`, `src/styles.scss`
- **Resultado (2026-12-05):**
  - `_palette.scss` con los valores del punto 1 de la spec, cada uno con su contraste. `_theme-colors.scss` regenerado desde `#6841A6` (mismas exportaciones, `$primary-palette` y `$tertiary-palette`). `theme-type: color-scheme`, y `html` sigue con `color-scheme: light`. Los enlaces en el acento.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (113 archivos, 1320 pruebas) y `pnpm build` en verde. **Carga inicial:** 509,64 kB, +1,09 kB desde 508,55 kB (los tokens con `light-dark()`).
  - Revisión manual: el usuario revisó el catálogo, `V-02` y un listado con la paleta nueva, sin observaciones.

### T2. Paleta oscura
- Acceptance:
  - `_palette.scss`: un bloque `html.sm-dark` con los valores de la tabla del punto 2 de la spec: las variables base, los seis tonos de estado y `--sm-text-on-accent`.
  - **Los grises de FullCalendar** tienen su versión oscura: `--fc-classic-faint`, `-muted`, `-strong` y `-border`. Si se agrega un color que no está en las tablas de la spec, se anota en ella con su contraste.
  - **Sombras:** una variable de la paleta para el color de las sombras propias, más oscura en `sm-dark`. Hoy solo la usa la vista previa; las sombras de Material las ajusta su tema.
  - `_theme.scss`: `html.sm-dark` con `color-scheme: dark`.
- Verify: en `/componentes`, con la clase `sm-dark` puesta a mano en `<html>` desde las herramientas del navegador:
  - cada sección, sin bloques blancos ni texto ilegible;
  - las etiquetas de los seis estados;
  - un aviso y una ventana de confirmación;
  - la grilla del horario.

  Se anota lo que no se ve bien, para corregirlo aquí o en T5.
- Files: `src/styles/_palette.scss`, `src/styles/_theme.scss`
- **Resultado (2026-12-05):**
  - `html.sm-dark` en `_palette.scss` con los valores del punto 2 de la spec, cada uno con su contraste, y `color-scheme: dark` en `_theme.scss`.
  - Sombras propias en `--sm-shadow`: `rgb(0 0 0 / 0.08)` en modo claro y `0.5` en oscuro.
  - **No previsto:** en modo oscuro, los bloques de FullCalendar con la marca (`#2E1D4A`) casi no se distinguen de la grilla (1,50 contra la superficie). Van en `#6841A6` (45 %), con texto blanco 7,25 y 2,35 contra la superficie. Anotado en el punto 4 de la spec.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (1320 pruebas) y `pnpm build` en verde. **Carga inicial:** 510,74 kB, +1,10 kB (el bloque oscuro en los estilos globales).
  - Revisión manual: el usuario recorrió `/componentes` con la clase `sm-dark` puesta a mano, sin observaciones.

### T3. `ThemeService`
- Acceptance:
  - `src/app/core/theme/theme-service.ts`: `ThemeService` (`providedIn: 'root'`), con `ThemeMode = 'light' | 'dark'`. Expone:
    - `mode()`.
    - `toggle()`, que guarda la elección en `localStorage` con la clave `matricula.theme`.
    - `allow()`: el límite de la fase 1. Devuelve una función que quita el permiso; mientras nadie lo da, el modo efectivo es el claro.
    - `available()`: si hay algún permiso dado.
  - El modo inicial es el guardado si es válido. Si no, el de `prefers-color-scheme`, que no se guarda.
  - Un `effect()` pone la clase `sm-dark` en `<html>` cuando el modo es oscuro y hay permiso.
  - `localStorage` va siempre dentro de un `try`: si lanza un error, el modo funciona solo en memoria.
- Verify: `theme-service.spec.ts`, con `localStorage` y `matchMedia` simulados:
  - lee `'dark'` y `'light'` guardados, e ignora un valor desconocido;
  - sin valor, sigue a `prefers-color-scheme` y no guarda nada;
  - `toggle()` cambia el modo y lo guarda;
  - sin permiso no hay clase, con permiso sí, y al quitarlo se va;
  - con `localStorage` que lanza un error, el modo cambia igual.
- Files: `src/app/core/theme/theme-service.ts`, `src/app/core/theme/theme-service.spec.ts`
- **Resultado (2026-12-05):**
  - `ThemeService` con `mode()`, `toggle()`, `allow()` y `available()`, y la clave `THEME_KEY` (`matricula.theme`). El modo del sistema se lee con `matchMedia` desde `DOCUMENT`; sin `matchMedia` (jsdom), es el claro. `allow()` cuenta los permisos: dos páginas pueden darlo a la vez, y retirar dos veces el mismo no cuenta.
  - `theme-service.spec.ts` (11 pruebas), escrita primero y en rojo hasta tener el servicio: los dos modos guardados, el valor desconocido, el sistema sin valor guardado (sin guardar nada), lo guardado sobre el sistema, `toggle()`, el límite de la fase 1 (sin permiso, con permiso, al retirarlo y con dos permisos) y `localStorage` bloqueado.
  - **No previsto:** el comentario del `effect` de `SessionService` decía que era el único de la aplicación; ahora dice para qué es, sin "único".
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (114 archivos, 1331 pruebas) y `pnpm build` en verde. **Carga inicial:** 510,74 kB, sin cambio (nada usa el servicio todavía).

### T4. `ThemeToggle` e íconos
- Acceptance:
  - **Íconos:** `public/icons/light-mode.svg` y `dark-mode.svg` reemplazados por los oficiales de Material Symbols (`light_mode` y `dark_mode`, Outlined, 24 px), en el mismo formato que los demás. Si no se pueden obtener, quedan los del prototipo y se anota (decisión 10).
  - **Botón:** `ThemeToggle` usa `ThemeService`. Muestra el sol o la luna según el modo, con el tooltip y el nombre accesible ("Cambiar a modo oscuro" o "Cambiar a modo claro") y `aria-pressed`.
  - **Layout:** muestra el botón con `@defer (on idle)` cuando `ThemeService.available()`. Su marcador es el mismo botón sin el tooltip, para que la barra no se mueva al cargar. Con rol, va antes del menú de la cuenta.
  - **Se quita `ThemePreviewService`.** La vista previa da el permiso con `allow()`; su paleta propia se queda hasta T5.
- Verify:
  - `theme-toggle.spec.ts`: el ícono, el tooltip, el nombre accesible y `aria-pressed` en cada modo, y el clic llama a `toggle()`.
  - En la vista previa, el botón alterna el modo, y al salir de ella desaparece de la barra y la aplicación vuelve al modo claro.
  - En las herramientas de red: `MatTooltip` no entra en la carga inicial.
- Files: `public/icons/light-mode.svg`, `public/icons/dark-mode.svg`, `src/app/core/layout/theme-toggle/theme-toggle.ts` (+ `.spec.ts`), `src/app/core/layout/layout.html`, `src/app/core/layout/layout.ts`, `src/app/core/pages/login-preview/login-preview.ts`
- **Resultado (2026-12-05):**
  - **Íconos:** los SVG oficiales de `light_mode` y `dark_mode` (Outlined, 24 px), bajados del repositorio público de Material Symbols de Google, son idénticos byte a byte a los del prototipo. `public/icons/` no cambia.
  - `ThemeToggle` usa `ThemeService`. El texto del tooltip va en `theme-toggle-label.ts`.
  - **El layout** muestra el botón con `@defer (on idle)`: al final con el visitante, y antes de la cuenta con rol y antes de "Cerrar sesión" con el cambio pendiente (la spec solo fijaba el caso con rol). Se arma una sola vez, en un `ng-template`. El marcador es el mismo botón sin el tooltip, y también cambia el modo.
  - Se quita `ThemePreviewService`. La vista previa da el permiso con `allow()` y aplica su paleta según `ThemeService.mode()`. Al salir de ella el modo queda guardado, pero la clase se va: el resto de la aplicación sigue en modo claro.
  - **No previsto:** con `themeToggleLabel` exportada desde `theme-toggle.ts`, el layout la importaba de forma directa y el archivo entero, con `MatTooltip`, entraba en la carga inicial: 579,48 kB, por encima del presupuesto de 550 kB. Va en su propio archivo (§8.3) y la carga vuelve a 512,05 kB.
  - Pruebas: `theme-toggle.spec.ts` (3: el sol y la luna con su tooltip, su nombre y `aria-pressed`, y el clic) y 5 casos nuevos en `layout.spec.ts`: sin permiso no aparece; su lugar con el visitante, con rol y con el cambio pendiente; se va al retirar el permiso; y el marcador.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (115 archivos, 1339 pruebas) y `pnpm build` en verde. **Carga inicial:** 512,05 kB, +1,31 kB (`ThemeService`, el marcador y `NgTemplateOutlet`).
  - Revisión manual: el usuario revisó en la vista previa el botón, su tooltip, el cambio de modo, el modo recordado al recargar y que el botón desaparece al salir, sin observaciones.

### T5. Catálogo y vista previa
- Acceptance:
  - **Catálogo** (`/componentes`):
    - Da el permiso del modo mientras está abierto (`allow()`).
    - Una sección nueva, "Paleta", que muestra cada variable `--sm-*` con su nombre, y los seis tonos de estado (texto, fondo y borde) en el modo activo.
    - En el índice, un enlace a la vista previa del login (decisión 7).
  - **Vista previa:** se quitan `LIGHT_PALETTE` y `DARK_PALETTE`. Usa las variables globales y el modo de `ThemeService`. Sus degradados y el título leen las variables de la paleta: lo que solo usa la card, en sus propias variables `--sm-*` o como valores locales de la card, con el contraste anotado.
  - **Se corrige lo anotado en T2.**
- Verify:
  - Las pruebas de rutas: `/vista-previa/login` abre la vista previa sin sesión.
  - **Revisión del usuario:** `/componentes`, la sección "Paleta" y la vista previa, en los dos modos, en Chrome, Edge y Brave. Con su aprobación termina la fase 1.
- Files: `src/app/core/pages/component-catalog/` (`catalog-sections.ts`, `component-catalog.html`, `component-catalog.ts`, `examples/palette-example.ts`), `src/app/core/pages/login-preview/login-preview.ts`, `login-preview.scss`, `src/app/app.routes.spec.ts`
- **Resultado (2026-12-05):**
  - **Permiso del modo:** una función `allowThemeModes()` (`core/theme/allow-theme-modes.ts`) da el permiso mientras la página está abierta. La llaman el catálogo, su formulario de ejemplo (`/componentes/formulario`, que es otra ruta y no quedaba cubierto) y la vista previa. T10 la quita.
  - **Catálogo:** la sección 12, "Paleta", al final para no cambiar la numeración de los wireframes, con las variables por grupo y los seis tonos de estado. En el encabezado, el enlace "abrir la vista previa".
  - **Vista previa:** sin `LIGHT_PALETTE` ni `DARK_PALETTE`. Los colores propios de la card pasan a la paleta global como `--sm-access-*`, en los dos modos, para que `AccessCard` los use en T6 (anotado en el punto 12 de la spec). La sombra usa `--sm-shadow`.
  - De T2 no quedó nada por corregir.
  - Pruebas: la de las secciones del catálogo pasa de 11 a 12 (las 11 de los wireframes en su orden y la paleta al final), una nueva del enlace a la vista previa y dos de la ruta `/vista-previa/login` (sin sesión y con sesión).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (115 archivos, 1342 pruebas) y `pnpm build` en verde. **Carga inicial:** 512,36 kB, +0,31 kB (las variables `--sm-access-*`).
  - Revisión del usuario (fin de la fase 1): el catálogo, su formulario y la vista previa en los dos modos, y el modo claro al salir, sin observaciones. Aprobada la fase 1.

### Fase 2: las vistas

### T6. `AccessCard` y `V-02`
- Acceptance:
  - **`AccessCard`** (`features/acceso/access-card/`):
    - entradas `icon` y `gradient`;
    - dos lugares para el contenido, el cuerpo y el pie (`[accessCardFooter]`);
    - el diseño de la vista previa: 420 px, encabezado de 72 px, círculo con aro y pie de la marca.
  - **`V-02`:**
    - Usa `AccessCard` con degradado y el candado.
    - El correo y la contraseña llevan su ícono decorativo al inicio (`mail` y `lock`), como en la vista previa.
    - El botón va a todo el ancho; `SubmitButton` gana una forma de ocupar el ancho, sin `::ng-deep`.
    - El pie lleva "¿No tiene cuenta? Regístrese" y "¿Olvidó su contraseña?".
    - Conserva el aviso de la sesión terminada, `ActionError`, `FormErrors`, la espera del `429`, el correo que llega de `V-05`, la vuelta a la vista pedida y los textos de RFF-01.
- Verify:
  - `access-card.spec.ts`: el encabezado con y sin degradado, el ícono, el cuerpo y el pie.
  - `login.spec.ts`: todos los casos actuales en verde, ajustados a la estructura nueva sin quitar ninguno.
  - Con la API y en los dos modos, comparando con la vista previa:
    - el login de un estudiante;
    - un `401`;
    - la sesión terminada (`?sesion=terminada`);
    - el error de un campo, sin que el otro campo cambie de alto.
- Files: `src/app/features/acceso/access-card/` (`.ts`, `.html`, `.scss`, `.spec.ts`), `src/app/features/acceso/login/` (`.html`, `.scss`, `.ts`, `.spec.ts`), `src/app/shared/ui/submit-button/submit-button.ts`
- **Resultado (2026-12-05):**
  - **`AccessCard`:** entradas `icon`, `heading`, `subtitle` y `gradient` (con `booleanAttribute`, para escribirla como atributo). El título es el `h1` y da nombre a la card (`aria-labelledby`). Sin degradado, el encabezado y el pie van en `--sm-access-brand` liso. Los enlaces del pie toman el blanco cambiando `--sm-accent` dentro del pie, porque los estilos de la card no alcanzan a lo proyectado; el foco global, que usa el acento, también queda blanco (11,40:1). En celular el pie apila los enlaces.
  - **`SubmitButton`:** la entrada `fullWidth` (`booleanAttribute`) pone una clase en el anfitrión; sin `::ng-deep`.
  - **`V-02`:** la card con degradado y el candado, los íconos `mail` y `lock` al inicio de los campos y el pie con los dos enlaces. Se conservan el aviso, `ActionError`, `FormErrors`, la espera del `429`, el correo de `V-05` y la vuelta. El texto del registro pasa de "Regístrese como estudiante" (wireframe) a "¿No tiene cuenta? Regístrese", como en la vista previa y en este criterio.
  - El parámetro del aviso es `?aviso=sesion-terminada` (no `?sesion=terminada`, como decía el criterio).
  - Pruebas: `access-card.spec.ts` (5), 2 de `fullWidth` en `submit-button.spec.ts` y 1 en `login.spec.ts` (la card, los íconos y los enlaces del pie). Los casos existentes de `login.spec.ts` pasan sin cambios.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (116 archivos, 1350 pruebas) y `pnpm build` en verde. **Carga inicial:** 512,36 kB, sin cambio (`V-02` se carga en diferido).
  - Revisión manual con la API: el usuario revisó el login en los dos modos, sin observaciones.

### T7. `V-03` y `V-04`
- Acceptance:
  - **`V-03`:** usa `AccessCard`, plana. El encabezado lleva un ícono acorde, y el pie, la nota de que solo puede cerrar sesión desde el encabezado. Su banner, sus dos campos, sus errores y su comportamiento no cambian.
  - **`V-04`:** usa `AccessCard`, plana, con un ícono acorde y el enlace "Volver a iniciar sesión" en el pie. El resultado del envío (el aviso y la lista) va en el cuerpo de la card.
  - Si hace falta un ícono nuevo, se copia de Material Symbols y se registra en `icons.ts`.
- Verify:
  - Las pruebas de las dos vistas siguen en verde, ajustadas sin quitar casos.
  - Con la API y en los dos modos:
    - `V-03` con un usuario con temporal;
    - `V-04` con un envío correcto y con el `429`.
- Files: `src/app/features/acceso/required-password-change/` (`.html`, `.scss`, `.spec.ts`), `src/app/features/acceso/forgot-password/` (`.html`, `.scss`, `.spec.ts`), `src/app/core/config/icons.ts`
- **Resultado (2026-12-05):**
  - **Íconos nuevos:** `key` (V-03) y `lock_reset` (V-04, como `lock-reset`), los SVG oficiales de Material Symbols (Outlined, 24 px), copiados a `public/icons/` y registrados en `icons.ts`.
  - **`V-03`:** la card plana con la llave. El banner de la política, los dos campos, los errores y el comportamiento no cambian; el botón va a todo el ancho, como en `V-02`. La nota de cerrar sesión va en el pie.
  - **`V-04`:** la card plana con `lock-reset`. El subtítulo solo antes del envío; el resultado (aviso y lista) va en el cuerpo, y "← Volver a iniciar sesión", en el pie. El botón, a todo el ancho.
  - Se quitan los estilos de `.page` y de la caja de las dos vistas: la card los reemplaza.
  - Pruebas: 1 en `required-password-change.spec.ts` (la card, la llave, el formulario en el cuerpo y la nota en el pie) y 2 en `forgot-password.spec.ts` (la card con su ícono, subtítulo y enlace en el pie; el resultado en el cuerpo sin el subtítulo). Los casos existentes pasan sin cambios.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (116 archivos, 1353 pruebas) y `pnpm build` en verde. **Carga inicial:** 512,37 kB (+0,01 kB, los dos nombres en `icons.ts`).
  - **Ajustes de la revisión del usuario:**
    - La card de `V-03` es más ancha: 560 px, con la variable `--sm-access-card-width` de `AccessCard` (420 px por omisión). Primero se probó con 480 px, pero la vista seguía con desplazamiento vertical; con 560 px seguía. Se compacta también, con variables nuevas de `AccessCard` que solo usa `V-03`: `--sm-access-card-padding-block` (0), `--sm-access-card-header-height` (48 px) y `--sm-access-card-header-gap` (16 px), unos 80 px menos de alto.
    - Los campos de `V-03` (los dos con `lock`) y de `V-04` (`mail`) llevan el ícono al inicio, como `V-02`: la decisión 6 se amplía a las tres vistas de la card.
    - El ícono pasa a un componente, `FieldIcon` (`features/acceso/access-card/field-icon.ts`), que usan las tres vistas; el `scss` de `V-02` pierde sus estilos.
    - Pruebas: `field-icon.spec.ts` (1), y las de la card de `V-03` y `V-04` comprueban sus íconos.
    - Checks en verde: 117 archivos, 1354 pruebas. **Carga inicial:** 512,37 kB, sin cambio.
  - Revisión manual con la API: el usuario revisó `V-03` (sin desplazamiento después de los ajustes) y `V-04`, sin más observaciones.

### T8. Revisión: acceso, cuenta, oferta y sistema
- Acceptance: en los dos modos, sin texto ilegible, bloques que no cambian de modo ni colores fuera de la paleta:
  - **Vistas:** `V-05`, `V-06`, `V-07` y `V-08`; `V-01`, como visitante y como estudiante; `V-09` y `V-10`.
  - **El layout:** la barra, el menú lateral, el menú de la cuenta y el pie.

  Lo que no se vea bien se corrige con las variables o con los `*-overrides` de Material, nunca con selectores internos. Un color nuevo se pregunta antes (supuesto 3).
- Verify: la revisión con la API, anotada en esta tarea con lo que se corrigió. En cada formulario se provoca el error de un campo.
- Files: `src/styles/_palette.scss`, `src/styles/_theme.scss`, `src/app/core/layout/layout.scss`, `src/app/features/oferta/oferta-list/oferta-list.scss`, `src/app/shared/ui/weekly-schedule/weekly-schedule.scss`, `src/app/core/pages/login-preview/login-preview.scss`, `src/app/core/pages/component-catalog/examples/palette-example.ts`
- **Resultado (2026-12-05):**
  - **Revisión estática:** no hay colores fijos en `acceso`, `cuenta`, `oferta`, `core` ni `shared`, salvo una sombra de la vista previa, que pasa a `--sm-shadow`. Los tokens de Material que no se sobrescriben siguen el modo con `light-dark()`. El botón de peligro de `ConfirmDialog` queda legible en oscuro (el texto de error claro con la superficie oscura).
  - **Corregido: la marca como texto o borde.** `--sm-brand` se usaba como color de texto o de borde sobre fondos claros: el texto de la opción activa del menú lateral, su barra, `on-secondary-container` del tema, el borde de la franja de `V-01` y el de los bloques de `WeeklySchedule`. En modo oscuro la marca es casi negra: 1,23:1 en el menú activo y 1,13:1 en los bordes. Se agrega `--sm-brand-text`, sin colores nuevos: en claro es la marca (`#452c6f`, sin cambio visible) y en oscuro el morado claro de la paleta (`#c7b5e4`): 6,50:1 sobre la opción activa y 9,06:1 sobre la superficie. Va también en la sección "Paleta" del catálogo.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (117 archivos, 1354 pruebas) y `pnpm build` en verde. **Carga inicial:** 512,44 kB (+0,07 kB).
  - Revisión visual con la API: el usuario revisó las vistas y el layout en los dos modos, sin observaciones.

### T9. Revisión: catálogos, personas y grupos
- Acceptance: lo mismo que T8, para:
  - **Catálogos:** `V-20` a `V-27`, con la ocupación del aula.
  - **Personas:** `V-11` a `V-19`.
  - **Grupos:** `V-28` a `V-30`.
  - **Lo que se abre desde ellas:** ventanas de confirmación, menús de acciones, avisos temporales, el selector de fecha y hora, `SearchSelect` y `WeeklySchedule`, en pantalla ancha (FullCalendar) y angosta.
- Verify: la revisión con la API y los datos de prueba, anotada en esta tarea. La grilla con datos reales en Chrome, Edge y Brave.
- Files: ninguno, salvo que la revisión del usuario encuentre algo.
- **Resultado (2026-12-05):**
  - **Revisión estática:** `catalogos`, `personas` y `grupos` no tienen colores fijos y usan solo variables de la paleta, todas con versión oscura (T2).
  - **`WeeklySchedule`:** los eventos y la grilla de FullCalendar tienen su versión oscura (T2). `--fc-classic-button*` sigue en `--sm-brand`, que en oscuro se perdería sobre la superficie, pero `headerToolbar: false` no muestra esos botones.
  - **Lo que se abre desde ellas** (`ConfirmDialog`, menús, avisos, selector de fecha y hora, `SearchSelect`): tokens de Material sobrescritos hacia la paleta o generados con `light-dark()`. `on-secondary-container` ya usa `--sm-brand-text` (T8).
  - Sin cambios de código; las pruebas y el build siguen como en T8.
  - Revisión visual con la API: el usuario revisó las tres áreas, lo que se abre desde ellas y el horario en los dos modos, sin observaciones.

### T10. Modo en toda la aplicación
- Acceptance:
  - **`ThemeService` sin el límite de la fase 1:** se quitan `allow()` y `available()`, y la clase sigue al modo en todas las vistas. El catálogo y la vista previa dejan de dar el permiso.
  - **El botón** se ve en la barra de los tres layouts: visitante, con rol y cambio pendiente.
  - **`src/index.html`:** un script en línea en el `<head>`, de unas cinco líneas, que lee `matricula.theme` (o `prefers-color-scheme`) dentro de un `try` y pone `sm-dark` en `<html>` antes del primer pintado. Lleva un comentario que lo explica y cita la spec.
- Verify:
  - `theme-service.spec.ts` sin los casos del límite, y con la clase según el modo desde el arranque.
  - `layout.spec.ts`: el botón en los tres layouts.
  - Manual:
    - recargar en modo oscuro, sin destello;
    - una pestaña nueva conserva el modo;
    - cerrar sesión e iniciar otra conserva el modo;
    - borrar `matricula.theme` con el sistema operativo en modo oscuro: la aplicación abre oscura.
- Files: `src/app/core/theme/theme-service.ts` (+ `.spec.ts`), `src/app/core/layout/layout.html`, `layout.ts`, `layout.spec.ts`, `src/index.html`, las dos páginas que daban el permiso
- **Resultado (2026-12-05):**
  - **`ThemeService`:** sin `allow()` ni `available()`; la clase `sm-dark` sigue al modo desde el arranque. Se borra `allowThemeModes()`; el catálogo, su formulario de ejemplo y la vista previa dejan de llamarla (eran tres páginas, no dos).
  - **El layout** muestra el botón siempre, en los tres layouts.
  - **`src/index.html`:** el script en línea en el `<head>`, con su comentario. Si el modo guardado es `light`, no mira el sistema; si `localStorage` falla, no hace nada. `ThemeService` quita la clase si el modo resulta claro.
  - **Pruebas:**
    - `theme-service.spec.ts`: sin los 3 casos del límite y con 5 de la clase: según el modo guardado (2 casos), según el sistema, con `toggle()` y quitándola si el script la puso de más.
    - `layout.spec.ts`: el botón en los tres layouts sin permiso, y el marcador que también cambia el modo. `create()` gana la opción `defer` para dejar los bloques diferidos en su marcador.
    - La prueba de RFF-02 ("solo Cerrar sesión") ahora espera también el botón del modo.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (117 archivos, 1355 pruebas) y `pnpm build` en verde. **Carga inicial:** 512,18 kB (−0,26 kB, sin el límite). El script está en el `index.html` del build.
  - Revisión manual: el usuario comprobó la recarga sin destello, la pestaña nueva, el cambio de sesión y el modo del sistema sin valor guardado, sin observaciones.

### T11. Documentos
- Acceptance:
  - **`docs/requerimientos.md`:**
    - §1.3: sin "Modo oscuro".
    - RUI-24 "Modo claro y oscuro".
    - §6: el contraste en los dos modos.
    - La línea de estado.
  - **`docs/arquitectura.md`:**
    - §2.2 y §2.7: `core/theme/`, `localStorage` solo en `ThemeService` y la excepción del script de `index.html`.
    - §6.1: `color-scheme`.
    - §6.3: los grises de FullCalendar en los dos modos.
    - §6.6: la paleta y las tablas de contraste de los dos modos, los enlaces y los íconos nuevos; sin la línea "Solo hay tema claro".
    - §8.3: la carga inicial.
    - §9: `ThemeService` y `ThemeToggle`.
    - La línea de estado.
  - **`AGENTS.md`:** `core/` incluye el modo, con el único acceso a `localStorage`.
  - **`specs/mapa-modulos.md`:** el historial, la decisión 8 (la apariencia y el modo oscuro) y el modo oscuro en la verificación heredada de Firefox y Safari.
- Verify: una lectura de las secciones cambiadas contra la spec. Los wireframes, sin cambios (`git diff --stat docs/wireframes` vacío).
- Files: `docs/requerimientos.md`, `docs/arquitectura.md`, `AGENTS.md`, `specs/mapa-modulos.md`

### T12. Cierre
- Acceptance:
  - **Comandos:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` en verde. La carga inicial, de 550 kB o menos.
  - **`pnpm audit`:** sin críticos nuevos. El de `cross-spawn` sigue con `matricula`.
  - **Lighthouse** sobre `dist/` servido con compresión, en los dos modos, en `V-02` y en un listado: sin avisos de contraste.
  - **Criterios de éxito:** la revisión de los 8, anotada aquí.
  - **Estado:** la spec y el mapa con la corrección completada. El pull request a `main` lo abre el usuario.
- Verify: los resultados anotados en esta tarea.
- Files: `tasks/apariencia/todo.md`, `specs/SPEC-apariencia.md`, `specs/mapa-modulos.md`
