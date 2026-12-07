---
name: consultando-control-escolar
description: >-
  Consulta el diseño de Control Escolar (informes, Guía UX, pantallas del prototipo,
  componentes, medidas, íconos, avance) por el MCP `control-escolar` o su API REST de solo
  lectura, para implementar el front de coleval. Usar al empezar una vista, al dudar de un
  campo, validación, permiso o texto, o al comprobar colores, medidas e íconos de un componente.
  Complementa `leyendo-prototipo` (capturas locales) con la fuente viva.
---

# Consultando Control Escolar desde el front

Fuente viva de **qué se dibuja y qué reglas aplican**. Solo lectura. El **cómo** se
escribe en el front sigue en `.claude/rules/*` y `usando-fe-cli`; el contrato con el
backend, en `integrando-endpoint-front`.

## Acceso

- Sitio: `https://control-escolar-doc.pages.dev`. Token propio, lo da el administrador.
  **Nunca** en commits, capturas, stories ni mocks. Vive en `~/.sso-secrets/` o en la
  config local de Claude Code.
- Cabecera `Authorization: Bearer <TOKEN>` en **todas** las solicitudes.
- Conectar el MCP (alcance local, nunca `--scope project`: guardaría el token en el repo):

```
claude mcp add --transport http control-escolar https://control-escolar-doc.pages.dev/api/mcp --header "Authorization: Bearer <TOKEN>"
```

Reiniciar Claude Code y comprobar con `/mcp`. Sin herramientas en la sesión: `curl` a la API.

## Qué consultar para el front

| Al hacer… | MCP | API REST |
|---|---|---|
| Elegir qué pantalla toca | `listar_pantallas` (filtro por texto) | `/api/v1/pantallas.json` |
| Contexto de una vista (sección de la Guía, reglas) | `obtener_pantalla <id>` | `/api/v1/pantallas/<id>` |
| Campos, validaciones, listas, permisos de un formulario | `leer_seccion` | `/api/v1/modulos/<modulo>/<seccion>.json` |
| Buscar un texto o regla | `buscar` | `/api/v1/buscar?q=…&modulo=…` |
| Medidas, estados y íconos de un componente | `obtener_componentes` | `/api/v1/componentes/<id>.json` |
| Colores claro/oscuro, tipografía, menú lateral | `obtener_diseno` | `/api/v1/diseno.json` |
| Ver la pantalla real | `obtener_prototipo <id>` | `/api/v1/prototipo/<id>` |
| Selector con datos externos (Municipio, País…) | `listas_con_datos_externos` | — |
| Qué está construido / comentarios de revisión | `avance_construccion`, `comentarios_revision` | `/api/v1/avance`, `/comentarios` |

Componentes (ids): botones, busqueda, chips, tabla, menu_acciones, pie_listado,
cabecera_formulario, acordeon, campos, modales, avisos, pasos, pestanas, radio,
interruptor, campo_numerico, descripciones, fecha, progreso, carga_archivos,
linea_de_tiempo, control_segmentado, cifra, arbol, ruta_navegacion, avatar
(el selector de hora usa las medidas de `fecha`).

## Flujo al implementar una vista

1. `obtener_pantalla <id>`: sección del informe que la gobierna y reglas.
2. `leer_seccion` de esa sección: campos con tipo, obligatoriedad, validaciones,
   textos y permisos por rol. Es la base de la ficha; si ya hay capturas locales,
   `leyendo-prototipo` las convierte en ficha y esto la contrasta.
3. Por cada pieza, `obtener_componentes <id>`: medidas en px y el ícono Lucide de cada
   botón. Mapearlo a los componentes de `ui-intocable.md` / `ui-reglas-13.md`; **no se
   inventa un componente ni se tocan los intocables** para clavar una medida.
4. Selectores con datos externos: `listas_con_datos_externos`. No se escriben valores a
   mano; sin fuente, la lista lleva solo `Sin información`. Los demás valores de lista
   vienen del Anexo A y del backend (`TLISTA_VALOR`), no del front.
5. Permisos: la sección 7 del informe dice quién ve y quién actúa; el front oculta o
   deshabilita según lo que el backend devuelva (`permisos.md`), no por duplicar la regla.
6. Lo que la sección 9 (decisiones pendientes) deja abierto se pregunta; no se asume.
7. Lo que el informe pide y el backend aún no entrega: anotarlo en pendientes-back
   (`integrando-endpoint-front`), con mock según `mocks-y-contrato.md`.

## Revisión visual contra el prototipo

1. `obtener_prototipo <id>` → URL.
2. Playwright con el token en *todas* las solicitudes (la página carga su código del
   mismo sitio): en `run_code`, `page.setExtraHTTPHeaders({Authorization:'Bearer <TOKEN>'})`,
   viewport 1440×900, `setDefaultTimeout(8000)`. El botón de la cabecera alterna
   claro/oscuro; revisar ambos.
3. Comparar con la app local lado a lado. Valores exactos desde `obtener_diseno` y
   `obtener_componentes`, no midiendo la captura.
4. Antes de corregir un estilo ajeno, `git blame` (no revertir estilos de otro autor).

## Trampas

- Los JSON vienen en UTF-8; en Windows (cp1252) abrirlos en Python con `encoding='utf-8'`.
- Secciones largas no caben de una vez: leer por tramos o buscar el número de regla.
- Pantallas `L.*` (Servicio de Licencias): solo contexto, sin prototipo; `aplicacion`
  las distingue de `control-escolar`.
- Varios ids comparten prototipo (`C.1.DOC.3a` → `C.1.DOC.2`): el `titulo` indica la base.
- `401`/`403`: token ausente, con `Bearer` mal escrito, con comillas o no enviado en una
  solicitud secundaria.
- Contenido en borrador (Revisión 0): puede cambiar; reconsultar si pasó tiempo.
