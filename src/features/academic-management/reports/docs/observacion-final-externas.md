# Informes: observación del período, informe final y notas externas [CU-1dfvn9h9gem]

Especificación: Gestión Académica § 8 (Reglas 30, 73, 82, 83, 92, 102). Pantallas A.5.LIS.2, LIS.6, OBS.1-4, INF.1-4, EXT.1-3.

## Dónde está cada cosa

| Pantalla | Código |
|---|---|
| Listado Formativo (LIS.2, OBS.1, INF.2) | `components/formativo/`, `utils/agrupar-formativo.ts` |
| Observación del período (OBS.2-4) | `components/observacion/`, `hooks/use-observacion-periodo.ts` |
| Adscripción y externas en la tabla (LIS.6, EXT.1a, EXT.2) | `components/table/columnas-especiales.tsx`, `hooks/use-columnas-especiales.ts` |
| Registrar y corregir nota externa (EXT.1, EXT.3) | `components/externa/`, `utils/formato-externa.ts` |
| Generar documentos y Regla 83 (INF.1, INF.3) | `components/dialogs/acciones-generar-informe.tsx`, `boton-generar-documento.tsx`, `dialog-export-informe.tsx` |
| Notificación de informe desactualizado (INF.4) | campana común; en la vista, `components/informe-desactualizado-aviso.tsx` |

`pages/reports-page.tsx` solo compone: URL en `use-informes-search`, consultas y grupo activo en `use-informe-contexto`,
casillas y marcas en `use-seleccion-informe`, permisos en `use-permisos-informe`.

## Decisiones

- **Formativo o Evaluativo** lo dice `es_formativo` de `/informes/grupos-periodo` (enfoque del referente del grado), no la
  escala: un grado con escala cualitativa puede ser Evaluativo.
- **Regla 83:** el back responde 400 con «No se puede generar…»; se muestra en `DialogAvisoBloqueo`.
- Un grupo Formativo genera informes narrativos, no boletín.
- Columnas `DATE` (fuentes de la observación): `diaCorto`; marcas de tiempo: `fechaCorta`.

## Decisiones pendientes

- Nota mínima externa: el modelo no la tiene; se valida desde 0.
- La vía antigua de observación de período en `use-observacion.ts` queda solo por la cola sin conexión.
- El badge del estudiante muestra el peor estado de sus áreas; la especificación no lo define.
