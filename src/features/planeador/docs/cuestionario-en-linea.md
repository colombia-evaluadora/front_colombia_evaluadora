# Cuestionario en línea — módulo front

Estado: fase 1 (API y mocks) hecha y verificada el 2026-12-10. Bloque 5 en curso.

Tarea: CU-1dfvn9h9gef (FRONT). Backend: rama SSO del PR #1209 (migración V553.9, CU-1dfvn9h9gee).

## Alcance

**En alcance**

- Pantallas A.2.CUE.1–A.2.CUE.7: configuración del cuestionario, preguntas, habilitación, publicación y retiro, revisión de intentos y calificación.
- Pantallas A.2.APR.5, A.2.APR.5a y A.2.APR.5b: aprobación de los resultados del cuestionario.

**Fuera de alcance**

- Adaptación del Bloque 6, aprobaciones y campaña de comunicaciones: fase 4.

## Ficheros

Una línea por fichero, comprobada con `pnpm -s fe outline`.

**Capa de API y tipos**

- `src/features/planeador/api/types/cuestionario.ts`: estados (configuración, revisión, publicación e intento), `Cuestionario`, preguntas, opciones, adaptación y `GuardarCuestionarioInput`.
- `src/features/planeador/api/query/use-cuestionario-query.ts`: `useCuestionarioQuery`, traducción snake→camel (`toCuestionario`, `toRevisionCuestionario`).
- `src/features/planeador/api/mutations/invalidar-cuestionario.ts`: `invalidarCuestionario` e `invalidarRevisionCuestionario`.
- `src/features/planeador/api/mutations/use-cuestionario-mutaciones.ts`: guardar, habilitar, publicar, retirar, calificar intento, guardar y quitar adaptación, valoración alternativa.
- `src/features/planeador/api/query-keys.ts`: grupo `cuestionario` bajo `actividadDetalle` (`all`, `detalle`, `revisionAll`, `revisionLista`, `revisionIntento`).
- `src/features/planeador/api/query/catalogos-lista-valor.ts`: catálogos de tipo de pregunta, orden, retroalimentación y adaptación del cuestionario.
- `src/features/planeador/api/query/use-instrumento-evaluacion-catalog.ts`: `INSTRUMENTO_CUESTIONARIO_EN_LINEA` y `esInstrumentoCuestionario`.
- `src/features/planeador/api/types/calificacion.ts`: campo `notaPorCuestionario` en la calificación.

**Permisos**

- `src/features/planeador/hooks/use-cuestionario-permiso.ts`: `useCuestionarioPermiso`, sobre el menú `CUESTIONARIO_EN_LINEA`.

**Mocks**

- `src/mocks/db/cuestionario.ts`: actividades de fixture (sin cuestionario, borrador, habilitado sin intentos, habilitado con intentos) y los cuestionarios asociados.
- `src/mocks/handlers/planeador/cuestionario.ts`: handlers MSW de los endpoints del cuestionario.

## Endpoints

Servicio `eval-col`, base `/planeador`. Salen de `pnpm -s fe endpoint cuestionario` y coinciden con los `path_template` de `SSO/postgres/migrations/V553.9__planeador_cuestionario_endpoints.sql`.

| Uso | Método y ruta |
|---|---|
| Leer cuestionario | GET /planeador/actividades/:ID/cuestionario |
| Guardar configuración y preguntas | PUT /planeador/actividades/:ID/cuestionario |
| Habilitar | POST /planeador/actividades/:ID/cuestionario/habilitar |
| Publicar resultados | POST /planeador/actividades/:ID/cuestionario/publicar |
| Retirar | POST /planeador/actividades/:ID/cuestionario/retirar |
| Listar intentos | GET /planeador/actividades/:ID/cuestionario/estudiantes |
| Detalle de un intento | GET /planeador/cuestionario/intentos/:ID |
| Calificar un intento | PUT /planeador/cuestionario/intentos/:ID/calificacion |
| Guardar adaptación de un estudiante | PUT /planeador/actividades/:ID/cuestionario/estudiantes/:ESTUDIANTE/adaptacion |
| Quitar adaptación de un estudiante | PATCH /planeador/actividades/:ID/cuestionario/estudiantes/:ESTUDIANTE/adaptacion/eliminar |
| Valoración alternativa | POST /planeador/actividades/:ID/cuestionario/estudiantes/:ESTUDIANTE/valoracion-alternativa |

Todos llevan el gate `CUESTIONARIO_EN_LINEA`.

## Permisos

- Menú `CUESTIONARIO_EN_LINEA`, bajo `PLANEADOR`.
- Escriben DOCENTE y DIRECTOR_GRUPO; el resto de roles consulta.
- `puedeGuardar`, `puedeHabilitar` y `puedeRetirar` llegan del backend por cuestionario; el front no los deduce del rol.

## Fases

1. API y mocks: hecha y verificada (`fe check` ok, `fe audit` ok, `tsc` sin errores).
2. Bloque 5 del formulario de actividad: en curso.
3. Revisión y publicación.
4. Adaptación del Bloque 6, aprobaciones y campaña.

## Decisiones

- La nota del cuestionario solo entra al publicar sus resultados. La celda de la planilla se deshabilita con el texto «La nota de un cuestionario en línea se obtiene al publicar sus resultados.».
- Las listas (tipo de pregunta, orden, retroalimentación, adaptación) salen de `TLISTA_VALOR` y se comparan por `VALOR`, no por pk.
- Las tablas propias son de Gestión Académica. Comunicaciones solo aporta el acceso y la campaña.

## Fase 3: revisión y publicación

- Dónde vive: dentro del Registro de resultados (`CalificacionesView`), sin ruta nueva. Si alguna fila trae `notaPorCuestionario`, se monta `RevisionCuestionarioView` sobre la planilla de criterios.
- `components/cuestionario-revision/`: tabla (`revision-cuestionario-view`, `columns-revision-cuestionario`), `acciones-cuestionario` (revisar, valoración alternativa y publicar, habilitadas por `puede_*`), `dialog-revisar-intento` (3b), `dialog-valoracion-alternativa` (3d), `dialog-publicar-cuestionario` (4) y `aviso-ambar`.
- `hooks/use-revision-cuestionario.ts`: estado compartido de la tabla y del menú del estudiante en la planilla (3c); pide todos los estudiantes una vez (`size` 500) para los `puede_*` y el botón de publicar.
- `lib/revision-cuestionario.ts` (con test): etiquetas, colores de badge, validación de puntajes, resumen de registrados, textos de publicación.
- La celda de nota se deshabilita en `bloqueoCalificar` con `MOTIVO_NOTA_POR_CUESTIONARIO`, así lo heredan la planilla, el masivo y la aprobación.
- Texto de la imagen: el contador dice «Registrados» (no «Revisados»); cuenta estudiantes con resultado publicado, pendiente de aprobación o por medio alternativo.
- 3b: el comentario es único y se envía en cada pregunta valorada a mano; es opcional.

### Correcciones de la fase 3

- El listado trae `intentos`, `numeroIntentoSeleccionado`, `porcentajeVigente`, `notaHomologada` y `valoracion`; mapeados en tipos, query y mocks (actividad 9104).
- «Revisar» abre el intento pendiente de revisión (si no, el seleccionado, si no el último) y deja elegir entre intentos si hay varios; respeta `puede_*`.
- «Intento N» y «Reemplaza» (de `porcentajeVigente`) salen del listado; el resultado se pinta «83 % · 8,5» o con la valoración si el formato no es numérico.
- Evidencia de la valoración alternativa obligatoria (Regla 111): se sube con `subirArchivoActividad` (extraída de adaptaciones) y viaja como `FK_TARCHIVO`; un solo archivo.

### Correcciones tras la revisión visual

- Una sola tabla: con cuestionario, `CalificacionesView` monta `RevisionCuestionarioView` y no `PlanillaCriterios`. El contador es el de la cabecera («Registrados: N de M»); se eliminó `resumenRegistrados`.
- El menú de la fila (`acciones-cuestionario.tsx`, `RegistroEstudiante`) sigue el orden de 3c: Revisar cuestionario, Valoración por medio alternativo, No presentó, No asistido (justificada / no justificada), Quitar estado, Ver participaciones, Eliminar resultado, Publicar resultado. Los datos del estudiante se cruzan con la consulta de calificaciones por `pkTactividadEstudiante`.
- `hooks/use-estado-resultado-estudiante.ts` (mutación del estado y motivo de corrección) lo comparten la planilla y la revisión. El estado registrado se ve en la celda Total; la columna Aprobación aparece en recuperaciones o si algún estudiante tiene estado de aprobación.
- Registro masivo y modo aprobación: si todos son de cuestionario, no se ofrece el instrumento y se muestra `MOTIVO_NOTA_POR_CUESTIONARIO`.
- «Revisar cuestionario» ya no es una columna aparte (los iconos del hover tapaban el enlace); «Intento seleccionado» muestra el único intento si no hay seleccionado.
- «Confirmar y publicar resultados» pide la revisión completa (sin página ni filtros, páginas de 200 con `recorrerPaginas`) al abrir, con carga y error; la acción por fila publica solo a ese estudiante.
- Textareas del cuestionario con `TEXTAREA_OUTLINED`; tabla de preguntas sin menú de orden (`enableHiding: false`); «intento permitido / intentos permitidos» según el número.

### Huecos

- «Medio utilizado» (imagen 3d) no está en el contrato: queda fuera.

## Decisiones pendientes

Cada una tiene la suposición vigente; se cambia si el producto decide otra cosa.

- A.2.CUE.6a: la regla dice solo lectura, pero la imagen muestra campos editables. Suposición: solo lectura.
- A.2.CUE.7: tercer aviso «Aviso del sistema». Suposición: se usa la etiqueta «Cuestionario en línea».
- A.2.CUE.3b: ¿el comentario o motivo es obligatorio al corregir una calificación automática? Suposición: comentario libre, no obligatorio.
- Enlace de los avisos: provisional.
- Los acudientes no reciben avisos.

## Fase 4: adaptación, aprobaciones y campana

- Bloque 6: con instrumento Cuestionario en línea, `AdaptacionItem` sustituye «¿Instrumento modificado?» por `CamposAdaptacionCuestionario` (combo multiselección 1-3, tiempo adicional con duración calculada, ventana particular, versión alternativa con `CuestionarioPreguntas`). Solo se muestran los campos de los tipos elegidos.
- Lógica en `lib/adaptacion-cuestionario.ts` (con test): validación, plan guardar/quitar por estudiante. Guardado en `hooks/use-guardar-adaptaciones-cuestionario.ts`, tras el PUT del cuestionario, con endpoints propios. En actividad nueva se pide guardar primero.
- Campana: mapeos de los cuatro tipos CUESTIONARIO_* en `ui-mappings.ts` (texto del enlace provisional).
- Guardado de adaptaciones (corregido): solo se escribe una fila si el usuario tocó su adaptación del cuestionario frente a lo cargado; solo se quita lo que el formulario mostraba y ya no está; sin `estudiantesAsignados` de la actividad cargada, el plan es vacío. Una fila con estudiantes de adaptaciones distintas avisa antes de igualarlas.
- Aprobaciones (APR.5/5a/5b): contrato de `GET /aprobaciones/:ID` por solicitud: `tablaObjeto`, `primeraIncorporacion` y `cuestionario {intento, esAlternativa, versionAlternativa}` (opcionales en el tipo mientras el backend los publica). Con `tablaObjeto === 'TCUESTIONARIO_RESULTADO'` la pantalla usa `components/aprobaciones/tabla-cuestionario.tsx` y `lib/aprobacion-cuestionario.ts` (textos de las fichas), reutilizando `useResolverSolicitud`, `DialogRechazarSolicitud` y `DialogAprobarNotas` (con textos y tabla propios). El aviso de pendientes dice «Cuestionario» por `tabla_objeto`. Mock: lote 9200.
- El backend ya publica `tablaObjeto`, `primeraIncorporacion` y `cuestionario`: sin pendientes de backend en esta fase.

## Bitácora

- 2026-12-10: fase 1 hecha (API, tipos, query keys, catálogos, permisos y mocks).
- 2026-12-10: Cuestionario en línea: documento creado; fase 1 verificada
- 2026-12-10: fase 3 hecha (revisión, intento, valoración alternativa, publicar, celda de nota deshabilitada)
- 2026-12-10: Cuestionario en línea fase 4: adaptación del cuestionario en Bloque 6 (combo, tiempo, ventana, versión alternativa; guardado propio por estudiante), mapeos de la campana; aprobaciones sin cambios, pendiente backend (obtener no devuelve tabla_objeto ni estudiante/intento del cuestionario)
- 2026-12-10: Fase 4: corregido el guardado de adaptaciones (plan solo de filas tocadas) y aprobaciones del cuestionario (APR.5/5a/5b)
- 2026-12-11: Revisión de intento (CUE.3b): las filas automáticas se pueden corregir; si cambia el puntaje, el comentario es obligatorio y solo se envían las filas cambiadas. Badge 'Por valorar' mientras la abierta no tenga puntos; 'Cancelar' siempre.
- 2026-12-11: Aprobación de cuestionario (APR.5): título '<Actividad> · <Grupo> · <Asignatura> › Aprobación' sin miga, aviso ámbar 'Solicitudes pendientes' del lote (aviso-lote-cuestionario.tsx). Brecha de backend: la solicitud trae solo versionAlternativa (boolean), no el número de versión; y el GET del cuestionario trae tieneIntentos (boolean), no el conteo para 'N intento(s) iniciado(s)'.
- 2026-12-11: Valoración alternativa (CUE.3d): evidencia de 1 a 3 archivos o un enlace http(s) (ARCHIVOS y ENLACE; FK_TARCHIVO ya no se usa); la fila de revisión y GET /aprobaciones/:ID traen evidencia {archivos, enlace}, mapeada en tipos y mocks pero sin pantalla que la muestre todavía.
- 2026-12-11: Versión alternativa (CUE.5a): tabla # | Tipo | Enunciado | Gral. | Esta versión | acciones; Gral. sale de las preguntas del cuestionario general por posición, Esta versión es el input del puntaje propio (>0, un decimal).
