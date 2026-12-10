# Plan: apariencia

Corrección `apariencia`, previa a `matricula` (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-14-apariencia.md`](../../specs/SPEC-14-apariencia.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-05)

## Enfoque

Dos fases, como fija la decisión 9 de la spec, con una revisión del usuario entre ellas:

- **Fase 1 (T1 a T5): la base y el catálogo.**
  - Primero las variables, que son la base de todo.
  - Después la lógica del modo, con las pruebas primero.
  - Al final lo visible en el catálogo.

  Al cerrar T5, el usuario revisa `/componentes` en los dos modos antes de tocar las vistas.
- **Fase 2 (T6 a T12): las vistas.**
  - Primero las vistas de acceso, que cambian de diseño.
  - Después la revisión de las demás áreas en los dos modos.
  - Luego se habilita el modo para toda la aplicación.
  - Al final, los documentos y el cierre.

**El modo oscuro está limitado durante la fase 1** (decisión 16). `ThemeService` aplica la clase `sm-dark` solo mientras una página lo permite: el catálogo y la vista previa marcan esa autorización al abrirse y la quitan al cerrarse, como hacía `ThemePreviewService` en el prototipo. En el resto de la aplicación la clase no se aplica, aunque haya un modo guardado o el sistema operativo esté en modo oscuro. T10 quita ese límite y agrega el script de `index.html`, que ya no hace falta limitar porque para entonces todas las vistas están revisadas.

La paleta clara nueva sí alcanza a toda la aplicación desde T1, porque son las mismas variables (pregunta abierta 4 de la spec).

Cada tarea termina con:
- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- su verificación;
- un commit en la rama `apariencia` (decisión 5 del mapa).

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Paleta clara y tema:** los valores nuevos de `_palette.scss`, la paleta generada desde `#6841A6`, `theme-type: color-scheme` y los enlaces globales. Se mide la carga inicial de partida | — | Toda la aplicación pasa al morado claro |
| 2 | **Paleta oscura:** `html.sm-dark` con todas las variables, los seis tonos de estado, los grises de FullCalendar y las sombras | 1 | Se revisa poniendo la clase a mano desde las herramientas del navegador |
| 3 | **`ThemeService`:** el modo, `localStorage`, `prefers-color-scheme` y la clase en `<html>`, con el límite de la fase 1 | 2 | Con las pruebas primero |
| 4 | **`ThemeToggle` y los íconos:** los SVG oficiales, el botón diferido en la barra con su marcador, y se quita `ThemePreviewService` | 3 | Visible solo donde `ThemeService` lo permite |
| 5 | **Catálogo y vista previa:** la sección "Paleta", el enlace a la vista previa, y la vista previa con la paleta y el modo globales. **Revisión del usuario** | 4 | Cierra la fase 1 |
| 6 | **`AccessCard` y `V-02`:** la card con degradado, el ícono, los campos con su ícono y el pie con los enlaces | 5 | El diseño de la vista previa |
| 7 | **`V-03` y `V-04`:** la misma card, plana | 6 | |
| 8 | **Revisión de acceso, cuenta, oferta y las páginas del sistema** en los dos modos, con sus correcciones | 5 | `V-05` y `V-07` sin cambios de diseño |
| 9 | **Revisión de catálogos, personas y grupos** en los dos modos: listados, detalles, formularios, ventanas, menús, avisos y `WeeklySchedule` | 5 | La más amplia; FullCalendar incluido |
| 10 | **Modo en toda la aplicación:** sin el límite, el botón en los tres layouts, el script de `index.html` y la elección por el sistema operativo | 7, 8, 9 | Ya con todas las vistas revisadas |
| 11 | **Documentos:** requerimientos (§1.3, RUI-24, §6), arquitectura (§2.2, §2.7, §6.1, §6.3, §6.6, §8.3, §9), `AGENTS.md` y el mapa | 10 | Al final, con los valores ya probados |
| 12 | **Cierre:** comandos, `pnpm audit`, Lighthouse en los dos modos y los criterios de éxito | 1 a 11 | Deja el PR listo |

Nada va en paralelo: lo construye una sola persona. T8 y T9 no dependen entre sí ni de T6 y T7, pero se mantiene el orden.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| Con un modo guardado o el sistema operativo en modo oscuro, la fase 1 pondría oscuras vistas que todavía no se revisaron | El límite de `ThemeService` (enfoque): la clase solo se aplica mientras el catálogo o la vista previa lo permiten. Hay una prueba para eso. El script de `index.html`, que aplicaría la clase antes de Angular, entra recién en T10 |
| `theme-type: color-scheme` cambia los tokens de Material que hoy no sobrescribimos, y algún control se ve distinto también en modo claro | T1 revisa el catálogo completo en modo claro antes y después del cambio. Los tokens que importan ya apuntan a `--sm-*` (§6.6) |
| Bloques que se quedan blancos en modo oscuro porque usan un token de Material sin sobrescribir (tooltip, avisos, relleno automático, ventanas) | Las revisiones de T5, T8 y T9 cubren cada pieza. Si hace falta, se agrega su token a `mat.theme-overrides` o a un `*-overrides`, nunca con selectores internos |
| FullCalendar tiene grises fijos y carga su hoja aparte | Sus variables `--fc-classic-*` ya están en `_palette.scss`. T2 les da su versión oscura y T9 revisa la grilla con datos reales |
| Las pruebas actuales de `Login`, `RequiredPasswordChange` y `ForgotPassword` buscan elementos de la estructura de hoy | Se ajustan las búsquedas sin quitar ningún caso. Si alguno parece sobrar, se pregunta antes (`AGENTS.md`) |
| El modo oscuro y los tokens con `light-dark()` suben la carga inicial | Se mide en cada tarea. La meta es 550 kB y hoy está en 508,55 kB. `ThemeToggle` va diferido |
| Los SVG oficiales no se pueden descargar desde aquí | Se buscan en el repositorio de Material Symbols de Google. Si no se pueden obtener, quedan los del prototipo (decisión 10) y se anota |
| El script de `index.html` y `ThemeService` leen el modo de forma distinta y dejan el modo desincronizado | `ThemeService` lee la misma clave con las mismas reglas: valor válido, si no `prefers-color-scheme`. Hay pruebas de los dos caminos y una revisión manual al recargar |
| `localStorage` bloqueado (por ejemplo, en algunos modos privados) lanza un error | `ThemeService` lo envuelve en `try`, y el modo funciona solo en memoria. El script hace lo mismo. Hay una prueba |

## Puntos de verificación

- **Después de T2:** con la clase puesta a mano, el catálogo se ve oscuro sin bloques blancos ni texto ilegible.
- **Después de T5 (fin de la fase 1):** el usuario revisa `/componentes` y la vista previa en los dos modos. La fase 2 empieza con su aprobación.
- **Después de T7:** `V-02` coincide con la vista previa, y `V-03` y `V-04` usan la card. Las tres funcionan con la API.
- **Después de T10:** el modo se recuerda en toda la aplicación, sin destello al recargar, y sigue al sistema operativo cuando no hay elección.
- **Después de T12:** se cumplen los 8 criterios de éxito.

## Fuera de este plan

- Lo que la spec deja fuera de su alcance: el modo "automático" como tercera opción, los degradados y los íconos de campo fuera de `V-02`, los rediseños de `V-05` y `V-07`, los wireframes y las vistas de `matricula` y `sistema`.
- Firefox y Safari, en los dos modos: verificación heredada de `sistema` (supuesto 2).
- `cross-spawn`: verificación heredada de `matricula` (supuesto 4).
