---
paths:
  - "src/**/*.tsx"
  - "src/**/hooks/**"
---

# `useMemo` y React Compiler

El compilador está activo: no añadir `useMemo`/`useCallback` por reflejo. Pero **no quitar uno
existente sin seguir su valor a todos los consumidores**, no solo a los efectos del mismo
fichero. Quitar los «redundantes» rompió Roles-menús (#747): el `Map` del estado guardado se
recreaba en cada render y el editor hijo reiniciaba su borrador al cambiar la referencia (los
interruptores volvían solos).

Conservar el memo si algún consumidor (props a hijos, contextos, hooks) lo usa en deps de
`useEffect`/`useLayoutEffect`, en `key`, o compara referencias para reiniciar estado. Ante la
duda, dejarlo con un comentario de una línea con el porqué.

Una limpieza «sin cambio de comportamiento» de memos no se da por buena con `tsc` y `oxlint`:
la revisión mira los consumidores.
