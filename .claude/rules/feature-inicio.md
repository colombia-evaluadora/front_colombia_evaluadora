---
paths:
  - "src/features/inicio/**"
  - "src/mocks/db/inicio/**"
  - "src/mocks/handlers/inicio.ts"
---

# inicio — Inicio (módulo H)

Primera vista del menú de todos los roles (Administración del Sistema, Sección 4.5; Guía, Secciones 23 y 24). Contrato con el back en `docs/inicio/contrato-back.md`; plan e inventario en `docs/inicio/PLAN-inicio.md`.

- **Tarjetas genéricas**: el back manda cada tarjeta con su `patron` (0 a 5: cifra, cifra con línea, tendencia, barras, lista, mapa de calor) y sus datos; el front no programa una pantalla por código H. Lo que se ve por rol lo decide el back (Acceso a la vista de origen, Regla 1, indicadores apagados).
- **Piezas**: `InicioPage` (cabecera con filtros en la URL, *Requiere su atención*, *Indicadores y gráficas* en mampostería con `CeldaMamposteria`, columna derecha con Avisos y Configuración del Inicio), `TarjetaInicio`, `PanelPersonalizar` (lógica pura en `lib/personalizar.ts`), `PanelAmpliar`, `DesglosePage` (`/app/inicio/desglose/$codigo`), `ConsultaAcudientesPage`, `ModalConfigurarIndicador`, `ModalComparacion` y `ConfiguracionInicio`.
- **Solo consulta**: guarda únicamente Personalizar (por persona y rol), plazo y umbrales (engranaje), la comparación, Indicadores apagados y el Corte. Las cifras se calculan al abrir y con *Actualizar* (Regla 42): las queries van con `staleTime: Infinity` y sin recarga al enfocar. Sin conexión muestra `OfflineEmptyState`.
- **Bitácora**: eval-col manda las tarjetas `AS_BITACORA_INSTALACION`, `AS_RESTAURACIONES`, `AS_DESCARGAS_INSTALACION`, `AS_BITACORA_ESTABLECIMIENTO`, `AS_DESCARGAS_ESTABLECIMIENTO` (estas dos con su establecimiento en `ver.filtros`) y `AS_BITACORA_ESTABLECIMIENTOS` (territorial, con el establecimiento de la cabecera si se eligió) sin cifra ni gráfica (no lee ClickHouse); `api/bitacora.ts` las completa con `/audit-cval/inicio/bitacora/*`, también en Ampliar.
- **Mocks por rol**: `src/mocks/db/inicio/tarjetas-<rol>.ts` (cifras del prototipo) exportan un `RolInicioMock`; se registran en `roles.ts`. El selector **«Ver como»** de la página (solo con mocks; lista servida por `GET /inicio/mock/roles`) elige el rol y lo guarda en `localStorage` (`inicio-mock-rol`). `roles.test.ts` comprueba que cada rol cargue, que sus Ver lleven a rutas existentes y que engranajes y Ampliar respondan: un rol nuevo entra ahí solo.
- **Con el back real**, `/app/inicio` necesita el ítem de menú **Inicio** en `/eval-col/my-menus`; sin él, el guard lo bloquea y `/app` aterriza como antes.
