---
paths:
  - "src/features/auth/**"
---

# auth (antes CLAUDE.md §6)

Login email/contraseña contra el SSO (**no hay login Microsoft ni selección de rol**). Recuperación de contraseña (`forgotPassword` → `check-email` → `restorePassword`; compatible con dos versiones del backend, ambas terminan en `EmailNotRegisteredError`), activación de cuenta (reusa el form de restore). `passwordRules` en `api/schema.ts` es la fuente única de reglas y del checklist visual.

Los campos de ingreso y contraseña dicen qué escribir («Ingrese su número de documento», «Ingrese su contraseña»); el «Agregar» del resto de formularios no aplica aquí.
