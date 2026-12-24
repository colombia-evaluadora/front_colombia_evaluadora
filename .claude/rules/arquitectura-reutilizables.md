---
paths:
  - "src/features/**"
  - "src/components/**"
  - "src/hooks/**"
---

# Estructura de ficheros y qué reutilizar

**Antes de crear un componente, hook o helper:** `Glob`/`Grep` por su nombre y por su función en
`src/components`, `src/hooks`, `src/lib` y el `commons/` del feature. Hay muchos homónimos.

## Mapa de reutilizables (verificado)

| Necesidad | Usar | No |
|---|---|---|
| Acciones de fila (iconos + ⋮) | `features/gestion-estudiantil/commons/components/acciones-fila.tsx` (`AccionesFila`, 51 usos) + `commons/utils/acciones-fila` | las copias de `parametros-edad/tabla-parametros.tsx` y de `coverage/matricula/.../boton-accion.tsx` |
| Sección plegable | `components/seccion-plegable.tsx` (formularios generales); `commons/components/seccion-plegable.tsx` solo dentro de gestión estudiantil | crear otra |
| Botón quitar | `commons/components/boton-quitar.tsx` (neutro; `destructivo` solo si borra de verdad, p. ej. Retirar) | `BotonQuitar` de `inclusion/piar/components/ui-piar.tsx` (local) |
| Tabla | `components/data-table.tsx` + `hooks/use-data-table` + `use-table-pagination` | `table.tsx` de ui a mano |
| Ficha de solo lectura / buscador de detalle | `components/ficha-datos.tsx`, `busqueda-detalle.tsx` | listas etiqueta/valor sueltas |
| Selects | `components/select-opciones.tsx` (`SelectOpciones`, `aSelect/deSelect`) o `lib/forms` `SelectField` | `<Select items>` sin `toSelectItemsMap` |
| Chips, marcos, ayudas | `chips-seleccion`, `marco-opciones`, `titulo-con-ayuda`, `marca-pendientes` | reimplementarlos |
| Confirmar | `confirm-remove-button`, `confirm-discard-dialog` | `window.confirm` |
| Exportar | `export-dialog.tsx` + `lib/report-client` | descargar a mano |
| Búsqueda por sintaxis | `components/search/*` (`SearchQueryBar`, `useQuerySearch`) | un `Input` con lupa |
| Catálogos | `commons/api/use-catalogo.ts`, `use-opciones-ge.ts`, `lib/catalogs`, `fetchSelectCategory` | arrays fijos |
| Resaltar filas nuevas | `components/use-filas-resaltadas.ts` | timers propios |

Si hay dos y dudas cuál, gana el de más importaciones (`grep -rn "from .*<fichero>" src | wc -l`).
Un componente usado en 2+ features sube a `src/components`; si solo lo usa un feature, a su
`commons/`. No subir por adelantado.

## Estructura de un feature

`api/{query,mutations,types}`, `api/query-keys.ts`, `api/schema.ts`, `components/{dialogs,forms,table,search}`,
`hooks/`, `pages/` (export con nombre; el router los carga por nombre), `lib/` o `utils/` (puro) y,
si hay decisiones de producto, `docs/<tema>.md`. Hooks `use-xxx.ts` en kebab-case, uno por fichero;
un hook de acceso por pantalla (`use-<pantalla>-access.ts`) que reúne los permisos.

## Tamaño y orden

- **Un componente/página no pasa de ~500 líneas** al crearlo; si crece, parte por secciones o
  diálogos dentro de su carpeta `components/`. Ya hay gigantes (`router.tsx` 119 KB, `paths.ts`,
  `employee-form-page.tsx`, `campus-form-page.tsx`, `listas-valor-page.tsx`, `chat-*`,
  `matricula-edit-page.tsx`, `prepare-tasks*.ts`): al tocarlos, `Read` con `offset/limit` y
  `Grep` del símbolo, no leerlos enteros; no los reorganices de paso.
- Un hook por responsabilidad: datos (`api/query`), estado de URL (`hooks/use-filters`), permisos
  (`use-*-access`). Sin `useEffect` para derivar estado: se calcula en render.
- Tipos de dominio en `api/types`, camelCase; los `Row` snake_case solo dentro del fichero de query.
- Un cambio de contrato o decisión se anota en el `docs/` del feature, una línea con fecha.

## Acoplamientos entre features (aceptados, pero tenlos presentes)

`establishment/academic-period` es proveedor de casi todos (`fetchSelectCategory`, sedes, grados, asignaturas, jornadas). `CatalogItem` sale de `establishment/employees/api/types/catalog`. `ExportFormat`/`ExportResult` de `establishment/institution/api/types/export.ts`. Planeador ↔ asistencia en ambos sentidos.
