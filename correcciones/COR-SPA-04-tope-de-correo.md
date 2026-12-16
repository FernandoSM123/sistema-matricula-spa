# COR-SPA-04: El tope de correos no se distingue de un fallo de envío

| Estado | Fecha | Origen | Módulos afectados |
|---|---|---|---|
| **Cerrado** | 2026-12-16 | COR-12 de la API (C-02), encontrada en su primer despliegue (`SPEC-16-despliegue` de la API) | `personas`, `componentes` (`ConfirmDialog`) |

## Contexto

COR-12 C-02 de la API agrega el campo `topeCorreoAlcanzado` (`bool`) a las cuatro respuestas que ya traen `correoEnviado`: `AdministradorCreatedResponse`, `EstudianteCreatedResponse`, `ProfesorCreatedResponse` y `ResendTemporaryPasswordResponse`. Vale `true` solo cuando el correo no salió porque el destinatario agotó su tope diario (RN-54). El cambio es aditivo: el SPA actual sigue funcionando, pero trata el tope como un fallo y ofrece "Intentar de nuevo" o "Reenviar temporal", que no sirven hasta el día siguiente.

COR-12 C-01 de la API (el plazo de 15 s del SMTP) no cambia el contrato: con un servidor de correo caído, la respuesta llega en 15 s como mucho con `correoEnviado: false`, y el SPA ya la maneja. No requiere cambios.

Va como corrección, en la rama `cor-spa-04` (no hay un módulo en curso), con un commit por punto. El olvido de contraseña (`V-04`) no cambia: la API responde siempre el mismo mensaje.

| Punto | Tema | Decisión | Estado |
|---|---|---|---|
| C-01 | "Reenviar temporal" con el tope agotado ofrece "Intentar de nuevo" | Tipos regenerados; un `ActionFailure` sin reintento en `ConfirmDialog` y el mensaje del tope en `TemporaryPassword` | Completado |
| C-02 | El aviso fijo del detalle, al registrar una persona con el tope agotado, invita a reenviar | Un aviso propio del tope en los tres detalles, sin "Reenviar temporal" | Completado |

---

## C-01: "Reenviar temporal" con el tope agotado

**Problema.** Con `correoEnviado: false`, `TemporaryPassword.resend()` rechaza con `ActionFailure(RESEND_FAILED)` y la ventana muestra "No se pudo enviar el correo con la contraseña temporal. Intente de nuevo." con el botón "Intentar de nuevo". Con el tope agotado, cada reintento responde lo mismo al instante.

**Verificación en el código.**
- `src/app/features/personas/temporary-password.ts`, líneas 8 y 32-33.
- `src/app/shared/ui/confirm-dialog/confirm-dialog.ts`, líneas 55-62 (`ActionFailure`) y 126 (el botón pasa a "Intentar de nuevo"); `confirm-dialog.html`, línea 47.
- `src/app/api/schema.d.ts` no trae `topeCorreoAlcanzado`: los tipos son anteriores a COR-12.

**Decisión propuesta.**
- `pnpm api:types` con la API de `main` en marcha, que ya incluye COR-12.
- `ActionFailure` admite una opción `{ retry: false }`. La ventana muestra el texto sin el botón de confirmar: solo queda cerrarla, con "Cerrar" (el texto de "Cancelar" después de un error, como con un `409`) o con la X. Es aditivo: los usos actuales siguen igual.
- `TemporaryPassword`: con `topeCorreoAlcanzado: true`, rechaza con `new ActionFailure(RESEND_QUOTA, { retry: false })`, con el texto que propone COR-12: "Se alcanzó el límite diario de correos para este destinatario. Intente mañana." Con `correoEnviado: false` y sin tope, como hoy.
- El ejemplo del catálogo de componentes (`confirm-example.ts`) suma el caso sin reintento.

**Cambio.** `schema.d.ts` (generado: solo suma `topeCorreoAlcanzado` en las cuatro respuestas), `confirm-dialog.ts` (`ActionFailure.retry` y la señal `failureIsFinal`, que oculta el botón de confirmar y pone "Cerrar"; el `.html` no cambia), `confirm-service.ts` (comentario), `temporary-password.ts` (`RESEND_QUOTA`), `confirm-example.ts` (un ejemplo nuevo en el catálogo), `src/testing/personas.ts` (las respuestas de registro de prueba llevan el campo) y las pruebas de `confirm-service.spec.ts` y `estudiante-actions.spec.ts`.

**Documentos afectados.** `docs/requerimientos.md` RFF-15 (y su encabezado) y `docs/arquitectura.md` §6.2, la fila de `ConfirmService`.

**Estado:** Completado.

## C-02: el aviso del detalle al registrar con el tope agotado

**Problema.** Al registrar un administrador, un estudiante o un profesor con `correoEnviado: false`, el formulario navega al detalle con `{ correoNoEnviado: true }` y el detalle muestra el aviso fijo de RFF-12: "La cuenta se creó, pero no se pudo enviar la contraseña temporal. Revise que el correo sea correcto y reenvíela.", con el botón "Reenviar temporal". Con el tope agotado, el correo es correcto y reenviar no sirve. Puede pasar con un correo repetido de una cuenta eliminada o en la demo publicada.

**Verificación en el código.**
- `src/app/features/personas/persona-detail-state.ts` (`correoNoEnviado`).
- `administrador-form.ts:215-219`, `estudiante-form.ts:225-226` y `profesor-form.ts:227-228`.
- El aviso, en la línea 67 de `administrador-detail.html`, `estudiante-detail.html` y `profesor-detail.html`.

**Decisión propuesta.**
- `PersonaDetailState` suma `topeCorreoAlcanzado?: boolean`, que los tres formularios pasan junto con `correoNoEnviado`.
- Con el tope, el detalle muestra otro aviso fijo, de tono `warning` y que se puede cerrar: "La cuenta se creó, pero no se envió la contraseña temporal." y "Se alcanzó el límite diario de correos para este destinatario. Reenvíela mañana desde «Reenviar temporal».", sin el botón.
- Sin el tope, el aviso de hoy.

**Cambio.** `persona-detail-state.ts` (el campo y la función `createdState`, que arma el estado desde la respuesta y usan los tres formularios), los tres formularios, los tres detalles (`.ts`: la lectura del estado; `.html`: el aviso del tope antes del de hoy) y sus pruebas (`persona-detail-state.spec.ts` nueva, los tres detalles y el formulario de estudiante).

**Documentos afectados.** `docs/requerimientos.md` RFF-12 y RUI-21.

**Estado:** Completado.

## Verificación

- Pruebas unitarias:
  - `confirm-dialog`: un `ActionFailure` con `{ retry: false }` no muestra el botón de confirmar.
  - `temporary-password`: el tope da el texto de `RESEND_QUOTA` sin reintento, y el fallo sin tope, como hoy.
  - Los tres formularios pasan `topeCorreoAlcanzado`, y los tres detalles muestran el aviso que corresponde.
- `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build`, `pnpm audit` y `pnpm e2e`.

**Verificación manual**, con la API local en marcha. En desarrollo, el tope de RN-54 es de tres correos por destinatario:

| Punto | Qué revisar | Resultado |
|---|---|---|
| C-01 | Reenviar la temporal de una persona cuatro veces: la cuarta muestra el mensaje del tope, sin "Intentar de nuevo" | Correcto (usuario, 2026-12-16) |
| C-01 | Con el correo fallando por otra causa (por ejemplo, el SMTP de desarrollo apagado): "Intentar de nuevo", como antes | Correcto (usuario, 2026-12-16) |
| C-02 | Registrar una persona con un correo que ya agotó su tope: el detalle muestra el aviso del tope, sin "Reenviar temporal" | Correcto (usuario, 2026-12-16) |

## Historial

- 2026-12-16: redactada a partir de COR-12 de la API. Puntos en revisión.
- 2026-12-16: el usuario aprueba los dos puntos (Pendiente). C-01 implementado en la rama `cor-spa-04`: tipos regenerados, `ActionFailure` con `{ retry: false }` y el texto del tope en `TemporaryPassword`. `pnpm format:check`, `pnpm lint`, las 1843 pruebas unitarias y `pnpm build` en verde (carga inicial: 515,07 kB, sin cambios). Falta su verificación manual, que se hace con la de C-02.
- 2026-12-16: C-02 implementado: `createdState` en los tres formularios y el aviso del tope, sin "Reenviar temporal", en los tres detalles. `pnpm format:check`, `pnpm lint`, las 1850 pruebas unitarias, `pnpm build` (515,07 kB) y las 36 pruebas e2e en verde. `pnpm audit` muestra un aviso moderado nuevo, ajeno a esta corrección: `semver` < 7.8.6 (GHSA-rfgr-cjwv-66j6), que traen `@angular/cli` y `@angular/build`. Falta la verificación manual de los dos puntos.
- 2026-12-16: el usuario hace la verificación manual de los dos puntos, sin fallas. Corrección cerrada; el pull request a `main` lo abre el usuario.
