# Pendientes del back: portal del estudiante en Comunicaciones

Lo que el front usa (con MSW) y el back no tenía. **Estado (2026-12-17):** todo resuelto en la rama del SSO `feat/portal-comunicaciones-estudiante` (V900–V903 y comms-service), sin desplegar.

## `inicioAnterior` en recursos externos (W.19.ESP.6)

- **Ruta:** `GET /eval-col/comunicaciones/espacios/{id}/externos` (cada fila) y la respuesta de `PATCH .../externos/{recurso}/reprogramar`.
- **Campo:** `inicioAnterior` (ISO, nullable): inicio que tenía la sesión antes de la última reprogramación.
- **Uso:** la columna Detalle muestra «25/05 10:00–10:45 (antes 24/05)» si el estado es `REPROGRAMADA`.
- **Mock:** `src/mocks/handlers/comunicaciones-espacios.ts` lo fija al reprogramar.
- **Regla:** Comunicaciones, Sección 5.6 (una sesión reprogramada lo dice).

## Cuestionario en línea del estudiante (W.19.CUE.1–3)

Los núcleos ya existen en V553.7 (`fn_cuestionario_iniciar_interno`, `_responder_interno`, `_finalizar_interno`,
`_intento_estudiante_interno`, `_estudiante_de_usuario`), pero V553.8 dice que **no tienen wrapper, endpoint ni menú
de estudiante**. Falta: wrappers con gate (el estudiante sale de `fn_cuestionario_estudiante_de_usuario`, nunca
del cuerpo) y estos endpoints. Mock: `src/mocks/handlers/planeador/cuestionario-estudiante.ts`.

| Método y ruta (`/eval-col/planeador/estudiante/...`) | Cuerpo | Respuesta (`rows[0]`) | Errores |
|---|---|---|---|
| `GET actividades/{id}/cuestionario` | — | `CuestionarioEstudiante` (abajo) | 404 sin cuestionario o el usuario no participa |
| `POST actividades/{id}/cuestionario/intentos` | — | `{ pkIntento, numero, inicio, cierreEfectivo }` (salida de `_iniciar_interno`) | 409 intento en curso, sin intentos o fuera de la ventana |
| `GET cuestionario/intentos/{pk}` | — | salida de `_intento_estudiante_interno` + `guardadoEn` | 404; 403 si el intento no es del usuario |
| `PUT cuestionario/intentos/{pk}/respuestas/{pkPregunta}` | `{ OPCIONES: number[], TEXTO: string \| null }` | `{ guardadoEn }` (hora del servidor) | 409 intento finalizado o vencido; 404 pregunta ajena |
| `POST cuestionario/intentos/{pk}/finalizar` | — | el intento, `estado: "FINALIZADO"` | 404; idempotente |

`CuestionarioEstudiante`: `pkCuestionario, actividad, grupo, asignatura, titulo, instrucciones, apertura, cierre,
duracionMin, intentosPermitidos, intentosUsados, intentoEnCurso (pk | null), ultimoIntento (pk | null),
estado ("POR_ABRIR" | "DISPONIBLE" | "CERRADO"), resultado ({ numero, finalizadoEn, publicado, porcentaje, nota,
comentarios } | null), solucionesDisponibles`.

- **Resultado:** `porcentaje`, `nota` y `comentarios` solo si `publicado`; un resultado preliminar no se muestra.
- **Soluciones:** con `solucionesDisponibles` (cerraron las ventanas de todo el grupo, incluidas las adaptadas), el
  `GET` del intento finalizado trae `opciones[].esCorrecta`; antes, nunca.
- **Reloj:** `segundosRestantes` del servidor; el front no detiene el reloj sin red y relee al llegar a cero.
- **Archivo:** las preguntas de tipo archivo (`ARCHIVOS` en `_responder_interno`) aún no se piden en el front.

## `cuestionario` en el detalle del espacio

- **Ruta:** `GET /eval-col/comunicaciones/espacios/{id}` · **Campo:** `cuestionario` (bool): la actividad tiene
  Cuestionario en línea habilitado. Con él, el estudiante ve «Cuestionario en línea» en la cabecera del espacio.

## Avisos de la campana del estudiante (M.3.AVI.1, W.19.CUE.4)

- **Cuestionario:** `fn_cuestionario_avisar_interno` (V553.6) manda `deep_link = /app/planeador/actividades` en
  todos los tipos. Para el estudiante, `CUESTIONARIO_DISPONIBLE` y `CUESTIONARIO_RESULTADO_PUBLICADO` deben abrir
  `/app/comunicaciones/espacios/cuestionario/{pkTactividad}` («cada aviso abre la pantalla del cuestionario»). El de
  resultado publicado hoy no tiene `pkTactividad` a mano: sale de `TCUESTIONARIO.FK_TACTIVIDAD`.
- **Encuesta nueva en el espacio:** `AvisosEspacio` (comms-service) avisa mención, tema nuevo, respuesta, cambio de
  equipo y sesión reprogramada o cancelada, pero no la encuesta nueva (Sección 5.7). Falta el `avisar(...)` al crear
  una encuesta del espacio, a los estudiantes del espacio o del equipo, con tipo `ESPACIO_ACADEMICO`.
- **Mock:** tres avisos de ejemplo en `src/mocks/db/notificaciones.ts` con esos destinos.
