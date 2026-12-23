# Portal · Mi cuenta y Ayuda (W.18.*)

Mi cuenta y Ayuda del acudiente y del estudiante reutilizan las pantallas de `features/cuenta` y `features/ayuda`; el portal solo agregó el ítem de menú, los perfiles con sus estudiantes y los manuales.

## Pantallas

| Vista | Dónde |
|---|---|
| W.18.DAT.1 / 1a / 1b Mis datos, Seguridad, Sesiones activas | `/app/mi-cuenta?seccion=datos\|seguridad\|sesiones` |
| W.18.DAT.2 / 2a Datos que puedo actualizar, correo pendiente | `?seccion=actualizar`, y «Correo pendiente de confirmar» en Mis datos |
| W.18.COR.1 Cambiar correo | modal de Mis datos; pide la contraseña actual (Guía UX, W.18.COR.1) |
| W.18.IDE.1 Solicitar corrección | modal de Datos que puedo actualizar |
| W.18.AUT.1 Autorizaciones | `?seccion=autorizaciones` |
| W.18.AYU.1 / 1a Ayuda | `/app/ayuda`, manuales en `features/ayuda/manuales/portal-*.md` (módulos Primeros pasos, Consultar información, Trámites y documentos; `rutas: /app/portal`) |

Seguridad del portal: solo Cambiar contraseña (sin verificación en dos pasos, Regla 26).

## Back

- **V889** `portal_mi_cuenta_menu`: ítem de menú «Mi cuenta» (`/app/mi-cuenta`) para ACUDIENTE y ESTUDIANTE. Ayuda no es ítem: se abre desde el menú del usuario.
- **V579.4** `fn_fun_mi_cuenta_perfiles_interno`: «Acudiente · Ana y Luis» ahora sale de las matrículas activas del padre (`TMATRICULA.FK_TPADRE`) o del núcleo familiar, el mismo criterio del portal (V635).
- **sso-admin** `CambioCorreoController` / `CambioCorreoService`:
  - `POST /me/email-change` recibe `correoNuevo` y `password`: la contraseña actual es obligatoria.
  - `/me/password` y `/me/email-change` pasan a `authenticated()` en `SecurityConfig` (antes exigían `role_app` + `role_endpoint` y ningún rol del portal los tenía: 403).
  - El correo de la sesión sale de `SesionActual.principal().email()`; `auth.getName()` devolvía el `toString` del `AuthPrincipal` y la cuenta no se encontraba.

## Pendiente / por comprobar

- Autorizaciones aparece para todo acudiente; la Guía solo lista «Mis datos, Seguridad, Sesiones» (+ Datos que puedo actualizar) para el portal, pero el Informe 13.5 y AUT.1 sí la incluyen.
- Envío del correo (enlace de confirmación, «No fui yo») y soporte de la corrección de identidad: requieren notification-service con SMTP y file-service (no hay en local).
