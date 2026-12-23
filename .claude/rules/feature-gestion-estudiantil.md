---
paths:
  - "src/features/gestion-estudiantil/**"
---

# Gestión estudiantil (33 % de los ficheros de features; el trabajo más activo)

Subfeatures (ficheros): `prevencion` 255, `convivencia` 202, `inclusion` 76 (PIAR, orientación, historia), `reintegracion` 62,
`configuracion` 52, `citaciones` 48, `actividades-extracurriculares` 44, `commons` 30, `reconocimientos` 29,
`observaciones` 26, `observador` 23, `catalogo-anotaciones` 12. `pnpm fe map gestion-estudiantil/<sub>` da el mapa.

- **Antes de editar un subfeature, lee su `docs/<tema>.md`** si lo tiene (prevencion, convivencia, citaciones,
  configuracion, reconocimientos, reintegracion, actividades-extracurriculares): decisiones, huecos y bitácora. Al cerrar, `pnpm fe doc <sub> "una línea"`.
- **Reutiliza `commons/`** antes de crear: `AccionesFila` (la canónica de todo el repo), `SeccionPlegable`, `BotonQuitar`, `Dato`,
  `DatosDocumento`, `DescargaDocumentoPdf`, `DialogoOperacionShell`, `SoportesUpload`, `ComboOpciones`, `BarraBusquedaFiltros`,
  `EncabezadoOrden`, `TextoLargo`; hooks `use-estado-dialogo`, `use-opciones-cascada`, `use-search-filtros`; utils `badge-color`,
  `formatos`, `validaciones`, `orden-servidor`, `acciones-fila` (`anchoAccionesFila`). API común: `use-capacidades-ge`, `use-catalogo`,
  `use-opciones-ge`, `use-opciones-grupos`, `jsonb`.
- **Volver de un detalle:** `useRegreso` (`commons/hooks/use-regreso`) da `ruta` y `volver` para `TableScreenTitle`: nombra la pantalla de
  la que se vino y salta los formularios. Nunca un rótulo fijo con `history.back()` ni un botón «Volver» suelto.
- **Al guardar:** `invalidarModulos(queryClient, "modulo")` y, en `encolable`, `invalidates: () => clavesAfectadas("modulo")`
  (`commons/api/invalidar-modulos`). Si una pantalla muestra datos de otro submódulo, la relación se añade ahí.
- **Permisos en dos capas:** el menú (`useMenuPermission("CODIGO")`) y las **capacidades** que decide el backend
  (`GET /gestion-estudiantil/capacidades`, `useCapacidadesGe`: `observador_puede_anular`, `citaciones_puede_citar`,
  `convivencia_puede_abrir_proceso`…). Se combinan en `use-<pantalla>-access.ts` (ej. `observador/api/use-observador-access.ts`);
  un permiso nuevo del back se añade ahí, en un solo sitio. Las acciones por fila llegan en la fila como `puede_*`.
- **Offline:** todo `/app/gestion-estudiantil/` ya encola sus escrituras (`FORMULARIOS_CON_COLA`); una mutación nueva se
  registra con `encolable` y su módulo se importa en `features/offline/register-handlers.ts`. Las raíces de key de este
  módulo están en `modulos-persistibles.ts`: una raíz nueva se añade ahí.
- **Prototipos:** la comparación prototipo ↔ app de este módulo vive en `SSO/docs/gestion-estudiantil/Faltantes front - comparacion con prototipos.md`
  (se edita al cerrar cada hallazgo). Lee primero la ficha, no vuelvas a mirar las capturas (`leyendo-prototipo`).
- **Ramas y worktrees:** `feat/ge-<tema>` o `fix/ge-<tema>` en `../front-wt/ge-<tema>` (`pnpm fe worktree ge-<tema> <rama>`), un PR por rama.
- Los listados llevan `AccionesFila` con «Ver detalle» primero; las que no aplican van deshabilitadas, no ocultas.
