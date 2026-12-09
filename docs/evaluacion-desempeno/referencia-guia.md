# Evaluación del Desempeño — referencia de la guía (Sección 24)

Extraído de la Guía de Diseño UX, Sección 24 (prototipo del 04/12/2026). 111 pantallas con código D.\* (más un título suelto H.1.IND.1 en la línea 11). Las citas entre comillas son literales de la guía. «ND» = no definido en la guía.

Vistas del menú: Ciclos (D.1), Evaluaciones (D.2), Recursos y solicitudes (D.3), Consolidado (D.4), Configuración (D.5), Mi evaluación (D.6). Grupos que cuelgan de ellas sin agregar vistas: D.7 (etapa 2: pauta de observación, encuestas anónimas, evidencia del sistema; ocultas hasta que la etapa esté disponible) y D.8 (etapa 3: exportación estructurada, diseño provisional). Tarjetas del Inicio: Sección 23 (H.1.EVA.\*). Bitácora: submódulo Evaluación del Desempeño (B.1.EVA.1).

---

## 1. Reglas transversales

### 1.1 Reglas de interfaz del módulo (líneas 3–10)
| Regla | Enunciado (resumen fiel) |
|---|---|
| Reserva de la información (Regla 3) | «ninguna lista, exportación, aviso ni correo muestra calificaciones». La calificación y el nivel solo los ven el evaluador y el evaluado (este, desde que la evaluación está **Notificada**) y, en recursos o solicitudes, el **Superior jerárquico**. El Superadministrador y quien administra el establecimiento sin ser el evaluador **no ven evaluaciones**. |
| Funciones, no roles (Regla 10, Regla 2) | Apoyo del evaluador, Evaluador de rectores y Superior jerárquico son designaciones del proceso. El evaluador es el **rector por cargo**, no cualquiera con el rol Administrador del establecimiento. El texto dice «rector» y «coordinador» para cargos y nombres de rol para roles. |
| Alcance | El alcance de datos de **Evaluaciones** sale de la función de cada persona en cada caso, no de las asignaciones por Sede y Jornada. |
| Fechas y plazos (Regla 9) | Días hábiles administrativos, terminan a las 11:59 p. m.; no son días del Calendario Académico. D.5.PAR.1: «lunes a viernes, sin los festivos de la entidad». |
| Marcas | «Con solicitud sobre el evaluador» y «Plazo vencido» **no son estados**; van debajo del nombre o del estado. |
| Estados vacíos y confirmaciones | Los textos son los del informe (Secciones 3 a 10). |
| Menú | Ciclos, Evaluaciones, Recursos y solicitudes, Consolidado, Configuración (según permisos) y al final **Mi evaluación**, que se ve siempre, solo lo propio, y el establecimiento no puede ocultar. |

### 1.2 Reglas repetidas en las notas
- **Regla 3 (reserva)**: se repite en CIC.5 (el Administrador del establecimiento no ve calificaciones «aunque sea el rector»), LIS.1, LIS.5, DOC.1 (PDF con calificaciones solo para evaluador y evaluado, no se envía por correo), FIC.20d (aviso y Bitácora sin puntajes), REC.4/REC.5, ENC.5, EXP.1. Apoyo del evaluador «no califica ni ve valoraciones ni el plan».
- **Celdas reservadas (Regla 11 y 31)**: celdas con menos evaluaciones que el Grupo mínimo → «Reservado»; también la siguiente más pequeña si el total permite deducirla.
- **Encuestas**: resultados solo con 5 o más respuestas (D.7.ENC.5/5a).
- **Ningún aviso, correo ni edicto lleva calificaciones** (FIC.7, 16, 16a, 16b, DOC.2).
- **No se elimina**: ciclos (sin eliminar), evidencias (se retiran), evaluaciones (se anulan y se conservan), versiones de valoración (se conservan), protocolo usado (nueva versión o inactivar), parámetros (registro único).
- **Bitácora**: reapertura de ciclo (motivo, propuesta), acto de designación, retiro de evidencia, anulación En firme, envío de preliminar (sin puntajes), cambios de parámetros, adjuntar resumen del sistema (sin contenido).

### 1.3 Reglas numeradas citadas (enunciado corto inferido solo de su uso en la guía)
| Regla | Uso en la guía |
|---|---|
| 2 | Evaluador = rector por cargo, no el rol Administrador. |
| 3 | Reserva de calificaciones. |
| 4 | Participantes / elegibilidad (PAR.1, PAR.3, PAR.4, REC.5). |
| 5 | Cálculo de calificación y nivel (FIC.5, PRO.2, REC.4). |
| 6 | Congelar cronograma y protocolo al abrir ciclo; versiones. |
| 7 | Evidencias. |
| 9 | Plazos en días hábiles, 11:59 p. m. |
| 10 | Funciones del proceso (no roles). |
| 11 | Consolidado agregado / exportación. |
| 13 | Reasignación del evaluador. |
| 14 | Compromisos (concertación). |
| 16 | Seguimientos cualitativos. |
| 17 | Valoraciones (borrador, registro). |
| 18 | Notificación / visibilidad para el evaluado. |
| 19 | Recursos; versión anterior se conserva. |
| 20 | Solicitudes sobre el evaluador (impedimento/recusación); Superior jerárquico. |
| 21 | Plan de desarrollo. |
| 22 | Solicitar la evaluación (art. 12). |
| 23 | Ciclo de rectores. |
| 24 | Cronograma del ciclo. |
| 25 | Anulación. |
| 26 | Cierre / reapertura de ciclo. |
| 27 | Segunda No satisfactoria consecutiva; plan del año anterior. |
| 31 | Reserva de celdas en resultados agregados. |
| 37 | Valoración preliminar del apoyo. |

Artículos citados: art. 12 (solicitar evaluación), art. 24 (impedimento), art. 25 (seguimiento del plan anterior).

---

## 2. Entidades y campos

Convención: **Oblig.** = `*` en el boceto. «Calc.» = calculado; «SL» = solo lectura.

### 2.1 Ciclo (de establecimiento) — D.1.CIC.\*
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Establecimiento | lista | sí | solo sector Oficial donde la persona tiene Guardar en Ciclos | — | CIC.3 |
| Año | número | sí | ND | — | CIC.3 |
| Calendario | lista | sí | los que tienen cronograma publicado para ese año | — | CIC.3 |
| Cronograma | texto («Versión 2 · publicado el 15/01/2026») | — | — | SL, se congela al abrir | CIC.3 |
| Protocolo | texto («Protocolo CNSC · versión 1») | — | — | SL, se congela al abrir | CIC.3 |
| Estado | etiqueta (Programado / Abierto / Cerrado) | — | — | SL | CIC.3, CIC.1 |
| Partic., Valor., Notif., En firme, Excl. | número | — | — | calc. (cantidades) | CIC.1, REC.2 |
| Avance por etapa: Etapa, Fechas, Estado, Pendientes | tabla | — | — | calc. | CIC.5 |
| Participantes por estado (conteo por estado) | número | — | — | calc. | CIC.5 |
| Motivo de reapertura | texto | sí | Propuesta: 10 a 500 (contador 0/500) | — | REC.4 |
Cierre: modal de advertencia con conteo de evaluaciones sin terminar por estado (CIC.4); no lleva campos.

### 2.2 Ciclo de rectores — D.1.REC.1, REC.5–REC.7
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Año | número | sí | ND | — | REC.5 |
| Calendario | lista | sí | ND | — | REC.5 |
| Estado | etiqueta (Programado) | — | — | SL | REC.5 |
| Cronograma / Protocolo | texto | — | — | SL, se congelan | REC.5 |
| Evaluaciones que se generan | texto («15 rectores elegibles de 17 (sector Oficial)») | — | — | calc. (Propuesta) | REC.5 |
| **Asignar evaluador de rectores**: Asignar por | radio (Grupo de establecimientos / Rector) | sí | — | — | REC.6 |
| Establecimientos | lista múltiple (chips) | sí | ND | — | REC.6 |
| Rector (cuando Asignar por = Rector) | ND en boceto | — | — | — | REC.6 |
| Evaluador de rectores | lista (usuario con rol territorial) | sí | — | — | REC.6 |
| Acto de designación | texto | no | hasta 200 caracteres; queda en Bitácora | — | REC.6 (solo en nota) |
| **Asignar superior jerárquico**: Aplica a | radio (Ciclo de rectores 2026 / Ciclos de establecimientos) | sí | — | Propuesta | REC.7 |
| Superior jerárquico | lista (usuario territorial) | sí | nunca el evaluador del caso que resuelve | — | REC.7 |
| Evaluadores de rectores del ciclo | texto | — | — | SL | REC.7 |
| Acto de designación | texto | no | hasta 200 | — | REC.7 (solo en nota) |
Listado REC.1: Rector, Establecimiento, Evaluador de rectores, Estado.

### 2.3 Participante — D.1.PAR.\*
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Funcionario | lista (nombre · documento) | sí | — | — | PAR.3 |
| Condición de vinculación | lista | sí | — | — | PAR.3 |
| Períodos de servicio en el año | constructor repetible | sí | de 1 a 6 | — | PAR.3 |
| · Inicio | fecha | sí | dentro del año escolar | — | PAR.3 |
| · Fin | fecha | sí | dentro del año escolar | — | PAR.3 |
| · Tipo | lista (Docente / Coordinador) | sí | — | — | PAR.3 |
| Tipo de evaluado | texto | — | — | calc., SL | PAR.3, PAR.1 |
| Meses (acumulados) | número decimal (ej. 9,9) | — | — | calc., SL | PAR.3, PAR.1 |
| Elegible | Sí/No | — | — | calc., SL | PAR.3, PAR.1 |
| Motivo de la inclusión | textarea | sí | 10 a 500; queda en historial del ciclo | — | PAR.3 |
| Estado (de la evaluación) | etiqueta | — | — | SL | PAR.1 |
| **Exclusión**: Motivo de exclusión | lista «Motivo de exclusión del ciclo» | sí | — | — | PAR.4 |
| Soporte (exclusión) | archivo | sí | hasta 3 · 10 MB · PDF e imágenes | — | PAR.4 |
| **Reincorporación**: Motivo de la reincorporación | textarea | sí | Propuesta: 10 a 500 (contador 0/500); historial del ciclo | — | PAR.6 |
| Soporte de la reincorporación | archivo | sí | hasta 3 · 10 MB · PDF e imágenes | — | PAR.6 |
| **Designar apoyo**: Funcionarios | lista múltiple (chips) | sí | ND | — | PAR.5 |
| Alcance | radio (Todo el ciclo / Solo esta evaluación) | sí | — | — | PAR.5 |
Origen de la propuesta automática: funcionarios con «Estatuto docente = Decreto 1278 de 2002 y asignación activa durante el año». El Estatuto docente no se cambia desde este módulo.

### 2.4 Evaluación — D.2.LIS.\*, D.2.FIC.1, FIC.9
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Funcionario / Evaluado (nombre · documento) | texto | — | — | SL | LIS.1, FIC.1 |
| Tipo de evaluado | texto | — | — | SL | LIS.1, FIC.1 |
| Ciclo | número/texto | — | — | SL | LIS.1 |
| Establecimiento | texto | — | — | SL | LIS.5 |
| Estado | etiqueta | — | — | SL | LIS.1 |
| Etapa actual (+ «hasta el dd/mm/aaaa») | texto | — | — | calc. | LIS.1, FIC.1 |
| Límite | fecha | — | — | calc. | LIS.1 |
| Pend. / Pendientes | número | — | — | calc. | LIS.1, FIC.1 |
| Evaluador (nombre + cargo) | texto | — | — | SL | FIC.1 |
| Apoyo | texto | — | — | SL | FIC.1 |
| En firme desde | fecha | — | — | SL | LIS.5 |
| Marca «Con solicitud sobre el evaluador» | marca | — | — | calc. | LIS.1 |
| Marca «Seguimiento del plan del año anterior» | marca | — | — | calc. | FIC.1a |
| Bloque plan ciclo anterior: Nivel del ciclo anterior, Estado del plan, Competencia, Acción, Fecha límite, Estado de la acción | tabla | — | — | SL | FIC.1a |
| **Anular (evaluador / superior)**: Motivo | textarea | sí | contador 0/500 (mínimo ND) | — | LIS.4 |
| **Anular En firme (Adm. territorial)**: Motivo | textarea | sí | contador 0/500 | — | LIS.6 |
| Soporte de la decisión | archivo | sí | 3 archivos · 10 MB (PDF e imágenes) | — | LIS.6 |
| **Reasignar evaluador**: Evaluador sustituto | lista | sí | — | — | FIC.9 |
| Motivo | textarea | sí | contador 0/500 | — | FIC.9 |
| **Solicitar la evaluación** (evaluado) | botón, sin campos dibujados | — | — | — | MIE.5 |

### 2.5 Compromiso — D.2.FIC.2, 2a, 10, 11, 11a; D.6.MIE.7
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Competencia | lista (del protocolo congelado que aplica al tipo de evaluado) | sí | — | — | FIC.10 |
| Compromiso | textarea con contador | sí | 20 a 500 | — | FIC.10 |
| Evidencia esperada | texto | sí | 10 a 300 | — | FIC.10 |
| Fecha de revisión | fecha | no | dentro del año escolar | — | FIC.10 |
| Propuesto por (usuario y función) | texto | — | — | SL | FIC.2a, FIC.11 |
| Estado | etiqueta | — | — | SL | FIC.2 |
| **Decisión** | radio (Aceptar / Devolver con observaciones) | sí | ninguna marcada en 11a | — | FIC.11, 11a |
| Observaciones | textarea | sí solo si Devolver | 10 a 500 | — | FIC.11 |

### 2.6 Evidencia — D.2.FIC.3, 3a, 12, 12a, 13; D.6.MIE.8; D.7.SIS.2
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Tipo (de evidencia) | lista (Lista de Valores) | sí | — | — | FIC.12 |
| Fecha de la evidencia | fecha | sí | dentro del año escolar evaluado | — | FIC.12 |
| Competencias asociadas | lista múltiple (una o más del protocolo) | sí | ≥1 | — | FIC.12 |
| Descripción | textarea | sí | 10 a 500 | — | FIC.12 |
| Archivos | archivo | no | hasta 5 de 10 MB, sin ejecutables | — | FIC.12 |
| Aportada por (usuario y función) | texto | — | — | SL | FIC.12 |
| Retirada (estado implícito) | — | — | solo quien la aportó, antes de la valoración | — | FIC.13 |
Variante sistema (SIS.2): Tipo de evidencia fijo «Planeación o registro académico», Fecha (SL), «Competencias que sustenta» (oblig.), Descripción (oblig.).

### 2.7 Seguimiento — D.2.FIC.4, 14, 14a; D.6.MIE.9, 12
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Seguimiento (ítem del cronograma, ej. «Seguimiento II») | texto | — | — | SL | FIC.14 |
| Fecha | fecha | sí | dentro de las fechas de ese seguimiento | — | FIC.14 |
| Observaciones del evaluador | textarea | sí | 20 a 2000 | — | FIC.14 |
| Acuerdos | textarea | no | hasta 1000 | — | FIC.14 |
| Observaciones del apoyo | textarea | sí (en FIC.14a) | hasta 2000 | SL para evaluador | FIC.14a |
| Observaciones del evaluado | textarea | no marcado | hasta 1000; hasta el cierre de la etapa | — | MIE.12 |
| Hasta (cierre de la etapa) | fecha | — | — | SL | MIE.12 |
Cualitativo, sin puntajes; no se modifica (corrección = seguimiento nuevo).

### 2.8 Valoración — D.2.FIC.5, 5a, 6, 6a, 20, 20a; D.3.REC.4, REC.5
**Valoración (intermedia o final) del evaluador**
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Bloque/selector de valoración (nombre · peso % · estado Registrada/Borrador) | radio | — | aparece solo si hay valoraciones intermedias | SL | FIC.5 |
| Competencia | texto | — | — | SL | FIC.5 |
| Puntaje | número | sí (al registrar) | 1 a 100 | — | FIC.5 |
| Sustento | textarea | sí (al registrar) | 20 a 1000 | — | FIC.5 |
| Evidencias (asociadas) | lista múltiple de la carpeta | no | — | — | FIC.5 |
| Promedio funcional / comportamental | número 2 decimales | — | — | calc. | FIC.5 |
| Peso | % | — | — | SL (del cronograma) | FIC.5a |
| Calificación de esta valoración | número | — | — | calc. | FIC.5 |
| Calificación final | número | — | — | calc. | FIC.5 |
| Nivel de desempeño (global y por competencia) | texto | — | — | calc. | FIC.5 |
| Observaciones generales | textarea | no | hasta 2000 | — | FIC.5a |

**Valoración preliminar (apoyo)** — FIC.20/20a
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Puntaje (sugerido) | número | sí | 1 a 100 | — | FIC.20 |
| Sustento | textarea (≥3 líneas, contador debajo) | sí | 20 a 1000 | — | FIC.20 |
| Evidencias asociadas | lista múltiple (placeholder «Seleccione evidencias») | no | — | — | FIC.20 |
| Estado (borrador / Enviada) | etiqueta | — | — | SL | FIC.20, 20a |
| Autor y fecha de envío | texto | — | — | SL | FIC.20a |
No calcula promedios ni nivel; no aparece en evaluaciones de rectores.

**Valoración ajustada (recurso)** — REC.4
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Valoraciones que se ajustan | lista múltiple | sí | 1 a 3 según el ciclo | — | REC.4 |
| Decisión | texto («Modif.») | — | — | SL | REC.4 |
| Resumen antes → después (Valoración, Final, Nivel) | texto | — | — | calc. | REC.4 |
| Competencia / Anterior | texto / número | — | — | SL | REC.4 |
| Ajustado | número | sí | ND (se asume 1 a 100, no dicho) | — | REC.4 |
| Sustento del ajuste | textarea | sí | ND | — | REC.4 |
| Motivación de la decisión | textarea | sí | contador 0/3000 | — | REC.4 |

**Versiones de la valoración** — REC.5: Versión, Origen (Registrada / Ajustada), Fecha, Val. I, Val. final, Final, Nivel; marca «Vigente».

### 2.9 Notificación — D.2.FIC.7, 7a, 7b, 16, 16a, 16b; D.6.MIE.1
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Tipo de notificación | radio (Personal / Electrónica / Por edicto) | sí | Electrónica solo si el evaluado autorizó | — | FIC.7 |
| Fecha y hora (Personal) | fecha-hora | sí | ND | — | FIC.7 |
| Lugar (Personal) | texto | sí | ND | — | FIC.7 |
| Asistió (Personal) | lista («—» inicial; valor «Sí» nombrado) | no marcado | — | — | FIC.7 |
| Fecha de fijación (Edicto) | fecha | sí | — | — | FIC.7a |
| Desfijación (Edicto) | fecha | — | — | calc., no editable | FIC.7a |
| Autorización del evaluado (Electrónica) | etiqueta «Autorizada» + fecha | — | — | SL | FIC.7b |
| Correo (Electrónica) | texto con candado | — | — | SL | FIC.7b |
| Protocolo firmado | archivo | no | PDF, 10 MB | — | FIC.7 |
| **Autorizar la notificación electrónica** (evaluado) | interruptor (se puede apagar) | no | — | — | MIE.1 |

### 2.10 Plan de desarrollo y acción — D.2.FIC.8, 8a, 17, 18, 18a, 19; D.6.MIE.10, 10a, 13
**Plan**: Estado del plan (En concertación / Concertado / Cerrado); Nivel del ciclo anterior (FIC.1a).
**Acción**
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Competencia a fortalecer | lista (protocolo del ciclo) | sí | — | — | FIC.17 |
| Fecha límite | fecha | sí | posterior a la notificación | — | FIC.17 |
| Acción | textarea | sí | 10 a 500 | — | FIC.17 |
| Responsable | texto | sí | 3 a 100 | — | FIC.17 |
| Estado de la acción | lista | — | por defecto Pendiente; SL al proponer | SL al crear | FIC.17 |
| Concertación | etiqueta (Concertado / En concertación) | — | — | SL | FIC.8a |
| Decisión del evaluado | radio (Aceptar / Devolver con observaciones) | sí | — | — | MIE.13 |
| Observaciones | textarea | sí si Devolver | 10 a 500 | — | MIE.13 |
**Avance de la acción** (FIC.18, 18a)
| Acción | texto | — | — | SL | FIC.18 |
| Fecha | fecha | sí | posterior a la creación de la acción | — | FIC.18 |
| Estado de la acción | lista | sí | — | — | FIC.18 |
| Avance | textarea | sí | 10 a 1000 | — | FIC.18 |

### 2.11 Recurso — D.3.REC.\*; D.6.MIE.3
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Tipo de recurso | lista (Reposición / Apelación) | sí | — | — | MIE.3 |
| Motivos | textarea | sí | contador 0/3000 (mínimo ND) | — | MIE.3 |
| Soportes | archivo | no | hasta 5 · 10 MB (tipos ND) | — | MIE.3 |
| Presentado (fecha y hora) | fecha-hora | — | — | SL | REC.1, REC.2 |
| Resuelve | texto (Evaluador / Superior jerárquico; o nombre) | — | — | calc. | REC.1, REC.5 |
| Estado | etiqueta | — | — | SL | REC.1 |
| Marca «Plazo vencido» | marca | — | — | calc. | REC.1 |
| Decisión del recurso | radio (Confirma la evaluación / Modifica la evaluación), ninguna marcada | sí | — | — | REC.2, 2a |
| Motivación de la decisión | textarea | sí | contador 0/3000 | — | REC.2 |
| Resuelto (fecha) | fecha | — | — | SL | REC.5 |

### 2.12 Solicitud sobre el evaluador — D.3.SOL.\*; D.6.MIE.4
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Evaluación (impedimento) | lista | sí | evaluaciones donde es evaluador | — | SOL.3 |
| Tipo de solicitud | texto (Impedimento / Recusación) | — | — | SL (fijo según quién) | SOL.3, MIE.4 |
| Causal y hechos | textarea | sí | contador 0/1000 | — | SOL.3, MIE.4 |
| Soportes | archivo | no | 3 archivos · 10 MB · PDF e imágenes | — | SOL.3, MIE.4 |
| Presentada | fecha | — | — | SL | SOL.1 |
| Estado | etiqueta | — | — | SL | SOL.1 |
| Decisión | radio (Aceptada / Rechazada) | sí | — | — | SOL.2 |
| Sustituto | lista | sí (si Aceptada) | nunca el evaluador anterior ni el evaluado | — | SOL.2 |
| Motivación | textarea | sí | contador 0/1000 | — | SOL.2 |

### 2.13 Protocolo y competencia — D.5.PRO.1, PRO.2
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Nombre | texto | sí | ND | — | PRO.2 |
| Versión | número | sí | ND | — | PRO.2 |
| Acto (de adopción) | texto | sí | ND | — | PRO.2 |
| Desde | fecha | sí | — | — | PRO.2 |
| Usado (en cuántos ciclos) | número | — | — | calc. | PRO.1 |
| Estado | etiqueta (Activo / Inactivo) | — | — | — | PRO.1 |
| Competencias | constructor repetible | sí | 1 a 50 | — | PRO.2 |
| · Nombre | texto | ND | ND | — | PRO.2 |
| · Tipo | lista (Funcional / Comportamental) | ND | — | — | PRO.2 |
| · Aplica a | selector múltiple (Docente, Coordinador, Rector) | ND | — | — | PRO.2 |
| · Área (de gestión) | lista | solo funcionales | — | — | PRO.2 |
| · Descriptor | texto | ND | ND (no dibujado) | — | PRO.2 (nota) |
| · Peso (relativo) | número | ND | ND; pondera dentro de su tipo | — | PRO.2 |
Validación: por cada tipo de evaluado, al menos una funcional y una comportamental.

### 2.14 Cronograma y etapa — D.5.CRO.\*
| Campo | Tipo | Oblig. | Límites | Calc./SL | Pantalla |
|---|---|---|---|---|---|
| Año | número | sí | — | — | CRO.1 |
| Calendario | lista | sí | — | — | CRO.1 |
| Protocolo | lista (nombre · versión) | sí | — | — | CRO.1 |
| Etapas del ciclo | tabla repetible | sí | Seguimiento ≤3, Valoración intermedia ≤2, demás 1; Planeación opcional | — | CRO.1 |
| Versión | número | — | — | SL/calc. | CRO.1 |
| Estado | radio (Borrador / Publicado) | sí | SL tras publicar | — | CRO.1 |
| **Etapa**: Etapa | lista | sí | — | — | CRO.2 |
| Nombre | texto | sí | ND | — | CRO.2 |
| Fecha de inicio / Fecha de fin | fecha | sí | no se traslapan (salvo Notificación y recursos con Valoración final) | — | CRO.2 |
| Peso en la calificación final (%) | número | sí solo en valoraciones | suman 100 | «No aplica a esta etapa» en las demás | CRO.2, 2a |

### 2.15 Parámetros — D.5.PAR.1 (registro único de la instalación)
| Campo | Tipo | Oblig. | Valor de ejemplo | Límites |
|---|---|---|---|---|
| Días para resolver recursos | número | sí | 15 | ND |
| Días para decidir un impedimento | número | sí | 5 | ND |
| Días para decidir una recusación | número | sí | 10 | ND |
| Plazo para interponer recursos | número | sí | 10 | ND |
| Días para abrir la notificación electrónica | número | sí | 5 | ND |
| Días de fijación (del edicto) | número | sí | 10 | ND; «por validar con la SED» |
| Días del recordatorio de recurso | número | sí | 10 | ND |
| Grupo mínimo de resultados («Grupo mínimo para mostrar resultados») | número | sí | 5 | 3 a 20 |
Cada cambio queda en Bitácora y no altera plazos de recursos ya presentados.

### 2.16 Consolidado — D.4.CON.1, CON.2; D.8.EXP.1, EXP.2
- **Avance** (CON.1): Establecimiento, Ciclo, Seguim., Valor., Notif., Recurso, En firme, Excluida (cantidades).
- **Resultados agregados** (CON.2): Agrupar por (lista), Establecimiento (u otra agrupación), En firme, Sobresaliente, Satisfactorio, No satisfactorio; celdas «Reservado».
- **Exportación estructurada** (EXP.1, provisional): Ciclo (lista, oblig.), Establecimientos (lista, oblig., «Todos los de mi alcance»), Agrupar por (lista, oblig.), Formato (radio Excel (.xlsx) / CSV (.csv), oblig.), Grupo mínimo para mostrar resultados (SL).
- **Vista previa** (EXP.2): Ciclo, Código DANE, Establecimiento, En firme, Sobres., Satisf., No satisf.

### 2.17 Etapa 2 (D.7) — entidades adicionales
- **Pauta de observación de clase** (OBS.1, campos «Propuesta»): Fecha* (fecha), Grupo* (lista), Área* (lista), Observador (SL), por criterio: Resultado* (lista), Comentario (texto); Observaciones generales (0/2000). Se guarda como evidencia tipo «Observación de clase».
- **Encuesta aplicada** (ENC.1–2, «Propuesta»): Encuesta* (lista del protocolo), Dirigida a* (radio), Docentes evaluados* (lista múltiple), Apertura* (fecha), Cierre* (fecha), Destinatarios (calc.). Listado: Encuesta, Dirigida a, Docente, Abre, Cierra, Respuestas («24 de 31»), Estado; marca «Menos de 5 respuestas».
- **Respuesta anónima** (ENC.3–4): por afirmación Respuesta* (radio de 4); Comentarios (0/500, opcional); acudiente: selector Estudiante.
- **Resultados agregados de encuesta** (ENC.5): Respuestas, Cierre, % por opción y afirmación; pestañas Estudiantes / Acudientes.
- **Resumen del sistema** (SIS.1): Indicador / Valor (Ejecuciones programadas / en curso; Ejecuciones por calificar / retrasadas; Resultados registrados · Asistencias pendientes).

---

## 3. Listas de valores

| Lista | Valores que aparecen | Pantallas |
|---|---|---|
| Estado de la evaluación | En seguimiento, Valorada, Notificada, En recurso, En firme, Excluida del ciclo (abreviado «Excluida»). Anulada: no aparece como nombre de estado (ver §7) | CIC.4, CIC.5, PAR.\*, LIS.\*, CON.1 |
| Estado del ciclo | Programado, Abierto, Cerrado | CIC.1, CIC.3, REC.5 |
| Estado de etapa (avance) | Terminada, En curso (otros ND) | CIC.5 |
| Etapa (tipo de etapa del cronograma) | Planeación, Seguimiento, Valoración intermedia, Valoración final, Notificación y recursos | CIC.5, CRO.1, CRO.2 |
| Tipo de evaluado | Docente, Coordinador, Rector | PAR.3, PRO.2, REC.\* |
| Condición de vinculación | «En propiedad y en carrera», «En período de prueba» (abreviado «Prueba»). Lista completa ND | PAR.1, PAR.3 |
| Motivo de exclusión del ciclo | solo «No cumple tres meses de servicio»; resto ND | PAR.4 |
| Elegible | Sí, No | PAR.1 |
| Alcance del apoyo | Todo el ciclo, Solo esta evaluación | PAR.5 |
| Asignar por (evaluador de rectores) | Grupo de establecimientos, Rector | REC.6 |
| Aplica a (superior jerárquico) | Ciclo de rectores [año], Ciclos de establecimientos | REC.7 |
| Con pendientes (filtro) | Sí (otros ND; se asume No/Todos) | LIS.2 |
| Tipo de evidencia | Planeación, Observación, Seguimiento (en tablas); «Observación de clase» (OBS.1); «Planeación o registro académico» (SIS.2). Lista completa ND | FIC.3, FIC.12, OBS.1, SIS.2 |
| Estado del compromiso | En concertación, Concertado (devuelto: nombre ND) | FIC.2, FIC.10 |
| Decisión sobre compromiso / acción | Aceptar, Devolver con observaciones | FIC.11, MIE.13 |
| Tipo de competencia | Funcional, Comportamental | PRO.2, FIC.5 |
| Área de gestión | «Académica» (resto ND) | PRO.2, CON.2 |
| Nivel de desempeño | Sobresaliente, Satisfactorio, No satisfactorio | FIC.5, CON.2, MIE.11 |
| Estado de la valoración (bloque) | Borrador, Registrada | FIC.5 |
| Estado de la valoración preliminar | borrador («Valoración preliminar: borrador»), Enviada | FIC.20, 20a |
| Origen de versión de valoración | Registrada, Ajustada; marca Vigente | REC.5 |
| Tipo de notificación | Personal, Electrónica, Por edicto | FIC.7 |
| Asistió | «—», Sí (No: ND) | FIC.7 |
| Autorización del evaluado | Autorizada (otros ND) | FIC.7b |
| Estado del plan | En concertación, Concertado, Cerrado | FIC.8, FIC.19 |
| Estado de la acción (Propuesta) | Pendiente, En curso, Cumplida, No cumplida | FIC.18 |
| Concertación de la acción | Concertado, En concertación | FIC.8a |
| Tipo de recurso | Reposición, Apelación | REC.1, MIE.3 |
| Quién resuelve | Evaluador, Superior jerárquico | REC.1 |
| Decisión del recurso | Confirma la evaluación, Modifica la evaluación | REC.2 |
| Estado del recurso | Presentado, Resuelto (también «Resuelta» para apelación) | REC.1, REC.5 |
| Tipo de solicitud | Impedimento, Recusación | SOL.1 |
| Decisión de la solicitud | Aceptada, Rechazada | SOL.2 |
| Estado de la solicitud | Presentada, Decidida | SOL.1 |
| Estado del protocolo | Activo, Inactivo | PRO.1 |
| Estado del cronograma | Borrador, Publicado | CRO.1 |
| Agrupar por (consolidado) | Establecimiento, Sede, Tipo de evaluado, Área de gestión evaluada | CON.2, EXP.1 |
| Formato de exportación | Excel (.xlsx), CSV (.csv) — provisional | EXP.1 |
| Exportar (listado evaluaciones) | PDF, Excel | LIS.1 |
| Calendario | A (otros ND) | CIC.3 |
| Resultado de pauta (Propuesta) | Se observó, «Se observó parcial.» (resto ND) | OBS.1 |
| Dirigida a (encuesta) | Estudiantes de Básica secundaria y Media, Acudientes | ENC.2 |
| Escala de respuesta (Propuesta) | Siempre, Casi siempre, A veces, Nunca | ENC.3, ENC.4 |
| Estado de encuesta | Cerrado (resto ND) | ENC.1 |
| Tipo/Período de seguimiento | Seguimiento I, Seguimiento II, (Seguimiento III de ejemplo) | FIC.4, CRO.2 |

---

## 4. Estados y transiciones

### 4.1 Evaluación
| De | A | Acción | Quién | Pantalla |
|---|---|---|---|---|
| (nueva) | En seguimiento | Abrir ciclo (genera participantes y evaluaciones) | Administrador del establecimiento; ciclo de rectores: Administrador territorial | CIC.3, REC.5 |
| En seguimiento | Excluida del ciclo | Excluir del ciclo (motivo + soporte); se avisa a la persona | ND explícito en el boceto (gestor de Ciclos) | PAR.4 |
| Excluida del ciclo | En seguimiento | Reincorporar al ciclo (motivo + soporte); solo con ciclo Abierto | Administrador del establecimiento | PAR.6 |
| En seguimiento | En seguimiento | Registrar valoración intermedia (no cambia estado) | Evaluador | FIC.6a |
| En seguimiento | Valorada | Registrar valoración final (valida puntaje y sustento por competencia e intermedias iniciadas registradas); bloqueado si hay solicitud sobre el evaluador | Evaluador | FIC.6 |
| Valorada | Notificada | Personal: registrar Asistió = Sí; Electrónica: cuando el evaluado abre el enlace; Por edicto: al llegar la fecha de desfijación. Bloqueado si hay solicitud | Evaluador (rectores: Evaluador de rectores) | FIC.7, 16\* |
| Notificada | En recurso | Presentar recurso dentro del Plazo para interponer recursos (implícito: CIC.4/CIC.5 muestran «En recurso») | Evaluado | MIE.3 |
| En recurso | Notificada | Resolver con «Confirma la evaluación» (sin cambios) o «Modifica la evaluación» (valoración ajustada) | Reposición: evaluador; Apelación: Superior jerárquico | REC.2, 2a, 4 |
| Notificada | En firme | **ND** en la guía (no se dice qué acción ni cuándo) | — | — |
| antes de notificar | (anulada) | Anular evaluación (motivo) | Evaluador | LIS.4 |
| después de notificar | (anulada) | Anular evaluación (motivo) | Superior jerárquico | LIS.4 |
| En firme | (anulada) | Anular por decisión de autoridad (motivo + soporte); se abre otra solo si el ciclo sigue Abierto | Administrador territorial | LIS.5, LIS.6 |
| — | cambio de evaluador | Reasignar al evaluador (sustituto + motivo); anterior pierde acceso | Entidad territorial (Administrador territorial) | FIC.9 |
Marcas sin cambio de estado: «Con solicitud sobre el evaluador» (bloquea valoración final y notificación), «Plazo vencido», «Seguimiento del plan del año anterior».

### 4.2 Ciclo
| De | A | Acción | Quién |
|---|---|---|---|
| — | Programado (visto en el modal) → Abierto | Abrir ciclo; solo desde la Fecha de apertura del cronograma y si no hay ciclo del mismo año y calendario | Administrador del establecimiento (sector Oficial, permiso Guardar en Ciclos); rectores: Administrador territorial |
| Abierto | Cerrado | Cerrar ciclo (advertencia, no bloquea; no se agregan participantes; pendientes siguen su curso) | ND explícito (gestor de Ciclos) |
| Cerrado | Abierto | Reabrir ciclo, con motivo; solo para evaluaciones que no están En firme | Administrador territorial |
Momento en que pasa de Programado a Abierto: ND.

### 4.3 Compromiso
| De | A | Acción | Quién |
|---|---|---|---|
| — | En concertación | Proponer compromiso; se avisa a la contraparte | Evaluador o evaluado |
| En concertación | Concertado | Aceptar (cuando ambas partes aceptaron) | La parte que no propuso |
| En concertación | (vuelve a quien propuso; nombre de estado ND) | Devolver con observaciones | La parte que no propuso |
| Concertado | — | No se modifica sin nueva aceptación | — |
Si vence la etapa sin acuerdo, sigue sin compromisos y no se bloquea la valoración.

### 4.4 Plan de desarrollo y acciones
- **Plan**: En concertación → Concertado (cuando el evaluado acepta todas las acciones) → Cerrado (Cerrar el plan, solo si toda acción está Cumplida o No cumplida; luego no se registran avances). Obligatorio con No satisfactorio. Disponible después de registrar la valoración final / notificación.
- **Concertación de acción**: En concertación → Concertado (evaluado acepta) / devuelta (evaluado devuelve con observaciones; nombre ND). Propone el evaluador.
- **Estado de la acción** (Propuesta): Pendiente (por defecto) → En curso → Cumplida / No cumplida, al Registrar avance (evaluador y evaluado; el evaluado en las acciones de las que es responsable). Al llegar la Fecha límite sin estado final, aviso al evaluador.

### 4.5 Recurso
Presentado → Resuelto/Resuelta (Resolver recurso / Resolver apelación). Reposición: resuelve el evaluador. Apelación: se remite automáticamente al Superior jerárquico. Marca «Plazo vencido» (visible para evaluador, superior y Administrador territorial). No hay apelación sin evaluación notificada.

### 4.6 Solicitud sobre el evaluador
Presentada → Decidida (Aceptada: se nombra sustituto; Rechazada: sigue el evaluador). Impedimento: lo presenta el evaluador; Recusación: el evaluado. Decide el Superior jerárquico. «Contra la decisión no hay recurso.» Se avisa al superior y al evaluado.

### 4.7 Otros
- Valoración: Borrador → Registrada (no se modifica; solo cambia por recurso resuelto o anulación con motivo). Versión ajustada pasa a Vigente, la anterior se conserva.
- Preliminar: borrador → Enviada (corregible mientras el evaluador no registre la valoración final).
- Protocolo: Activo / Inactivo; usado → no se edita ni elimina (nueva versión o inactivar).
- Cronograma: Borrador → Publicado; cambiar fechas/pesos después genera versión nueva y avisa a evaluadores y evaluados de ciclos abiertos.
- Evidencia: activa → retirada (no se elimina; Bitácora).

---

## 5. Pantalla por pantalla

Abreviaturas: L = listado, F = ficha/pestaña, M = modal de formulario, C = confirmación/advertencia, V = variante, D = documento PDF.

### D.1 Ciclos
| Código | Tipo | Quién | Contenido / columnas | Filtros | Acciones | Textos literales |
|---|---|---|---|---|---|---|
| D.1.CIC.1 | L | Adm. establecimiento | Año, Calendario, Estado, Partic., Valor., Notif., En firme, Excl. | Búsqueda «Buscar por año o calendario»; Año, Calendario, Estado (chips) | + Abrir ciclo (desde Fecha de apertura y sin ciclo igual); ⁞ Ver detalle, Cerrar ciclo; no hay eliminar | Vacío: "No hay ciclos de evaluación." |
| D.1.CIC.2 | V | — | Menú ⁞ abierto | — | Ver detalle, Cerrar ciclo | — |
| D.1.CIC.3 | M | Adm. establecimiento | Establecimiento*, Año*, Calendario*, Cronograma, Protocolo, Estado | — | Cancelar, Abrir ciclo | — |
| D.1.CIC.4 | C (advertencia) | — | «Hay 9 evaluaciones sin terminar. Al cerrar no se agregan participantes; esas evaluaciones siguen su curso.» + conteo por estado | — | Cancelar, Cerrar ciclo | — |
| D.1.CIC.5 | F detalle | Adm. establecimiento | Avance por etapa (Etapa, Fechas, Estado, Pendientes); Participantes por estado | — | Cerrar ciclo, Ver participantes | — |
| D.1.PAR.1 | L | Adm. establecimiento | Funcionario (nombre y documento), Tipo de evaluado, Condición de vinculación, Meses acumulados, Elegible, Estado | Búsqueda «Buscar por nombre o documento»; Tipo de evaluado, Elegible | Designar apoyo, + Agregar; ⁞ | — |
| D.1.PAR.2 | V | — | Menú ⁞ | — | Ver participante, Designar apoyo, Excluir del ciclo (peligro) | — |
| D.1.PAR.2a | V | — | Menú ⁞ de excluida | — | Ver participante, Reincorporar (solo ciclo Abierto, Adm. establecimiento) | — |
| D.1.PAR.3 | M | Adm. establecimiento | ver §2.3 | — | + Agregar período, 🗑, Cancelar, Agregar | — |
| D.1.PAR.4 | C (advertencia con campos) | — | «La evaluación pasará a Excluida del ciclo y se avisará a la persona.» Motivo*, Soporte* | — | Cancelar, Excluir | — |
| D.1.PAR.5 | M | Adm. establecimiento (implícito) | Funcionarios*, Alcance* | — | Cancelar, Designar | — |
| D.1.PAR.6 | C (advertencia con campos) | Adm. establecimiento | «Pasa de ‹Excluida del ciclo› a ‹En seguimiento›; se avisa a la persona.» Motivo*, Soporte* | — | Cancelar, Reincorporar | — |
| D.1.REC.1 | L (pestaña Ciclo de rectores) | Adm. territorial | Rector, Establecimiento, Evaluador de rectores, Estado | «Buscar por rector o establecimiento»; Estado, Evaluador de rectores | Asignar superior, Asignar evaluador, + Abrir ciclo; ⁞ (opciones ND) | — |
| D.1.REC.2 | L (pestaña Ciclos de los establecimientos) | Adm. territorial; Supervisor territorial sin menú | Establecimiento, Año, Cal., Estado, Partic., Valor., Notif., En firme, Excl. | «Buscar por establecimiento»; Año, Estado | Sin + Abrir ciclo; ⁞ → REC.3 | — |
| D.1.REC.3 | V | Adm. territorial | Menú ⁞ | — | Ver detalle, Reabrir ciclo (solo Cerrado); sin eliminar | — |
| D.1.REC.4 | C (advertencia) | Adm. territorial | «El ciclo pasa de ‹Cerrado› a ‹Abierto› solo para las evaluaciones que no están En firme.» + conteos; Motivo* | — | Cancelar, Reabrir ciclo | — |
| D.1.REC.5 | M | Adm. territorial | ver §2.2 | — | Cancelar, Abrir ciclo de rectores | — |
| D.1.REC.6 | M | Adm. territorial | ver §2.2 | — | Cancelar, Asignar | — |
| D.1.REC.7 | M | Adm. territorial | ver §2.2 | — | Cancelar, Asignar | — |

### D.2 Evaluaciones
| Código | Tipo | Quién | Contenido / columnas | Filtros | Acciones | Textos literales |
|---|---|---|---|---|---|---|
| D.2.LIS.1 | L | Evaluador, apoyo, Superior jerárquico (solo sus casos) | Funcionario, Tipo, Ciclo, Estado, Etapa actual, Límite, Pend.; marca bajo el nombre | Búsqueda «Buscar por nombre o documento»; chip Ciclo | Recordar compromisos (lote), Exportar (PDF y Excel: Funcionario, Estado, Etapa) | Vacío: "No tiene evaluaciones asignadas." |
| D.2.LIS.2 | V filtros | — | — | Ciclo, Estado, Tipo de evaluado, Con pendientes | Limpiar, Aplicar | — |
| D.2.LIS.3 | V menú | — | — | — | Según estado y función: Abrir ficha, Registrar seguimiento, Aportar evidencia, Registrar valoración (final), Notificar, Resolver recurso, Anular (evaluación) | — |
| D.2.LIS.4 | C (eliminar, ícono 🗑) | Evaluador (antes de notificar), Superior (después) | «La evaluación se conserva y deja de mostrarse como resultado.» Motivo* | — | Cancelar, Anular evaluación | — |
| D.2.LIS.5 | V listado | Adm. territorial | Funcionario, Establecimiento, Ciclo, Estado, En firme desde | Chips Estado: En firme, Ciclo | ⁞ Anular por decisión de autoridad (Propuesta de ubicación) | — |
| D.2.LIS.6 | C (destructivo) | Adm. territorial | «La evaluación está ‹En firme›. Se conserva para auditoría y deja de mostrarse como resultado.» Motivo*, Soporte de la decisión* | — | Cancelar, Anular evaluación | — |
| D.2.FIC.1 | F Resumen | Evaluador (y funciones del caso) | Evaluado, Tipo de evaluado, Evaluador, Apoyo, Etapa actual, Pendientes. Pestañas: Resumen, Compromisos, Evidencias, Seguimientos, Valoración, Notific., Plan (las dos últimas solo tras valoración final) | — | — | — |
| D.2.FIC.1a | V Resumen | Evaluador | Bloque «Plan de desarrollo del ciclo [año]»: Nivel del ciclo anterior, Estado del plan, Competencia, Acción, Fecha límite, Estado de la acción | — | — | — |
| D.2.FIC.2 | F Compromisos | Evaluador / evaluado | Competencia, Compromiso, Evidencia, Revisión, Propuesto por, Estado | — | + Proponer compromiso; ⁞ | — |
| D.2.FIC.2a | V menú | Parte que no propuso | — | — | Aceptar compromiso, Devolver con observaciones, Ver detalle (si lo propuso la misma persona no hay aceptar/devolver) | — |
| D.2.FIC.3 | F Evidencias | Evaluador, evaluado, apoyo | Fecha, Tipo, Competencias, Descripción, Aportada por | — | + Aportar evidencia; ⁞ | Vacío: "No hay evidencias en la carpeta." |
| D.2.FIC.3a | V menú | — | — | — | Ver archivos, Ver detalle, Retirar evidencia (rojo; solo las propias y antes de la valoración) | — |
| D.2.FIC.4 | F Seguimientos | Evaluador | Por seguimiento: Observaciones del evaluador, Acuerdos, Observaciones del evaluado, Observaciones del apoyo (SL) | — | + Registrar seguimiento | — |
| D.2.FIC.5 | F Valoración (borrador) | Solo evaluador (apoyo no ve) | Selector de valoraciones; Competencia, Puntaje, Sustento, Evidencias; promedios, calificaciones, nivel | — | Guardar borrador, Registrar valoración | — |
| D.2.FIC.5a | V Valoración | Solo evaluador | Etiqueta «Borrador: solo evaluador»; resultados; Observaciones generales | — | Guardar borrador, Registrar valoración final | — |
| D.2.FIC.6 | C (advertencia) | Evaluador | «Quedará registrada y no podrá modificarse; solo cambia por un recurso resuelto o por anulación con motivo.» | — | Cancelar, Registrar valoración | — |
| D.2.FIC.6a | C (advertencia) | Evaluador | Igual + «Sigue En seguimiento.» | — | Cancelar, Registrar valoración | — |
| D.2.FIC.7 | F Notificación y recursos (Personal) | Evaluador | Tipo*, Fecha y hora*, Lugar*, Asistió, Protocolo firmado | — | Protocolo (PDF), Notificar, Cargar protocolo | — |
| D.2.FIC.7a | V (Por edicto) | Evaluador | Fecha de fijación*, Desfijación (calculada) | — | Notificar, Cargar protocolo | — |
| D.2.FIC.7b | V (Electrónica) | Evaluador | Autorización del evaluado (Autorizada + fecha), Correo 🔒 | — | Notificar, Cargar protocolo | — |
| D.2.FIC.8 | F Plan | Evaluador y evaluado (apoyo no) | Estado del plan; Competencia, Acción, Responsable, Límite, Concertación, Estado | — | Cerrar el plan, + Proponer acción; ⁞ | — |
| D.2.FIC.8a | V menú | — | — | — | Registrar avance, Ver avances; Cerrar el plan inactivo hasta que toda acción esté Cumplida o No cumplida | — |
| D.2.FIC.9 | C (advertencia con campos) | Adm. territorial | «El evaluador anterior perderá el acceso a la evaluación.» Evaluador sustituto*, Motivo* | — | Cancelar, Reasignar | — |
| D.2.DOC.1 | D | Descargan evaluador y evaluado | Protocolo de evaluación: datos del evaluado, Valoraciones, Competencias (Competencia · Tipo · Peso · Puntaje · Nivel), Resultado (Promedios · Calificación final · Nivel · Escala), Constancia de notificación (Tipo · Fecha y hora · Lugar · Asistió); firmas fijas evaluador y evaluado; A4 vertical, sin QR | — | — | — |
| D.2.DOC.2 | D | — | Edicto: Funcionario · Documento · Tipo de evaluado · Ciclo · Evaluador; Fecha de fijación · Fecha de desfijación · Días; «Contra la evaluación proceden reposición y apelación (Mi evaluación).»; firma de quien notifica (Propuesta) | — | — | Texto: «no fue posible notificar personalmente; se notifica por edicto.» |
| D.2.FIC.10 | M | Evaluador o evaluado | ver §2.5 | — | Cancelar, Proponer | — |
| D.2.FIC.11 | M | Parte que recibe (evaluador) | Datos del compromiso; Decisión*, Observaciones* | — | Cancelar, Registrar decisión | — |
| D.2.FIC.11a | M (V evaluado) | Evaluado | Igual, desde Mi evaluación | — | Cancelar, Registrar decisión | — |
| D.2.FIC.12 | M | Evaluador, apoyo, evaluado (En seguimiento) | ver §2.6 | — | Cancelar, Aportar | — |
| D.2.FIC.12a | M (V evaluado) | Evaluado | Aportada por «Juan Ramírez · Evaluado» | — | Cancelar, Aportar | — |
| D.2.FIC.13 | C (destructivo) | Quien aportó | «Se retirará la evidencia [descripción] ([fecha]). Dejará de mostrarse en la carpeta y quedará registrada en la Bitácora.» | — | Cancelar, Retirar evidencia (rojo) | — |
| D.2.FIC.14 | M | Evaluador | Seguimiento 🔒, Fecha*, Observaciones del evaluador*, Acuerdos | — | Cancelar, Guardar seguimiento | — |
| D.2.FIC.14a | M | Apoyo del evaluador | Seguimiento 🔒, Fecha*, Observaciones del evaluador 🔒, Observaciones del apoyo* | — | Cancelar, Guardar seguimiento | — |
| D.2.FIC.15 | C (aviso) | Evaluador | «La valoración de [Nombre] queda registrada como No satisfactorio. Es la segunda consecutiva (ciclos 2025 y 2026). El plan de desarrollo es obligatorio y el seguimiento del plan del año anterior queda en la ficha.» | — | Entendido | — |
| D.2.FIC.16 | C | Evaluador | Tipo Personal; Citación; «Aviso al evaluado: Sin calificaciones»; «Efecto: Pasa a Notificada al registrar que asistió.» | — | Cancelar, Notificar | — |
| D.2.FIC.16a | C | Evaluador | Por edicto: Fijación, Desfijación (calculada); «Pasa a Notificada al llegar la fecha de desfijación. El edicto no lleva calificaciones.» | — | Cancelar, Notificar | — |
| D.2.FIC.16b | C | Evaluador | Electrónica: «Autorizada el [fecha]»; «Correo con enlace, sin calificaciones»; «Pasa a Notificada cuando el evaluado abre el enlace.» | — | Cancelar, Notificar | — |
| D.2.FIC.17 | M | Evaluador | ver §2.10 | — | Cancelar, Proponer acción | — |
| D.2.FIC.18 | M | Evaluador y evaluado | Acción 🔒, Fecha*, Estado de la acción*, Avance* | — | Cancelar, Registrar avance | — |
| D.2.FIC.18a | M (V evaluado) | Evaluado (acciones de las que es responsable) | Igual | — | Cancelar, Registrar avance | — |
| D.2.FIC.19 | C (advertencia) | Evaluador | «El plan de [Nombre] tiene 3 acciones: 2 cumplidas y 1 no cumplida. Al cerrarlo no se podrán registrar más avances.» | — | Cancelar, Cerrar el plan | — |
| D.2.FIC.20 | F Valoración preliminar | Apoyo del evaluador | Competencia, Puntaje*, Sustento*, Evidencias asociadas | — | Guardar borrador, Enviar al evaluador | «Insumo para el evaluador: no es una calificación y el evaluado no la ve.» |
| D.2.FIC.20a | F (V evaluador) | Evaluador (SL) | Estado Enviada, autor, fecha; Competencia, Puntaje sug., Sustento, Evidencias | — | Usar como base | Vacío (20b): "El apoyo aún no ha enviado una valoración preliminar." |
| D.2.FIC.20c | C (azul) | Evaluador | «Se copiarán los puntajes y sustentos de [apoyo] a su borrador de la valoración. Podrá modificarlos antes de registrarla.» | — | Cancelar, Usar como base; tras copiar, aviso con Deshacer | — |
| D.2.FIC.20d | C (azul) | Apoyo | «[Evaluador], la evaluadora, la verá como insumo para su valoración. Puede corregirla mientras ella no registre la valoración final.» | — | Cancelar, Enviar al evaluador | — |

### D.3 Recursos y solicitudes
| Código | Tipo | Quién | Contenido / columnas | Filtros | Acciones | Textos |
|---|---|---|---|---|---|---|
| D.3.REC.1 | L (pestaña Recursos) | Evaluador, Superior jerárquico, Adm. territorial (marca) | Evaluado, Recurso, Presentado, Resuelve, Estado; marca Plazo vencido bajo el nombre | ND (no se describen buscador ni filtros) | ⁞ | Vacío: ND |
| D.3.REC.2 | M | Evaluador (reposición) | Tipo, Presentado, Motivos; Decisión*, Motivación* | — | Cancelar, Resolver recurso (inactivo hasta decisión y motivación) | — |
| D.3.REC.2a | M | Superior jerárquico | Igual (apelación) | — | Cancelar, Resolver apelación (inactivo) | — |
| D.3.REC.3 | V menú | Evaluador | — | — | Resolver recurso, Ver detalle | — |
| D.3.REC.3a | V menú | Superior jerárquico | — | — | Resolver apelación, Ver detalle | — |
| D.3.REC.4 | M | Evaluador o Superior | ver §2.8 | — | Cancelar, Resolver recurso | — |
| D.3.REC.5 | F detalle | Quien resolvió y el evaluado | Tipo, Presentado, Resuelve, Decisión, Resuelto, motivación; Versiones | — | — | — |
| D.3.SOL.1 | L (pestaña Solicitudes) | Superior; evaluador | Evaluado, Evaluador, Solicitud, Presentada, Estado | «Buscar por evaluado o evaluador»; Tipo de solicitud, Estado | + Presentar impedimento (solo quien es evaluador de alguna evaluación); ⁞ (opciones ND) | Vacío: ND |
| D.3.SOL.2 | M | Superior jerárquico | Tipo · Causal y hechos; Decisión*, Sustituto*, Motivación* | — | Cancelar, Decidir | — |
| D.3.SOL.3 | M | Evaluador | Evaluación*, Tipo: Impedimento, Causal y hechos*, Soportes | — | Cancelar, Presentar impedimento | — |

### D.4 Consolidado
| Código | Tipo | Quién | Columnas | Filtros | Acciones | Textos |
|---|---|---|---|---|---|---|
| D.4.CON.1 | L (pestaña Avance) | Adm. establecimiento (el suyo), roles territoriales (su alcance) | Establecimiento, Ciclo, Seguim., Valor., Notif., Recurso, En firme, Excluida | «Buscar por establecimiento»; Ciclo | Exportar | — |
| D.4.CON.2 | L (pestaña Resultados agregados) | Igual | Agrupación, En firme, Sobresaliente, Satisfactorio, No satisfactorio; «Reservado» con texto emergente | Ciclo; Agrupar por | Exportar (→ D.8.EXP.1 para territoriales) | Vacío: "No hay resultados en firme para mostrar." |

### D.5 Configuración (Administrador territorial; Superadministrador de respaldo en protocolos)
| Código | Tipo | Columnas / campos | Filtros | Acciones | Textos |
|---|---|---|---|---|---|
| D.5.PRO.1 | L (pestaña Protocolo de evaluación) | Nombre, Ver., Acto de adopción, Desde, Usado, Estado | «Buscar por nombre o acto de adopción»; Estado | + Nuevo protocolo; ⁞ (opciones ND) | — |
| D.5.PRO.2 | F formulario | §2.13 | — | + Agregar competencia, Guardar, Cancelar; ⁞ por competencia (ND) | — |
| D.5.CRO.1 | F formulario (pestaña Cronograma del ciclo) | §2.14 | — | Cancelar, Guardar, Publicar cronograma (en encabezado); + Agregar etapa | Éxito: «Cronograma publicado (v2).» |
| D.5.CRO.1a | V menú | — | — | Modificar (→ CRO.2a), Eliminar | — |
| D.5.CRO.2 | M | Etapa*, Nombre*, Fecha de inicio*, Fecha de fin*, Peso | — | Cancelar, Agregar | «No aplica a esta etapa» |
| D.5.CRO.2a | M | Igual con datos | — | Cancelar, Guardar | — |
| D.5.CRO.3 | C (azul) | «Cronograma v2 · Calendario A · Protocolo CNSC · v1. Los establecimientos podrán abrir su ciclo con estas fechas y no las pueden modificar.» «Los pesos de las valoraciones suman 100 (40 % y 60 %).» «Las etapas no se traslapan.» «Cambiar fechas o pesos después genera una versión nueva.» | — | Cancelar, Publicar | — |
| D.5.PAR.1 | F formulario (pestaña Parámetros) | §2.15 | — | Guardar, Cancelar | — |

### D.6 Mi evaluación (todo funcionario con evaluación)
| Código | Tipo | Contenido | Acciones | Textos literales |
|---|---|---|---|---|
| D.6.MIE.1 | F (en seguimiento) | Aviso etapa; pestañas Resumen, Compromisos, Evidencias, Seguimientos, Valoración, Plan, Anteriores; Evaluador | Aportar evidencia, Registrar observaciones, Aceptar o devolver compromiso; interruptor Autorizar la notificación electrónica | «ⓘ Etapa actual: Seguimiento II, hasta el 30/09/2026.» |
| D.6.MIE.2 | F (notificada) | Calificación final · nivel · Funcional · Comportamental | Presentar recurso, Presentar solicitud sobre el evaluador, Aportar evidencia | «Notificada el 02/12/2026. Puede presentar recurso hasta el 16/12/2026.» |
| D.6.MIE.3 | M | Tipo de recurso*, Motivos*, Soportes | Cancelar, Presentar recurso | «Se resolverá en 15 días hábiles desde su presentación.» |
| D.6.MIE.4 | M | Tipo de solicitud (Recusación, SL), Causal y hechos*, Soportes | Cancelar, Presentar solicitud | — |
| D.6.MIE.5 | V | — | Solicitar la evaluación | «Venció la etapa de Valoración final sin que se haya hecho.» |
| D.6.MIE.6 | estado vacío | — | — | "No tiene una evaluación de desempeño en curso." |
| D.6.MIE.7 | F Compromisos | Competencia, Compromiso, Revisión, Propuesto por, Estado | + Proponer compromiso; ⁞ | — |
| D.6.MIE.7a | V menú | — | Aceptar compromiso, Devolver con observaciones, Ver detalle | — |
| D.6.MIE.8 | F Evidencias | Fecha, Tipo, Competencias, Descripción, Aportada por | + Aportar evidencia; ⁞ | Vacío: "No hay evidencias en la carpeta." |
| D.6.MIE.8a | V menú | — | Ver archivos, Ver detalle, Retirar evidencia (solo las propias) | — |
| D.6.MIE.9 | F Seguimientos (SL) | Observaciones del evaluador 🔒, Acuerdos 🔒, Observaciones del evaluado | Registrar observaciones (mientras la etapa lo permita) | «Aún no registrado» |
| D.6.MIE.10 | F Plan | Competencia, Acción, Responsable, Límite, Concert., Estado | ⁞ | «ⓘ Su evaluación fue notificada el 02/12/2026.» |
| D.6.MIE.10a | V menú | — | Aceptar o devolver la acción, Ver avances; en concertadas: Registrar avance | — |
| D.6.MIE.11 | L Anteriores | Ciclo, Establecimiento, En firme desde, Nivel de desempeño, Protocolo | Descargar PDF | Vacío: "No tiene evaluaciones anteriores." |
| D.6.MIE.12 | M | Seguimiento 🔒, Hasta 🔒, Observaciones del evaluado | Cancelar, Guardar observaciones | — |
| D.6.MIE.13 | M | Competencia a fortalecer, Acción, Responsable, Fecha límite; Decisión*, Observaciones* | Cancelar, Registrar decisión | — |

### D.7 Etapa 2 / D.8 Etapa 3
| Código | Tipo | Quién | Contenido | Acciones | Textos |
|---|---|---|---|---|---|
| D.7.OBS.1 | F formulario | Evaluador y apoyo (no el evaluado) | §2.17 | Cancelar, Guardar | — |
| D.7.ENC.1 | L | Adm. establecimiento | Encuesta, Dirigida a, Docente, Abre, Cierra, Respuestas, Estado | + Aplicar encuesta; ⁞ (ND); búsqueda «Buscar por docente evaluado»; chips Ciclo, Estado | Marca «Menos de 5 respuestas» |
| D.7.ENC.2 | M | Adm. establecimiento | §2.17 | Cancelar, Aplicar encuesta | — |
| D.7.ENC.3 | F portal | Estudiante (Básica secundaria o Media) | Afirmaciones con escala; Comentarios | Enviar respuestas | «Su respuesta es anónima: no se guarda quién la envió.» |
| D.7.ENC.4 | F portal | Acudiente (estudiante menor) | Igual + selector Estudiante | Enviar | Igual |
| D.7.ENC.5 | F | Evaluador del docente | Pestañas Estudiantes/Acudientes; % por afirmación | Exportar | — |
| D.7.ENC.5a | V | Evaluador | — | Exportar | «Resultados reservados: la encuesta tiene menos de 5 respuestas.» |
| D.7.SIS.1 | F (Mi evaluación › Evidencias) | Evaluado | Indicadores | No adjuntar, Adjuntar evidencia | «El sistema tiene un resumen de su enseñanza para usar como evidencia.» |
| D.7.SIS.2 | M | Evaluado | §2.6 variante | Cancelar, Adjuntar | — |
| D.8.EXP.1 | M | Adm. territorial, Supervisor territorial | §2.16 | Vista previa del archivo, Cancelar, Exportar | — |
| D.8.EXP.2 | M | Igual | §2.16 | Volver, Exportar | — |

Avisos de éxito literales: solo aparece «Cronograma publicado (v2).» (CRO.1). El resto de avisos de éxito: ND (la guía remite a los textos del informe).

---

## 6. Cálculos

| Cálculo | Regla en la guía | Pantalla |
|---|---|---|
| Promedio funcional / comportamental | Promedio de puntajes por tipo de competencia, ponderado por el «Peso relativo» de cada competencia dentro de su tipo (PRO.2). Se muestra con 2 decimales | FIC.5, PRO.2 |
| Calificación de cada valoración | 0,70 × promedio funcional + 0,30 × promedio comportamental. Pesos 70/30 fijos del sistema, no configurables. Ej.: 0,70·85 + 0,30·75 = 82; 0,70·52 + 0,30·58 = 53,8 → 54 | FIC.5, FIC.5a |
| Calificación final | Suma de cada valoración × su peso del cronograma, «redondeada solo al final». Ej.: 0,40·78 + 0,60·82 = 80,4 → 80; 0,40·56 + 0,60·54 = 54,8 → 55; REC.5: 0,40·78 + 0,60·69,9 = 73,14 → 73; 0,40·78 + 0,60·74,4 = 75,84 → 76 | FIC.5, REC.4, REC.5 |
| Pesos de las valoraciones | Una (final, vale 100, no pide peso), dos o tres; deben sumar 100 para publicar; por defecto una sola | CRO.1, CRO.3 |
| Nivel de desempeño | Sale de la calificación con una escala; el nivel por competencia usa la misma escala. **Rangos: ND** (ejemplos: 80 y 82 → Satisfactorio; 76 → Satisfactorio; 55 → No satisfactorio) | FIC.5 |
| Recálculo por ajuste | Promedio, calificación de cada valoración ajustada, final con pesos del cronograma y nivel (Regla 5) | REC.4 |
| Meses acumulados | Calculados a partir de los períodos de servicio del año (fórmula ND; ej.: 03/02/2026–30/11/2026 → 9,9) | PAR.3 |
| Tipo de evaluado | Calculado desde los períodos (regla de precedencia ND) | PAR.3 |
| Elegibilidad | Calculada; el motivo de exclusión de ejemplo es «No cumple tres meses de servicio» (umbral explícito ND). Rectores: «rector de un establecimiento Oficial elegible» | PAR.3, PAR.4, REC.5 |
| Propuesta de participantes | Estatuto docente = Decreto 1278 de 2002 y asignación activa durante el año | PAR.1 |
| Desfijación del edicto | Fecha de fijación + «Días de fijación del edicto» (días hábiles). Ej.: 02/12/2026 → 17/12/2026 con 10 días (cuadra si se excluye el festivo 08/12) | FIC.7a, FIC.16a |
| Plazo para recurso | Notificación + «Plazo para interponer recursos». Ej.: 02/12/2026 → 16/12/2026 con 10 días | MIE.2 |
| Plazo para resolver recursos | 15 días hábiles desde la presentación; marca «Plazo vencido» | MIE.3, REC.1 |
| Plazos de impedimento / recusación | 5 / 10 días hábiles | PAR.1 |
| Notificación electrónica | Si no abre el enlace en «Días para abrir la notificación electrónica» (5), el evaluador usa personal o edicto | FIC.7b |
| Recordatorio de recurso | «Días del recordatorio de recurso» (10); uso concreto ND | PAR.1 |
| Reserva de celdas | Celda < Grupo mínimo (por defecto 5, rango 3 a 20) → «Reservado»; también la siguiente más pequeña si el total permite deducirla | CON.2, EXP.1, EXP.2 |
| Encuestas | Resultados solo con ≥ 5 respuestas; si no, ni la cantidad exacta | ENC.5, ENC.5a |
| Segunda No satisfactoria consecutiva | No satisfactorio actual y en el ciclo inmediatamente anterior, con la ficha única del funcionario en cualquier establecimiento de la instalación; solo avisa | FIC.15 |
| Destinatarios de encuesta | Con los grupos de cada docente (Propuesta) | ENC.2 |
| Pendientes / Etapa actual / Límite | Calculados (fórmula ND) | LIS.1, FIC.1, CIC.5 |

---

## 7. Dudas, contradicciones y «Propuestas»

### 7.1 Contradicciones y huecos
1. **D.2.FIC.5a usado con dos sentidos**: la pantalla D.2.FIC.5a es «Valoración: Observaciones generales», pero la nota de D.2.FIC.20a dice «tras copiar (D.2.FIC.5a) un aviso ofrece Deshacer, que restaura el borrador anterior (D.2.FIC.5b)». No hay pantalla dibujada del aviso con Deshacer, y **D.2.FIC.5b no existe**.
2. **Códigos referenciados sin pantalla**: D.2.FIC.20b (estado vacío de la preliminar, solo el texto), D.3.REC.2b y D.3.REC.2c (variantes de la apelación con Modifica/Confirma).
3. **Título suelto** «H.1.IND.1 Inicio — desglose de un indicador de matrícula contratada» (línea 11), sin contenido; no pertenece al módulo.
4. **No se define cómo ni cuándo una evaluación pasa a En firme** (ni tras vencer el plazo de recurso ni tras resolverlo). REC.2 dice que «Confirma la evaluación la deja Notificada».
5. **Estado de anulación sin nombre**: se dice «Anular» y «deja de mostrarse como resultado», pero no hay estado «Anulada» en ninguna lista.
6. **Ciclo «Programado»**: los modales CIC.3 y REC.5 muestran Estado ‹Programado›, pero al guardar se generan las evaluaciones En seguimiento y los listados muestran Abierto. La transición Programado → Abierto no está definida.
7. **Quién excluye y quién cierra** el ciclo no se dice; solo se dice quién reincorpora (Adm. establecimiento) y quién reabre (Adm. territorial).
8. **Botón de PAR.1 «+ Agregar»** frente a «+ Agregar participante» en PAR.2a.
9. **Menú de LIS.3**: el boceto muestra «Registrar valoración» y «Anular evaluación»; la nota dice «Registrar valoración final», «Notificar», «Resolver recurso» y «Anular».
10. **FIC.5a**: el radio marcado es «(•) Valoración I · 40 %», pero los resultados muestran «Peso 60 %» (de la final). Además la nota dice «Con una sola valoración no hay selector», pero el boceto lo trae (con dos valoraciones, no se contradice del todo).
11. **Redondeo**: «redondeada solo al final» frente a «Calificación de esta valoración 82/54» mostrada entera en FIC.5/5a, y 69,9 / 74,4 con un decimal en REC.4/REC.5. No queda claro si la calificación de cada valoración se guarda con decimales.
12. **FIC.1a**: título «Ciclo 2026» con etapa «hasta el 30/09/2027» y bloque «Plan de desarrollo del ciclo 2026». Parece que debería ser ciclo 2027 con plan del 2026. FIC.15 dice que el No satisfactorio consecutivo de Sandra Pineda es 2025 y 2026.
13. **Números de ejemplo inconsistentes**: CIC.1 (38 partic., 2 excl.) frente a CIC.5 (6+6+7+1+11 = 31); CIC.4 («Valoradas: 2») frente a CIC.5 («6 Valorada»).
14. **Días hábiles y festivos**: la desfijación 02/12 → 17/12 (10 días) cuadra excluyendo el festivo del 08/12, pero el plazo de recurso 02/12 → 16/12 (10 días) solo cuadra sin excluirlo. Falta definir si el día de la notificación cuenta y qué calendario de festivos se usa.
15. **D.6.MIE.2** ofrece «Aportar evidencia» con la evaluación Notificada, pero FIC.12 dice que se aporta «mientras la evaluación esté En seguimiento».
16. **Autorizar la notificación electrónica**: la nota dice «interruptor», el boceto dibuja un radio «( )».
17. **Número de valoraciones**: CRO.1 dice «una, dos o tres, según el protocolo vigente», pero los pesos y las etapas se configuran en el cronograma, no en el protocolo.
18. **«Planeación es opcional»** (CRO.1) frente a «Etapa opcional, la activa el cronograma» (compromisos, FIC.2). No se dice si la etapa de compromisos es la de Planeación.
19. **Campos solo en las notas, sin boceto**: Acto de designación (REC.6, REC.7), Descriptor de la competencia (PRO.2), selector de Rector en REC.6 cuando Asignar por = Rector.
20. **Mínimos de longitud no definidos**: Motivo de anulación (0/500), Motivo de reasignación (0/500), Motivos del recurso (0/3000), Motivación de la decisión (0/3000), Causal y hechos (0/1000), Motivación de la solicitud (0/1000), Sustento del ajuste, Lugar, Nombre de etapa o protocolo.
21. **Rangos no definidos**: Peso relativo de la competencia, Puntaje ajustado (REC.4), parámetros de días (solo Grupo mínimo tiene 3 a 20).
22. **Rangos de nivel de desempeño**: no están en la guía.
23. **Soportes del recurso** (MIE.3): «hasta 5 · 10 MB» sin tipos de archivo; las demás cargas dicen «PDF e imágenes».
24. **D.6.MIE.5 Solicitar la evaluación**: «la pide por escrito (art. 12)», pero no se dibuja ningún campo de texto.
25. **Menús ⁞ sin opciones definidas**: REC.1 (ciclo de rectores), SOL.1, PRO.1, competencias de PRO.2, ENC.1.
26. **Recursos (REC.1)**: sin buscador, filtros ni estado vacío; Solicitudes sí los tiene.
27. **Estado de recurso**: «Resuelto» en REC.5 y «Resuelta» para la apelación en REC.2a.
28. **Ciclo de rectores**: no se dice quién es el «evaluador» de la reposición (se asume el Evaluador de rectores). La preliminar no aplica a rectores.
29. **REC.1**: apelación de Rosa Beltrán presentada el 20/11/2026, antes de las fechas de notificación de los ejemplos (02/12). Es solo de ejemplo.
30. **Parámetros**: el boceto dice «Días de fijación» y «Grupo mínimo de resultados»; las notas dicen «Días de fijación del edicto» y «Grupo mínimo para mostrar resultados».
31. **Pestaña Notificación**: el boceto usa «[Notific.]» y el texto «Notificación y recursos». FIC.1 dice que aparece tras la valoración final; MIE.10 dice que el Plan está disponible «después de la notificación».

### 7.2 Todo lo marcado como «Propuesta»
- D.1.PAR.6: Motivo de la reincorporación (10 a 500) en el historial del ciclo; el informe solo exige el soporte.
- D.1.REC.4: motivo de reapertura de 10 a 500 y en la Bitácora.
- D.1.REC.5: mostrar cuántos rectores se incluyen.
- D.1.REC.7: «Aplica a» fija el alcance; botón Asignar superior jerárquico en la cabecera de REC.1.
- D.2.LIS.5: ubicación de «Anular por decisión de autoridad» en el listado filtrado por En firme.
- D.2.DOC.2: el edicto lo firma quien notifica (evaluador o Evaluador de rectores); firma por confirmar como fija en Configuración de Reportes.
- D.2.FIC.18: Estado de la acción (Pendiente, En curso, Cumplida, No cumplida) como propuesta de diseño.
- D.7.OBS.1: campos de la pauta («el informe no define los campos de la pauta»).
- D.7.ENC.2: campos de la aplicación; destinatarios calculados con los grupos de cada docente.
- D.7.ENC.3: escala de cuatro opciones y comentario opcional.
- D.7.ENC.4: afirmaciones del acudiente distintas de las del estudiante, salidas del protocolo.
- D.7.ENC.5: el evaluado ve los resultados solo desde Notificada.
- D.7.SIS.1: indicadores de la vista de Gestión Académica para un Responsable de enseñanza.
- D.7.SIS.2: tipo de evidencia «Planeación o registro académico» y competencias que sustenta.
- D.8.EXP.1/EXP.2: todo el diseño es provisional y depende de la Decisión Pendiente «Remisión de los protocolos a la secretaría».

### 7.3 Decisiones pendientes y validaciones externas citadas
- Decisión Pendiente «Superior jerárquico y evaluador de rectores» (REC.7).
- Decisión Pendiente «Remisión de los protocolos a la secretaría» (D.8).
- Días de fijación del edicto «por validar con la SED» (PAR.1). Los plazos de recursos, impedimento y recusación «los confirmó la secretaría».
- «Por defecto hay una sola valoración, que es lo que confirmó la secretaría» (CRO.1).
