# Portal del acudiente y del estudiante — Comunicaciones

Pantallas: W.16.ACU.1/2/3 (comunicados y campana), W.17.ACU.1 y W.17.HIL.1 (mensajes), M.2.MOD.4a (aviso de suspensión),
C.2.COR.8 y C.3.INS.1c (avisos de cobertura en la campana), y los M.4.POS.* / M.4.VOT.* / M.4.COR.2a (Mis procesos y elecciones).
Variantes del estudiante con cuenta: W.16.EST.1, W.17.EST.1 (mismas pantallas, otro rol).

## Arquitectura (distinta a Académico, Matrícula y Seguimiento)

Comunicaciones **no usa** `public.query` ni `fn_portal_*`: vive en `comms-service` (Java) y expone
`/api/eval-col/comunicaciones/**` por el gateway. El acceso lo decide `public.role_endpoint` (V584), cuyo criterio
es que el rol tenga el menú `COMUNICACIONES` (V562). Lo que cada perfil puede hacer dentro lo deciden los gates
`comunicaciones.fn_*`. El portal **reutiliza esos endpoints**; el back agrega solo menús, la matriz de contacto del acudiente
y el filtro «Para el estudiante».

La identidad es la cuenta (`users.id_user`), no la matrícula: el acudiente y el estudiante votan, se postulan y escriben como usuarios.

## Menú del portal

`PORTAL_COMUNICACIONES` (grupo, sin url) con hijos `PORTAL_COMUNICADOS` (`/app/portal/comunicados`),
`PORTAL_MENSAJES` (`/app/portal/mensajes`) y `PORTAL_MIS_PROCESOS` (`/app/portal/mis-procesos`), para `ACUDIENTE` y `ESTUDIANTE`.
Los roles conservan el menú `COMUNICACIONES` (oculto) porque `AccesoMenuFilter` lo exige.

## Endpoints que usa el portal (todos existentes)

| Pantalla | Método y ruta | Notas |
|---|---|---|
| Comunicados, lista | `GET /comunicaciones/comunicados/gestion?pestana=RECIBIDOS\|ANTERIORES&page&pageSize` | `leido=false` marca el ●. Vencidos pasan a Anteriores. |
| Comunicado, detalle | `GET /comunicaciones/conversaciones/{id}/comunicado` | El mismo GET lo marca leído. Anulado o cancelado responde **410** «El contenido ya no está disponible.». `paraEstudiantes` trae «Para el estudiante». |
| Adjunto | `POST /comunicaciones/mensajes/{id}/adjuntos/{adjunto}/descargas` | |
| Mensajes, bandeja | `GET /comunicaciones/conversaciones` | directas, grupales, hilos de acudientes |
| Mensajes, hilo | `GET /comunicaciones/conversaciones/{id}/mensajes`, `POST` para enviar | `fn_canal_assert_puede_enviar`; hilo cerrado o silenciado → 42501 |
| Marcar leído | `PATCH /comunicaciones/conversaciones/{id}/leido` | |
| Nuevo mensaje | `GET /comunicaciones/personas?q=`, `POST /comunicaciones/directos {FK_PERSONA, ASUNTO}` | matriz de contacto 4.5 (ver abajo) |
| Hilo común del docente | `GET /comunicaciones/hilos-acudientes[/{id}]` | el acudiente solo lee y responde; moderar es del docente |
| Suspensión | `GET /comunicaciones/moderacion/mi-suspension[?conversacion=id]` | `{vigente, todasLasSedes, sedes[], bloqueadoEnConversacion}`; sin motivo |
| Reportar | `POST /comunicaciones/conversaciones/{id}/reportar {MOTIVO}` | |
| Mis procesos | `GET /comunicaciones/procesos/mios` | etapa, condición (suspendida), `enPadron`, `canal`, `yaVoto`, postulación |
| Postular | `POST /comunicaciones/procesos/elecciones/{e}/postulaciones` | |
| Postulación | `GET/PUT /comunicaciones/procesos/postulaciones/{id}`, `POST …/documentos`, `…/presentar`, `…/retirar`, `…/aceptar`, `…/rechazar` | subsanar = PUT + presentar |
| Reclamaciones | `GET /comunicaciones/procesos/mis-reclamaciones` | |
| Votar | `GET /comunicaciones/conversaciones/{canal}/eleccion`, `POST …/eleccion/votar {FK_CANDIDATO}` | suspendida o fuera de ventana 55000; ya votó 23505 |
| Campana | `GET /notificaciones`, `GET /notificaciones/contador`, `PATCH /notificaciones/{id}/leida`, `POST /notificaciones/leer-todas` | notification-service |

## Matriz de contacto del acudiente (Sección 4.5) — brecha del back

El acudiente inicia solo a quien atiende a su estudiante: Responsable de grupo, Responsables de enseñanza de sus ejecuciones y
Supervisor de sede de la sede del estudiante; responde a cualquiera que le escriba. No inicia a acudientes ni a estudiantes.
Hoy `fn_chat_assert_directo` y la búsqueda de personas le muestran a todo docente o directivo del establecimiento.

## Avisos (campana)

Tipos ya existentes en `notification-service`: `CHAT_COMUNICADO`, `CHAT_DIRECTO`/`CHAT_RESPUESTA`, `CHAT_SUSPENSION`, `PROCESO_ELECCION`,
`COMPLEMENTARIA_*` (C.2.COR.8), `INSCRIPCION_ADMITIDA_LISTA_ESPERA` (C.3.INS.1c), `AUTORIZACION_PENDIENTE` (W.16.ACU.3).
«Contenido ya no disponible»: el aviso se reescribe a «Comunicado no disponible» / «El contenido ya no está disponible.» (`datos.retirar`).

Los deep links vienen como `/app/comunicaciones/chat?canal={id}`, `/app/comunicaciones/procesos/detalle/{p}`, `/app/cuenta`, `/app/mi-cuenta?seccion=autorizaciones`.
**El front los traduce al portal** cuando la persona entra como acudiente o estudiante (`lib/deep-link.ts`), sin tocar el Java:

| Deep link del back | Destino en el portal |
|---|---|
| `/app/comunicaciones/chat?canal=X` de un comunicado | `/app/portal/comunicados?comunicado=X` |
| `/app/comunicaciones/chat?canal=X` de un mensaje | `/app/portal/mensajes?conversacion=X` |
| `/app/comunicaciones/procesos/detalle/P` | `/app/portal/mis-procesos?proceso=P` |
| `COMPLEMENTARIA_*` (`/app/cuenta`) | `/app/portal/postulacion` |
| `INSCRIPCION_*` | Consultar inscripción del portal |
| `AUTORIZACION_PENDIENTE` | Consultar inscripción con **Autorizar ahora** |

## Estado del back

Implementado en el SSO (rama `feat/portal-acudiente-estudiante`, sin commit). Se editaron las migraciones dueñas y se agregó una sola nueva.

### Migraciones

| Migración | Qué hace |
|---|---|
| `V888__portal_comunicaciones_menu.sql` (nueva) | Menú `PORTAL_COMUNICACIONES` (grupo sin url, orden 50) con hijos `PORTAL_COMUNICADOS` `/app/portal/comunicados`, `PORTAL_MENSAJES` `/app/portal/mensajes` y `PORTAL_MIS_PROCESOS` `/app/portal/mis-procesos`, para `ACUDIENTE` y `ESTUDIANTE`. Concede `COMUNICACIONES` a los dos roles si faltaba (el `ESTUDIANTE` no lo tenía) y su `role_endpoint` sobre los endpoints de comms-service (criterio de V584). |
| `V594.10` (editada) | Funciones nuevas `fn_chat_contactos_acudiente(users.id_user)` (pk_tusuario: responsable de grupo `TGRUPO.FK_TFUNCIONARIO`, docentes con `TDOCENTE_ASIGNATURA` activa en el grupo y `COORDINADOR` de la sede y jornada, todo de matrículas Cursando con `FK_TPADRE` = el acudiente) y `fn_chat_alcance_iniciar` (acudiente: su matriz; los demás perfiles: `fn_chat_alcance_usuario`, sin cambios). |
| `V582` (editada) | `fn_chat_assert_directo`: si el origen es `ACUDIENTE`, el destino debe estar en `fn_chat_contactos_acudiente`; si no, 403 «Solo puedes iniciar una conversacion con el responsable de grupo, los docentes de tus estudiantes y el supervisor de su sede.». Acudiente a acudiente o a estudiante ya daba 403 por la matriz de política. Responder en un hilo abierto no pasa por este gate. |
| `V581` (editada) | `fn_usuario_establecimiento` cae al establecimiento de la matrícula cuando no hay sede ni rector. Sin esto, **reportar una conversación** (`POST /conversaciones/{id}/reportar`) daba 409 «No encontramos tu establecimiento educativo.» a acudientes y estudiantes. |

Java (mínimo): `comms-service/.../chat/persona/PersonaRepository.java`, el buscador `/comunicaciones/personas` usa `fn_chat_alcance_iniciar` en lugar de `fn_chat_alcance_usuario`. Requiere reconstruir la imagen de comms-service.

Urls para `route-menu-ownership`: `/app/portal/comunicados` → `PORTAL_COMUNICADOS`, `/app/portal/mensajes` → `PORTAL_MENSAJES`, `/app/portal/mis-procesos` → `PORTAL_MIS_PROCESOS`. El menú `COMUNICACIONES` (url `/app/comunicaciones/chat`, `visible = 'S'`) sigue concedido a los dos roles porque `AccesoMenuFilter` lo exige; la visibilidad es del menú, no del rol, así que **el front debe ocultarlo del sidebar del portal** (también `CHAT`, `PROCESOS` y `COMUNICADOS_INSTITUCIONALES` si el rol los tiene).

### «Para el estudiante: X»

`GET /conversaciones/{id}/comunicado` → `paraEstudiantes: string[]`, una entrada por estudiante a cargo, con formato «Nombre completo (grado°grupo)» (grado = `TGRADO.CODIGO`, o su nombre si no tiene código). Con la acudiente de la semilla: comunicado a 5A y 5B → `["Ana Quintero (5°A)","Luis Quintero (5°B)"]`; solo a 5A → `["Ana Quintero (5°A)"]`; el estudiante y los demás perfiles reciben `[]`. Filtra por los grados y grupos del comunicado.

### Elecciones: `hayVotos`

`GET /comunicaciones/procesos/mios`: cada elemento trae `hayVotos: boolean` (nuevo, al final del objeto), `true` si la urna (`televeccion_voto`) ya recibió algún voto. No revela conteos ni por quién; es `false` si la elección no tiene canal de votación. El front lo usa para elegir M.4.POS.6 (`false`) o M.4.POS.6a (`true`).

### Avisos de comunicado leídos

`POST /notificaciones/leer-conversacion/{canal}` ahora también marca leído el aviso `CHAT_COMUNICADO` del canal (antes solo `CHAT_MENSAJE`, `CHAT_DIRECTO`, `CHAT_MENCION`, `CHAT_RESPUESTA` y `CHAT_REACCION`). Responde 204; el filtro es `datos.canal` del aviso.

### Avisos (campana)

Todos llegan por `notification-service` a la **cuenta** (correo) del acudiente y del estudiante con cuenta; ninguno al resto de la familia. Comunicado y votación van a las cuentas del destino/padrón.

| Aviso | `tipo` | `deep_link` | Destinatarios |
|---|---|---|---|
| Comunicado publicado | `CHAT_COMUNICADO` | `/app/comunicaciones/chat?canal={id}` | cuentas del destino (acudiente y estudiante con cuenta) |
| Comunicado anulado | `CHAT_COMUNICADO` (reescrito «Comunicado no disponible») | `/app/comunicaciones/chat?canal={id}` (el detalle responde 410) | los mismos |
| Mensaje directo nuevo | `CHAT_DIRECTO` | `/app/comunicaciones/chat?canal={id}&mensaje={m}` | la otra persona del directo |
| Mensaje en hilo o grupo | `CHAT_MENSAJE` / `CHAT_RESPUESTA` | `/app/comunicaciones/chat?canal={id}&mensaje={m}` | miembros del hilo |
| Suspensión (y habilitación) de mensajería | `CHAT_SUSPENSION` | `/app/comunicaciones/chat` (sin canal) | solo la persona suspendida |
| Proceso de elección: convocatoria, candidatura habilitada, apertura de votación, suspensión | `PROCESO_ELECCION` | `/app/comunicaciones/procesos/detalle/{proceso}` | postulantes o padrón (estudiantes y acudientes habilitados) |
| Complementaria (postulado, resultado, cupo liberado, no seleccionada, continuidad, convocatoria abierta) | `COMPLEMENTARIA_*` | `/app/cuenta` (el aviso de establecimiento va a `/app/cobertura/matricula-complementaria?...` y es de administradores) | cuenta del acudiente y, aparte, la del estudiante (sin correo) |
| Inscripción admitida desde lista de espera | `INSCRIPCION_ADMITIDA_LISTA_ESPERA` | **`null`** (no empieza por `/app/`; el front lo resuelve por tipo y `datos.inscripcionId`/`numeroInscripcion`) | cuenta del acudiente de la inscripción |
| Autorización de datos pendiente | `AUTORIZACION_PENDIENTE` | `/app/mi-cuenta?seccion=autorizaciones` (el correo va sin campana) | cuenta del acudiente |

Los eventos de campana de un acudiente sin cuenta solo salen por correo y no llevan `deep_link`.

### Qué se probó (ambiente local, por el gateway)

Probado con comms-service y notification-service reales: lista de comunicados (Recibidos; el anulado no aparece), detalle y 410 del anulado, `paraEstudiantes`, bandeja, enviar, marcar leído, directo permitido (responsable de grupo, docente de enseñanza, coordinador) y prohibido (docente de otro grupo, rector, otro acudiente, estudiante: 403), responder a un directo abierto por un docente, hilo común (lectura, responder, silenciado 403, cerrado 403), `mi-suspension` con y sin `?conversacion`, iniciar con mensajería suspendida 403, reportar, `procesos/mios` (acudiente y estudiante), postular, editar, presentar sin autorización (400), retirar, votar, voto doble (409), votar con votación suspendida (409), no habilitado (404), campana (lista, contador, leída, leer-todas).

No se probó: los avisos `COMPLEMENTARIA_*`, `INSCRIPCION_ADMITIDA_LISTA_ESPERA` y `AUTORIZACION_PENDIENTE` (se leyó el SQL que los emite; hacen falta inscripciones y postulaciones), correo y push (no hay SMTP local), WebSocket de tiempo real, `docker` de las pruebas de Testcontainers del repo (`MatrizContactoIntegrationTest` puede necesitar un caso nuevo para el acudiente).

### Brechas y hallazgos

- `miembrosDestacados` de la bandeja de un comunicado lista nombres de otros destinatarios (por ejemplo otra acudiente). Conviene no mostrarlos en el portal; si se quiere cerrar en el back, es de `ChatRepository`.
- La acudiente no ve en `procesos/mios` las elecciones cuya población que postula son solo estudiantes y en las que no vota (solo aparecen con padrón). Es el comportamiento actual.
- Un acudiente suspendido por sedes ve `vigente: true` con `todasLasSedes: false` y `sedes[]`; usar `?conversacion=` para saber si le bloquea el hilo.
- El buscador de personas de un acudiente incluye también a docentes que dictan en el grupo aunque su rol de sede sea otro (p. ej. un coordinador que dicta una asignatura): es lo que dice `TDOCENTE_ASIGNATURA`.
