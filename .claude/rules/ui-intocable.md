---
paths:
  - "src/components/**"
  - "src/features/**/components/**"
  - "src/features/**/pages/**"
---

# La UI sigue un diseño estricto

- **No reestructurar diálogos, tablas ni pestañas como efecto de una integración con el
  backend**, aunque el modelo de datos cambie de forma (un agregado que el back parte en dos
  recursos, un campo nuevo…). Se orquestan las llamadas nuevas **detrás de la UI existente**
  (mismo diálogo, mismo diseño, un solo «Guardar»: crear padre → esperar id → crear hijos).
  Solo se toca la estructura si el usuario pide un cambio de UI/UX; si parece imprescindible,
  parar y preguntar «esto exige reestructurar X: ¿lo quieres o dejo la UI y orquesto por
  debajo?» antes de escribir componentes. (Una vez se reescribieron ~15 componentes por esto.)
- **`src/components/ui/` es intocable**, salvo `src/components/ui/icons.tsx` (ahí se añaden
  íconos nuevos). El hook `pre_tool.py` pide confirmación al editar el resto.
- **Excepción: `dw3` (correo de git `dw3@solinces.com`) puede editar cualquier cosa del proyecto**
  (`src/components/ui/`, estilos, reestructurar diálogos o tablas, carpetas congeladas), sin confirmación.
  Se reconoce con `git config user.email`; los demás siguen con las reglas de arriba. Las demás guardias
  (commit/push, PR, verificaciones lentas) no dependen de quién edita.
- Las reglas de UI de `ui-reglas-13.md` (buscador, acciones de fila, modales, Guardar sin cambios
  deshabilitado, ancho completo…) se revisan **antes** de entregar la vista.
- Mayúscula solo inicial en todo texto de UI; todo texto, error y comentario en español.
