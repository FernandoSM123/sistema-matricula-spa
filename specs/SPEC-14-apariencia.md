# Spec: apariencia

Corrección transversal antes de `matricula`, como [`nombres`](SPEC-06-nombres.md) y [`sesiones`](SPEC-07-sesiones.md). No es un módulo del [mapa](mapa-modulos.md): cambia la paleta de `fundacion`, el tema y el layout de `nucleo`, y dos vistas de `acceso`, y agrega el modo oscuro a toda la aplicación. Parte del prototipo `/vista-previa/login` (commit `feat: prototipo de la apariencia nueva`), que el usuario revisó con capturas entre el 2026-12-04 y el 2026-12-05.

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Aprobada** | [Aprobado](../tasks/14-apariencia/plan.md) | [Aprobadas](../tasks/14-apariencia/todo.md) | 12/12 tareas completadas. Corrección completada |

**Historial:**
- 2026-12-05: v1 en revisión, en la rama `apariencia` (antes `estilo`, donde quedó el commit del prototipo). Las decisiones 1 a 10 son las respuestas del usuario del 2026-12-05. Quedan cinco preguntas abiertas, cada una con una recomendación.
- 2026-12-05: v1 aprobada. El usuario resuelve las cinco preguntas con las recomendaciones (decisiones 13 a 17): la card va en `V-02`, `V-03` y `V-04`, y `V-07` no cambia; sin elección guardada se sigue al sistema operativo; un script en línea evita el destello; el botón se ve solo en el catálogo y la vista previa durante la fase 1; la versión no cambia. Plan y tareas en revisión.
- 2026-12-05: plan y tareas aprobados (12 tareas). T1 completada: la paleta clara morada en toda la aplicación, el tema de Material regenerado desde `#6841A6` con `theme-type: color-scheme` y los enlaces en el acento (509,64 kB).
- 2026-12-05: T2 completada: la paleta oscura en `html.sm-dark`, con los estados, las sombras y FullCalendar; sus bloques van en `#6841A6` (punto 4). 510,74 kB.
- 2026-12-05: T3 completada: `ThemeService`, con el modo guardado o el del sistema, `localStorage` dentro de un `try` y el límite de la fase 1 (`allow()`).
- 2026-12-05: T4 completada: `ThemeToggle` con `ThemeService` en la barra, diferido y con un marcador; sin `ThemePreviewService`. Los íconos oficiales de Material Symbols resultaron idénticos a los del prototipo. 512,05 kB.
- 2026-12-05: T5 completada y fase 1 aprobada por el usuario: la sección "Paleta" del catálogo, el enlace a la vista previa y la vista previa con la paleta global (`--sm-access-*`, punto 12). 512,36 kB.
- 2026-12-05: T6 completada: `AccessCard` y `V-02` en la card con degradado, íconos en los campos y los enlaces en el pie. 512,36 kB.
- 2026-12-05: T7 completada: `V-03` y `V-04` en la card plana, con los íconos `key` y `lock-reset`. A pedido del usuario, sus campos también llevan ícono (`FieldIcon`, decisión 6 ampliada) y `V-03` es más ancha y compacta. 512,37 kB.
- 2026-12-05: T8 completada: revisión de acceso, cuenta, oferta, sistema y el layout. Se agrega `--sm-brand-text` para la marca como texto o borde, que en oscuro era ilegible. 512,44 kB.
- 2026-12-05: T9 completada: revisión de catálogos, personas y grupos en los dos modos, sin cambios de código.
- 2026-12-05: T10 completada: el modo en toda la aplicación, sin el límite de la fase 1, con el botón en los tres layouts y el script de `index.html`. 512,18 kB.
- 2026-12-07: T11 completada: los documentos (`docs/requerimientos.md` con RUI-24, `docs/arquitectura.md`, `AGENTS.md` y el mapa). Con los ajustes que el usuario pidió al revisar: el fondo de los menús en oscuro (`--sm-menu-bg`), el degradado también en `V-03` y `V-04`, el menú de la cuenta nuevo (avatar y flecha en la barra; nombre, rol y el modo como interruptor en el menú), el birrete junto al nombre del sistema en pantalla ancha, el contacto de `V-05` a media fila y "Limpiar filtros" de contorno. 512,29 kB.
- 2026-12-07: T12 completada y corrección completada (12/12 tareas), en la rama `apariencia`; el pull request a `main` lo abre el usuario. Comandos en verde (1362 pruebas), carga inicial de 512,29 kB, `pnpm audit` sin críticos nuevos y Lighthouse sin avisos de contraste en los dos modos.

## Objetivo

Hoy la barra es azul marino (`#1E3A5F`) y el acento, teal (`#0F766E`). Son tonos vecinos que no combinan: el usuario lo notó en `V-02`, junto con un login que se veía vacío y enlaces en el azul y el morado del navegador. Además, la aplicación solo tiene modo claro.

Con esta corrección:
- **La paleta pasa a un solo tono morado.** Usa colores de la escala que eligió el usuario (`#6841a6` al 45 %), y en el modo claro respeta el 60-30-10 de §6.6.
- **Hay un modo oscuro para toda la aplicación y todos los roles,** con un botón sol/luna en la barra. La elección se recuerda entre visitas.
- **El login (`V-02`) toma el diseño del prototipo.** El cambio obligatorio (`V-03`) y el olvido de contraseña (`V-04`) usan la misma card, también con degradado (decisión del usuario, 2026-12-05, al revisar T11).
- **Los enlaces usan el color del acento.**

**Usuarios:** todos, también el visitante.

### Alcance

**Fase 1: paleta, modo oscuro y catálogo.** El usuario revisa el resultado en `/componentes` antes de tocar las vistas (decisión 9).

1. **Paleta del modo claro** (`src/styles/_palette.scss`), con los valores del prototipo:

   | Variable | Hoy | Nuevo | Contraste |
   |---|---|---|---|
   | `--sm-background` | `#F5F7FA` | `#F1EDF8` (95 %) | Texto 13,84 · secundario 6,55 · borde de control 3,23 · error 5,70 |
   | `--sm-surface` | `#FFFFFF` | sin cambio | — |
   | `--sm-brand` | `#1E3A5F` | `#452C6F` (30 %) | Blanco 11,40 |
   | `--sm-secondary-soft` | `#E3EAF3` | `#E3DAF1` (90 %) | Texto 11,83 · secundario 5,60 |
   | `--sm-secondary-active` | `#C9D7E8` | `#D5C8EA` (85 %) | Marca 7,21 |
   | `--sm-accent` | `#0F766E` | `#6841A6` (45 %) | Blanco 7,25 · sobre el fondo 6,29 |
   | `--sm-accent-hover` | `#115E59` | `#5D3A93` (40 %) | Blanco 8,43 |
   | `--sm-focus-on-brand` | `#7DD3C8` | `#C7B5E4` (80 %) | Sobre la marca 6,05 |

   Los textos, los bordes de los controles y los colores de estado del modo claro no cambian.

2. **Paleta del modo oscuro** (decisión 3). Las mismas variables, redefinidas bajo `html.sm-dark`:

   | Variable | Oscuro | Contraste |
   |---|---|---|
   | `--sm-background` | `#121016` | Texto 15,66 |
   | `--sm-surface` | `#1E1A26` | Texto 14,14 |
   | `--sm-text` / `--sm-text-secondary` | `#ECE8F3` / `#B5AEC2` | 14,14 / 7,96 sobre la superficie |
   | `--sm-control-border` | `#8A8396` | 4,69 |
   | `--sm-text-disabled` | `#6F6A7A` | 3,26 |
   | `--sm-brand` | `#2E1D4A` (20 %) | Blanco 15,10 |
   | `--sm-secondary-soft` / `--sm-secondary-active` | `#26212F` / `#3A3149` | Texto 12,98 / 10,15 |
   | `--sm-accent` / `--sm-text-on-accent` | `#B9A3DD` (75 %) / `#170F25` | Sobre la superficie 7,59 · texto del botón 8,26 |
   | `--sm-accent-hover` | `#C7B5E4` (80 %) | Con su texto 9,86 |
   | `--sm-focus-on-brand` | `#C7B5E4` | Sobre la marca 8,02 |

   Los colores de estado en modo oscuro (texto / fondo / borde):

   | Tono | Texto | Fondo | Borde | Texto sobre su fondo · sobre la superficie · borde sobre la superficie |
   |---|---|---|---|---|
   | Éxito | `#86EFAC` | `#132E1F` | `#22C55E` | 10,40 · 12,15 · 7,49 |
   | Error | `#FDA29B` | `#3B1714` | `#F97066` | 8,20 · 8,79 · 6,12 |
   | Aviso | `#FCD34D` | `#3A2B0B` | `#F59E0B` | 9,52 · 11,83 · 7,94 |
   | Información | `#93C5FD` | `#13254A` | `#60A5FA` | 8,37 · 9,46 · 6,71 |
   | Neutro | `#D4D0DC` | `#2A2633` | `#8A8396` | 9,73 · 11,26 · 4,69 |
   | Apagado | `#B5AEC2` | `#2A2633` | `#8A8396` (discontinuo) | 6,88 · 7,96 · 4,69 |

   En el modo oscuro el botón principal es lila claro con texto oscuro, porque un morado medio con texto blanco se pierde sobre gris oscuro. El 60-30-10 no cambia: el neutro es el gris violáceo, el 30 % el morado oscuro y el 10 % el lila.

3. **Tema de Material** (`src/styles/_theme.scss`):
   - La paleta generada se rehace desde el acento nuevo (`ng generate @angular/material:theme-color` con `#6841A6`).
   - `theme-type: color-scheme`, para que los tokens que la paleta no cubre (tooltip, estados al pasar el puntero, relleno automático) tomen su versión oscura con `light-dark()`.
   - `html` lleva `color-scheme: light`, y `html.sm-dark`, `color-scheme: dark`.
   - Las sombras de la card y de las ventanas se oscurecen en modo oscuro.

4. **FullCalendar:** sus grises fijos de `_palette.scss` (`--fc-classic-faint`, `-muted`, `-strong` y `-border`) tienen su versión oscura: blanco translúcido y el borde `#3A3446`. En modo oscuro, los bloques del horario van en `#6841A6` (45 %), con texto blanco (7,25), y no en la marca: contra la superficie, la marca oscura da 1,50 y `#6841A6`, 2,35 (T2).

5. **`ThemeService`** (`core/theme/theme-service.ts`), una sola instancia:
   - Expone `mode()` (`'light' | 'dark'`) y `toggle()`.
   - Pone o quita la clase `sm-dark` en `<html>`.
   - Guarda la elección en `localStorage`, con la clave `matricula.theme` (decisión 2). Es el único que usa `localStorage`, como `SessionService` con `sessionStorage`.
   - Si no hay una elección guardada, sigue al sistema operativo (`prefers-color-scheme`, decisión 14). Esa elección no se guarda: solo se guarda la que hace el usuario con el botón.
   - Un valor guardado desconocido se ignora. Si el navegador bloquea `localStorage`, el modo funciona igual pero no se recuerda.

6. **Script en línea en `index.html`** (decisión 15): unas cinco líneas, antes de cargar la aplicación, que leen `matricula.theme` (y, si no hay, `prefers-color-scheme`) y ponen la clase `sm-dark` en `<html>`. Así, al cargar en modo oscuro no se ve un destello del modo claro. Es la única excepción a "solo `ThemeService` usa `localStorage`": solo lee, no escribe, y no es un script externo.

7. **`ThemeToggle`** (`core/layout/theme-toggle/`), en la barra del visitante y del cambio pendiente. Con rol, el modo pasa al menú de la cuenta como interruptor (decisión del usuario, 2026-12-07; ver el punto 16).
   - **Ícono:** el sol en modo claro y la luna en modo oscuro. Muestra el modo activo.
   - **Tooltip y nombre accesible:** el mismo texto, "Cambiar a modo oscuro" o "Cambiar a modo claro".
   - **`aria-pressed`** indica si el modo oscuro está activo.
   - **Carga en diferido:** `MatTooltip` arrastra el overlay del CDK. Mientras carga, se ve el mismo botón sin el tooltip, así que la barra no se mueve.
   - **Se quita `ThemePreviewService`**, del prototipo.

8. **Íconos `light-mode` y `dark-mode`** (decisión 10): se reemplazan por los SVG oficiales de Material Symbols (`light_mode` y `dark_mode`, 24 px, estilo Outlined, como los demás). Solo si no se pudieran obtener, quedan los del prototipo.

9. **Enlaces globales:** `a` usa `--sm-accent`, y `--sm-accent-hover` al pasar el puntero, también los visitados. Lo pide §6.6, pero no se había aplicado.

10. **Catálogo de componentes** (`/componentes`):
   - Una sección nueva, "Paleta", con una muestra de cada variable y de cada tono de estado en el modo activo. Sirve para revisar los dos modos.
   - En el índice del catálogo, un enlace a la vista previa del login (decisión 7).
   - **Durante la fase 1, el botón del modo se ve solo en `/componentes` y en la vista previa** (decisión 16). Así el usuario aprueba el modo oscuro en el catálogo antes de que lo vean las vistas sin revisar. En la fase 2 se muestra en todas, después de revisar las áreas (punto 16).

11. **Vista previa del login** (`/vista-previa/login`, decisión 7): queda como referencia. Ya no aplica su propia paleta al documento: usa la global y el modo de `ThemeService`.

**Fase 2: vistas.**

12. **`V-02` Inicio de sesión**, con el diseño del prototipo:
    - Una card de 420 px, centrada, sobre el fondo de siempre.
    - **Encabezado:** degradado del 65 % al 35 % de la escala (decisión 5), de 72 px. En modo oscuro va del 45 % al 30 %.
    - **Ícono:** un círculo de la marca con el candado blanco y un aro de la superficie, sobre el borde entre el encabezado y el cuerpo.
    - **Cuerpo:** el título en la marca (en modo oscuro, `#C7B5E4`) y el subtítulo. Debajo, el correo y la contraseña, cada uno con su ícono decorativo al inicio (`mail` y `lock`, decisión 6), y el botón a todo el ancho.
    - **Pie:** degradado del 51 % al 30 %, con "¿No tiene cuenta? Regístrese" y "¿Olvidó su contraseña?" en blanco. En modo oscuro va del 30 % al 15 %.
    - **Lo que se conserva:**
      - El aviso de la sesión terminada.
      - `ActionError` y `FormErrors`.
      - La espera del `429`.
      - El correo que llega desde `V-05`.
      - La vuelta a la vista pedida.
      - Los textos de RFF-01.

    - **Los colores de la card** van en la paleta global, en los dos modos (T5): `--sm-access-title`, `--sm-access-brand` (35 % en modo claro, 30 % en oscuro), `--sm-access-header-from` y los dos extremos del pie, `--sm-access-footer-from` y `--sm-access-footer-to`. Son los valores del prototipo, con su contraste en `_palette.scss`.
13. **`V-03` Cambio obligatorio y `V-04` Olvido de contraseña** (decisión 13): la misma card, con el encabezado y el pie en degradado, como `V-02` (decisión 5, ampliada el 2026-12-05). Sus campos llevan el ícono al inicio, como `V-02` (decisión 6, ampliada el 2026-12-05). La de `V-03` es más ancha, de 560 px, y más compacta (sin el espacio de arriba y abajo, con el encabezado de 48 px y 16 px bajo el título), para que la vista entre sin desplazarse (`--sm-access-card-width`). Su contenido, sus avisos y su comportamiento no cambian.
    - **Encabezado:** un ícono acorde a cada vista.
    - **Pie de `V-03`:** la nota de que solo puede cerrar sesión desde el encabezado.
    - **Pie de `V-04`:** el enlace de vuelta al inicio de sesión.

14. **Una sola card para las tres:** un componente `AccessCard` en `features/acceso/`. Recibe el ícono y si el encabezado lleva degradado, y deja dos lugares para el contenido: el cuerpo y el pie.

15. **`V-05` Registro, `V-07` Cambiar contraseña** y todas las demás vistas: el mismo diseño de hoy, con la paleta nueva y el modo oscuro (decisiones 4 y 13).

16. **Revisión de todas las áreas en los dos modos:** acceso, cuenta, oferta, catálogos, personas, grupos y las páginas del sistema. Hay que corregir el texto ilegible, los bloques que quedan blancos en modo oscuro y los colores fijos fuera de la paleta. Al terminar, el botón del modo se muestra en todas las vistas.
    - **Menú de la cuenta** (decisión del usuario, 2026-12-07, al revisar T11): en la barra, un botón de contorno con el avatar (`account_circle`) y una flecha (`expand_more`) que gira con el menú abierto. El menú empieza con el nombre en negrita y el rol más chico; tras un divisor, Mi perfil (`person`), Cambiar contraseña (`key`), el interruptor "Modo oscuro" (con el sol o la luna, que reemplaza al botón de la barra con rol) y Cerrar sesión (`logout`). El marcador del layout tiene la misma forma.
    - **Hallazgo de T8:** la marca no sirve como texto o borde en modo oscuro (1,23:1). Se usa `--sm-brand-text`: la marca en claro y `#c7b5e4` en oscuro, valores que ya estaban en la paleta.

17. **Documentos:**
    - **`docs/requerimientos.md`:**
      - §1.3: "Modo oscuro" sale de lo que está fuera del alcance.
      - Una regla de interfaz nueva, RUI-24 "Modo claro y oscuro": el botón, que se recuerda y que alcanza a todas las vistas y roles.
      - §6: el contraste se cumple en los dos modos.
      - La línea de estado.
    - **`docs/arquitectura.md`:**
      - §2.2 y §2.7: `core/theme/`, el uso de `localStorage` y la excepción del script de `index.html`.
      - §6.1: el tema con `color-scheme`.
      - §6.3: los grises de FullCalendar.
      - §6.6: la paleta de los dos modos, con las tablas de contraste nuevas, los enlaces y los íconos nuevos.
      - §8.3: la carga inicial medida.
      - §9: las pruebas nuevas.
      - La línea de estado.
    - **`AGENTS.md`:** `core/` incluye el modo (único acceso a `localStorage`).
    - **`specs/mapa-modulos.md`:** el historial, una decisión aprobada y la verificación heredada de `sistema` (Firefox y Safari también en modo oscuro).

### Lo que no cambia

- **Los wireframes** (`docs/wireframes/`), que siguen como guía de estructura (decisión 8).
- **La disposición de las vistas, salvo `V-02` y `V-03`.** Tampoco cambian sus textos ni su comportamiento.
- **Los colores de estado del modo claro, sus usos (RUI-20) y la tipografía.**
- **La sesión:** `SessionService` sigue siendo el único que usa `sessionStorage`.
- **La API:** esta corrección no la toca (decisión 4 del mapa).

### Fuera de alcance

- **Un modo "automático" como tercera opción del botón**, que sigue al sistema operativo sin guardar nada. El botón alterna solo entre claro y oscuro.
- **Degradados fuera de las vistas de la card de acceso** (decisión 5) y **los íconos en los campos de formularios fuera de `V-02`, `V-03` y `V-04`** (decisión 6).
- **Rediseñar `V-05` y `V-07`** (decisiones 4 y 13).
- **Actualizar los wireframes** (decisión 8).
- **Las vistas de `matricula` y `sistema`:** las construyen esos módulos, ya con la paleta y los dos modos.

## Tech Stack

Sin dependencias nuevas.
- **`light-dark()` de CSS:** está en Chrome y Edge 123 o más, Firefox 120 o más y Safari 17.5 o más, así que cubre las dos últimas versiones que exige §6 de los requerimientos.
- **`ng generate @angular/material:theme-color`:** es del paquete de Material que ya está instalado.

## Commands

```bash
pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build
pnpm audit
pnpm start                       # revisión manual en http://localhost:5173, con la API en marcha
pnpm ng generate @angular/material:theme-color   # la paleta generada, desde #6841A6
```

## Project Structure

```
src/styles/_palette.scss                       (modo claro nuevo y html.sm-dark)
src/styles/_theme.scss, _theme-colors.scss     (color-scheme; paleta generada desde #6841A6)
src/styles.scss                                (enlaces)
src/index.html                                 (script en línea del modo, sin destello)
src/app/core/theme/theme-service.ts            (nuevo: modo, localStorage, clase sm-dark)
src/app/core/layout/theme-toggle/              (ThemeToggle; se quita ThemePreviewService)
src/app/core/layout/layout.html, layout.ts     (el botón en los tres layouts)
src/app/core/pages/component-catalog/          (sección "Paleta" y enlace a la vista previa)
src/app/core/pages/login-preview/              (usa la paleta y el modo globales)
src/app/features/acceso/access-card/           (nuevo: AccessCard)
src/app/features/acceso/login/                 (V-02)
src/app/features/acceso/required-password-change/  (V-03)
src/app/features/acceso/forgot-password/       (V-04)
public/icons/light-mode.svg, dark-mode.svg     (los oficiales de Material Symbols)
*.spec.ts junto a cada pieza nueva o cambiada
docs/requerimientos.md, docs/arquitectura.md, AGENTS.md, specs/mapa-modulos.md
```

## Code Style

```ts
// core/theme/theme-service.ts
export type ThemeMode = 'light' | 'dark';
const STORAGE_KEY = 'matricula.theme';

/** RUI-24: el modo claro u oscuro, recordado entre visitas. Único acceso a localStorage. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly modeState = signal<ThemeMode>(this.read() ?? this.systemMode());
  readonly mode = this.modeState.asReadonly();

  constructor() {
    // Sincroniza con algo externo a Angular: la clase de <html> y localStorage (§8.1).
    effect(() => {
      this.root.classList.toggle('sm-dark', this.mode() === 'dark');
    });
  }

  toggle(): void {
    const next = this.mode() === 'dark' ? 'light' : 'dark';
    this.modeState.set(next);
    this.write(next); // solo la elección explícita se guarda
  }
}
```

```scss
// src/styles/_palette.scss
:root {
  --sm-brand: #452c6f; // 30 %: blanco 11,40
}

html.sm-dark {
  --sm-brand: #2e1d4a; // 20 %: blanco 15,10
}
```

El código final puede diferir; lo que fija la spec es el comportamiento. Los nombres siguen §10.1: todo lo técnico en inglés (`ThemeService`, `ThemeMode`, `ThemeToggle`, `AccessCard`, `sm-dark`), y la clave de almacenamiento con el prefijo `matricula.`, como la de la sesión.

## Testing Strategy

**Unitarias** (Vitest, junto al código):

| Pieza | Casos |
|---|---|
| `ThemeService` | Lee el modo guardado. Un valor desconocido se ignora. Sin valor guardado, sigue a `prefers-color-scheme` y no guarda nada. `toggle()` cambia el modo, la clase de `<html>` y lo guardado. Con `localStorage` bloqueado (lanza un error), el modo funciona sin guardarse |
| `ThemeToggle` | El ícono, el tooltip, el nombre accesible y `aria-pressed` en cada modo. El clic llama a `toggle()` |
| `AccessCard` | El encabezado con o sin degradado, el ícono y los dos lugares para el contenido |
| `Login`, `RequiredPasswordChange`, `ForgotPassword` | Las pruebas actuales siguen en verde, ajustadas a la estructura nueva sin perder casos |
| Rutas | `/vista-previa/login` abre la vista previa sin sesión, como `/componentes` |

**Manual**, con la API en marcha, en Chrome, Edge y Brave:
- **Catálogo:** cada sección de `/componentes` en los dos modos (fase 1).
- **Áreas:** cada vista de cada área en los dos modos, con un usuario de cada rol (fase 2).
- **`V-02`:** igual a la vista previa.
- **Formularios:** en cada uno, provocar el error de un campo, como pide `AGENTS.md`.
- **El modo se recuerda:**
  - al recargar;
  - en una pestaña nueva;
  - después de cerrar sesión e iniciar otra.
- **Sin destello:** al recargar en modo oscuro no se ve el modo claro, ni siquiera un instante.
- **Sin elección guardada:** con el sistema operativo en modo oscuro, la primera visita se ve en modo oscuro.
- **Lighthouse en los dos modos:** sin avisos de contraste en `V-02` ni en una vista con listado.

## Boundaries

- **Siempre:**
  - Cada color nuevo o cambiado lleva su contraste calculado (§6.6 y §10 de la arquitectura), en los dos modos.
  - Los colores salen de las variables `--sm-*`; ninguna vista fija un color propio.
  - Commit por tarea, con el `todo.md`, esta spec y el mapa.
- **Preguntar antes:**
  - Cambiar un color de las tablas de esta spec, por ejemplo cuando la revisión de una vista lo pida.
  - Extender el degradado o los íconos de los campos a otra vista.
  - Cambiar la disposición de otra vista además de `V-02`, `V-03` y `V-04`.
- **Nunca:**
  - Guardar en `localStorage` algo distinto del modo, ni usarlo fuera de `ThemeService` y del script de `index.html` (que solo lee).
  - Estilar Material o FullCalendar con selectores de sus clases internas (§6.3, §10).
  - Modificar la API o los wireframes.

## Success Criteria

1. **Paleta:** `_palette.scss` tiene los valores de las dos tablas de los puntos 1 y 2. Cada combinación de §6.6 cumple el mínimo de WCAG en los dos modos, y la arquitectura lo documenta.
2. **Botón:** al terminar la fase 2 está en la barra de los tres layouts, con el sol o la luna según el modo, el tooltip, el nombre accesible y `aria-pressed`.
3. **Persistencia:** el modo se recuerda al recargar, en una pestaña nueva y entre sesiones. Sin elección guardada se sigue al sistema operativo, y al cargar en modo oscuro no hay destello.
4. **Revisión visual:** en los dos modos, ninguna vista ni sección del catálogo tiene texto ilegible, bloques que no cambian de modo ni colores fuera de la paleta. Se revisa en Chrome, Edge y Brave.
5. **Vistas de acceso:** `V-02` coincide con la vista previa y conserva todo su comportamiento. `V-03` y `V-04` usan la misma card, también con degradado. `V-05` y `V-07` mantienen su diseño.
6. **Catálogo:** enlaza a la vista previa, que usa la paleta y el modo globales. La sección "Paleta" muestra los dos modos.
7. **Comandos:** las pruebas de la tabla están en verde, y `pnpm format:check`, `pnpm lint` y `pnpm build` pasan sin errores. La carga inicial queda en 550 kB o menos. `pnpm audit` no tiene críticos nuevos.
8. **Documentos:** `docs/requerimientos.md`, `docs/arquitectura.md`, `AGENTS.md` y el mapa describen la apariencia nueva. Los wireframes quedan sin cambios.

## Supuestos

1. **El contraste del botón principal se mide como texto,** del texto del botón sobre su fondo. El fondo del botón contra la superficie no es un requisito de WCAG, porque el texto identifica el botón.
2. **La verificación heredada de Firefox y Safari** (de `nucleo`, con destino `sistema`) suma el modo oscuro. No se adelanta aquí.
3. **La revisión de la fase 2 puede ajustar un color** si una vista lo necesita. El ajuste se pregunta antes y se agrega a las tablas de esta spec.
4. **El `pnpm audit` heredado de `cross-spawn`** sigue con `matricula`, su destino, aunque `minimumReleaseAge` lo libere el 2026-12-06 durante esta corrección.

## Decisiones

Respuestas del usuario del 2026-12-05:

1. **El modo oscuro es para toda la aplicación y todos los roles,** también el visitante.
2. **El modo se recuerda entre visitas,** en `localStorage`.
3. **Los colores de estado tienen su paleta oscura** (punto 2).
4. **Rediseño:** `V-02` y el cambio de contraseña (`V-03`, decisión 13). El registro (`V-05`) mantiene su diseño y solo toma los colores y el modo oscuro.
5. **El degradado va en las tres vistas de la card de acceso, `V-02`, `V-03` y `V-04`.** Al principio era solo de `V-02`; el usuario lo extendió a `V-03` y `V-04` al revisar T11 (2026-12-05).
6. **Los íconos de los campos van solo en las vistas de la card de acceso, `V-02`, `V-03` y `V-04`, por ahora.** Al principio eran solo de `V-02`; el usuario los extendió a `V-03` y `V-04` al revisar T7 (2026-12-05).
7. **La vista previa del login queda como referencia,** enlazada desde el catálogo.
8. **Los wireframes no cambian.**
9. **Primero, un commit con el prototipo.** Hecho en la rama, antes de esta spec. Después, primero el catálogo (fase 1) y luego las vistas reales (fase 2).
10. **Los íconos del sol y la luna son los de Material Symbols** si existen (`light_mode` y `dark_mode` existen). Si no, se usan los del prototipo.

Además:

11. **Es una corrección, no un módulo del mapa,** como `nombres` y `sesiones`: cambia piezas de `fundacion`, `nucleo` y `acceso`, que ya están completados. Id `apariencia`, en la rama `apariencia`.
12. **El modo oscuro se aplica con una clase en `<html>` y las mismas variables `--sm-*`,** no con un segundo juego de variables. Ningún componente cambia por el modo: cambian los valores, y Material deriva el resto con `color-scheme`.

Respuestas del usuario a las preguntas abiertas (2026-12-05):

13. **La card va en `V-02`, `V-03` (cambio obligatorio) y `V-04` (olvido de contraseña).** `V-07` Cambiar contraseña, dentro del perfil, queda igual.
14. **Sin una elección guardada se sigue al sistema operativo** (`prefers-color-scheme`).
15. **Un script en línea en `index.html` evita el destello del modo claro** (punto 6). Es la única excepción a "solo `ThemeService` usa `localStorage`", y se documenta en §2.7 de la arquitectura.
16. **Durante la fase 1, el botón se ve solo en `/componentes` y en la vista previa.** En la fase 2, en todas las vistas.
17. **La versión no cambia:** sigue la 0.8.0, como en `nombres` y `sesiones`.

## Preguntas abiertas

Ninguna.
