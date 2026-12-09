---
name: leyendo-prototipo
description: >-
  Lee las capturas y el texto de un prototipo de coleval una sola vez y lo deja como una ficha
  por pantalla (columnas, filtros, acciones por fila, campos con su tipo, estados, textos
  vacíos, permisos) lista para implementar, sin releer imágenes. Usar al recibir capturas o un
  prototipo como especificación de una vista, antes de escribir el primer componente.
---

# Leer un prototipo una vez

El prototipo manda **qué hay en la pantalla**; `.claude/rules/ui-reglas-13.md` manda **cómo se ve**. Los estilos
propios del prototipo (colores, tablas, botones, etiquetas flotantes, el ⋮) no son diferencias.
No se crea un HTML de prototipo ni se levanta la app.

1. **Fuentes, en este orden:** especificación publicada (Cobertura:
   `control-escolar-doc.pages.dev`, no `docs/*.md`), anexo de listas, perfil del módulo
   (`SSO/.claude/skills/implementando-seccion-front/modulos/<modulo>.md`), documento del feature
   (`src/features/<f>/docs/*.md`) y luego las capturas. Las listas de valores salen del anexo/endpoint,
   nunca del prototipo.
   **Pantallas del sitio de Control Escolar:** no pidas `obtener_pantalla` (60-75 mil caracteres
   cada una). Renderízalas una vez con
   `node ../SSO/.claude/skills/consultando-control-escolar/capturar-prototipos.cjs <scratchpad>/proto <ID>...`:
   deja `<ID>.png` (el HTML del prototipo como imagen) y `<ID>.md` (guía UX con el wireframe y sus
   notas, informe y reglas). Lee **las dos**: las notas y la guía traen textos exactos y casos que la
   imagen no muestra.
2. **Una pasada por captura** con `Read` (imagen), todas las de la sección en el **mismo mensaje**.
   Si son más de 3 pantallas, delega en el agente `lector-prototipo` (devuelve la ficha) y no
   leas tú las imágenes otra vez: trabaja desde la ficha.
3. **Ficha por pantalla** (plantilla): título y ruta · columnas en orden (cuáles son enlace,
   cuáles se truncan) · contadores («N de M») · filtros y su sintaxis `campo:(valor)` · botones de
   cabecera · acciones por fila (orden: «Ver detalle» primero) · campos (tipo: texto, número,
   select, multiselección, fecha, archivo; obligatorio; ayuda; límite) · estados y badges · textos
   vacíos y de error · bloques especiales (avisos, sugerencias) · formatos (fechas, rangos).
4. **Permisos por pantalla:** qué acciones ve cada rol según la especificación, mapeadas a
   `useMenuPermission` (código de menú), capacidades del back y `puede_*` por fila (`rules/permisos.md`).
   Lo que la especificación no aclare se anota como decisión pendiente, no se supone.
5. **Contrato:** cruza la ficha con el endpoint real (`integrando-endpoint-front`): lo que el
   back no tenga va a `pendientes-back.md`, no se simula.
6. **Guarda la ficha** en `src/features/<f>/docs/<tema>.md` (o el `docs/` del módulo) con fecha:
   la siguiente sesión la lee en vez de volver a mirar las capturas.
7. Si el usuario corrige algo de la pantalla, busca el mismo patrón en el resto de la sección y
   corrígelo todo junto.

Credenciales del sitio de prototipos: nunca en un fichero del repo, commit, PR ni salida de comando.
