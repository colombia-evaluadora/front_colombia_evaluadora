---
paths:
  - "src/features/auth/**"
---

# auth (antes CLAUDE.md §6)

Login email/contraseña contra el SSO (**no hay login Microsoft ni selección de rol**). Recuperación de contraseña (`forgotPassword` → `check-email` → `restorePassword`; compatible con dos versiones del backend, ambas terminan en `EmailNotRegisteredError`), recuperar usuario por documento, activación de cuenta (reusa el form de restore). `passwordRules` en `api/schema.ts` es la fuente única de reglas y del checklist visual.
