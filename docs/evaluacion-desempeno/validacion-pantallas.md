# Evaluación del Desempeño — validación del contrato contra las pantallas del prototipo

Fuente de verdad: el texto de las 116 pantallas renderizadas del prototipo (04/12/2026); se revisaron capturas solo donde el texto no alcanzaba (D.1.CIC.3, D.1.REC.5, D.1.PAR.3, D.1.PAR.2a, D.2.FIC.7, D.2.FIC.10, D.2.FIC.12, D.2.FIC.14, D.2.FIC.17, D.3.REC.1, D.3.REC.4, D.5.PAR.1, D.5.PRO.2, D.6.MIE.5, D.6.MIE.12).
Documentos comparados: `contrato-back.md`, `referencia-guia.md`, `inventario.md`.

Limitaciones del texto extraído:
- El `innerText` no trae el valor de los campos de texto, fechas, áreas de texto ni los marcadores de búsqueda («Buscar por…»); el `*` de obligatorio casi nunca aparece (es CSS). En las capturas revisadas, los `*` coinciden con la referencia. No se encontraron diferencias de obligatoriedad.
- Las listas desplegables solo muestran el valor elegido, no la lista completa. Por eso las listas «incompletas» siguen sin cerrarse, salvo lo que se indica en B.

---

## A. Cambios al contrato

### A.1 Listas de valores (sección «Listas de valores nuevas»)

1. **`ED_TIPO_EVALUADO` · agregar `DOCENTE_ORIENTADOR` «Docente orientador».** Aparece como tipo de evaluado de un participante y como «Aplica a» de una competencia. Afecta también `PERIODOS[].TIPO` (§3.2), `APLICA_A` (§2.1) y la referencia §2.3, que dice «Tipo: lista (Docente / Coordinador)».
   - D.1.PAR.1: `Marcela Torres · CC 52.118.904 · Docente orientador · En propiedad y en carrera · 9,0 · Sí · En seguimiento`
   - D.5.PRO.2: `Acompañamiento socioemocional y vocacional	Funcional	Docente orientador	—	2`
2. **`ED_ESTADO_ETAPA` · el estado de una etapa que aún no empieza se llama «Programada», no «Pendiente».** Además, sus pendientes llegan vacíos («—»).
   - D.1.CIC.5: `Notificación y recursos	25/11 – 18/12/2026	Programada	—`
3. **`ED_AREA_GESTION` · agregar «Administrativa»** (B.1).
4. **`ED_TIPO_EVIDENCIA` · en las tablas aparece «Observación de clase», no «Observación».** Ninguna pantalla muestra «Observación» sola. Valores vistos: Planeación, Observación de clase, Seguimiento.
   - D.2.FIC.3: `22/05/2026	Observación de clase	Gestión académica; Comunicación	Registro de la visita al grupo 7A	Carmen Medina (apoyo)`
5. **`ED_NIVEL_DESEMPENO` · agregar los rangos** (responde la pregunta 7, ver C).
   - D.2.DOC.1: `Escala: Sobresaliente 90 a 100 · Satisfactorio 60 a 89 · No satisfactorio 1 a 59.`
6. **Origen de una versión de la valoración (§5, `origen`)** · las etiquetas visibles son «Valoración registrada» y «Ajustada por el recurso». Basta con documentar esos textos para `REGISTRADA`/`AJUSTADA`.
   - D.3.REC.5: `Versión 2 / Vigente	Ajustada por el recurso	12/12/2026	78,0	74,4	76	Satisfactorio` · `Versión 1	Valoración registrada	25/11/2026	78,0	69,9	73	Satisfactorio`

### A.2 §2.1 Protocolos

7. **`area_gestion` puede ser nula en una competencia funcional.** El contrato dice «area_gestion (solo funcionales)», que da a entender que toda funcional la tiene.
   - D.5.PRO.2: `Acompañamiento socioemocional y vocacional	Funcional	Docente orientador	—	2`
8. **Peso relativo: los ejemplos de la pantalla son enteros pequeños (1 y 2), no porcentajes.** El ejemplo del contrato usa `"PESO": 20`. D.2.DOC.1 llama al campo «Peso relativo», con valor 1. Conviene definir el rango (sigue abierta la pregunta 9).
   - D.5.PRO.2: `Gestión académica	Funcional	Docente, Coordinador	Académica	2` · `Liderazgo	Comportamental	Docente, Coordinador, Rector	—	1`
9. **El descriptor no aparece en la pantalla.** La tabla de competencias de D.5.PRO.2 solo trae Nombre, Tipo de competencia, Aplica a, Área de gestión y Peso. `descriptor` queda solo por la nota de la guía.
10. **Nombres de columnas y campos:** «Vigente desde» (no «Desde») y «Usado en ciclos» (D.5.PRO.1, D.5.PRO.2). El protocolo inactivo del ejemplo tiene versión 0 (`Protocolo CNSC	0	Circular 2024-15	01/01/2024	2	Inactivo`). Conviene confirmar si el back admite versión 0.

### A.3 §2.2 Cronograma

11. **Nombre de la etapa: de 3 a 60 caracteres.**
    - D.5.CRO.2 y D.5.CRO.2a: `Nombre` / `De 3 a 60 caracteres.`
12. **Las etapas únicas llegan sin nombre («—»).** El ejemplo del contrato pone `"nombre": "Valoración final"`; la pantalla deja vacío el nombre de Planeación, Valoración final y Notificación y recursos. Conviene aclarar si `nombre` es opcional o nulo en esas etapas.
    - D.5.CRO.1: `Planeación	—	03/02/2026	28/02/2026	—` · `Valoración final	—	10/11/2026	30/11/2026	60 %`
13. **Validación nueva al publicar un cambio:** las etapas cerradas no se cambian y las que están en curso no se acortan.
    - D.5.CRO.3: `Cambiar fechas o pesos después genera una versión nueva y avisa a evaluadores y evaluados de los ciclos abiertos; las etapas cerradas no se cambian ni se acortan las que están en curso.`

### A.4 §3 Ciclos y participantes

14. **§3.1 `GET /ciclos/:id` · cada etapa del avance trae su nombre** (Seguimiento I, Seguimiento II) y estado `PROGRAMADA` (punto 2). En la misma tabla, la intermedia aparece con el nombre del tipo («Valoración intermedia»), mientras que en el cronograma se llama «Valoración I». Falta definir cuál de los dos se muestra.
    - D.1.CIC.5: `Seguimiento I	01/06 – 30/06/2026	Terminada	0` · `Valoración intermedia	01/10 – 15/10/2026	Terminada	0`
15. **§3.2 Participantes · el documento va con su tipo** («CC 79.445.120»). El contrato manda `documento: "1098765432"` sin tipo. Agregar `tipo_documento` (o el documento ya formateado). Pasa igual en la ficha (D.2.FIC.1 `Juan Ramírez · CC 79.445.120`).
16. **§3.2 Excluir · el aviso a la persona lleva el motivo.**
    - D.1.PAR.4: `La evaluación pasará a Excluida del ciclo y se avisará a la persona con el motivo.`
17. **§3.3 Reabrir · falta un endpoint de conteo para el modal**, como `GET /ciclos/:id/cierre` del cierre. Por ejemplo `GET /ciclos/:id/reapertura` con `sin_terminar` y `en_firme`.
    - D.1.REC.4: `Sin terminar: 3` · `En firme, sin cambios: 28`
18. **§3.3 Ciclo de rectores · faltan la cabecera del ciclo y su estado vacío.** La vista muestra el ciclo con estado («Ciclos — Ciclo de rectores 2026 · Abierto») y, si no hay ciclo, un estado vacío. `POST /ciclos-rectores/query` solo trae filas. Agregar `GET /ciclos-rectores/actual` (año, calendario, estado) o equivalente.
    - D.1.REC.5: `Ciclos — Ciclo de rectores` / `Programado` / `No hay un ciclo de rectores abierto.`
19. **§3.3 `POST /ciclos-rectores/query` · falta el cuerpo con filtros.** La pantalla muestra el chip `Estado: Todos` (D.1.REC.1).
20. **§3.3 Asignar superior jerárquico · el modal muestra «Evaluadores de rectores del ciclo» (solo lectura).** Ningún endpoint del contrato entrega ese dato.
    - D.1.REC.7: `Evaluadores de rectores del ciclo`
21. **§3.3 Asignar evaluador de rectores y superior jerárquico · ayudas que son reglas del back.**
    - D.1.REC.6: `Solo usuarios con rol territorial.` (en el ejemplo, el evaluador es «Jorge Salazar · Supervisor territorial»).
    - D.1.REC.7: `Solo usuarios con rol territorial y distintos del evaluador de cada caso.`
    - El campo «Acto de designación» sí está dibujado, con contador `0 / 200`, en las dos pantallas. La referencia §2.2 dice «solo en nota».

### A.5 §4 Evaluaciones y ficha

22. **§4.1 Listado · Reasignar se abre desde el listado.** D.2.FIC.9 dibuja el modal «Reasignar al evaluador» sobre la vista «Evaluaciones», no sobre la ficha. Agregar `reasignar_evaluador` a `puede` de cada fila del listado; hoy solo está en la ficha.
    - D.2.FIC.9: `Evaluaciones … Reasignar al evaluador / El evaluador anterior perderá el acceso a la evaluación de Juan Ramírez.`
23. **§4.1 Nombres de columnas:** «Tipo de evaluado», «Fecha límite» y «Pendientes» (no «Tipo», «Límite», «Pend.», como dice la referencia §5). Menú ⁞ visto en D.2.LIS.3: `Abrir ficha · Registrar seguimiento · Aportar evidencia · Registrar valoración final · Anular evaluación`.
24. **§4.2 `pestanas` · el evaluador también recibe `VALORACION_PRELIMINAR`.** El contrato solo la nombra para el apoyo, y el ejemplo de `pestanas` no la trae.
    - D.2.FIC.1 (evaluador): `Resumen · Compromisos · Evidencias · Seguimientos · Valoración preliminar · Valoración`
25. **§4.2 `pestanas` · el prototipo se contradice sobre cuándo aparecen Notificación y Plan.** En D.2.FIC.1 a FIC.6a, con la evaluación En seguimiento, no aparecen. En D.2.FIC.20a, 20b, 20c, 5a-bis y 5b, también En seguimiento, sí: `En seguimiento … Valoración preliminar · Valoración · Notificación y recursos · Plan de desarrollo`. El contrato dice «solo después de registrar la valoración final». Hay que confirmarlo.
26. **§4.2 Resumen:** la etiqueta es «Apoyo del evaluador» y el evaluador se muestra con su cargo entre paréntesis (`Martha López (rector)`). `pendientes` se muestra como cantidad más descripción: `2 (un seguimiento y una evidencia por aportar)` (D.2.FIC.1). Conviene que el back mande la cantidad además de la lista.
27. **§4.2 `plan_anterior` · agregar el ciclo del plan y la competencia «a fortalecer».**
    - D.2.FIC.1a: `Seguimiento del plan del año anterior` / `Plan de desarrollo del ciclo 2026` / `Nivel del ciclo anterior No satisfactorio` / `Estado del plan Concertado` / columnas `Competencia a fortalecer · Acción · Fecha límite · Estado de la acción`.
28. **§4.5 Seguimientos · el GET debe incluir los ítems del cronograma sin registrar, con su fecha `hasta`.**
    - D.2.FIC.4 y D.2.FIC.14: `Seguimiento II · hasta el 30/09/2026` / `Aún no registrado`
    - El modal del evaluador (D.2.FIC.14) muestra además «Observaciones del apoyo» en solo lectura: `Las registra el apoyo del evaluador.`
29. **§4.6 Valoración · cada competencia necesita `area_gestion`.** La pantalla muestra «tipo · área» debajo del nombre (también en la preliminar y en el ajuste).
    - D.2.FIC.5: `Gestión académica / Funcional · Académica` · `Gestión administrativa / Funcional · Administrativa` · `Liderazgo / Comportamental`
30. **§4.6 · la calificación de cada valoración lleva decimales** (ver C, pregunta 6). D.2.DOC.1: `Valoración I	01/10 – 15/10/2026	40 %	78,00` · `Valoración final	10/11 – 30/11/2026	60 %	82,00`. D.2.FIC.5 la muestra entera (`Calificación de esta valoración 82`). El campo `calificacion` del ejemplo (82) debería admitir decimales.
31. **§4.8 Notificación personal · regla de «Asistió»:** solo se registra después de la fecha de la citación. El campo se llama «Fecha y hora de la citación».
    - D.2.FIC.7: `Asistió — Se registra después de la fecha de la citación.`
32. **§4.8 Notificación electrónica · `autorizada_el` lleva hora.** El correo aparece como «Correo de envío».
    - D.2.FIC.7b: `Autorización del evaluado / Autorizada / 28/11/2026 · 09:12` / `Correo de envío`
33. **§4.8 PDF del edicto · la pestaña por edicto tiene el botón «Edicto (PDF)» en la cabecera**, en lugar de «Protocolo (PDF)» (D.2.FIC.7a). El contrato ya tiene `POST /reportes/ed-edicto`; solo falta saber cuándo se ofrece.
34. **§4.8 Contenido del PDF del protocolo (D.2.DOC.1).** Además de lo descrito, lleva: Condición de vinculación, Establecimiento, fechas de cada valoración, «Peso relativo» por competencia, la escala del nivel y el pie `Documento reservado: solo evaluador y evaluado`. La cabecera dice `Ciclo 2026 · Calendario A · Protocolo CNSC, versión 1`.
35. **§4.8 Contenido del edicto (D.2.DOC.2):** `Días de fijación	10 días hábiles	Efecto	La notificación se surte al desfijar el edicto.` La firma es `Rector · Quien notifica`.
36. **§4.9 Plan · Responsable es texto libre** (en la captura de D.2.FIC.17 es un campo de texto con «Juan Ramírez»), y el estado de la acción se muestra en solo lectura como «Pendiente». Coincide con el contrato; no hay cambio.

### A.6 §5 Recursos y solicitudes

37. **`POST /recursos/query` · falta el cuerpo con filtros.** La pantalla tiene el buscador «Buscar por nombre» (en la captura) y el chip `Estado: Presentado` (D.3.REC.1). La referencia §5 decía «ND (no se describen buscador ni filtros)».
38. **`presentado` es fecha y hora en el detalle** (`Presentado 03/12/2026, 10:42`, D.3.REC.2) y solo fecha en la lista (`03/12/2026`, D.3.REC.1). `resuelto` también lleva hora (`12/12/2026, 15:10`, D.3.REC.5).
39. **`GET /recursos/:id` · `resuelve` debe traer nombre y función de quien resolvió**, no solo `EVALUADOR`/`SUPERIOR`.
    - D.3.REC.5: `Resuelve / Martha López (evaluador)`
40. **Estado de la apelación:** las pantallas solo muestran «Presentado» y «Resuelto», también en la apelación (D.3.REC.2a: `Apelación … Presentado`). No aparece «Resuelta». La referencia §3 y la duda 27 quedan sin respaldo en pantalla.
41. **`POST /solicitudes/query` · falta el cuerpo con filtros** (chip `Estado: Todos`, D.3.SOL.1). La columna `evaluador` no aparece cuando quien consulta es el evaluador (D.3.SOL.3: `Evaluado · Tipo de solicitud · Presentada · Estado`). En D.3.SOL.2 el campo se llama «Evaluador sustituto», no «Sustituto».

### A.7 §6 Consolidado

42. La columna se llama «Evaluaciones en firme» (D.4.CON.2, D.8.EXP.1, D.8.EXP.2). La avance usa los nombres completos: `En seguimiento · Valorada · Notificada · En recurso · En firme · Excluida` (D.4.CON.1). No cambia campos.

### A.8 §7 Mi evaluación

43. **Pestañas propias de Mi evaluación:** `Resumen · Compromisos · Evidencias · Seguimientos · Valoración · Plan de desarrollo · Evaluaciones anteriores`. Aparecen siempre, también En seguimiento (D.6.MIE.1), y nunca hay pestaña «Notificación y recursos». Agregar `ANTERIORES` a `pestanas` y aclarar que `PLAN` sí aparece En seguimiento para el evaluado.
44. **Resumen del evaluado · agregar los resúmenes de seguimientos y compromisos.**
    - D.6.MIE.1: `Evaluador / Martha López (rector)` · `Seguimientos / Seguimiento I registrado el 12/06/2026` · `Compromisos / 1 concertado, 1 por aceptar`
45. **Botón «Ver protocolo (PDF)» para el evaluado notificado** → `puede.descargar_protocolo` (D.6.MIE.2).
46. **`POST /mi-evaluacion/recursos` · tipos de archivo de los soportes:** también se admiten documentos de oficina. Responde la duda 23 de la referencia.
    - D.6.MIE.3: `Hasta 5 archivos de 10 MB: PDF, imágenes y documentos de oficina.`
47. **Recusación · se presenta En seguimiento y la pantalla la llama «solicitud sobre el evaluador».**
    - D.6.MIE.4: `Presentar solicitud sobre el evaluador / Tipo de solicitud / Causal y hechos 0 / 1000 / Hasta 3 archivos de 10 MB: PDF e imágenes.` · botón `Presentar solicitud`
48. **Solicitar la evaluación (D.6.MIE.5):** la pantalla solo muestra el botón «Solicitar la evaluación». No aparece el texto «Venció la etapa de Valoración final sin que se haya hecho.» que cita la referencia §5, y no hay ningún campo.
49. **Dato de ejemplo contradictorio:** D.6.MIE.2 muestra `Calificación final 82` para Juan Ramírez, mientras que D.2.FIC.5 y D.2.DOC.1 dan `Calificación final … 80` (82 es la de la valoración final). Hay que confirmar en el mock que `resultado.calificacion_final` es la final ponderada.

---

## B. Valores de listas nuevos

| Lista | Valores nuevos o distintos | Pantalla |
|---|---|---|
| Tipo de evaluado (`ED_TIPO_EVALUADO`) | **Docente orientador** | D.1.PAR.1–6, D.5.PRO.2 |
| Área de gestión (`ED_AREA_GESTION`) | **Administrativa** (además de Académica) | D.5.PRO.2, D.2.FIC.5, D.2.FIC.20, D.3.REC.4 |
| Estado de etapa (`ED_ESTADO_ETAPA`) | **Programada** (en lugar de Pendiente) | D.1.CIC.5 |
| Tipo de evidencia (`ED_TIPO_EVIDENCIA`) | «Observación de clase» en tablas; «Observación» sola no aparece | D.2.FIC.3, D.2.FIC.12, D.6.MIE.8 |
| Nivel de desempeño (rangos) | Sobresaliente 90 a 100 · Satisfactorio 60 a 89 · No satisfactorio 1 a 59 | D.2.DOC.1 |
| Origen de la versión de la valoración | «Valoración registrada», «Ajustada por el recurso» (+ marca «Vigente») | D.3.REC.5 |
| Resultado de la pauta (etapa 2) | Se observó · **Se observó parcialmente** (completo, no «parcial.») · **No aplica** | D.7.OBS.1 |
| Dirigida a (encuesta, etapa 2) | «**Acudientes de estudiantes menores**» (la referencia dice «Acudientes») | D.7.ENC.1, D.7.ENC.2 |
| Estado de la encuesta (etapa 2) | **Abierto** (además de Cerrado) | D.7.ENC.1 |
| Condición de vinculación | Sin valores nuevos (solo En propiedad y en carrera · En período de prueba) | D.1.PAR.1 |
| Motivo de exclusión del ciclo | Sin valores nuevos (solo «No cumple tres meses de servicio») | D.1.PAR.4 |
| Calendario | Sin valores nuevos (solo «A») | D.1.CIC.3, D.5.CRO.1 |

---

## C. Respuestas a preguntas abiertas

| N.º | Lo que muestra la pantalla | Cita |
|---|---|---|
| 1. Paso a En firme | **No lo responde.** Solo hay fechas de ejemplo, sin regla. | D.2.LIS.5: `Luisa Duarte	IE Central	2026	En firme	18/12/2026` · `Rosa Beltrán … 21/12/2026` · `Hugo Prieto … 22/12/2026`. D.6.MIE.11: `2025	IE Central	19/12/2025	Satisfactorio`. |
| 2. Anulada | **No lo responde.** Ninguna pantalla muestra un estado «Anulada», ni en listados ni en los conteos por estado (D.1.CIC.5, D.4.CON.1). Los modales solo dicen que deja de mostrarse. | D.2.LIS.4: `La evaluación se conserva y deja de mostrarse como resultado.` · D.2.LIS.6: `La evaluación está En firme. Se conserva para auditoría y deja de mostrarse como resultado.` |
| 3. Ciclo Programado | **No lo responde.** Se repite la contradicción: los modales dicen «Programado»; la cabecera de la vista de rectores sin ciclo también dice «Programado» junto a «No hay un ciclo de rectores abierto.» | D.1.CIC.3 y D.1.REC.5: `Estado / Programado` |
| 4. Quién excluye y cierra | **Respuesta parcial:** en el prototipo lo hace la misma sesión que abre el ciclo y agrega participantes (avatar «ML», Martha López, rectora y Administradora del establecimiento). No hay texto que lo diga como regla. | D.1.CIC.4 (`Cerrar el ciclo 2026`), D.1.PAR.4 (`Excluir a Pedro Gómez del ciclo`), en la misma vista que D.1.CIC.3 y D.1.PAR.3. |
| 5. Días hábiles | **Las pantallas se contradicen:** la misma fijación del 02/12/2026 con 10 días hábiles da desfijación el 17/12 en la ficha y el 16/12 en el edicto. El plazo de recurso desde el 02/12 vence el 16/12. | D.2.FIC.16a: `Fijación del edicto 02/12/2026` / `Desfijación del edicto 17/12/2026 (calculada)` · D.2.DOC.2: `Fecha de fijación	02/12/2026	Fecha de desfijación	16/12/2026` / `Días de fijación	10 días hábiles` · D.6.MIE.2: `notificada el 02/12/2026. Puede presentar recurso hasta el 16/12/2026.` |
| 6. Redondeo | **Respuesta casi completa:** la calificación de cada valoración se guarda con decimales y solo la final se redondea a entero. En el PDF va con dos decimales y en recursos con uno; la ficha la muestra entera. | D.2.DOC.1: `78,00` / `82,00` y `Calificación final	80` · D.3.REC.5: `78,0	74,4	76` · D.3.REC.4: `69,9 → 74,4` / `73 → 76` · D.2.FIC.5: `Calificación de esta valoración 82` |
| 7. Rangos del nivel | **Respondida.** Los ejemplos cuadran (88 → Satisfactorio, 80 → Satisfactorio, 55 → No satisfactorio). | D.2.DOC.1: `Escala: Sobresaliente 90 a 100 · Satisfactorio 60 a 89 · No satisfactorio 1 a 59.` |
| 8. Listas incompletas | **Respuesta parcial:** Área de gestión suma «Administrativa»; Tipo de evidencia muestra «Observación de clase»; Condición de vinculación, Motivo de exclusión y Calendario no traen valores nuevos. Aparece además un tipo de evaluado nuevo: «Docente orientador» (ver B). | D.5.PRO.2, D.2.FIC.3, D.1.PAR.1 |
| 9. Longitudes y rangos | **Respuesta parcial:** nombre de etapa de 3 a 60; grupo mínimo de 3 a 20 (confirmado); el puntaje sugerido y el sustento muestran el rango en la etiqueta; el acto de designación hasta 200. No se ven mínimos para los motivos de anular, reasignar, recurso ni solicitud (solo contadores 0/500, 0/3000, 0/1000), ni rangos del peso relativo o de los días. | D.5.CRO.2: `De 3 a 60 caracteres.` · D.5.PAR.1: `Entre 3 y 20.` · D.2.FIC.20: `* Puntaje sugerido (1 a 100)` / `* Sustento (20 a 1000 caracteres)` / `114 / 1000 · mínimo 20` · D.1.REC.6: `Acto de designación 0 / 200` |
| 10. Aportar evidencia Notificada | **Confirma la contradicción:** Mi evaluación notificada sigue ofreciendo el botón. | D.6.MIE.2: `Notificada … Presentar recurso · Presentar solicitud sobre el evaluador · Aportar evidencia · Ver protocolo (PDF)` |
| 11. Código D.2.FIC.5a repetido | **Confirmado:** `D.2.FIC.5a.txt` y `D.2.FIC.5a-bis.txt` son idénticos y traen las dos pantallas (Observaciones generales de Sandra Pineda, y el borrador de Juan Ramírez tras copiar la preliminar). | D.2.FIC.5a: `Observaciones generales 0 / 2000` … `Se copió la valoración preliminar de Carmen Medina a su borrador. / Deshacer` |
| 12. Etapa de compromisos | **No lo responde.** El cronograma tiene Planeación del 03/02 al 28/02/2026, y los compromisos de ejemplo tienen revisión el 30/06 y el 30/09/2026. | D.5.CRO.1, D.2.FIC.2 |
| 13. Reposición en el ciclo de rectores | **No lo responde.** Todos los recursos de ejemplo son de docentes. | D.3.REC.1 |

---

## D. Textos literales nuevos

Textos de la interfaz que la referencia no recoge o recoge distinto.

| Pantalla | Texto |
|---|---|
| D.1.CIC.4 | «Hay 9 evaluaciones sin terminar. Al cerrar el ciclo no se podrán agregar participantes; esas evaluaciones siguen su curso.» |
| D.1.PAR.3 | «Queda en el historial del ciclo.» (ayuda del Motivo de la inclusión; también en D.1.PAR.6) |
| D.1.PAR.4 | «La evaluación pasará a Excluida del ciclo y se avisará a la persona con el motivo.» · «Hasta 3 archivos de 10 MB: PDF e imágenes.» |
| D.1.PAR.6 | «La evaluación pasará de Excluida del ciclo a En seguimiento y se avisará a la persona.» |
| D.1.REC.4 | «El ciclo pasará de Cerrado a Abierto solo para las evaluaciones que no están En firme.» · «Sin terminar: 3» · «En firme, sin cambios: 28» |
| D.1.REC.5 | Estado vacío: «No hay un ciclo de rectores abierto.» |
| D.1.REC.6 | «Se asigna a los rectores de estos establecimientos.» · «Solo usuarios con rol territorial.» |
| D.1.REC.7 | «Solo usuarios con rol territorial y distintos del evaluador de cada caso.» |
| D.2.FIC.1 | «2 (un seguimiento y una evidencia por aportar)» |
| D.2.FIC.4 / D.6.MIE.9 | «Las registra el evaluado.» · «Las registra el apoyo del evaluador; el evaluado las ve.» · «Aún no registrado» |
| D.2.FIC.14 | «Las registra el apoyo del evaluador.» (en el modal del evaluador) |
| D.2.FIC.14a | «La escribe el evaluador.» |
| D.2.FIC.5 | «Borrador: solo lo ve el evaluador» (la referencia: «Borrador: solo evaluador») · «Calificación final (con la Valoración I: 78)» |
| D.2.FIC.5a-bis | Aviso: «Se copió la valoración preliminar de Carmen Medina a su borrador.» + «Deshacer» |
| D.2.FIC.5b | Aviso: «Se restauró su borrador anterior.» |
| D.2.FIC.6 | Título: «Registrar la valoración final de Juan Ramírez» |
| D.2.FIC.6a | «… La evaluación sigue En seguimiento.» |
| D.2.FIC.7 | «Se registra después de la fecha de la citación.» · «Un archivo PDF de 10 MB.» |
| D.2.FIC.16 | «Citación: 02/12/2026, 09:00 · Rectoría» |
| D.2.FIC.16b | «Pasa a Notificada cuando el evaluado abre el enlace (en 5 días hábiles).» · «Envío: Correo con enlace, sin calificaciones» |
| D.2.FIC.20 | Contador: «114 / 1000 · mínimo 20» |
| D.2.FIC.20c | «Si ya había escrito un borrador, se reemplaza; podrá deshacerlo justo después.» |
| D.2.DOC.1 | «Escala: Sobresaliente 90 a 100 · Satisfactorio 60 a 89 · No satisfactorio 1 a 59.» · «Protocolo de evaluación de desempeño · Documento reservado: solo evaluador y evaluado» |
| D.2.DOC.2 | «El rector de la Institución Educativa IE Central hace saber que no fue posible notificar personalmente el resultado de la evaluación anual de desempeño laboral del funcionario que se identifica abajo, y por eso se notifica por edicto, que se fija en un lugar visible del establecimiento.» · «La notificación se surte al desfijar el edicto.» · «Contra la evaluación proceden los recursos de reposición y apelación, que se presentan en Mi evaluación dentro del plazo para interponer recursos, contado desde la notificación.» |
| D.2.LIS.6 | «Hasta 3 archivos de 10 MB: PDF e imágenes.» |
| D.3.REC.2b | «Al resolver se abre la valoración ajustada: la versión anterior se conserva y se avisa al evaluado, sin calificaciones.» |
| D.5.CRO.2 | «De 3 a 60 caracteres.» |
| D.5.CRO.3 | «Cronograma v2 · Calendario A · Protocolo CNSC · v1. Al publicarlo, los establecimientos pueden abrir su ciclo con estas fechas y no las pueden modificar.» · «… las etapas cerradas no se cambian ni se acortan las que están en curso.» |
| D.5.PAR.1 | «Entre 3 y 20.» |
| D.6.MIE.1 | «Recibirá por correo un enlace, sin calificaciones. La evaluación pasa a Notificada cuando abra el enlace. Puede apagarlo cuando quiera.» · «Seguimiento I registrado el 12/06/2026» · «1 concertado, 1 por aceptar» |
| D.6.MIE.2 / 10 / 18a | «Su evaluación fue notificada el 02/12/2026. Puede presentar recurso hasta el 16/12/2026.» (la referencia cita para MIE.10 solo «Su evaluación fue notificada el 02/12/2026.») |
| D.6.MIE.3 | «Hasta 5 archivos de 10 MB: PDF, imágenes y documentos de oficina.» |
| D.6.MIE.4 | Título «Presentar solicitud sobre el evaluador» · botón «Presentar solicitud» |
| D.6.MIE.12 | Etiqueta «Disponible hasta» (la referencia: «Hasta») |
| D.7.SIS.1 | «El sistema tiene un resumen de su enseñanza para usar como evidencia. Revíselo antes de decidir si lo adjunta.» · «Resumen de Seguimiento de la enseñanza · Período 2» · botón «Adjuntar como evidencia» (la referencia: «Adjuntar evidencia») |
| D.7.ENC.3 | Título «Encuesta sobre la enseñanza — Matemáticas · Juan Ramírez» |
| D.7.ENC.4 | Título «Encuesta a acudientes — Matemáticas · Juan Ramírez» |

Botones y acciones que la referencia no tiene:
- «Edicto (PDF)» en la cabecera de D.2.FIC.7a.
- «Ver protocolo (PDF)» en D.6.MIE.2.
- «Agregar participante» (no «+ Agregar») en D.1.PAR.1, lo que resuelve la duda 8 de la referencia.
- Columnas «Vigente desde» y «Usado en ciclos» en D.5.PRO.1.
- «Fecha de la observación» en D.7.OBS.1.
- «Fecha de apertura» y «Fecha de cierre» en D.7.ENC.2.
- Columna «Docente evaluado» en D.7.ENC.1.

---

## E. Diferencias con el inventario

| Código | Inventario | Pantalla |
|---|---|---|
| D.6.MIE.4 | «Mi evaluación — recusar al evaluador» | El modal se titula «Presentar solicitud sobre el evaluador» y el botón dice «Presentar solicitud». |
| D.2.FIC.9 | «Ficha — reasignar al evaluador» | El modal «Reasignar al evaluador» está sobre el **listado «Evaluaciones»**, no sobre la ficha. |
| D.1.PAR.2a | «Participantes — menú ⁞ de una persona excluida» | El menú «Ver participante · Reincorporar al ciclo» está abierto en la fila de **Marcela Torres (En seguimiento)**, no en la de Pedro Gómez (Excluida del ciclo); se ve en la captura. Lo mismo pasa en el fondo de D.1.PAR.6. |
| D.2.FIC.5a | «Ficha — Valoración: Observaciones generales» | `D.2.FIC.5a.txt` y `D.2.FIC.5a-bis.txt` son idénticos: cada uno trae las dos pantallas. |
| D.1.REC.5 | «Ciclos — abrir el ciclo de rectores» | Coincide; además, el fondo muestra el estado vacío «No hay un ciclo de rectores abierto.» con el estado «Programado» en la cabecera. |

Las marcas NUEVA y MODIFICADA de las 116 pantallas coinciden con la columna «Cambio» del inventario.

---

## F. Pantallas sin diferencias relevantes

D.1.CIC.1, D.1.CIC.2, D.1.CIC.3, D.1.PAR.5, D.1.REC.2, D.1.REC.3, D.2.FIC.2, D.2.FIC.2a, D.2.FIC.3a, D.2.FIC.8, D.2.FIC.8a, D.2.FIC.10, D.2.FIC.11, D.2.FIC.11a, D.2.FIC.12a, D.2.FIC.13, D.2.FIC.15, D.2.FIC.17, D.2.FIC.18, D.2.FIC.19, D.2.FIC.20d, D.2.LIS.2, D.2.LIS.4, D.3.REC.2, D.3.REC.2c, D.3.REC.3, D.3.REC.3a, D.3.REC.4, D.3.SOL.2, D.4.CON.1, D.4.CON.2, D.5.CRO.1a, D.6.MIE.6, D.6.MIE.7, D.6.MIE.7a, D.6.MIE.8, D.6.MIE.8a, D.6.MIE.10a, D.6.MIE.11, D.6.MIE.13, D.7.ENC.5, D.7.ENC.5a, D.7.SIS.2, D.8.EXP.1, D.8.EXP.2
