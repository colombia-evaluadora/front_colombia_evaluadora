---
paths:
  - "src/features/administration/**"
---

# administration (antes CLAUDE.md §6)

- `roles-menus/`: asignación de menús a roles (transferencia de dos paneles, "Solo lectura", reordenamiento por drag nativo HTML5), CRUD de menús y planes. El árbol es estrictamente de 2 niveles y el backend rechaza hijos sin su padre → todo guardado pasa por `partitionKnownMenus` + `withRequiredParents` (`api/types/role-menu.ts`, con tests). Todo vía `evalCol`.
- `audits/` ("Registro de actividad"): sesiones, operaciones por sesión, grilla de tablas, operaciones por tabla, ver cambios, **revertir** (`POST /sso-admin/audit/revert`), export. Real vía `apiPath(..., AUDIT_API_PREFIX)` + `api/real-mapping.ts`.
- No hay pantalla de usuarios acá: los funcionarios están en `establishment/employees`.
