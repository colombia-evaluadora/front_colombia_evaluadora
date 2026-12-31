# Configuración de reportes › Documentos: pendientes del back

Bitácora del front de R.1 (listado, detalle con las cinco pestañas, formulario único y Encabezado y pie). Lo que la pantalla pinta o necesita y el back no cubre todavía. Cada nota lleva su estado: **resuelta**, **pendiente del back** o **pendiente de diseño**.

## Pendientes del back

- 2026-12-16: pendiente del back: no hay endpoint de módulos para el filtro Módulo; el front usa los 4 nombres del CHECK de TDOCUMENTO_BASE.MODULO (api/types.ts, MODULOS_DOCUMENTO).
- 2026-12-16: pendiente del back: el listado no ordena por columna (ORDEN fijo del back); las columnas van sin ordenación aunque el prototipo dibuja las flechas.
- 2026-12-16: pendiente del back: la vista previa de un documento depende de reporting-service documento-vista-previa (V830.8); la documentación del back la marca Parcial (falta el endpoint Java).
- 2026-12-16: pendiente del back: la vista previa con texto sin guardar manda filters.TEXTO; reporting-service documento-vista-previa debe usarlo en lugar del texto guardado (hoy no hay confirmación de que lo lea).
- 2026-12-16: pendiente del back: la vista previa NO recibe la presentación, numeración ni opciones sin guardar (solo TEXTO viaja en filters); para verlas hay que guardar antes. Si diseño lo quiere, documento-vista-previa debe aceptar PRESENTACION, NUMERACION y OPCIONES en filters.
- 2026-12-16: pendiente del back: encargado_vigente del detalle no se usa: el aviso «Encargado vigente» se calcula en el front con los encargados del borrador (fecha local) para reflejar lo que aún no se guardó; el back lo calcula con CURRENT_DATE del servidor.
- 2026-12-16: resuelta en parte (2026-12-31): R.1.PRE.1 ya dibuja «Vista previa del modelo» como el prototipo: la hoja con el encabezado y el pie guardados del establecimiento (la misma vista previa de Encabezado y pie). Sigue pendiente del back: el modelo solo trae id, nombre y predeterminado, así que la vista previa no cambia según el modelo elegido; hace falta una imagen o una vista previa por modelo.
- 2026-12-16: pendiente del back: el detalle de Presentación trae el margen efectivo (margen_mm) pero no el de la plantilla base: el placeholder «20 (el de la plantilla base)» usa el margen efectivo, que tras guardar uno propio ya no es el de la base. Falta margen_base en presentacion.
- 2026-12-16: pendiente del back: la marca de agua guardada solo trae pk_tarchivo y nombre; el front muestra el nombre con Quitar y no la imagen (haría falta el token de vista de file-service para pintarla). Los errores de formato y peso de la subida los pone file-service: el front muestra el mensaje que llegue.
- 2026-12-16: pendiente del back: Opciones llega como lista plana (codigo, etiqueta, enfoque, valor_base, valor) sin grupo ni sangría ni texto de ayuda; el front agrupa por código de opción (lib/opciones.ts: Información general, Rúbricas y actividades planeadas, Ejecución, Recursos y Adaptaciones con sangría) y lo desconocido sale en lista simple. Falta que el back devuelva grupo, nivel y ayuda.
- 2026-12-16: pendiente del back: R.1.OPC.1 a 3 dibujan un (i) en Puesto, Reconocimientos, Fechas de planeación, Forma de cálculo, Resultados, Registro narrativo y Evidencias y la Guía no trae su texto: esos iconos no se dibujan (no se inventa el texto). Solo llevan ayuda Rúbricas y Adaptaciones (texto de la Guía) y las opciones de un solo enfoque (enfoque del back).
- 2026-12-16: pendiente del back: la ayuda de Reinicio «Continuo» usa «La numeración sigue sin reiniciar.»; la Guía (NUM.3) dice «Los diplomas siguen sin reiniciar.», propio del diploma, y el detalle no trae un texto por documento.
- 2026-12-16: pendiente del back: el encabezado y pie no devuelve la sede (el JSON establecimiento trae nombre, codigo_dane, nit, resolucion, municipio, direccion, telefono, correo, pagina_web y fk_escudo); la vista previa de R.1.ENC.1 dibuja «Sede» con el nombre del establecimiento hasta que el back devuelva la sede.
- 2026-12-16: pendiente del back: el membrete guardado solo trae fk_membrete y membrete_nombre; la vista previa pide el token de vista de file-service por el pk para pintar la imagen (igual que el escudo, fk_escudo), y el back no valida que sea horizontal, aunque la ayuda de R.1.ENC.2 lo pide («horizontal»): el front no lo comprueba.
- 2026-12-16: pendiente del back: los mensajes de formato y peso del membrete los pone file-service (el mock usa «El membrete debe ser un archivo PNG, JPG o SVG.» y «El archivo del membrete no puede pesar más de 2 MB.» como aproximación); el front muestra el mensaje que llegue.
- 2026-12-16: pendiente del back: la vista previa del encabezado y el pie se arma en el cliente con los datos del establecimiento (no genera PDF); su texto de ayuda («El logo de la plataforma, el número de página, la fecha y el código QR no se pueden quitar») y el pie «bySloz · Página 1 de 1» salen del prototipo, no de un dato del back.

### Plantillas base (R.2)

- 2026-12-16: pendiente del back: los modelos gráficos sembrados (p. ej. «Institucional») no traen diseño (fk_tarchivo nulo); el front solo exige el diseño al crear, como V830.14, para que se puedan modificar.
- 2026-12-18: resuelta: el PDF de «Generar» se descarga con el Nombre del documento (`Certificado de conducta-AAAAMMDD.pdf`): reporting-service toma `documento_nombre` (`file-name-column`) para Content-Disposition; el front ya lee `filename*`.
- 2026-12-18: resuelta: el detalle del modal de R.2.CRE.5 lleva el año («… · 6°A · 2027»): la fila del listado de Matrícula trae `anio`, el año lectivo del periodo (fn_matricula_listar_interno).
- 2026-12-16: pendiente del back: avisos por correo: solo *Notificación electrónica* trae su texto definitivo, y el aviso de inicio de una valoración intermedia no está entre las ocho plantillas (pendientes 1 y 2 del back).
- 2026-12-16: pendiente del back: Bitácora › Documentos emitidos no lista los documentos creados de Funcionario (se verifican por su código) y un documento creado en papel Tarjeta sale sin encabezado ni QR.
- 2026-12-16: pendiente del back (base local): el listado de Matrícula falla con 400 (22P02) si hay un grado con CODIGO no numérico (`NULLIF(g.CODIGO,'')::INT` de fn_matricula_listar_interno, V176); en local lo provoca la semilla «CUARTO-FIX» de otra prueba.
- 2026-12-16: resuelta: «Generar …» bajaba la inicial de una sigla («qA R2»): V830.15 solo la baja si la segunda letra es minúscula.
- 2026-12-16: resuelta: los documentos creados de Matrícula no se ofrecían porque la fila del listado trae el nombre del estado y no su VALOR; documentos-creados devuelve ahora en `estados` el nombre del estado de matrícula (V830.15), y el front compara con `status`.
- 2026-12-16: resuelta: generar un documento creado que no está Activo responde 409 (Regla 13), como la comprobación de registro de reporting-service (V830.14).

## Pendientes de diseño

- 2026-12-16: pendiente de diseño: el back rechaza con «El texto debe incluir el campo [Campo].» (con corchetes) y el prototipo TEX.3 lo dibuja sin ellos; el front muestra el texto del back y lo valida igual antes de enviar.
- 2026-12-16: pendiente de diseño: PUT reemplaza la lista completa de ENCARGADOS y el prototipo no dibuja cómo editarlos ni quitarlos; el front agrega bajo la tabla la lista «Firmantes encargados» con Modificar y Quitar (sin ella no se podría quitar un cargo que tiene encargado: 409). Confirmar con diseño.
- 2026-12-16: resuelta (2026-12-31): las pestañas que pestanas[] no admite ya no se dibujan (informe, Regla 7 y Sección 4.2: la pestaña desaparece), como en el prototipo.
- 2026-12-16: pendiente de diseño: las flechas de ordenación de las columnas de Firmantes del prototipo no van (3 filas máximo, sin ordenación).
- 2026-12-16: pendiente de diseño (revisión en navegador): el editor del texto (contentEditable con etiquetas, Insertar campo, pegar, Enter) y Presentación, Numeración, Opciones y Encabezado y pie no se probaron en navegador (solo mocks y tests escritos); falta una pasada con Playwright. El folio y el número mínimos se validan en el cliente solo contra el último emitido del libro y reinicio guardados, y si el usuario los cambia decide el back.
- 2026-12-16: pendiente de diseño: en Encabezado y pie, sin cambios el botón de la cabecera es «Cerrar» (como en el resto de pantallas que guardan) y lleva a la pestaña Documentos; el prototipo dibuja siempre «Cancelar». Cambiar de pestaña con cambios sin guardar pide confirmación. El prototipo no dibuja el estado de solo lectura de esta pestaña: el Superadministrador la ve con los controles deshabilitados y el badge «Solo lectura».

## Resueltas

- 2026-12-16: resuelta (fase 2): la prueba del listado no distinguía si Configurar queda de solo lectura para el Superadministrador; el listado sigue dejando Configurar habilitado y el detalle llega con solo_lectura, así que la pantalla de configuración se ve sin controles.
- 2026-12-16: resuelta (fase 4): las pestañas del listado (Documentos y Encabezado y pie) van en la página, con la pestaña en la URL (`?pestana=ENCABEZADO`); Encabezado y pie es R.1.ENC (GET y PUT /configuracion-reportes/encabezado-pie y subida del membrete). El selector de columnas del prototipo lo da «Columnas visibles» de la tabla.
- 2026-12-16: resuelta (fase 3): Presentación, Numeración y Opciones ya se dibujan, con formulario único y Guardar solo con cambios.
- 2026-12-31: resuelta: las ayudas (ⓘ) de Opciones usan los textos del prototipo, incluidas Puesto, Reconocimientos, Constancia en el portal y Fechas de planeación (lib/opciones.ts).
- 2026-12-31: pendiente del back: el CHECK de TDOCUMENTO_BASE.MODULO usa mayúsculas en cada palabra («Cobertura Educativa»); el front solo lo muestra con mayúscula inicial (etiquetaModulo en api/types.ts) y sigue enviando el valor del CHECK. Si el back lo normaliza, quitar la etiqueta.
