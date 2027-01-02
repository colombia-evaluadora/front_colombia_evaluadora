---
paths:
  - "src/features/**/pages/**"
  - "src/features/**/components/**/columns-*.tsx"
  - "src/features/**/components/**/search-*.tsx"
  - "src/features/**/components/table/**"
  - "src/components/data-table.tsx"
  - "src/components/layout/table-screen.tsx"
  - "src/components/notice/**"
  - "src/hooks/use-data-table.ts"
  - "src/hooks/use-table-pagination.tsx"
---

# Patrones de pantallas de lista, avisos y estilos (antes CLAUDE.md §7)

## Pantalla de lista

- `TableScreen` > `TableScreenHeader` > `TableScreenTitle` (+ `action`) / `TableScreenToolbar` (search a la izquierda, `TableScreenActions` a la derecha; **ya renderiza `<NoticeOutlet/>`**) / `TableScreenBody` (+ `TableScreenFooter` para forms de página completa) — `components/layout/table-screen.tsx`.
- `const f = useTablePagination()` (URL) → `useDataTable({ ...f, columns, data, pageCount, columnVisibilityStorageKey })` → `<DataTable table isPending isError onRetry />` + `<Pagination ... viewOptions={<DataTableViewOptions table/>} />`.
- En modales/sub-tablas envolvé en `<TablePaginationProvider>` para paginar en estado local y no pisar la URL.
- **Todo archivo que use TanStack Table lleva `"use no memo"` en la primera línea** (el React Compiler rompe TanStack Table).
- Columnas: factory `createColumns({ onEdit })` en `table/columns-*.tsx`; `DataTableColumnHeader`; `columnDef.meta.label` en español (lo usa el menú de columnas). La columna con id **`"actions"`** es especial (overlay sticky al hover; `size` 48 por botón).
- Filtros: `hooks/use-filters.ts` con `xRoute.useSearch()/useNavigate()` → `{ filters, queryFilters, applyFilters, clearAllFilters, activeFilterCount }`; aplicar resetea `page: 0`.
- Búsqueda estilo Gmail en un solo input (`estado:(Activo) texto libre`): `SearchQueryBar` + `useQuerySearch` + `components/search/query-syntax.ts`; cada feature define su sintaxis en `components/search/query-syntax.ts`. Popover avanzado: `advanced-filters-popover.tsx`.
- Permisos: `useMenuPermission("CODIGO")` para mostrar crear/editar/eliminar.
- Export: diálogo con PDF/Excel → `downloadReport(key, { format, filters: toThingsFilters(...), columns })`.

## Avisos (`components/notice/`)

- `NoticeProvider` + `<NoticeOutlet/>` + `useNotify()` → `notify(msg, { variant, autoCloseMs })`. Un aviso por pantalla (el nuevo reemplaza al anterior).
- El provider debe ser **ancestro** del componente que llama `useNotify` (por eso las páginas envuelven un `...Content` interno). Sin provider propio, `useNotify` usa el raíz (`provider.tsx`): el aviso sale en la barra de la pantalla o, si no tiene, bajo la cabecera de la app.
- **Nunca `toast`** (lo impide oxlint). Fuera de React, al navegar o al cerrar el modal: `avisar(msg, { variant })` de `@/lib/avisar`, que con un modal abierto sale dentro de él. Única excepción: el emergente de la campana.
- **Mientras haya un `NoticeProvider` de pantalla montado, el aviso general de errores de axios está suprimido** (conteo de referencias). La pantalla debe mostrar sus propios errores con `getErrorMessage`.
- Guardar y navegar: `queueNotice()`; el provider de destino lo muestra al montar. Por eso existen los layouts pathless `_audits` / `_establishment`.

## UI y estilos

- **Base UI, no Radix**: para componer triggers usá `render={<Button ... />}`, no `asChild`. Si renderizás un `Link`, agregá `nativeButton={false}`.
- `Button`/`Badge`: dos ejes — `variant` (`fill|soft|outline|ghost|link`) × `color` (`primary|secondary|muted|neutral|destructive|info|warning|success`). Íconos dentro con `data-icon="inline-start|inline-end"`.
- `Field variant="outlined"` da label flotante estilo MUI (`FieldVariantContext`).
- **Íconos: siempre desde `@/components/ui/icons`.** Exporta nombres estilo Phosphor (`XIcon`, `TrashIcon`, `PencilIcon`, `ControlPointIcon` = Agregar, `FileDownloadOutlinedIcon` = Exportar) pero son `react-icons` Material (`Md*`) envueltos; **no hay paquete de Phosphor instalado**. Para uno nuevo, importalo en `icons.tsx` y exportalo con nombre estilo Phosphor.
- Tokens Tailwind (`src/index.css`, `@theme inline`): superficies (`background`, `card`, `popover`, `sidebar-*`), marca (`primary`, `secondary`, `accent`, `muted`), semánticos `red|green|yellow|blue|purple|orange|navy` (+ `-foreground`, `-stroke` para bordes, `-22` para relleno suave). Usá `text-red`/`bg-red-22`, no clases `destructive`.
- Dos ejes de tema en `<html>`: modo (`.dark`, next-themes, key `vite-ui-theme`) y paleta (`data-theme="red"`, `ColorThemeProvider`, key `vite-ui-color-theme`). **Un token nuevo va en los 4 bloques** (`:root`, `.dark`, `[data-theme="red"]`, `.dark[data-theme="red"]`) y en `@theme inline`.
- `cn()` siempre; variantes con `cva`; clases dinámicas escritas literalmente (Tailwind no ve strings armados).
- Componentes compartidos útiles: `confirm-remove-button.tsx` (`onConfirm` async; devolver `false` mantiene abierto), `confirm-discard-dialog.tsx`, `select-items-dialog.tsx` (multi-select tipo input), `date-picker.tsx` (`mode: date|datetime|time`; `enabledDaysOfWeek` es 0-6 de JS, el backend usa 1-7 con domingo=1), `image-upload-field.tsx`, `table-sort-header.tsx` / `table-row-actions.tsx` (tablas manuales sin TanStack).
