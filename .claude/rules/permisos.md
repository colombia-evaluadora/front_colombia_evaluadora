---
paths:
  - "src/features/**/pages/**"
  - "src/features/**/*access*.ts"
  - "src/features/navigation/**"
  - "src/router.tsx"
  - "src/config/paths.ts"
---

# Permisos: cuatro capas, el front solo las refleja

El backend es la autoridad (vuelve a validar cada acción); el front decide qué mostrar.

1. **Ruta/menú:** el guard de `/app` abre una ruta solo si su ítem está en `GET /eval-col/my-menus`
   (`navigation/lib/route-access.ts`). Una ruta que no cuelga de la URL de su ítem va en
   `NAV_PATH_ALIASES`; las abiertas a toda sesión, en `ALWAYS_ALLOWED_PATHS`; y toda ruta nueva
   en `ROUTE_OWNERS` (test). No hay gating por rol en el router.
2. **Acciones de la pantalla:** `useMenuPermission("CODIGO")` → `puedeVer|Crear|Editar|Eliminar`
   (todo denegado mientras carga). El código es el de `permisos-menu`; copiar el de la pantalla
   vecina (`MATRICULA`, `PERIODOS_ACADEMICOS`, `FUNCIONARIOS`, `CONFIG_ROLES_MENUS`…), no inventarlo.
   Tope: `TMENU.ADMITE_GUARDAR/ELIMINAR` (acción no admitida → «—»).
3. **Capacidades del backend:** gestión estudiantil pide `useCapacidadesGe` y las combina con el
   permiso en `use-<pantalla>-access.ts`. Un permiso nuevo del back se añade ahí, en un solo sitio.
4. **Por fila:** cada fila trae su `puede_*`; el front no recalcula reglas de alcance
   (establecimiento/sede/rol). Deshabilita, no oculta, lo que no aplica.

Reglas:
- Nunca decidir por `user.role`/nombre de rol (los usuarios reales quedan `USER`): `user.roles`
  solo para casos finos ya existentes.
- Una pantalla de solo consulta sin red usa `useMenuPermission(código, { onlineOnlyWrites: true })`.
- El token vive solo en memoria; no leer permisos del JWT.
- Una acción prohibida que el usuario aún ve es un bug de la capa 2-4, no se tapa con un `if` de rol.
- **Una pantalla solo llama endpoints que pasan con su propio menú.** No reutilices selectores de otro
  módulo con gate propio (`useEstablishmentsOptionsQuery` pide ESTABLECIMIENTO; `useCampusesOptionsQuery`,
  SEDES_EDUCATIVAS): a un rol con solo tu menú le dan 403. Pide al back las opciones de tu pantalla
  (ej.: `use-funcionarios-opciones.ts`) y pruébala con una cuenta que tenga **solo** ese menú.
- Los códigos de menú nuevos y sus ids de rol se coordinan con el back (roles-menus), no se
  siembran desde el front.
