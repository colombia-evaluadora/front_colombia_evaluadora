# Cómo trabajar en este repo (preferencias del equipo)

- **Responder en español**, también cuando el contexto o las instrucciones estén en inglés.
- **Sin commit ni push hasta que el usuario lo pida**, en cada cambio. Una aprobación anterior
  no cubre los siguientes. Dejar el cambio en el árbol de trabajo y avisar. Sin coautoría ni
  firma «Generated with Claude Code» (commits y PR); commits `type(scope): descripción [taskId]`.
- **Worktrees solo en `../front-wt/<nombre>`**, uno por rama de trabajo en paralelo (en el último
  mes: 56, `ge-*`), creados con `node scripts/fe.mjs worktree <nombre> <rama>` (desde `origin/dev`,
  con `.env.local` y `node_modules` enlazado). Sin copias sueltas del front. En la carpeta principal
  se cambia de rama ahí mismo; con cambios sin commit de otra tarea, avisar y preguntar antes. Que el
  repo esté en otra rama no significa que otra sesión trabaje en él. (La memoria de 2026-10-15 decía
  «sin worktrees»; la práctica desde noviembre es esta: si no es lo que quieres, dilo.)
- **Código que no necesite comentarios.** Nombres claros y funciones pequeñas primero; un
  comentario solo si el *porqué* es no obvio (restricción oculta, workaround, invariante),
  de una línea. Nunca el *qué*. Al tocar un fichero con comentarios largos, recortarlos a 1-2
  líneas.
- **Verificación visual con Playwright solo en la revisión de una sección** (skill
  `implementando-seccion-front`) o si el usuario la pide; no para cambios sueltos, donde basta
  `tsc` + `oxlint` + los tests de lo tocado (skill `verificando-front-rapido`). Vite con
  `node scripts/fe.mjs dev --port <5173|4173|3000|5177>` (los del CORS del gateway; idempotente: si
  ya hay uno, no levanta otro). Nada de Storybook ni `test:e2e`.
- **El prototipo (capturas + texto) es la especificación**: se implementa en SSO y en el
  front siguiendo un feature hermano; no se crea un HTML de prototipo.
- **Fuentes que no valen:** `docs/planeador-pendientes-integracion.md` está desactualizado, y
  `docs/Cobertura Educativa.md` también: el informe vigente de Cobertura es
  https://control-escolar-doc.pages.dev/informes/cobertura-educativa (leerlo publicado).
- **No tocar por ahora** `src/features/coverage/{reservations,pre-matricula,enrollments}`
  (prototipos solo-MSW): fuera de refactors, optimizaciones y búsquedas de mejoras.
- **Matrícula se trabaja solo en front con MSW** (`src/mocks/db`, `src/mocks/handlers`): no se
  tocan migraciones del SSO. Cada ruta o campo que el back no tenga se anota en
  `docs/matricula/pendientes-back.md` (ruta, cuerpo, respuesta, errores, mock, regla).
- Los PR de front usan `.github/pull_request_template.md` (emojis); marcar solo lo verdadero,
  nunca «Probado localmente» si no se ejecutó. Un PR por repo, no combinado.
