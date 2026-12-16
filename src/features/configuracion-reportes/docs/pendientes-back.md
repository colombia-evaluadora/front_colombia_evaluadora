# Configuración de reportes › Documentos: pendientes del back

Bitácora del front (R.1, fase 1: listado). Lo que la pantalla pinta o necesita y el back no cubre todavía.

## Bitácora

- 2026-12-16: pendiente-back: no hay endpoint de módulos para el filtro Módulo; el front usa los 4 nombres del CHECK de TDOCUMENTO_BASE.MODULO (api/types.ts, MODULOS_DOCUMENTO).
- 2026-12-16: pendiente-back: la prueba del listado no distingue si Configurar queda de solo lectura para el Superadministrador; el front deja Configurar siempre habilitado (puede_configurar se guarda en el modelo para la fase 2).
- 2026-12-16: pendiente-back: las pestañas del listado (Documentos y Encabezado y pie) y el selector de columnas del prototipo van en fases siguientes; Encabezado y pie es R.1.ENC.
- 2026-12-16: pendiente-back: la vista previa depende de reporting-service documento-vista-previa (V830.8); la documentación del back la marca Parcial (falta el endpoint Java).
- 2026-12-16: pendiente-back: el listado no ordena por columna (ORDEN fijo del back); las columnas van sin ordenación aunque el prototipo dibuja las flechas.
- 2026-12-16: pendiente-back: la vista previa con texto sin guardar manda filters.TEXTO; reporting-service documento-vista-previa debe usarlo en lugar del texto guardado (hoy no hay confirmación de que lo lea).
- 2026-12-16: pendiente-back: el back rechaza con «El texto debe incluir el campo [Campo].» (con corchetes) y el prototipo TEX.3 lo dibuja sin ellos; el front muestra el texto del back y lo valida igual antes de enviar.
- 2026-12-16: decisión de UI: PUT reemplaza la lista completa de ENCARGADOS y el prototipo no dibuja cómo editarlos ni quitarlos; el front agrega bajo la tabla la lista «Firmantes encargados» con Modificar y Quitar (sin ella no se podría quitar un cargo que tiene encargado: 409). Confirmar con diseño.
- 2026-12-16: decisión de UI: las cinco pestañas se ven siempre y las que pestanas[] no admite quedan deshabilitadas con «Este documento no tiene …» (el prototipo solo dibuja las que aplican); Presentación, Numeración y Opciones muestran «Próximamente» hasta la fase 3.
- 2026-12-16: pendiente-front: las flechas de ordenación de las columnas de Firmantes del prototipo no van (3 filas máximo, sin ordenación); el editor del texto (contentEditable con etiquetas, Insertar campo, pegar, Enter) no se probó en navegador: falta Playwright.
- 2026-12-16: pendiente-back: encargado_vigente del detalle no se usa: el aviso «Encargado vigente» se calcula en el front con los encargados del borrador (fecha local) para reflejar lo que aún no se guardó; el back lo calcula con CURRENT_DATE del servidor.
