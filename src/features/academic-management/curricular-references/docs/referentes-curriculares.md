# Referentes curriculares (A.1.LIS.1-2, A.1.CFG.1-6, A.1.GES.1-4)

Listado, configuración y gestor de contenido (Niveles 1 y 2) de los referentes curriculares de Gestión Académica. Tarea front `CU-1dfvn9h9gdy`; backend en la PR #1143 de SSO (rama `feature/CU-1dfvn9h9gdx-…`). Contrato: `SSO/docs/gestion-academica/referentes/backend-referentes.md` y `SSO/docs/ENDPOINTS.md` (`/referentes-curriculares`). Textos exactos de la spec y prototipos en el scratchpad de la sesión (`gestion-academica/`).

## Alcance

- **A.1.LIS.1 y LIS.2:** listado con buscador, columnas y menú de fila (Editar, Gestionar contenido, Inactivar/Activar con confirmación). Sin eliminar referente.
- **A.1.CFG.1:** formulario de crear/editar referente.
- **A.1.CFG.2 a CFG.6:** modales de impacto (cambio de enfoque, de rótulos de Secuencia, Ejecución y Área) y diálogo de conflicto al activar (CFG.4).
- **A.1.GES.1:** información general (solo lectura, botón Editar con escritura).
- **A.1.GES.2 a GES.4:** gestor de contenido: DBA (Nivel 1) con grado y área, panel de evidencias (Nivel 2) y diálogos Agregar/Editar/Eliminar.

## Rutas (`src/config/paths.ts`, líneas 463-469)

| Ruta | Pantalla |
|---|---|
| `/app/gestion-academica/referentes-curriculares` | Listado (LIS.1, LIS.2) |
| `/app/gestion-academica/referentes-curriculares/detalle/$curricularReferenceId` | Información general y gestor de contenido (GES.1-4) |

## Endpoints (método, ruta relativa a la API, qué pinta)

| Método y ruta | Uso |
|---|---|
| POST `/referentes-curriculares/query` | Listado paginado con filtros (LIS.1) |
| GET `/referentes-curriculares/:ID` | Cabecera y `unidades_en_uso` / `actividades_en_uso` (CFG.1, GES.1) |
| POST `/referentes-curriculares` | Crear referente (CFG.1) |
| PATCH `/referentes-curriculares/:ID` | Guardar cambios (CFG.1) y Activar/Inactivar con `ESTADO` (LIS.2). `ROTULO_AREA`, `INSTRUMENTO`, `ROTULO_EJECUCION` y `NIVEL_1_ETIQUETA`/`NIVEL_2_ETIQUETA` van en el body. |
| GET `/referentes-curriculares/:ID/impacto` | Conteos para los modales CFG.2, CFG.3, CFG.5, CFG.6 |
| POST `/referentes-curriculares/conflicto-activacion` | Body `ID`, `NIVELES_IDS`. Devuelve el referente activo en conflicto o vacío si se puede activar (CFG.4). Solo SUPER_ADMINISTRADOR. Con mocking activo devuelve `null`. |
| GET `/referentes-curriculares/:ID/areas` y `/niveles`, `/grados` | Áreas, niveles y grados vinculados (CFG.1, GES.2) |
| GET `/referentes-curriculares/:ID/nombre-asignatura` | Rótulo de área resuelto (contrato conservado) |
| GET `/catalogos/areas-asignaturas`, `/catalogos/niveles-ensenanza`, `/catalogos/areas-oficiales` | Catálogos de selectores. Las áreas del diálogo de selección vienen de `areas-oficiales` (solo activas). |
| GET `/referentes-curriculares/:ID/enunciados` | DBA con `GRADO`, `AREA`, `SEARCH`, `INCLUIR_INACTIVOS`; devuelve `usos_unidades` y `puede_eliminar` (GES.2) |
| POST `/referentes-curriculares/:ID/enunciados` | Agregar DBA (GES.3) |
| PATCH `/referentes-curriculares/enunciados/:ID` | Editar DBA o evidencia: `TEXTO` y `ESTADO` (GES.3, GES.4) |
| GET `/referentes-curriculares/enunciados/:ID/evidencias` | Evidencias paginadas con `usos_actividades`, `puede_eliminar`, `total_count` (GES.2) |
| POST `/referentes-curriculares/:ID/enunciados` (en modo real, `use-statement-mutations.ts` 286-292) | Agregar evidencias (GES.3). Payload no revisado línea a línea: confirmar con el contrato. |
| PATCH `/eval-col/referentes-curriculares/enunciados/:ID/eliminar` | Eliminar DBA o evidencia; solo si nunca se usó. Si se usó, 23503 con «Puede inactivarlo». |

Retirados y eliminados del front: `PATCH …/:ID/eliminar` del referente, `GET/POST /referentes-curriculares/personalizar-asignatura` y su eliminación.

### Contrato de vaciar opcionales al editar

En `api/mutations/create.ts`: `orNull` convierte el texto vacío en `null`. Al editar (PATCH), `""` guarda `NULL` y `null` o ausente no toca el campo. Al crear, los opcionales vacíos van como `null`. Opcionales: descripción (10-400), información adicional (10-400) y normatividad (3-400). Rótulos Nivel 1, Nivel 2, Secuencia, Ejecución y Área son obligatorios (2-50).

## Ficheros de `curricular-references/`

Verificados por sus exportaciones y por las llamadas HTTP con grep. No se leyó cada línea de cada fichero.

- `api/query-keys.ts`: claves de React Query (`curricularReferenceKeys`).
- `api/schema.ts`: esquemas Zod de filtros y de búsqueda de la URL.
- `api/ui-mappings.ts`: Badge y etiqueta de estado (activo/inactivo) y periodo de vigencia.
- `api/types/curricular-reference.ts`: tipos del referente, borrador y query del listado.
- `api/types/statement.ts`: tipos de DBA (enunciado) y evidencia.
- `api/mutations/create.ts`: crear, actualizar (PATCH) y el payload real (`toRealPayload`, `orNull`).
- `api/mutations/use-create.ts`, `use-update.ts`: hooks de crear y actualizar.
- `api/mutations/use-toggle-status.ts`: PATCH de `ESTADO` para activar/inactivar.
- `api/mutations/use-statement-mutations.ts`: hooks de crear, actualizar y eliminar DBA y evidencia.
- `api/query/use-curricular-references.ts`: listado (POST `/query`) y mapeo de filtros.
- `api/query/use-curricular-reference.ts`: detalle del referente.
- `api/query/use-curricular-statements.ts`: DBA por referente con filtros.
- `api/query/use-curricular-evidences.ts`: evidencias paginadas de un DBA.
- `api/query/use-curricular-reference-areas.ts`, `use-curricular-reference-grades.ts`, `use-education-levels.ts`: áreas, grados vinculados y niveles.
- `api/query/catalogos-lista-valor.ts`: enfoque pedagógico y tipo de evaluación (TLISTA_VALOR).
- `api/query/fetch-impact.ts`: GET de impacto para los modales.
- `api/query/use-conflicto-activacion.ts`: POST de conflicto de activación.
- `api/query/use-subject-label-resolution.ts`: rótulo de área resuelto por `nombre-asignatura`.
- `components/table/columns.tsx`: columnas del listado (Nombre, Nivel, Enfoque, Tipo de evaluación, Grados vinculados, Estado, Última modificación) y el Badge de Enfoque.
- `components/table/table-curricular-references.tsx`: tabla con inactivos atenuados y menú de fila.
- `components/search/search-curricular-references.tsx`: buscador por nombre.
- `components/forms/form-curricular-reference-details.tsx`: formulario de CFG.1 con validación inline.
- `components/forms/counted-textarea.tsx`: textarea con contador de caracteres.
- `components/dialogs/dialog-manage.tsx`: diálogo de crear/editar referente.
- `components/dialogs/dialog-high-impact.tsx`: modal de impacto (CFG.2, 3, 5, 6) con casilla «Entiendo el impacto de este cambio».
- `components/dialogs/dialog-level-conflict.tsx`: diálogo de conflicto al activar (CFG.4): «Abrir el Referente en conflicto» y «Guardar como Inactivo».
- `components/dialogs/dialog-select-general-areas.tsx`: selección de áreas oficiales (solo activas).
- `components/statements/tab-statements.tsx`: gestor de contenido (GES.2): filtros, tarjetas Nivel 1 y panel Nivel 2.
- `components/statements/dialog-manage-component.tsx`: Agregar/Editar Nivel 1 o 2 (GES.3, GES.4).
- `components/statements/dialog-delete-component.tsx`: confirmación de eliminar y error 23503.
- `pages/curricular-references-page.tsx`: página del listado.
- `pages/curricular-reference-detail-page.tsx`: página de detalle y `GeneralInfoTab` (GES.1).
- `hooks/use-filters.ts`: estado de filtros en la URL.
- `hooks/use-toggle-reference.tsx`: activar/inactivar con confirmación y, al activar, consulta de conflicto.
- `utils/catalogs.ts`: catálogos y `esEnfoqueFormativo` (fuerza Cualitativa).
- `utils/form-errors.ts`: ids de campo, foco al primer error y mapeo de 22023/23505 a campo.
- `commons/utils/persona.ts`: formateador «C. Gonzalez» (ver decisiones pendientes).
- `utils/high-impact-alerts.ts`: qué cambios disparan el modal de impacto.
- `utils/plural-label.ts`: pluralización de rótulos personalizados.

Eliminados en la rama: `api/mutations/create-subject-label.ts`, `delete-subject-label.ts`, `use-create-subject-label.ts`, `use-delete-subject-label.ts`, `api/query/use-subject-label-options.ts`, `api/types/subject-label.ts`, `components/forms/subject-label-select.tsx`, `components/table/toggle-status-button.tsx`, `utils/level-conflict.ts`, y los diálogos de enunciados sustituidos por `dialog-manage-component.tsx` y `dialog-delete-component.tsx`. Fuera del feature: `src/mocks/db/academic-management/subject-label-options.ts` eliminado; `src/features/offline/lib/prepare-tasks.ts` y mocks de `curricular-references` modificados.

## Permisos

- `useMenuPermission("REFERENTES_CURRICULARES")` (`features/navigation/api/use-menu-permission`) en la tabla (`puedeCrear`, `puedeEditar`), en el detalle (`puedeEditar`) y en las pestañas de contenido (`puedeEditar`, `puedeEliminar`).
- Roles sin escritura (RECTOR, JEFE_SISTEMA_ESTABLECIMIENTO, COORDINADOR, DOCENTE, DIRECTOR_GRUPO): solo lectura. Se ocultan «Nuevo Referente», Editar e Inactivar; «Gestionar contenido» abre en lectura y los botones de DBA y evidencia quedan deshabilitados.
- Escritura: solo SUPER_ADMINISTRADOR, según el contrato backend §3.

## Pruebas locales

Entorno: Vite con `VITE_APP_ENABLE_API_MOCKING=inactive` (contra `sso-postgres` local). Superadmin con segundo factor TOTP solo en local. Docente en solo lectura. Capturas en `scratchpad/gestion-academica/front/`, nombres de fichero:

- **LIS.1 y LIS.2:** `LIS-superadmin.png`, `LIS2-superadmin.png` (menú de fila), `LIS-docente.png` (sin acciones de escritura).
- **CFG.1:** `f2-crear-vacio.png`, `f2-crear-errores.png`, `f2-crear-lleno.png`, `f2-crear-error-backend.png`, `f2-editar.png`, `f2-niveles.png`, `f3-cfg1-editar.png`, `f3-descripcion-vaciada.png`.
- **CFG.2 a CFG.6:** `f3-cfg2.png`, `f3-cfg3.png`, `f3-cfg4-form.png`, `f3-cfg4-listado.png`, `f3-cfg5.png`, `f3-cfg6.png`.
- **GES.1:** `f2-ges1.png`.
- **GES.2:** `f3-ges2-vacio.png`, `f3-ges2-un-dba.png`, `f3-ges2-usos.png`, `f3-ges2-evidencias.png`, `f3-ges2-eliminar.png`, `f3-ges2-solo-lectura.png` (docente).
- **GES.3 y GES.4:** `f3-ges3-agregar.png`, `f3-ges4-editar.png`.
- **Depuración:** `f3-debug.png`, `f3-debug2.png`, `f3-debug-ges.png`, `diag-carga.png`.

## Decisiones pendientes (con la suposición vigente)

1. **Filtro de Área (GES.2) sin probar en pantalla:** local no tiene áreas oficiales. Suposición: el filtro aparece solo si el referente tiene áreas.
2. **Colores de Badge de Enfoque:** elegidos sin guía de la spec (`columns.tsx`, `enfoqueBadgeColor`). Suposición: provisional hasta validar con diseño.
3. **Formateador de personas (`commons/utils/persona.ts`):** asume «nombres apellidos» desde un solo texto (4 o más palabras: dos nombres y dos apellidos). Nombres con tres palabras o partículas pueden salir mal. Suposición: el backend manda el nombre completo en un texto.

## Bitácora

- **2026-12-01, fase 1 (API, tipos y listado):** tipos y queries al contrato nuevo (`rotulo_area`); create/update envían `ROTULO_AREA`; retirado el CRUD de `PERSONALIZAR_ASIGNATURA`; listado con las columnas de la spec y menú de fila; nueva query `conflicto-activacion`.
- **2026-12-01, fase 2 (formulario y detalle):** formulario con la tabla de campos de la spec, validación inline, rótulos con precarga al crear, Formativo fuerza Cualitativa; GES.1 de solo lectura.
- **2026-12-01, fase 3 (diálogos y gestor):** modales de impacto CFG.2-6, conflicto de activación CFG.4, gestor GES.2-4 con estados vacíos de la spec y eliminar con 23503.
- **2026-12-01, correcciones visuales:** iteraciones registradas en las capturas `f3-debug*`, `f3-descripcion-vaciada` y `f3-ges2-*`.
- **2026-12-31, correcciones del formulario y el gestor:**
  - «Abrir el Referente en conflicto» desde el formulario pide descartar, cierra y después navega; el diálogo del detalle lleva `key` por referente.
  - Las áreas de texto no filtran caracteres: el backend no los restringe.
  - Retirar un nivel o un área con contenido bloquea (antes avisaba que pasaría a Inactivo y el backend lo rechazaba).
  - Las siglas de 2 a 5 letras son masculinas («el DBA»), como en los mensajes del backend; `plural-label.ts` reutiliza el pluralizador de `commons/utils/rotulos.ts`.
  - Lo que reúne varios referentes («Todos los niveles», exportaciones) usa rótulos compuestos («Actividad / Experiencia», máx. 60).
  - La tabla de Nivel 2 usa `DataTable` (tarjetas en celular, error con reintento).
- **2026-12-31, decisiones del usuario:**
  - El PATCH del referente manda solo los campos cambiados, para no pisar lo que guardó otra sesión.
  - «Nuevo referente» abre los rótulos vacíos, con el ejemplo en gris.
  - «Guardar como Inactivo» sobre un referente activo pide la misma confirmación que inactivarlo desde el listado.
  - El backend rechaza nombres y descripciones repetidos sin mirar tildes, mayúsculas ni espacios de más, y evidencias nuevas en un Nivel 1 inactivo.
  - Editar la descripción de un componente en uso avisa de que se verá en lo ya planeado.
  - Con el Referente en Formativo, las notas anteriores se ven en solo lectura (registro de resultados y planillas).
