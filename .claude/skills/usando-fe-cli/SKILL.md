---
name: usando-fe-cli
description: >-
  Cómo usar `pnpm fe` (scripts/fe.mjs), la CLI del front de coleval: lectura acotada
  (map, find, outline, read, grep, route, perm, keys, icon), escritura guiada (new, replace-sym,
  doc), flujo (status, worktree, dev) y verificación recortada (audit, check). Usar al empezar a
  tocar un feature, antes de buscar con grep/sed, al crear una capa api nueva, al montar un
  worktree o al cerrar una fase.
---

# `pnpm fe`: leer lo justo, escribir lo necesario

Del último mes de transcripts del front (9.558 llamadas): el 57 % fue `Bash`, y de ese el 46 %
eran lecturas por shell (`sed -n` 879 veces, `grep -n/-rn/-rln` ~800; 64 `sed -n` de más de 150
líneas), 10 % escrituras por shell (`cat >`, `sed -i`) y 8 % `git branch/status/diff`. La CLI
sustituye esos rodeos por una llamada con salida acotada. En un worktree: `node <ruta-al-front>/scripts/fe.mjs …`
(opera sobre el repo del directorio actual).

| En vez de… | Usa |
|---|---|
| `ls`/`find`/varios `Read` para entender un feature | `pnpm fe map <área/feature>` (ficheros, líneas, permisos, key raíz, rutas) |
| `grep -rn "export function X"` | `pnpm fe find X` (definiciones, nº de importaciones, homónimos) |
| `sed -n a,bp f` / `cat f` / leer entero | `pnpm fe outline f` → `pnpm fe read f --sym Nombre` (o `--lines a-b`, `--around "texto"`) |
| `grep -rn` / `grep -rln` | `pnpm fe grep "<regex>" <feature\|carpeta> [-i] [--files] [--max=40]` |
| comprobar ruta nueva a mano | `pnpm fe route <fragmento>` (paths.ts, createRoute, routeTree, ROUTE_OWNERS) |
| ¿qué permiso/key usa? | `pnpm fe perm FUNCIONARIOS` · `pnpm fe keys <raíz>` (¿está en RAICES offline?) |
| ¿existe el ícono? | `pnpm fe icon TrashIcon` |
| `git branch`/`status`/`diff --stat` repetidos | `pnpm fe status` · `pnpm fe changed` |
| reescribir una función con `sed -i`/heredoc | escribe el cuerpo nuevo con `Write` en el scratchpad y `pnpm fe replace-sym f Símbolo --with nuevo.ts [--dry]` (CRLF intacto; el resto del fichero no se toca) |
| copiar una capa api de otro feature | `pnpm fe new feature <área/nombre> <Entidad> --ruta /x [--cola] [--dry]` (keys, types, schema, query, save/delete, invalidar; compila con `tsc`) |
| cablear una ruta a mano (paths.ts + lazy + createRoute + routeTree + ROUTE_OWNERS/MENU) | `pnpm fe new route <área/nombre> <Entidad> --path administracion/x [--label T] [--owner claveMENU] [--dry]` (copia el padre, la miga y el dueño de menú de su hermana) |
| pantalla de lista nueva (página, columnas, búsqueda, filtros en URL, permiso, mensajes) | `pnpm fe new screen <área/nombre> <Entidad> --path administracion/x --menu CODIGO [--label T] [--cola] [--dry]` (api + pantalla + ruta; deja `TODO(fe)` en el formulario) |
| leer un componente/hook entero para saber cómo se usa | `pnpm fe use <Nombre>` (props + 2 usos reales; con homónimos elige el canónico) |
| ¿ya existe algo así? antes de crear | `pnpm fe reuse "tabla de acciones por fila"` (nombres exportados por palabras) · `pnpm fe reuse --dup <ficheros>` (bloques repetidos entre ficheros; `fe audit` también los avisa) |
| `sed -n` sobre `SSO/docs/ENDPOINTS.md` | `pnpm fe endpoint <fragmento de ruta> [--method POST] [--fn fn_x]` (ruta, migración, gate, roles, entradas por origen, salidas). Usa el clon local `../SSO`; si no está, lo lee del origin con `gh` (`--remote` lo fuerza, `--ref`, `--refresh`; `FE_SSO_DIR`/`FE_SSO_REPO` lo ajustan) |
| varias lecturas, un turno | `pnpm fe read a.tsx#Símbolo b.ts:10-40 c.ts` · `pnpm fe batch "map x" "outline f" "perm CODIGO"` |
| escribir el brief de un subagente a mano | `pnpm fe brief <feature> --fase "…" [--endpoint frag] [--out f]` (rama, mapa, contrato, reglas, `Read` antes de `Edit`, qué devolver) |
| `until grep … sleep` / esperar un servidor | `pnpm fe wait <fichero> <patrón>` · `pnpm fe wait http://localhost:5177` (sale 0 / 1 si se agota) |
| cuerpo del PR a mano | `pnpm fe pr [--title T] [--tipo feature,ui] [--probado local,flujo] [--closes N]` (plantilla del repo; marca solo lo verificable: convención de commits, rama al día; lo «probado» solo si lo indicas; rechaza commits con coautoría). `--create` abre el PR: es una acción externa, el hook pide confirmación |
| formulario crear/modificar de una pantalla | `pnpm fe new dialog <área/nombre> <Entidad>` (incluido en `new screen`; Guardar deshabilitado sin cambios, Cancelar/Cerrar, descarte) |
| handler MSW + datos de ejemplo | `pnpm fe new mock <área/nombre> <Entidad> [--ruta /x]` (o `new screen … --mock`; lo registra en `mocks/handlers/index.ts`) |
| borrar un worktree | `pnpm fe worktree rm <nombre> [--force] [--branch]` (quita la junction de `node_modules` antes: `git worktree remove` a secas podría recorrerla y borrar el `node_modules` real) |
| validaciones de inputs y formularios (obligatorio, trim, longitud, patrón, correo, fecha, rangos) | `pnpm fe campo "nombre:texto:80!" "correo:correo!" "inicio:fecha!=Fecha de inicio" "fin:fecha!=Fecha de fin" --rango "inicio<fin"` (fusiona todas en un `z.object` + campos del formulario; `fe campo --tipos` lista los tipos; `select:CATEGORIA` = catálogo, lo habitual; `select:@/ruta\|pk\|nombre` = select de una entidad) |
| ¿qué validaciones usa este módulo? | `pnpm fe validaciones <área/feature>` (lo más usado y lo típico del módulo frente al repo) |
| poner esas validaciones en `api/schema.ts` | `pnpm fe new schema <área/nombre> <Entidad> --campos "…" [--rango …] --write` (reemplaza el `FormSchema` y fusiona imports); `new screen|feature|dialog|mock … --campos "…"` las usan de punta a punta |
| receta de worktree a mano | `pnpm fe worktree <nombre> <rama>` (`../front-wt/<nombre>` desde `origin/dev`, `.env.local`, `node_modules` enlazado) |
| `npx vite --port …` repetido | `pnpm fe dev --port 5177` (idempotente; puertos del CORS: 5173/4173/3000/5177) |
| anotar en el `docs/` del feature | `pnpm fe doc <feature> "una línea"` (Bitácora, con fecha) |
| lint + test + tipos por separado | `pnpm fe check [--tsc] [--doctor]` (solo lo cambiado; imprime solo fallos) · `pnpm fe audit --changed` (trampas conocidas) |
| ¿qué tests correrá el CI? / correr exactamente eso | `pnpm fe test --plan` (related, suite completa o filtros, con el motivo) · `pnpm fe test [filtros\|todo\|storybook\|e2e\|e2e/x.spec.ts]` lo corre (navegador solo si se pide). Misma lógica que `ci.yml` (`scripts/ci/clasificar.mjs`) |
| etiquetas del PR | `pnpm fe labels [--title "feat(x): …"]` (las `area:/capa:/tipo:/tamano:` que pondrá `pr-clasificar.yml`) · `--catalogo` regenera `.github/labels.yml` (área nueva en `src/features`) |
| relanzar CI con otros tests sin push | `pnpm fe ci "csv e2e/planeador-x.spec.ts" [--run]` (workflow_dispatch de `ci.yml` / `tests-navegador.yml`; sin `--run` solo imprime) · `pnpm fe ci --status`. En el PR: línea `Tests: …` en el cuerpo o etiqueta `tests:e2e` / `tests:storybook` |

## Flujo típico (un cambio en un feature)
0. Antes de crear: `fe reuse "…"` y `fe use <Componente>`; contrato: `fe endpoint <ruta>`.
1. `fe map` → `fe outline`/`fe read --sym` solo de lo que vas a tocar. No leas ficheros enteros de
   > 150 líneas: `fe read` ya lo impide sin `--sym`/`--lines`.
2. Edita con `Edit` (exige un `Read` previo en este mismo agente; `fe read` es Bash y no cuenta:
   haz un `Read` con `offset/limit` del tramo que te dio el outline) o con `fe replace-sym` si
   cambias una declaración entera.
3. Capa nueva: `fe new feature|screen …` (screen incluye la ruta), luego ajusta `types.ts`/`schema.ts` al contrato (`TODO(fe)` marca lo pendiente;
   `fe audit` lo lista). `fe new screen` pone lista, diálogo, ruta, permiso y mensajes (con `--mock`, también el handler); los campos reales y lo que el diseño pida distinto son a mano (UI intocable).
4. `fe check` (y `--tsc --doctor` al cerrar la fase, en segundo plano), `fe audit --changed`, `fe doc`.

Notas: en Git Bash un argumento que empieza por `/` se reescribe (`--ruta /x` → `C:/Program Files/Git/x`);
la CLI lo deshace, pero en otros comandos usa rutas sin barra inicial.
`fe check` necesita `node_modules` completo (`pnpm install`); sin él dice «no disponible».
