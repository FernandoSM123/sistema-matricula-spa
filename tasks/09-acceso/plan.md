# Plan: acceso

Módulo `acceso` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-09-acceso.md`](../../specs/SPEC-09-acceso.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-11-27)

## Enfoque

Primero lo que todas las vistas necesitan: los clientes de la API y las rutas de las dos áreas. Después, las vistas en el orden en que una persona las recorre: iniciar sesión (`V-02`) es la primera, porque desde ahí ya no hace falta escribir el token a mano para probar las demás. Sigue el cambio obligatorio (`V-03`), al que lleva el login con una temporal; el olvido (`V-04`), que da esa temporal; y el registro (`V-05`), que termina en `V-02`. Luego el área `cuenta`, que necesita una sesión: el perfil (`V-06`) y las dos vistas a las que lleva (`V-07`, `V-08`).

Al final, una tarea solo para las verificaciones con una sesión real que el mapa dejó a este módulo, separada del cierre porque requiere preparar la API (minutos del token acortados, dos pestañas, el límite de intentos).

Cada vista se construye con las piezas de `componentes` y el envío de §5.4 de la arquitectura. Las funciones puras (`toRequest()`, `toForm()`) y la marca del login en `rolGuard` se escriben con las pruebas primero. Las vistas se prueban con `TestBed`, los clientes simulados y el `Router` de prueba, y se revisan a mano contra su wireframe con la API en marcha.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial medida;
- la revisión de su vista contra el wireframe, en escritorio y a 360 px, con la API en marcha (salvo T1);
- un commit en la rama `acceso` (decisión 5 del mapa).

## Las rutas de las áreas

`acceso` y `cuenta` no tienen un prefijo común en la dirección (`/iniciar-sesion`, `/registro`…, `/mi-perfil`, `/cambiar-contrasena`…), y §2.5 de la arquitectura pide cargar cada área con `loadChildren`.

- **Cómo:** en `app.routes.ts`, cada área es una ruta con un `UrlMatcher` que acepta solo los primeros segmentos de sus vistas sin consumirlos (`consumed: []`), y `loadChildren` a `<area>.routes.ts`. Sus rutas hijas son las vistas. Así:
  - el código del área se descarga solo cuando se abre una de sus vistas (una ruta con `path: ''` y `loadChildren` lo descargaría al buscar cualquier otra dirección);
  - las direcciones siguen siendo las de §2.4, sin prefijo.
- El matcher es una función de `app.routes.ts` (`firstSegmentIn('iniciar-sesion', ...)`), con su prueba. Las listas de segmentos repiten las rutas del área: una prueba comprueba que cada ruta hija del área está en la lista de su matcher.
- **`<area>.routes.ts`:** una ruta raíz con `providers: [provideMaterialDefaults()]` y las vistas como hijas, cada una con su guarda y su `title`, como el catálogo de componentes.
- Se anota en §2.5 de la arquitectura, que hoy solo describe áreas con prefijo.

## La vuelta después del login (supuesto 2)

- `Login` navega a `volver` con `state: { afterLogin: true }`. `RequiredPasswordChange` hace lo mismo después del cambio.
- `rolGuard`, cuando el rol no puede abrir la ruta, mira `router.currentNavigation()?.extras.state` (como ya hacen las guardas con `volver`): con la marca, devuelve `homeRoute()`; sin ella, `/sin-permiso`, como hoy. Sirve igual como `canActivate` y como `canMatch`.
- Una ruta inexistente en `volver` muestra `V-10`, como cualquier dirección: no es un permiso del rol.
- Se anota en §4.3 de la arquitectura.

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Clientes de la API:** `AuthApi`, `MeApi`, `ProfileApi` (unida a `MeApi` en T7), `EstudiantesApi`, los alias de `models.ts` y los datos de prueba (`TokenResponse` y `ProfileResponse` por rol) | — | Sin vista. Pruebas con `HttpTestingController` |
| 2 | **Rutas de las áreas y la vuelta después del login:** los matchers, `acceso.routes.ts` y `cuenta.routes.ts` vacíos de vistas, la marca en `rolGuard` y la arquitectura (§2.5, §4.3) | 1 | Las rutas de cada vista las agrega su tarea |
| 3 | **`V-02` Inicio de sesión** | 2 | Desde aquí, las pruebas manuales inician sesión desde la aplicación |
| 4 | **`V-03` Cambio obligatorio** | 3 | Con una cuenta con temporal de `datos-prueba` o una temporal del olvido |
| 5 | **`V-04` Olvido de contraseña** | 3 | El `429` real (5 cada 15 minutos) se puede probar aquí |
| 6 | **`V-05` Registro de estudiante** | 3 | El formulario más grande: fecha, opcionales, `RN-21`, cambios sin guardar |
| 7 | **`V-06` Mi perfil** | 2 | Primera vista con `httpResource` y `ContentState` contra la API |
| 8 | **`V-07` Cambiar contraseña** | 7 | |
| 9 | **`V-08` Datos de contacto** | 7 | `rolGuard('Estudiante')`: la prueba de §2.5 con otro rol |
| 10 | **Verificaciones con una sesión real:** las 7 situaciones de §2.5, la renovación, la sesión invalidada y el `429` del login | 3 a 9 | Solo verificación manual; corrige lo que encuentre |
| 11 | **Cierre:** versión `0.4.0`, comando de cierre, `pnpm audit`, criterios de éxito y documentos | 1 a 10 | Deja el PR listo |

Nada se hace en paralelo: el proyecto lo construye una sola persona.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| La carga inicial pasa de 500 kB: quedan 9,5 kB (490,50 kB al cerrar `componentes`) | Las vistas van en las áreas diferidas; en la carga inicial solo entran los matchers y la marca de `rolGuard`. Se mide el build en cada tarea, empezando por T2. Si una tarea la acerca a la meta, se revisa qué la causa antes de seguir (verificación heredada del mapa) |
| Un `UrlMatcher` mal escrito deja una vista en `V-10`, o descarga el área con cualquier dirección | Pruebas del matcher (acepta sus segmentos, rechaza otros, no consume) y de que cada ruta hija está en su lista. En el build se comprueba que cada área queda en su chunk |
| La marca del login cambia lo que ve alguien que entra a una vista de otro rol desde el menú o la dirección | La marca solo la pone el login. Pruebas de `rolGuard` con y sin la marca, como `canActivate` y como `canMatch`; las pruebas actuales de las guardas siguen en verde |
| El `429` del login (10 por minuto) y del olvido (5 cada 15 minutos) bloquea las pruebas manuales | Las pruebas del `429` se hacen al final de cada tarea, o con otra IP; el límite se restablece solo |
| La sesión con temporal dura 15 minutos y vence mientras se prueba `V-03` | Se pide una temporal nueva con `V-04` cuando haga falta. Es además la prueba de RFF-03 en `V-03` |
| Las contraseñas quedan en un signal o en la navegación | Se leen solo de `form.getRawValue()` al enviar, y el formulario se limpia después (§4.5). Las pruebas comprueban que `V-02` limpia la contraseña después de un `401` y que `V-07` queda vacío después del éxito |
| La fecha de nacimiento pasa por `new Date('yyyy-MM-dd')` | `toRequest()` usa los formateadores de `shared/formatting` y el `AppDateAdapter`; su prueba usa una fecha cercana a la medianoche |
| Las páginas de inicio todavía no existen (supuesto 1) | Las pruebas y la verificación manual comprueban la dirección a la que se llega, no la vista |

## Puntos de verificación

- **Después de T2:** las rutas de las dos áreas existen (sin vistas), el build muestra un chunk por área y la carga inicial no crece más de 1 kB.
- **Después de T3:** se inicia sesión desde `V-02` con una cuenta de cada rol y se llega a la dirección esperada; el cierre de sesión del menú funciona con esa sesión.
- **Después de T6:** el área `acceso` está completa y el ciclo registro → inicio de sesión funciona con la API.
- **Después de T9:** el área `cuenta` está completa.
- **Después de T11:** se cumplen los 10 criterios de éxito de la spec.

## Fuera de este plan

- Lo que la spec deja fuera: el aviso "Cerró sesión" de `V-01` y "Inicie sesión para matricular" (`oferta`), y "Editar mis datos" del administrador con `V-12` (`personas`, decisión 1).
- Firefox y Safari, heredados por `sistema`.
