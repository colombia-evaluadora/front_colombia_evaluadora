#!/usr/bin/env node
// fe — CLI del front para que un agente lea acotado y escriba lo necesario.
// Sin dependencias (Node >= 22). Salida compacta, sin color. `pnpm fe help`.
import { spawn, spawnSync } from "node:child_process"
import { existsSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, rmdirSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

// La raíz es el repo (o worktree) del directorio actual: la misma CLI sirve en cualquier worktree.
const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).stdout.trim()
const ROOT = top && existsSync(join(top, "src")) ? resolve(top) : resolve(dirname(fileURLToPath(import.meta.url)), "..")
process.chdir(ROOT)
const DOCTOR = "react-doctor@0.9.23"

// ---------- utilidades ----------
const out = (s = "") => process.stdout.write(s + "\n")
let BATCH = false
const fail = (s, code = 1) => {
  if (BATCH) throw new Error(s)
  process.stderr.write(s + "\n")
  process.exit(code)
}
/** Ejecuta fn capturando lo que imprime con `out` (para reutilizar un comando dentro de otro). */
function captureOut(fn) {
  const write = process.stdout.write.bind(process.stdout)
  let buf = ""
  process.stdout.write = (s) => ((buf += s), true)
  try {
    fn()
  } finally {
    process.stdout.write = write
  }
  return buf.replace(/\n$/, "")
}
const posix = (p) => p.replaceAll("\\", "/")
const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, "")
const git = (args) => spawnSync("git", args, { encoding: "utf8", cwd: ROOT, maxBuffer: 64 * 1024 * 1024 })
const read = (f) => readFileSync(f, "utf8")
const eolOf = (t) => (t.includes("\r\n") ? "\r\n" : "\n")
const lines = (t) => t.split(/\r?\n/)
const cap = (arr, max, what = "líneas") => {
  if (arr.length <= max) return arr
  return [...arr.slice(0, max), `… +${arr.length - max} ${what} (sube --max)`]
}

// Git Bash reescribe `/x` como `C:/Program Files/Git/x` (conversión de rutas de MSYS): se deshace en todos los argumentos.
const unmsys = (s) => s.replace(/^([^=]*=)?[A-Za-z]:[\/]Program Files[\/]Git[\/]/, (m, k) => `${k ?? ""}/`)
function parseArgs(argv0) {
  const argv = argv0.map(unmsys)
  const pos = []
  const opt = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "-i") opt.i = true
    else if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=")
      if (v !== undefined) opt[k] = v
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--") && VALUE_OPTS.has(k)) opt[k] = argv[++i]
      else opt[k] = true
    } else pos.push(a)
  }
  return { pos, opt }
}
const VALUE_OPTS = new Set(["campos", "rango", "fem", "timeout", "interval", "code", "ref", "title", "resumen", "tipo", "pantallas", "probado", "closes", "fase", "endpoint", "out", "method", "fn", "schema", "path", "label", "menu", "after", "owner", "parent", "crumb", "page", "page-file", "key", "port", "file", "sym", "lines", "around", "C", "max", "with", "index", "ruta", "base", "n", "tests"])

function gitGrep(pattern, paths = ["src"], extra = []) {
  const r = git(["grep", "-n", "-I", "-P", ...extra, pattern, "--", ...paths])
  return r.stdout.split("\n").map((s) => s.replace(/\r$/, "")).filter(Boolean)
}
function srcFiles(dir = "src") {
  const r = git(["ls-files", "-co", "--exclude-standard", "--", dir])
  return r.stdout.split("\n").filter(Boolean).map(posix)
}
function changedFiles(base = "origin/dev") {
  const set = new Set()
  for (const args of [
    ["diff", "--name-only", "--diff-filter=d", `${base}...HEAD`],
    ["diff", "--name-only", "--diff-filter=d"],
    ["diff", "--name-only", "--diff-filter=d", "--cached"],
    ["ls-files", "-o", "--exclude-standard"],
  ]) {
    git(args).stdout.split("\n").filter(Boolean).forEach((f) => set.add(posix(f)))
  }
  return [...set].filter((f) => existsSync(f))
}
const isCode = (f) => /^src\/.*\.(ts|tsx)$/.test(f)

// ---------- esquema de declaraciones (outline) ----------
const DECL = /^(export\s+)?(default\s+)?(declare\s+)?(async\s+)?(function\*?|const|let|class|interface|type|enum|abstract class)\s+([A-Za-z_$][\w$]*)/

function outlineOf(text) {
  const L = lines(text)
  const decls = []
  for (let i = 0; i < L.length; i++) {
    const m = DECL.exec(L[i])
    if (m) decls.push({ name: m[6], kind: m[5].replace("abstract ", ""), exported: Boolean(m[1]), start: i })
  }
  const isCommentLine = (s) => /^\s*(\/\*\*?|\*\/?|\/\/)/.test(s)
  for (let k = 0; k < decls.length; k++) {
    const d = decls[k]
    let cs = d.start
    while (cs > 0 && isCommentLine(L[cs - 1])) cs--
    d.commentStart = cs
    let end = (k + 1 < decls.length ? decls[k + 1].start : L.length) - 1
    if (k + 1 < decls.length) while (end > d.start && isCommentLine(L[end])) end--
    while (end > d.start && L[end].trim() === "") end--
    d.end = end
  }
  const imports = []
  for (let i = 0; i < L.length; i++) if (/^import\b/.test(L[i])) imports.push(i)
  const importEnd = imports.length ? findImportEnd(L, imports[imports.length - 1]) : -1
  return { L, decls, importEnd }
}
function findImportEnd(L, i) {
  while (i < L.length && !/(from\s+["'][^"']+["']|^import\s+["'][^"']+["'])\s*;?\s*$/.test(L[i])) i++
  return i
}

// ---------- help ----------
const HELP = `fe — lectura acotada y escritura guiada del front  (pnpm fe <cmd>)

LEER (acotado; usa estos en vez de Read/Grep sueltos)
  map <feature>              mapa compacto de un feature (api, páginas, rutas, permisos, keys)
  grep <regex> [dir|feature] [-i] [--files] [--max=40]
                             búsqueda acotada (sustituye grep -rn/-rln)
  use <Componente>           firma de props + 2 usos reales (sin leer el componente entero)
  reuse "descripción"        ¿ya existe algo así? (nombres exportados por palabras) · reuse --dup <ficheros>: duplicados
  endpoint <fragmento>       contrato desde docs/ENDPOINTS.md del SSO (clon local o, si no está, origin vía gh)
  find <nombre>              dónde está un componente/hook/función (y cuál es el canónico)
  outline <fichero>          declaraciones con rango de líneas
  read <fichero> [--sym N | --lines a-b | --around "texto" --C 12]   (varios: read a.tsx#Sim b.ts:10-40)
                             lectura acotada; un fichero > 150 líneas exige uno de los tres (--all lo fuerza)
  route <fragmento>          estado de una ruta: paths.ts, createRoute, routeTree, miga, ROUTE_OWNERS
  perm <CODIGO>              dónde se usa un código de menú (useMenuPermission)
  keys <raiz>                usos de una query key y si su raíz es persistible sin red (RAICES)
  icon <nombre>              ¿existe el ícono en ui/icons.tsx? (parecidos)
  changed                    ficheros que difieren de origin/dev (+ sin seguir)

ESCRIBIR (solo lo necesario)
  replace-sym <fichero> <símbolo> --with <fichero-nuevo> [--index n] [--dry]
                             sustituye una declaración completa (conserva CRLF; no toca el resto)
  new feature <área/nombre> <Entidad> [--ruta /x] [--cola] [--dry]
                             capa api: keys, types, schema, query, save/delete, invalidar
  new query|mutation <área/nombre> <Entidad> [--ruta /x] [--cola] [--dry]
  new route <área/nombre> <Entidad> --path <ruta/sin/barra> [--label T] [--after clave] [--owner claveMENU] [--page Export --page-file @/…] [--schema nombre] [--no-search] [--dry]
                             cablea una ruta: paths.ts, lazy + createRoute + routeTree, ROUTE_OWNERS/MENU (junto a su hermana)
  new screen <área/nombre> <Entidad> --path <ruta> --menu CODIGO [--label T] [--cola] [--mock] [--dry]
                             api + lista (página, columnas, búsqueda, filtros en URL) + diálogo crear/modificar + ruta + mensajes
  new dialog <área/nombre> <Entidad> [--dry]   diálogo de guardado (Guardar sin cambios deshabilitado, descarte)
  new mock <área/nombre> <Entidad> [--ruta /x] [--dry]   db + handlers MSW registrados en handlers/index.ts

FLUJO
  status                     rama, adelante/atrás de origin/dev, cambios por feature, worktrees
  worktree <nombre> <rama>   ../front-wt/<nombre> desde origin/dev + .env.local + node_modules (junction)
  dev [--port 5173]          Vite idempotente en segundo plano (puertos del CORS: 5173/4173/3000/5177)
  worktree rm <nombre> [--force] [--branch]
                             quita ../front-wt/<nombre> sin recorrer la junction de node_modules
  doc <feature> "texto"      añade una línea fechada a la Bitácora del docs/ del feature

CAMPOS Y VALIDACIONES DE FORMULARIO
  campo "nombre:texto:80!" "correo:correo!" … [--rango a<b] [--fem x]
                             fusiona las validaciones de varios campos en un esquema zod + sus campos de formulario (solo imprime)
  campo --tipos              catálogo de tipos y qué validan cada uno
  validaciones [módulo]      qué usa de verdad cada módulo (frente al repo) y lo típico de ese módulo
  new schema <área/nombre> <Entidad> --campos "…" [--rango …] [--write] [--dry]
                             escribe/reemplaza el FormSchema en api/schema.ts (fusiona imports)
  (new feature|screen|dialog|mock … --campos "…" [--rango …] [--fem x] usan los mismos campos)

BRIEF Y ESPERA
  brief <feature> [--fase T] [--endpoint frag] [--out f]   brief autocontenido para un subagente
  batch "map x" "outline f" …   varias consultas en una sola llamada
  wait <fichero> <patrón> | <url> [--timeout 120] [--code ^[23]]   espera sin sleep (0 ok, 1 agotado)
  pr [--title T] [--tipo feature,ui] [--probado local,flujo] [--closes N] [--create]
                             cuerpo del PR con la plantilla (marca solo lo verificable); --create lo abre

VERIFICAR (salida recortada)
  audit [ficheros|--changed] trampas conocidas (enum, ;, max-w, confirm, type=number, Select items…)
  check [--tsc] [--test] [--doctor] [--base ref]
                             oxlint + (test relacionado) de lo cambiado; --tsc y --doctor opcionales
  test [filtros|todo|storybook|e2e|e2e/x.spec.ts …] [--plan] [--all] [--base ref] [--verbose]
                             el plan del CI para este diff (related / suite completa / filtros) y lo corre;
                             --plan solo lo muestra. Navegador (storybook, e2e) solo si se pide
  labels [--title "feat(x): …"] [--catalogo]
                             etiquetas area:/capa:/tipo:/tamano: que pondrá pr-clasificar.yml; --catalogo regenera labels.yml
  ci [tests…] [--run] [--status] [--ref rama]
                             workflow_dispatch de ci.yml / tests-navegador.yml con esos tests (sin --run, solo el comando)

Opciones comunes: --max=N (líneas, def. 80). Ejemplos:
  pnpm fe map administration/festivos
  pnpm fe read src/features/establishment/employees/pages/employee-form-page.tsx --sym EmployeeFormPage
  pnpm fe new feature administration/festivos Festivo --ruta /festivos`

// ---------- map ----------
function findFeatureDir(name) {
  const base = "src/features"
  const direct = join(base, name)
  if (existsSync(direct) && statSync(direct).isDirectory()) return posix(direct)
  const hits = []
  const walk = (dir, depth) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue
      const p = posix(join(dir, e.name))
      if (e.name === name) hits.push(p)
      if (depth < 3) walk(p, depth + 1)
    }
  }
  walk(base, 0)
  return hits
}

function cmdMap({ pos, opt }) {
  const name = pos[0]
  if (!name) fail("uso: fe map <feature>  (ej. administration/festivos)")
  let dir = findFeatureDir(name)
  if (Array.isArray(dir)) {
    if (dir.length === 0) fail(`feature no encontrado: ${name}`)
    if (dir.length > 1) fail(`ambiguo, usa la ruta completa:\n  ${dir.join("\n  ")}`)
    dir = dir[0]
  }
  const files = srcFiles(dir)
  const L = []
  const count = (re) => files.filter((f) => re.test(f))
  const loc = (f) => lines(read(f)).length
  const sizeOf = (f) => `${f.slice(dir.length + 1)} (${loc(f)})`
  L.push(`${dir}  ${files.length} ficheros, ${files.reduce((a, f) => a + loc(f), 0)} líneas`)
  const group = (label, re) => {
    const fs = count(re)
    if (fs.length) L.push(`${label}: ${fs.map(sizeOf).join(", ")}`)
  }
  group("keys", /\/api\/query-keys\.ts$/)
  group("query", /\/api\/query\/[^/]+\.tsx?$/)
  group("mutations", /\/api\/mutations\/[^/]+\.tsx?$/)
  group("types/schema", /\/api\/(types|schema)[^/]*\.ts$/)
  group("hooks", /\/hooks\/[^/]+\.tsx?$/)
  group("pages", /\/pages\/[^/]+\.tsx$/)
  group("lib/utils", /\/(lib|utils)\/[^/]+\.ts$/)
  group("docs", /\/docs\/[^/]+\.md$/)
  const comps = count(/\/components\/.*\.tsx$/)
  if (comps.length) L.push(`components(${comps.length}): ${cap(comps.map(sizeOf), 14, "más").join(", ")}`)
  const tests = count(/\.test\.tsx?$/)
  L.push(`tests: ${tests.length}`)
  const big = files.filter((f) => !/\.test\./.test(f)).map((f) => [loc(f), f]).sort((a, b) => b[0] - a[0]).slice(0, 3)
  L.push(`mayores: ${big.map(([n, f]) => `${f.slice(dir.length + 1)} ${n}`).join(", ")}`)
  const body = files.filter((f) => /\.tsx?$/.test(f)).map((f) => [f, read(f)])
  const codes = new Set()
  for (const [, t] of body) for (const m of t.matchAll(/useMenuPermission\(\s*([A-Za-z_"][\w"]*)/g)) codes.add(m[1].replaceAll('"', ""))
  if (codes.size) L.push(`permisos (menú): ${[...codes].join(", ")}`)
  const roots = new Set()
  for (const f of count(/query-keys\.ts$/)) for (const m of read(f).matchAll(/const\s+all\s*=\s*\[\s*"([^"]+)"/g)) roots.add(m[1])
  if (roots.size) {
    const persist = read("src/lib/offline/modulos-persistibles.ts")
    L.push(`keys raíz: ${[...roots].map((r) => `${r}${persist.includes(`"${r}"`) ? " (offline ✓)" : " (NO en RAICES)"}`).join(", ")}`)
  }
  const importPath = `@/${dir.replace(/^src\//, "")}`
  const routeHits = gitGrep(`from\\s+"${importPath.replaceAll("/", "\\/")}`, ["src/router.tsx"])
  const lazy = gitGrep(`import\\("${importPath}`, ["src/router.tsx"])
  const rn = [...routeHits, ...lazy].length
  L.push(`router: ${rn} referencia(s) a este feature en router.tsx`)
  for (const l of cap(lazy, 6)) L.push(`  ${l.slice(0, 150)}`)
  const mocks = srcFiles("src/mocks").filter((f) => f.includes(dir.split("/").pop()))
  if (mocks.length) L.push(`mocks: ${cap(mocks, 4, "más").join(", ")}`)
  out(cap(L, Number(opt.max) || 80).join("\n"))
}

// ---------- find ----------
const CANON = {
  AccionesFila: "src/features/gestion-estudiantil/commons/components/acciones-fila.tsx",
  SeccionPlegable: "src/components/seccion-plegable.tsx (general) | commons/components/seccion-plegable.tsx (solo gestión estudiantil)",
  BotonQuitar: "src/features/gestion-estudiantil/commons/components/boton-quitar.tsx",
}
function cmdFind({ pos, opt }) {
  const name = pos[0]
  if (!name) fail("uso: fe find <nombre>")
  const re = `^\\s*export\\s+(default\\s+)?(async\\s+)?(function|const|class|interface|type)\\s+[A-Za-z_$]*${name}[A-Za-z_$0-9]*`
  const defs = gitGrep(re, ["src"], ["-i"]).filter((l) => !/\.test\./.test(l))
  const L = []
  const exact = defs.filter((l) => new RegExp(`\\s${name}\\b`, "i").test(l))
  const shown = exact.length ? exact : defs
  for (const l of cap(shown, 25)) {
    const m = /^([^:]+):(\d+):(.*)$/.exec(l)
    if (!m) continue
    const sym = /(?:function|const|class|interface|type)\s+([A-Za-z_$][\w$]*)/.exec(m[3])?.[1]
    const n = sym ? gitGrep(`from\\s+["'].*${m[1].replace(/^src\//, "").replace(/\.tsx?$/, "").replaceAll(".", "\\.")}["']`, ["src"]).length : 0
    L.push(`${m[1]}:${m[2]}  ${sym ?? "?"}  (${n} importaciones)`)
  }
  if (!L.length) L.push(`sin definiciones exportadas que casen con "${name}"`)
  const canon = Object.keys(CANON).find((k) => k.toLowerCase() === name.toLowerCase())
  if (canon) L.push(`⚠ homónimos: usar ${CANON[canon]}`)
  const files = srcFiles("src").filter((f) => f.toLowerCase().includes(name.toLowerCase().replace(/([a-z])([A-Z])/g, "$1-$2")) && !/\.test\./.test(f))
  if (files.length && L.length < 3) L.push(`ficheros: ${cap(files, 8, "más").join(", ")}`)
  out(cap(L, Number(opt.max) || 80).join("\n"))
}

// ---------- outline / read ----------
function cmdOutline({ pos, opt }) {
  const f = pos[0]
  if (!f || !existsSync(f)) fail("uso: fe outline <fichero>")
  const { L, decls, importEnd } = outlineOf(read(f))
  const rows = [`${f}  ${L.length} líneas, imports hasta la ${importEnd + 1}`]
  for (const d of decls) rows.push(`${String(d.start + 1).padStart(5)}-${String(d.end + 1).padEnd(5)} ${d.exported ? "export " : ""}${d.kind} ${d.name}  (${d.end - d.start + 1})`)
  out(cap(rows, Number(opt.max) || 120).join("\n"))
}

function numbered(L, a, b) {
  return L.slice(a, b + 1).map((s, i) => `${String(a + i + 1).padStart(5)}  ${s}`)
}
function cmdRead({ pos, opt }) {
  // Varios objetivos en una llamada: `a.tsx#Símbolo`, `b.ts:10-40` o ficheros sueltos.
  if (pos.length > 1 || /#|:\d+-\d+$/.test(pos[0] ?? "")) {
    const per = Math.max(60, Math.floor((Number(opt.max) || 400) / pos.length))
    for (const t of pos) {
      const m = /^(.*?)(?:#([^#:]+)|:(\d+-\d+))?$/.exec(t)
      out(`── ${t}`)
      cmdRead({ pos: [m[1]], opt: { ...opt, sym: m[2] ?? opt.sym, lines: m[3] ?? opt.lines, max: per } })
    }
    return
  }
  const f = pos[0]
  if (!f || !existsSync(f)) fail("uso: fe read <fichero> [--sym N | --lines a-b | --around texto]")
  const text = read(f)
  const { L, decls, importEnd } = outlineOf(text)
  const max = Number(opt.max) || 400
  if (opt.sym) {
    const hits = decls.filter((d) => d.name === opt.sym)
    if (!hits.length) fail(`símbolo no encontrado: ${opt.sym}. Disponibles: ${decls.map((d) => d.name).join(", ")}`)
    const d = hits[Number(opt.index) || 0]
    out(`${f}:${d.commentStart + 1}-${d.end + 1} ${d.name}${hits.length > 1 ? ` (${hits.length} coincidencias, --index)` : ""}`)
    out(cap(numbered(L, d.commentStart, d.end), max).join("\n"))
    return
  }
  if (opt.lines) {
    const [a, b] = String(opt.lines).split("-").map(Number)
    if (!a || !b) fail("--lines a-b")
    out(cap(numbered(L, a - 1, Math.min(b, L.length) - 1), max).join("\n"))
    return
  }
  if (opt.around) {
    const idx = L.findIndex((s) => s.includes(opt.around))
    if (idx < 0) fail(`no aparece: ${opt.around}`)
    const c = Number(opt.C) || 12
    out(`${f}:${idx + 1}`)
    out(numbered(L, Math.max(0, idx - c), Math.min(L.length - 1, idx + c)).join("\n"))
    return
  }
  if (L.length > 150 && !opt.all) {
    out(`${f} tiene ${L.length} líneas: elige --sym, --lines o --around (o --all). Declaraciones:`)
    for (const d of decls) out(`${String(d.start + 1).padStart(5)}-${String(d.end + 1).padEnd(5)} ${d.kind} ${d.name}`)
    return
  }
  out(cap(numbered(L, 0, L.length - 1), max).join("\n"))
  void importEnd
}

// ---------- route / perm / keys / icon / changed ----------
function cmdRoute({ pos }) {
  const frag = pos[0]
  if (!frag) fail("uso: fe route <fragmento del path, ej. festivos>")
  const L = []
  const show = (label, hits) => L.push(`${label}: ${hits.length ? "" : "— (falta)"}${hits.slice(0, 4).map((h) => "\n    " + h.slice(0, 150)).join("")}`)
  const esc = frag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  show("paths.ts", gitGrep(esc, ["src/config/paths.ts"], ["-i"]))
  const rr = gitGrep(`createRoute|routeTree|${esc}`, ["src/router.tsx"], ["-i"]).filter((l) => new RegExp(esc, "i").test(l))
  show("router.tsx", rr)
  const bc = gitGrep(esc, ["src/config/breadcrumbs.ts"], ["-i"])
  L.push(`breadcrumbs.ts: ${bc.length ? bc.length + " coincidencia(s)" : "sin coincidencia (la miga suele ir en staticData.breadcrumb del createRoute, con constante de grupo)"}`)
  show("ROUTE_OWNERS", gitGrep(esc, ["src/features/navigation/lib/route-menu-ownership.test.ts"], ["-i"]))
  const al = gitGrep(esc, ["src/features/navigation/lib/route-access.ts"], ["-i"])
  L.push(`NAV_PATH_ALIASES/ALWAYS_ALLOWED: ${al.length ? al.length + " coincidencia(s)" : "no figura (solo hace falta si la ruta no cuelga de la URL de su ítem de menú)"}`)
  const tree = rr.filter((l) => /^\S+:\d+:\s+\w+Route,?\s*$/.test(l))
  L.push(`routeTree: ${tree.length ? "ok" : "no se ve el *Route listado en routeTree (revisar)"}`)
  out(L.join("\n"))
}
function cmdPerm({ pos, opt }) {
  const c = pos[0]
  if (!c) fail("uso: fe perm <CODIGO>")
  const hits = gitGrep(`useMenuPermission\\(\\s*["']?${c}\\b`, ["src"])
  out(`${c}: ${hits.length} uso(s)`)
  out(cap(hits.map((h) => h.slice(0, 150)), Number(opt.max) || 40).join("\n"))
}
function cmdKeys({ pos }) {
  const r = pos[0]
  if (!r) fail("uso: fe keys <raiz>")
  const persist = read("src/lib/offline/modulos-persistibles.ts")
  out(`raíz "${r}": ${persist.includes(`"${r}"`) ? "persistible sin red (en RAICES)" : "NO está en RAICES de modulos-persistibles.ts (no se consulta sin conexión)"}`)
  const defs = gitGrep(`const\\s+all\\s*=\\s*\\[\\s*"${r}"`, ["src"])
  out(`definida en: ${defs.map((d) => d.split(":")[0]).join(", ") || "—"}`)
  const uses = gitGrep(`\\["${r}"`, ["src"]).filter((l) => !/query-keys\.ts/.test(l))
  if (uses.length) out(`keys literales fuera de la factory (${uses.length}):\n${cap(uses.map((u) => "  " + u.slice(0, 140)), 10).join("\n")}`)
}
function cmdIcon({ pos }) {
  const n = pos[0]
  if (!n) fail("uso: fe icon <nombre>")
  const names = [...read("src/components/ui/icons.tsx").matchAll(/export\s+(?:const|function)\s+(\w+Icon)\b/g)].map((m) => m[1])
  const exact = names.find((x) => x.toLowerCase() === n.toLowerCase() || x.toLowerCase() === `${n.toLowerCase()}icon`)
  if (exact) return out(`✓ ${exact} (import desde @/components/ui/icons)`)
  const near = names.filter((x) => x.toLowerCase().includes(n.toLowerCase().replace(/icon$/, "")))
  out(`✗ no existe "${n}" en icons.tsx. ${near.length ? "Parecidos: " + near.slice(0, 12).join(", ") : "Sin parecidos."}\n  Nuevo: importar el Md* en icons.tsx y exportarlo con nombre estilo Phosphor (único fichero de ui/ editable).`)
}
function cmdChanged({ opt }) {
  const fs = changedFiles(opt.base || "origin/dev")
  out(fs.length ? fs.join("\n") : "(sin cambios frente a origin/dev)")
}

// ---------- replace-sym ----------
function cmdReplaceSym({ pos, opt }) {
  const [f, sym] = pos
  if (!f || !sym || !opt.with) fail("uso: fe replace-sym <fichero> <símbolo> --with <fichero-nuevo> [--index n] [--dry]")
  if (!existsSync(f) || !existsSync(opt.with)) fail("fichero o --with inexistente")
  const text = read(f)
  const eol = eolOf(text)
  const { L, decls } = outlineOf(text)
  const hits = decls.filter((d) => d.name === sym)
  if (!hits.length) fail(`símbolo no encontrado: ${sym}. Disponibles: ${decls.map((d) => d.name).join(", ")}`)
  if (hits.length > 1 && opt.index === undefined) fail(`${hits.length} declaraciones llamadas ${sym}; indica --index 0..${hits.length - 1}`)
  const d = hits[Number(opt.index) || 0]
  const nuevo = lines(read(opt.with).replace(/\s+$/, ""))
  const conComentario = /^\s*(\/\*|\/\/)/.test(nuevo[0] ?? "")
  const from = conComentario ? d.commentStart : d.start
  const antes = d.end - from + 1
  const res = [...L.slice(0, from), ...nuevo, ...L.slice(d.end + 1)]
  out(`${f}: ${sym} líneas ${from + 1}-${d.end + 1} (${antes}) → ${nuevo.length}${opt.dry ? "  [--dry: sin escribir]" : ""}`)
  if (opt.dry) return
  writeFileSync(f, res.join(eol), "utf8")
}

// ---------- new ----------
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/_/g, "-").toLowerCase()
const snake = (s) => kebab(s).replaceAll("-", "_")
const camel = (s) => s[0].toLowerCase() + s.slice(1)
const plural = (s) => (/[aeiou]$/i.test(s) ? s + "s" : /z$/i.test(s) ? s.slice(0, -1) + "ces" : s + "es")

// ---------- campos: validaciones típicas de inputs y formularios ----------
// Cada tipo fusiona en una sola expresión zod lo que los módulos repiten a mano: trim, obligatorio, longitud,
// patrón, correo/URL/fecha/rango, más su campo registrado (`kind`, `maxLength`, `valueAs`…) y el valor vacío.
const TIPOS_CAMPO = {
  texto: { max: 80, kind: "texto", ayuda: "texto corto: trim + obligatorio + máximo (kind texto)" },
  nombre: { max: 80, kind: "nombre", ayuda: "nombre de persona: solo letras (kind nombre)" },
  direccion: { max: 120, kind: "direccion", ayuda: "dirección (kind direccion)" },
  "texto-largo": { max: 500, kind: "texto-largo", ayuda: "textarea con contador (kind texto-largo)" },
  documento: { max: 12, kind: "documento", ayuda: "solo dígitos (kind documento)" },
  "documento-alfanumerico": { max: 20, kind: "documento-alfanumerico", ayuda: "letras y números (ALPHANUMERIC_DOC_PATTERN)" },
  telefono: { max: 15, kind: "telefono", ayuda: "dígitos y un + inicial, mínimo 7 (PHONE_PATTERN)" },
  correo: { max: 120, kind: "correo", ayuda: "correo (invalidEmail)" },
  url: { max: 200, ayuda: "URL http(s) (invalidUrl)" },
  fecha: { ayuda: "fecha yyyy-MM-dd (DateField + invalidDate)" },
  numero: { rango: [0, 999999], ayuda: "entero con rango min-max (NumberField valueAs=number, range)" },
  porcentaje: { rango: [0, 100], ayuda: "entero 0-100 con sufijo %" },
  select: { ayuda: "id: select:CATEGORIA (lo habitual: GET /eval-col/select/CATEGORIA, TLISTA_VALOR) o select:@/ruta|columna_id|columna_nombre (select de una entidad)" },
  multi: { ayuda: "varios ids con chips; multi:CATEGORIA o multi:@/ruta|columna_id|columna_nombre" },
  bool: { ayuda: "interruptor Sí/No (Activo/Inactivo si se llama habilitado)" },
  enum: { ayuda: "valores fijos A|B|C: z.enum + SelectField" },
}
const TILDES = {
  telefono: "teléfono", descripcion: "descripción", direccion: "dirección", numero: "número", observacion: "observación",
  abreviacion: "abreviación", codigo: "código", ubicacion: "ubicación", matricula: "matrícula", seccion: "sección",
  area: "área", dia: "día", ano: "año", periodo: "período", pagina: "página", metodo: "método", orientacion: "orientación",
}
const FEMENINAS = new Set(["fecha", "hora", "sede", "jornada", "ciudad", "edad", "area", "área", "matrícula", "evaluación", "unidad", "url", "nota", "clave", "cantidad", "capacidad"])
const esFemenino = (palabras) => {
  const w = palabras.split(" ")[0]
  return FEMENINAS.has(w) || /(ción|sión|dad|tud|umbre)$/.test(w)
}
// «a el» → «al», «a la» tal cual (para mensajes que comparan dos campos).
const aArt = (subj) => (subj.startsWith("El ") ? `al ${subj.slice(3)}` : `a la ${subj.slice(3)}`)
const mayus = (s) => s[0].toUpperCase() + s.slice(1)
const TEXTUALES = new Set(["texto", "nombre", "direccion", "texto-largo", "documento", "documento-alfanumerico", "telefono", "correo", "url"])

function parseCampos(spec) {
  return String(spec)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = /^([a-z][A-Za-z0-9]*):([a-z-]+)(?::([^!=]+))?(!)?(?:=(.+))?$/.exec(s)
      if (!m) fail(`campo inválido "${s}". Forma: nombre:tipo[:parámetro][!][=Etiqueta]   (! = obligatorio). Tipos: ${Object.keys(TIPOS_CAMPO).join(", ")}`)
      const [, nombre, tipo, param, req, etiqueta] = m
      if (!TIPOS_CAMPO[tipo]) fail(`tipo "${tipo}" desconocido en "${s}". Tipos: ${Object.keys(TIPOS_CAMPO).join(", ")}`)
      const c = { nombre, tipo, req: Boolean(req), param, etiqueta }
      const def = TIPOS_CAMPO[tipo]
      if (TEXTUALES.has(tipo)) c.max = param ? Number(param) : def.max
      if (tipo === "select" || tipo === "multi") {
        if (param?.startsWith("@")) {
          // Select de una entidad concreta: `@/ruta|columnaId|columnaNombre` (las columnas varían por endpoint).
          const [ruta, idCol, labelCol] = param.slice(1).split("|")
          if (!ruta) fail(`select de entidad sin ruta en "${s}": usa ${nombre}:${tipo}:@/ruta|columna_id|columna_nombre`)
          c.entidad = {
            ruta: ruta.startsWith("/") ? ruta : `/${ruta}`,
            id: idCol || `pk_${snake(nombre.replace(/Id$/, ""))}`,
            label: labelCol || "nombre",
            explicito: Boolean(idCol && labelCol),
          }
        } else {
          if (param && !/^[A-Z][A-Z0-9_]*$/.test(param)) fail(`categoría inválida en "${s}": usa el nombre de TLISTA_VALOR en mayúsculas (ej. ${nombre}:${tipo}:TIPO_DOCUMENTO) o @/ruta|columna_id|columna_nombre para una entidad`)
          c.categoria = param
        }
      }
      if (def.rango) {
        const r = param ? param.split("-").map(Number) : def.rango
        if (r.length !== 2 || r.some((n) => !Number.isFinite(n)) || r[0] > r[1]) fail(`rango inválido en "${s}": usa min-max (ej. 1-99)`)
        c.rango = r
      }
      if (tipo === "enum") {
        c.valores = (param ?? "").split("|").filter(Boolean)
        if (c.valores.length < 2) fail(`enum "${nombre}": da los valores con | (ej. ${nombre}:enum:A|B|C)`)
      }
      if (c.max != null && !(c.max > 0)) fail(`máximo inválido en "${s}"`)
      return c
    })
}

function camposModel(spec, opt = {}) {
  let list = spec ? parseCampos(spec) : []
  if (opt.libre) {
    if (!list.length) fail('pasa al menos un campo: fe campo "nombre:texto:80!" "correo:correo!"')
  } else {
    if (!list.length) list = parseCampos("nombre:texto:80!,habilitado:bool")
    if (list.some((c) => c.nombre === "id")) fail('el campo "id" lo pone el scaffold: usa otro nombre')
    if (!list.some((c) => c.nombre === "nombre")) fail('--campos debe incluir "nombre" (la lista y el diálogo lo usan como título)')
    if (!list.some((c) => c.nombre === "habilitado")) list.push(...parseCampos("habilitado:bool"))
  }
  const fem = new Set(String(opt.fem ?? "").split(",").filter(Boolean))
  for (const c of list) {
    const auto = c.nombre
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .replace(/ id$/, "")
      .trim()
      .split(" ")
      .map((w) => TILDES[w] ?? w)
      .join(" ")
    const palabras = (c.etiqueta ?? auto).trim().toLowerCase()
    c.label = c.etiqueta ? c.etiqueta.trim() : palabras[0].toUpperCase() + palabras.slice(1)
    c.fem = fem.has(c.nombre) || esFemenino(palabras)
    c.subj = `${c.fem ? "La" : "El"} ${palabras}`
    c.reqCall = `required("${c.subj}"${c.fem ? ", { femenino: true }" : ""})`
    c.snake = snake(c.nombre)
  }
  const zod = (c) => {
    const mx = c.max
    const largo = `.max(${mx}, maxLength(${mx}, "${c.subj}"))`
    const obl = c.req ? `.min(1, ${c.reqCall})` : ""
    switch (c.tipo) {
      case "texto": case "nombre": case "direccion": case "texto-largo":
        return `z.string().trim()${obl}${largo}`
      case "documento":
        return `z.string().trim()${obl}.regex(${c.req ? "/^\\d+$/" : "/^\\d*$/"}, "${c.subj} solo admite números.")${largo}`
      case "documento-alfanumerico":
        return `z.string().trim()${obl}.regex(ALPHANUMERIC_DOC_PATTERN, "${c.subj} solo admite letras y números.")${largo}`
      case "telefono":
        return `z.string().trim()${obl}.regex(PHONE_PATTERN, "${c.subj} solo admite números y un + inicial.")${c.req ? ".min(7, minLength(7, \"" + c.subj + "\"))" : ""}${largo}`
      case "correo":
        return c.req ? `z.string().trim()${obl}.email(invalidEmail())${largo}` : `z.string().trim().email(invalidEmail()).or(z.literal(""))`
      case "url":
        return c.req ? `z.string().trim()${obl}.url(invalidUrl())${largo}` : `z.string().trim().url(invalidUrl()).or(z.literal(""))`
      case "fecha":
        return c.req
          ? `z.string().min(1, ${c.reqCall}).refine((v) => !Number.isNaN(Date.parse(v)), invalidDate())`
          : `z.string().refine((v) => v === "" || !Number.isNaN(Date.parse(v)), invalidDate())`
      case "numero": case "porcentaje": {
        const [a, b] = c.rango
        const base = `z.number({ error: ${c.reqCall} }).int().min(${a}, range(${a}, ${b}, "${c.subj}")).max(${b}, range(${a}, ${b}, "${c.subj}"))`
        return c.req ? base : `${base}.or(z.nan())`
      }
      case "select":
        return c.req ? `z.number().min(1, ${c.reqCall})` : "z.number().min(0)"
      case "multi":
        return c.req ? `z.array(z.number()).min(1, "Seleccione al menos una opción de ${c.label.toLowerCase()}.")` : "z.array(z.number())"
      case "bool":
        return "z.boolean()"
      case "enum":
        return `z.enum([${c.valores.map((v) => JSON.stringify(v)).join(", ")}])`
    }
  }
  const tsType = (c) =>
    ({ numero: "number", porcentaje: "number", select: "number", multi: "number[]", bool: "boolean" })[c.tipo] ??
    (c.tipo === "enum" ? c.valores.map((v) => JSON.stringify(v)).join(" | ") : "string")
  const vacio = (c) => {
    if (c.tipo === "numero" || c.tipo === "porcentaje") return "Number.NaN"
    if (c.tipo === "select") return "0"
    if (c.tipo === "multi") return "[]"
    if (c.tipo === "bool") return /^(habilitado|activo)$/.test(c.nombre) ? "true" : "false"
    if (c.tipo === "enum") return JSON.stringify(c.valores[0])
    return '""'
  }
  const mock = (c, i) => {
    const n = i + 1
    switch (c.tipo) {
      case "nombre": return JSON.stringify(["Ana Pérez", "Luis Gómez", "María Díaz"][i])
      case "correo": return JSON.stringify(`ejemplo${n}@correo.com`)
      case "documento": return JSON.stringify(`10000000${n}`)
      case "documento-alfanumerico": return JSON.stringify(`AB1234${n}`)
      case "telefono": return JSON.stringify(`300123456${n}`)
      case "direccion": return JSON.stringify(`Calle ${n} # 10-20`)
      case "url": return JSON.stringify(`https://ejemplo.com/${n}`)
      case "fecha": return JSON.stringify(`2026-01-1${n}`)
      case "numero": case "porcentaje": return String(Math.min(c.rango[1], c.rango[0] + n))
      case "select": return String(n)
      case "multi": return `[${n}]`
      case "bool": return /^(habilitado|activo)$/.test(c.nombre) ? String(n < 3) : String(n % 2 === 1)
      case "enum": return JSON.stringify(c.valores[i % c.valores.length])
      default: return JSON.stringify(`Ejemplo ${n}`)
    }
  }
  const idc = (c) => `__slug__-${kebab(c.nombre)}`
  const conOpciones = list.filter((c) => c.tipo === "select" || c.tipo === "multi")
  const pascal = (s) => s[0].toUpperCase() + s.slice(1)
  // Un hook por endpoint distinto: los campos que apuntan al mismo (ruta y columnas) reutilizan el del primero.
  const vistos = new Map()
  for (const c of conOpciones.filter((x) => x.entidad)) {
    const k = `${c.entidad.ruta}|${c.entidad.id}|${c.entidad.label}`
    if (!vistos.has(k)) vistos.set(k, c)
    c.base = vistos.get(k)
  }
  const hooks = conOpciones
    .map((c) =>
      c.categoria
        ? `  const ${c.nombre}Opciones = useCatalogo("${c.categoria}").map((o) => ({ value: Number(o.value), label: o.label }))`
        : c.entidad
          ? `  const ${c.nombre}Opciones = use${pascal(c.base.nombre)}Opciones().data ?? []`
          : `  const ${c.nombre}Opciones: { value: number; label: string }[] = [] // TODO(fe): opciones desde GET /eval-col/select/CATEGORIA (TLISTA_VALOR)`,
    )
    .join("\n")
  const entidades = [...vistos.values()]
  const jsx = (c) => {
    const base = `label="${c.label}"${c.req ? " required" : ""}`
    const wrap = (inner) => `          <form.AppField name="${c.nombre}">\n            {(f) => ${inner}}\n          </form.AppField>`
    switch (c.tipo) {
      case "texto-largo":
        return wrap(`<f.TextareaField ${base} kind="texto-largo" maxLength={${c.max}} />`)
      case "nombre": case "texto": case "direccion": case "documento": case "documento-alfanumerico": case "telefono": case "correo":
        return wrap(`<f.TextField ${base} kind="${TIPOS_CAMPO[c.tipo].kind}" maxLength={${c.max}} showCounter placeholder="Agregar" />`)
      case "url":
        return wrap(`<f.TextField ${base} maxLength={${c.max}} showCounter placeholder="https://" />`)
      case "fecha":
        return wrap(`<f.DateField ${base} />`)
      case "numero": case "porcentaje":
        return wrap(`<f.NumberField ${base} valueAs="number" maxDigits={${String(c.rango[1]).length}}${c.tipo === "porcentaje" ? ' suffix="%"' : ""} />`)
      case "select":
        return wrap(`<f.SelectField ${base} options={${c.nombre}Opciones} emptyValue={0} />`)
      case "enum":
        return wrap(`<f.SelectField ${base} options={${snake(c.nombre).toUpperCase()}_OPCIONES} />`)
      case "multi":
        return [
          `          <form.Field name="${c.nombre}">`,
          "            {(field) => {",
          "              const invalido = isFieldInvalid(field, form.state.submissionAttempts)",
          "              return (",
          '                <Field variant="outlined" data-invalid={invalido}>',
          `                  <FieldLabel htmlFor="${idc(c)}">${c.label}${c.req ? '<span data-required-mark="">*</span>' : ""}</FieldLabel>`,
          "                  <ComboboxField<number, true>",
          "                    multiple",
          "                    value={field.state.value}",
          "                    onValueChange={(v) => field.handleChange(v ?? [])}",
          "                  >",
          `                    <ComboboxFieldTrigger id="${idc(c)}" aria-invalid={invalido} onBlur={field.handleBlur}>`,
          '                      <ComboboxFieldValue placeholder="Seleccione">',
          "                        {(ids: number[]) =>",
          '                          ids.length === 0 ? (',
          '                            "Seleccione"',
          "                          ) : (",
          "                            <ChipsSeleccion",
          `                              elementos={${c.nombre}Opciones.filter((o) => ids.includes(o.value)).map((o) => ({ id: o.value, label: o.label }))}`,
          "                              onQuitar={(id) => field.handleChange(ids.filter((x) => x !== id))}",
          "                            />",
          "                          )",
          "                        }",
          "                      </ComboboxFieldValue>",
          "                    </ComboboxFieldTrigger>",
          "                    <ComboboxFieldContent>",
          `                      {${c.nombre}Opciones.map((o) => (`,
          "                        <ComboboxFieldItem key={o.value} value={o.value}>",
          "                          {o.label}",
          "                        </ComboboxFieldItem>",
          "                      ))}",
          "                    </ComboboxFieldContent>",
          "                  </ComboboxField>",
          "                  {invalido && <FieldError errors={toFieldErrors(field.state.meta.errors)} />}",
          "                </Field>",
          "              )",
          "            }}",
          "          </form.Field>",
        ].join("\n")
      case "bool": {
        const estado = /^(habilitado|activo)$/.test(c.nombre)
        return `          <form.AppField name="${c.nombre}">\n            {(f) => (\n              <MarcoOpciones id="${idc(c)}-marco" label="${estado ? "Estado" : c.label}"${c.req || estado ? " required" : ""}>\n                <label htmlFor="${idc(c)}" className="flex w-fit cursor-pointer items-center gap-3">\n                  <Switch round id="${idc(c)}" checked={f.state.value} onCheckedChange={(next) => f.handleChange(next)} />\n                  {f.state.value ? "${estado ? "Activo" : "Sí"}" : "${estado ? "Inactivo" : "No"}"}\n                </label>\n              </MarcoOpciones>\n            )}\n          </form.AppField>`
      }
    }
  }
  // Validaciones entre campos (rangos): `--rango inicio<fin,min<max`
  const rangos = String(opt.rango ?? "").split(",").filter(Boolean).map((r) => {
    const m = /^([a-z][A-Za-z0-9]*)<([a-z][A-Za-z0-9]*)$/.exec(r.trim())
    const a = list.find((c) => c.nombre === m?.[1])
    const b = list.find((c) => c.nombre === m?.[2])
    if (!m || !a || !b) fail(`--rango "${r}": usa campoA<campoB con ambos campos definidos en --campos`)
    const fechas = a.tipo === "fecha" && b.tipo === "fecha"
    const nums = ["numero", "porcentaje"].includes(a.tipo) && ["numero", "porcentaje"].includes(b.tipo)
    if (!fechas && !nums) fail(`--rango "${r}": solo entre dos fechas o dos números`)
    return { a, b, fechas }
  })
  const refine = rangos.length
    ? `.superRefine((v, ctx) => {\n${rangos
        .map(({ a, b, fechas }) => {
          const cond = fechas ? `v.${a.nombre} && v.${b.nombre} && v.${b.nombre} < v.${a.nombre}` : `!Number.isNaN(v.${a.nombre}) && !Number.isNaN(v.${b.nombre}) && v.${b.nombre} < v.${a.nombre}`
          const msg = fechas ? `${mayus(b.subj)} no puede ser anterior ${aArt(a.subj)}.` : `${b.subj} no puede ser menor que ${a.subj.toLowerCase()}.`
          return `  if (${cond}) {\n    ctx.addIssue({ code: "custom", path: ["${b.nombre}"], message: ${JSON.stringify(msg)} })\n  }`
        })
        .join("\n")}\n})`
    : ""
  const schemaFields = list.map((c) => `  ${c.nombre}: ${zod(c)},`).join("\n")
  const usado = (re) => re.test(schemaFields + refine)
  const nombresMsg = ["required", "maxLength", "minLength", "range", "invalidEmail", "invalidUrl", "invalidDate"].filter((n) => usado(new RegExp(`\\b${n}\\(`)))
  const imports = [`import { ${nombresMsg.join(", ")} } from "@/lib/forms/messages"`]
  const ti = ["ALPHANUMERIC_DOC_PATTERN", "PHONE_PATTERN"].filter((n) => usado(new RegExp(`\\b${n}\\b`)))
  if (ti.length) imports.push(`import { ${ti.join(", ")} } from "@/lib/text-input"`)
  const hayBool = list.some((c) => c.tipo === "bool")
  const consts = list
    .filter((c) => c.tipo === "enum")
    .map((c) => `const ${snake(c.nombre).toUpperCase()}_OPCIONES = [${c.valores.map((v) => `{ value: ${JSON.stringify(v)}, label: ${JSON.stringify(v)} }`).join(", ")}]\n\n`)
    .join("")
  return {
    list,
    rangos: rangos.map((r) => `${r.a.nombre}<${r.b.nombre}`),
    schemaImports: imports.join("\n"),
    schemaFields: schemaFields + "\n",
    refine,
    entity: list.map((c) => `  ${c.nombre}: ${tsType(c)}`).join("\n"),
    row: list.map((c) => `  ${c.snake}: ${tsType(c)}`).join("\n"),
    toEntity: list.map((c) => `  ${c.nombre}: row.${c.snake},`).join("\n"),
    defaults: `  const defaultValues: __P__FormValues = {\n${list.map((c) => `    ${c.nombre}: fila?.${c.nombre} ?? ${vacio(c)},`).join("\n")}\n  }`,
    jsx: list.map(jsx).join("\n"),
    consts,
    mockRows: [0, 1, 2].map((i) => `  { pk___s__: ${i + 1}, ${list.map((c) => `${c.snake}: ${mock(c, i)}`).join(", ")} },`).join("\n"),
    importMarco: hayBool ? 'import { MarcoOpciones } from "@/components/marco-opciones"\n' : "",
    importSwitch:
      (hayBool ? 'import { Switch } from "@/components/ui/switch"\n' : "") +
      (list.some((c) => c.tipo === "multi")
        ? 'import { ChipsSeleccion } from "@/components/chips-seleccion"\nimport { ComboboxField, ComboboxFieldContent, ComboboxFieldItem, ComboboxFieldTrigger, ComboboxFieldValue } from "@/components/ui/combobox"\nimport { Field, FieldError, FieldLabel } from "@/components/ui/field"\n'
        : "") +
      (conOpciones.some((c) => c.categoria) ? 'import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"\n' : "") +
      entidades.map((c) => `import { use${pascal(c.nombre)}Opciones } from "@/features/__area__/api/query/use-${kebab(c.nombre)}-opciones-query"\n`).join(""),
    importForms: `import { ${["isFieldInvalid", "toFieldErrors", "useAppForm"].filter((n) => n === "useAppForm" || list.some((c) => c.tipo === "multi")).join(", ")} } from "@/lib/forms"\n`,
    hooks: hooks ? hooks + "\n" : "",
    entidades,
    mockOpciones: [...new Map(entidades.map((c) => [c.entidad.ruta, c])).values()]
      .map((c) => `  http.get("*/api/eval-col${c.entidad.ruta}", async () => {\n    await delay(150)\n    return rows([1, 2, 3].map((n) => ({ ${c.entidad.id}: n, ${c.entidad.label}: \`Opción \${n}\` })))\n  }),\n`)
      .join(""),
    zod,
    jsxDe: jsx,
    vacio,
  }
}

function templates(ctx) {
  const C = ctx.campos ?? camposModel()
  const T = {}
  const A = `@/features/${ctx.area}`
  T["api/query-keys.ts"] = `const all = ["${ctx.plural}"] as const

export const __c__Keys = {
  all,
  lista: [...all, "lista"] as const,
  detalle: (id: number | "none") => [...all, id] as const,
  opciones: (campo: string) => [...all, "opciones", campo] as const,
} as const
`
  T["api/types.ts"] = `export interface __P__ {
  id: number
${C.entity}
}

export interface __P__Row {
  pk___s__: number
${C.row}
}

// TODO(fe): ajustar campos al contrato real del endpoint
export const to__P__ = (row: __P__Row): __P__ => ({
  id: row.pk___s__,
${C.toEntity}
})
`
  T["api/schema.ts"] = `import { z } from "zod"

${C.schemaImports}

export const __c__SearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  page: z.coerce.number().int().nonnegative().catch(0).default(0),
  pageSize: z.coerce.number().int().positive().catch(25).default(25),
  sortBy: z.string().optional().catch(undefined),
  sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),
})

export type __P__Search = z.infer<typeof __c__SearchSchema>

export const __c__FormSchema = z.object({
${C.schemaFields}})${C.refine}

export type __P__FormValues = z.infer<typeof __c__FormSchema>
`
  T[`api/query/use-${ctx.plural}-query.ts`] = `import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { __c__Keys } from "${A}/api/query-keys"
import { to__P__, type __P__Row } from "${A}/api/types"

export async function fetch__PP__() {
  const rows = await evalCol.getRows<__P__Row>("__ruta__")
  return rows.map(to__P__)
}

export function use__PP__Query() {
  return useQuery({ queryKey: __c__Keys.lista, queryFn: fetch__PP__ })
}
`
  T[`api/mutations/invalidar-${ctx.plural}.ts`] = `import type { QueryClient } from "@tanstack/react-query"

import { __c__Keys } from "${A}/api/query-keys"

export function invalidar__PP__(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: __c__Keys.all })
}
`
  const hook = (name, fn, sendType) => `
export function use${name}({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof ${fn}> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: ${fn},
    ...rest,
    onSuccess: (...args) => {
      invalidar__PP__(queryClient)
      onSuccess?.(...args)
    },
  })
}
${sendType ?? ""}`
  const saveSend = ctx.cola
    ? `
const saveCola = encolable({
  kind: "${ctx.plural}.save",
  entityKey: (p: Save__P__Input) => (p.id ? \`${ctx.plural}:\${p.id}\` : \`${ctx.plural}:alta:\${Date.now()}\`),
  describe: () => ({ titulo: "Guardar __s__", detalle: "", ruta: "/app" }),
  invalidates: () => [["${ctx.plural}"]],
  send: save__P__,
})
`
    : ""
  const delSend = ctx.cola
    ? `
const deleteCola = encolable({
  kind: "${ctx.plural}.delete",
  entityKey: porId("${ctx.plural}"),
  describe: () => ({ titulo: "Eliminar __s__", detalle: "", ruta: "/app" }),
  invalidates: () => [["${ctx.plural}"]],
  send: delete__P__,
})
`
    : ""
  const saveFn = ctx.cola ? "saveCola" : "save__P__"
  const delFn = ctx.cola ? "deleteCola" : "delete__P__"
  T[`api/mutations/save-${ctx.slug}.ts`] = `import { useMutation, useQueryClient } from "@tanstack/react-query"
${ctx.cola ? 'import type { AxiosRequestConfig } from "axios"\n' : ""}
import { evalCol } from "@/lib/eval-col-client"
${ctx.cola ? 'import { encolable } from "@/lib/offline/outbox/encolable"\n' : ""}import type { MutationConfig } from "@/lib/react-query"

import { invalidar__PP__ } from "${A}/api/mutations/invalidar-${ctx.plural}"
import type { __P__FormValues } from "${A}/api/schema"
import { to__P__, type __P__Row } from "${A}/api/types"

interface Save__P__Input {
  id?: number
  values: __P__FormValues
}

async function save__P__({ id, values }: Save__P__Input${ctx.cola ? ", req?: AxiosRequestConfig" : ""}) {
  const row = id
    ? await evalCol.putRow<__P__Row>(\`__ruta__/\${id}\`, values${ctx.cola ? ", req" : ""})
    : await evalCol.postRow<__P__Row>("__ruta__", values${ctx.cola ? ", req" : ""})
  return to__P__(row)
}
${saveSend}${hook("Save__P__", saveFn)}`
  T[`api/mutations/delete-${ctx.slug}.ts`] = `import { useMutation, useQueryClient } from "@tanstack/react-query"
${ctx.cola ? 'import type { AxiosRequestConfig } from "axios"\n' : ""}
import { evalCol } from "@/lib/eval-col-client"
${ctx.cola ? 'import { encolable, porId } from "@/lib/offline/outbox/encolable"\n' : ""}import type { MutationConfig } from "@/lib/react-query"

import { invalidar__PP__ } from "${A}/api/mutations/invalidar-${ctx.plural}"

// Baja lógica por PUT: el motor no admite DELETE.
function delete__P__({ id }: { id: number }${ctx.cola ? ", req?: AxiosRequestConfig" : ""}) {
  return evalCol.put(\`__ruta__/\${id}/eliminar\`, undefined${ctx.cola ? ", req" : ""})
}
${delSend}${hook("Delete__P__", delFn)}`
  const pascal = (s) => s[0].toUpperCase() + s.slice(1)
  for (const c of C.entidades ?? []) {
    const n = pascal(c.nombre)
    T[`api/query/use-${kebab(c.nombre)}-opciones-query.ts`] = `import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { __c__Keys } from "@/features/__area__/api/query-keys"

interface ${n}OpcionRow {
  ${c.entidad.id}: number
  ${c.entidad.label}: string
}

${c.entidad.explicito ? "" : "// TODO(fe): confirmar las columnas del endpoint (id y nombre)\n"}export async function fetch${n}Opciones() {
  const rows = await evalCol.getRows<${n}OpcionRow>("${c.entidad.ruta}")
  return rows.map((r) => ({ value: r.${c.entidad.id}, label: r.${c.entidad.label} }))
}

export function use${n}Opciones() {
  return useQuery({ queryKey: __c__Keys.opciones("${c.nombre}"), queryFn: fetch${n}Opciones, staleTime: Infinity })
}
`
  }
  return T
}

function cmdNew({ pos, opt }) {
  const [what, area, entidad] = pos
  if (what === "route" || what === "screen") return cmdNewWire({ what, pos, opt })
  if (what === "dialog" || what === "mock") return cmdNewExtra({ what, pos, opt })
  if (what === "schema") return cmdNewSchema({ pos, opt })
  if (!["feature", "query", "mutation"].includes(what) || !area || !entidad) fail("uso: fe new feature|query|mutation <área/nombre> <Entidad> [--ruta /x] [--cola] [--dry]")
  if (!/^[A-Z][A-Za-z0-9]*$/.test(entidad)) fail("la Entidad va en PascalCase, ej. Festivo")
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(area)) fail("área/nombre en kebab-case, ej. administration/festivos")
  const slug = kebab(entidad)
  const pl = kebab(plural(entidad))
  const ctx = { area, slug, plural: pl, cola: Boolean(opt.cola), campos: camposModel(opt.campos, opt) }
  // Git Bash convierte `/x` en `C:/Program Files/Git/x`: se deshace y se acepta también sin barra.
  const crudo = typeof opt.ruta === "string" ? opt.ruta.replace(/^[A-Za-z]:[\/].*?[\/]Git[\/]/i, "/") : `/${pl}`
  const ruta = crudo.startsWith("/") ? crudo : `/${crudo}`
  const subst = (s) =>
    s
      .replaceAll("__PP__", plural(entidad))
      .replaceAll("__P__", entidad)
      .replaceAll("__c__", camel(entidad))
      .replaceAll("__s__", snake(entidad))
      .replaceAll("__ruta__", ruta)
  const all = templates(ctx)
  const pick = (k) =>
    what === "feature" ||
    (what === "query" && /query-keys|types|query\/use-/.test(k)) ||
    (what === "mutation" && /mutations\/|schema|types/.test(k))
  const files = Object.entries(all).filter(([k]) => pick(k))
  const base = join("src/features", area)
  const plan = []
  for (const [k, body] of files) {
    const target = posix(join(base, k))
    plan.push({ target, exists: existsSync(target), body: subst(body) })
  }
  for (const p of plan) out(`${p.exists ? "OMITE (existe)" : opt.dry ? "crearía" : "crea  "} ${p.target}`)
  if (!opt.dry) {
    for (const p of plan) {
      if (p.exists) continue
      mkdirSync(dirname(p.target), { recursive: true })
      writeFileSync(p.target, p.body, "utf8")
    }
  }
  out(`siguiente: ajustar types.ts/schema.ts al contrato; pantalla, ruta (\`pnpm fe route ${pl}\`), permiso y mock a mano. Marcas pendientes: grep TODO(fe).`)
}

// ---------- new route / new screen ----------
const PATHS_F = "src/config/paths.ts"
const ROUTER_F = "src/router.tsx"
const OWNERS_F = "src/features/navigation/lib/route-menu-ownership.test.ts"
const MSG_F = "src/lib/success-messages.ts"

function screenTemplates(C = camposModel()) {
  const T = {}
  T["hooks/use-__pl__-filters.ts"] = `import { __cc__Route } from "@/router"

export interface __PP__Filters {
  q: string
}

export const EMPTY___UP___FILTERS: __PP__Filters = { q: "" }

export function use__PP__Filters() {
  const search = __cc__Route.useSearch()
  const navigate = __cc__Route.useNavigate()

  const filters: __PP__Filters = { q: search.q ?? "" }

  function applyFilters(values: __PP__Filters) {
    navigate({ search: (prev) => ({ ...prev, q: values.q || undefined, page: 0 }), replace: true })
  }

  return {
    filters,
    applyFilters,
    clearAllFilters: () => applyFilters(EMPTY___UP___FILTERS),
    activeFilterCount: filters.q ? 1 : 0,
  }
}
`
  T["components/search-__pl__.tsx"] = `import { SearchQueryBar } from "@/components/search/search-query-bar"
import type { QuerySyntax } from "@/components/search/query-syntax"
import { useQuerySearch } from "@/components/search/use-query-search"

import {
  EMPTY___UP___FILTERS,
  type __PP__Filters,
} from "@/features/__area__/hooks/use-__pl__-filters"

interface Search__PP__Props {
  filters: __PP__Filters
  applyFilters: (values: __PP__Filters) => void
  clearAllFilters: () => void
  activeFilterCount: number
}

export function Search__PP__({ filters, applyFilters, clearAllFilters, activeFilterCount }: Search__PP__Props) {
  const syntax: QuerySyntax<__PP__Filters> = {
    empty: EMPTY___UP___FILTERS,
    freeText: { key: "nombre", field: "q" },
    terms: [],
  }
  const { search, setSearch } = useQuerySearch({ syntax, filters, applyFilters })

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <SearchQueryBar
        id="__pl__-search"
        placeholder="Buscar por nombre"
        value={search}
        onValueChange={setSearch}
        onClearAll={() => {
          clearAllFilters()
          setSearch("")
        }}
        activeFilterCount={activeFilterCount}
        size="sm"
      />
    </div>
  )
}
`
  T["components/columns-__pl__.tsx"] = `"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { ConfirmRemoveButton } from "@/components/confirm-remove-button"
import { DataTableColumnHeader } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { PencilIcon } from "@/components/ui/icons"

import type { __P__ } from "@/features/__area__/api/types"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"

interface CreateColumnsOptions {
  puedeEditar: boolean
  puedeEliminar: boolean
  onModificar: (fila: __P__) => void
  /** \`false\` deja abierta la confirmación (falló). */
  onEliminar: (fila: __P__) => Promise<boolean>
}

export function create__PP__Columns({
  puedeEditar,
  puedeEliminar,
  onModificar,
  onEliminar,
}: CreateColumnsOptions): ColumnDef<__P__>[] {
  return [
    {
      id: "nombre",
      accessorKey: "nombre",
      meta: { label: "Nombre" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre" />,
      cell: ({ row }) => <span className="font-medium">{row.original.nombre}</span>,
    },
    {
      id: "habilitado",
      accessorFn: (row) => (row.habilitado ? "Activo" : "Inactivo"),
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) =>
        row.original.habilitado ? (
          <Badge variant="soft" color="success">
            Activo
          </Badge>
        ) : (
          <Badge variant="soft" color="neutral">
            Inactivo
          </Badge>
        ),
      size: 120,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      size: anchoAccionesFila(2),
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          {puedeEditar && (
            <AccionesFila
              etiqueta={\`Acciones de \${row.original.nombre}\`}
              acciones={[
                { id: "modificar", label: "Modificar", icon: <PencilIcon />, onSelect: () => onModificar(row.original) },
              ]}
            />
          )}
          {puedeEliminar && (
            <ConfirmRemoveButton
              label="Eliminar"
              description={\`Se eliminará «\${row.original.nombre}».\`}
              onConfirm={() => onEliminar(row.original)}
            />
          )}
        </div>
      ),
    },
  ]
}
`
  T["pages/__pl__-page.tsx"] = `"use no memo"

import { useState } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { toPageCount } from "@/lib/pagination"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useDelete__P__ } from "@/features/__area__/api/mutations/delete-__slug__"
import type { __P__ } from "@/features/__area__/api/types"
import { DialogSave__P__ } from "@/features/__area__/components/dialog-save-__slug__"
import { use__PP__Query } from "@/features/__area__/api/query/use-__pl__-query"
import { create__PP__Columns } from "@/features/__area__/components/columns-__pl__"
import { Search__PP__ } from "@/features/__area__/components/search-__pl__"
import { use__PP__Filters } from "@/features/__area__/hooks/use-__pl__-filters"

/** El \`NoticeProvider\` va afuera: \`useNotify\` lee el contexto de sus ancestros. */
export function __PP__Page() {
  return (
    <NoticeProvider>
      <__PP__PageContent />
    </NoticeProvider>
  )
}

const normalizar = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

function __PP__PageContent() {
  const { notify } = useNotify()
  const permisos = useMenuPermission("__MENU__")
  const { filters, applyFilters, clearAllFilters, activeFilterCount } = use__PP__Filters()
  const paginacion = useTablePagination()

  const { data: filas = [], isPending, isError, error, refetch } = use__PP__Query()

  const filtradas = filas.filter((f) => !filters.q || normalizar(f.nombre).includes(normalizar(filters.q.trim())))
  const [orden] = paginacion.sorting
  const ordenadas = orden
    ? [...filtradas].sort((a, b) => {
        const r =
          orden.id === "habilitado"
            ? Number(b.habilitado) - Number(a.habilitado)
            : a.nombre.localeCompare(b.nombre, "es", { numeric: true })
        return orden.desc ? -r : r
      })
    : filtradas
  const pageCount = toPageCount(ordenadas.length, paginacion.pageSize)
  const pageIndex = Math.min(paginacion.pageIndex, Math.max(pageCount - 1, 0))
  const pagina = ordenadas.slice(pageIndex * paginacion.pageSize, (pageIndex + 1) * paginacion.pageSize)

  const [formulario, setFormulario] = useState<{ fila: __P__ | null } | null>(null)
  const eliminar = useDelete__P__()

  const columns = create__PP__Columns({
    puedeEditar: permisos.puedeEditar,
    puedeEliminar: permisos.puedeEliminar,
    onModificar: (fila) => setFormulario({ fila }),
    onEliminar: async (fila) => {
      try {
        await eliminar.mutateAsync({ id: fila.id })
        notify(SUCCESS_MESSAGES.__cc1__.deleted)
        return true
      } catch (err) {
        notify(getErrorMessage(err), { variant: "error" })
        return false
      }
    },
  })

  const { table } = useDataTable({
    columns,
    data: pagina,
    pageCount,
    getRowId: (row) => String(row.id),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "__pl__-column-visibility",
  })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>__label__</TableScreenTitle>
        <TableScreenToolbar>
          <Search__PP__
            filters={filters}
            applyFilters={applyFilters}
            clearAllFilters={clearAllFilters}
            activeFilterCount={activeFilterCount}
          />
          {permisos.puedeCrear && (
            <TableScreenActions>
              <Button color="primary" size="sm" onClick={() => setFormulario({ fila: null })}>
                <ControlPointIcon data-icon="inline-start" />
                Nuevo registro
              </Button>
            </TableScreenActions>
          )}
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isRowMuted={(row) => !(row.original as { habilitado: boolean }).habilitado}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage="No hay registros que coincidan con la búsqueda."
        />
        <Pagination
          viewOptions={<DataTableViewOptions table={table} />}
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrev={pageIndex > 0}
          canNext={pageIndex < pageCount - 1}
          onPageChange={paginacion.goToPage}
          totalCount={filtradas.length}
          pageSize={paginacion.pageSize}
          onPageSizeChange={paginacion.setPageSize}
        />
      </TableScreenBody>

      <DialogSave__P__
        open={formulario != null}
        onOpenChange={(open) => !open && setFormulario(null)}
        fila={formulario?.fila ?? null}
      />
    </TableScreen>
  )
}
`
  T["components/dialog-save-__slug__.tsx"] = `import { useState } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
${C.importMarco}import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
${C.importSwitch}import { getErrorMessage } from "@/lib/api-client"
${C.importForms}import { SUCCESS_MESSAGES } from "@/lib/success-messages"

import { useSave__P__ } from "@/features/__area__/api/mutations/save-__slug__"
import { __c__FormSchema, type __P__FormValues } from "@/features/__area__/api/schema"
import type { __P__ } from "@/features/__area__/api/types"

${C.consts}const FORM_ID = "__slug__-form"

interface DialogSave__P__Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Presente = modificar. */
  fila: __P__ | null
}

/** "Nuevo registro" / "Modificar registro". Lo abre la página. */
export function DialogSave__P__({ open, onOpenChange, fila }: DialogSave__P__Props) {
  // El form se monta en cada apertura: arranca de los datos de la fila.
  if (!open) return null
  return <Save__P__Content key={fila?.id ?? "nuevo"} fila={fila} onClose={() => onOpenChange(false)} />
}

function Save__P__Content({ fila, onClose }: { fila: __P__ | null; onClose: () => void }) {
  const isEditing = fila != null
  const { notify } = useNotify()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)

${C.defaults}

  const save = useSave__P__()
  const busy = save.isPending
${C.hooks}
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: __c__FormSchema },
    onSubmit: ({ value }) => guardar(value),
  })

  async function guardar(value: __P__FormValues) {
    try {
      await save.mutateAsync({ id: fila?.id, values: { ...value, nombre: value.nombre.trim() } })
      onClose()
      notify(isEditing ? SUCCESS_MESSAGES.__cc1__.updated : SUCCESS_MESSAGES.__cc1__.created)
    } catch (error) {
      setNotice({ id: Date.now(), message: getErrorMessage(error) })
    }
  }

  const huboCambios = (values: __P__FormValues) => JSON.stringify(values) !== JSON.stringify(defaultValues)

  function requestClose() {
    if (busy) return
    if (huboCambios(form.state.values)) {
      setConfirmDiscardOpen(true)
      return
    }
    onClose()
  }

  return (
    // Escape y click afuera pasan por la confirmación de descarte.
    <Dialog open onOpenChange={(next) => !next && requestClose()}>
      <DialogContent className="sm:max-w-xl" inert={confirmDiscardOpen} showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Modificar registro" : "Nuevo registro"}</DialogTitle>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
          className="flex flex-col gap-5"
        >
${C.jsx}
        </form>
        <form.Subscribe selector={(st) => huboCambios(st.values)}>
          {(cambiado) => (
            <DialogFooter className="sm:items-center">
              <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
              <Button variant="outline" color="neutral" size="sm" type="button" onClick={requestClose}>
                <XIcon data-icon="inline-start" />
                {cambiado ? "Cancelar" : "Cerrar"}
              </Button>
              <Button size="sm" type="submit" color="primary" form={FORM_ID} disabled={busy || !cambiado} aria-busy={busy}>
                {busy ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <FloppyDiskIcon data-icon="inline-start" />
                )}
                Guardar
              </Button>
            </DialogFooter>
          )}
        </form.Subscribe>
      </DialogContent>
      <ConfirmDiscardDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        onConfirm={() => {
          setConfirmDiscardOpen(false)
          onClose()
        }}
      />
    </Dialog>
  )
}
`
  return T
}

function mockTemplates(C = camposModel()) {
  const T = {}
  T["db"] = `import type { __P__Row } from "@/features/__area__/api/types"

export const __cc__Db: __P__Row[] = [
${C.mockRows}
]
`
  T["handlers"] = `import { http, HttpResponse, delay } from "msw"

import { __cc__Db } from "@/mocks/db/__pl__"
import { nextId } from "@/mocks/db/next-id"
import type { __P__Row } from "@/features/__area__/api/types"

const BASE = "*/api/eval-col__ruta__"
const rows = (data: unknown) => HttpResponse.json({ rows: data })
const noEncontrado = () => HttpResponse.json({ message: "No existe el registro." }, { status: 404 })

type Body = Record<string, unknown>
// El formulario manda camelCase; las filas del back vienen en snake_case.
const aSnake = (o: Body) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/([A-Z])/g, "_$1").toLowerCase(), v]))

export const __cc__Handlers = [
${C.mockOpciones}  http.get(BASE, async () => {
    await delay(150)
    return rows(__cc__Db)
  }),
  http.post(BASE, async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as Body
    const row = { pk___s__: nextId(__cc__Db.map((r) => r.pk___s__)), ...aSnake(body) } as __P__Row
    __cc__Db.push(row)
    return rows([row])
  }),
  // Estática antes que \`:id\`: MSW usa el primer match.
  http.put(\`\${BASE}/:id/eliminar\`, async ({ params }) => {
    await delay(150)
    const i = __cc__Db.findIndex((r) => r.pk___s__ === Number(params.id))
    if (i < 0) return noEncontrado()
    __cc__Db.splice(i, 1)
    return rows([])
  }),
  http.put(\`\${BASE}/:id\`, async ({ params, request }) => {
    await delay(150)
    const row = __cc__Db.find((r) => r.pk___s__ === Number(params.id))
    if (!row) return noEncontrado()
    const body = (await request.json()) as Body
    Object.assign(row, aSnake(body))
    return rows([row])
  }),
]
`
  return T
}


const rd = (f) => {
  const t = read(f)
  return { eol: eolOf(t), L: lines(t) }
}
const idxEnd = (L, from, re) => {
  for (let i = from; i < L.length; i++) if (re.test(L[i])) return i
  return -1
}

function pathsEntries() {
  const { L } = rd(PATHS_F)
  const e = []
  for (let i = 0; i < L.length - 1; i++) {
    const m = /^    (\w+): \{$/.exec(L[i])
    const p = m && /^      path: "([^"]+)",?$/.exec(L[i + 1])
    if (m && p) e.push({ key: m[1], path: p[1], line: i })
  }
  return e
}

function pickSibling(path, forced) {
  const entries = pathsEntries()
  const router = read(ROUTER_F)
  const ok = (e) => new RegExp(`export const ${e.key}Route = createRoute\\(\\{`).test(router)
  if (forced) {
    const e = entries.find((x) => x.key === forced)
    if (!e || !ok(e)) fail(`--after ${forced}: no hay entrada en paths.ts con su createRoute en router.tsx`)
    return e
  }
  // Hermanas candidatas: rutas de un ítem de menú (están en MENU de ROUTE_OWNERS), del mismo grupo y de profundidad parecida.
  const menuHrefs = new Set([...read(OWNERS_F).matchAll(/^ {2}\w+: "(\/app\/[^"]+)",/gm)].map((m) => m[1]))
  const seg = path.split("/")
  let best = null
  let bestScore = -1
  for (const e of entries) {
    if (!ok(e) || !menuHrefs.has(`/app/${e.path}`)) continue
    const s = e.path.split("/")
    let n = 0
    while (n < s.length && n < seg.length && s[n] === seg[n]) n++
    n = n * 10 - Math.abs(s.length - seg.length)
    if (n >= bestScore) {
      best = e
      bestScore = n
    }
  }
  if (!best || bestScore < 10) fail("no encuentro una ruta hermana (mismo grupo); indica --after <clave de paths.ts>")
  return best
}

function wireRoute(c) {
  const edits = []
  const sib = pickSibling(c.path, c.after)
  const entries = pathsEntries()
  if (entries.some((e) => e.key === c.key)) fail(`paths.ts ya tiene la clave "${c.key}" (usa --key)`)
  const href = `/app/${c.path}`
  // paths.ts
  const P = rd(PATHS_F)
  const pe = idxEnd(P.L, sib.line, /^    \},?\s*$/)
  P.L.splice(pe + 1, 0, `    ${c.key}: {`, `      path: "${c.path}",`, `      getHref: () => "${href}",`, "    },")
  edits.push([PATHS_F, P])
  // router.tsx
  const R = rd(ROUTER_F)
  if (R.L.some((l) => new RegExp(`export const ${c.key}Route = `).test(l))) fail(`router.tsx ya define ${c.key}Route`)
  const cs = R.L.findIndex((l) => l.startsWith(`export const ${sib.key}Route = createRoute({`))
  const ce = idxEnd(R.L, cs, /^\}\)\s*$/)
  const blk = R.L.slice(cs, ce + 1).join("\n")
  const parent = /getParentRoute: \(\) => (\w+)/.exec(blk)?.[1] ?? "appLayoutRoute"
  const crumb = c.crumb || /breadcrumb: \[\s*(\w+)/.exec(blk)?.[1]
  const sibPage = /component: (\w+),/.exec(blk)?.[1]
  const sibSchema = /validateSearch: (\w+)/.exec(blk)?.[1]
  const route = [
    "",
    `export const ${c.key}Route = createRoute({`,
    `  getParentRoute: () => ${c.parent || parent},`,
    `  path: paths.app.${c.key}.path,`,
    ...(c.schema ? [`  validateSearch: ${c.schema},`] : []),
    "  staticData: {",
    `    breadcrumb: [${crumb ? crumb + ", " : ""}{ label: ${JSON.stringify(c.label)} }],`,
    "  },",
    `  component: ${c.page},`,
    "})",
  ]
  R.L.splice(ce + 1, 0, ...route)
  // lazy (antes del createRoute: los índices anteriores no cambian)
  const ls = R.L.findIndex((l) => new RegExp(`^const ${sibPage} = lazyRouteComponent\\(`).test(l))
  if (ls < 0) fail(`no encuentro el lazyRouteComponent de ${sibPage} (hermana ${sib.key})`)
  const le = idxEnd(R.L, ls, /^\)\s*$/)
  R.L.splice(le + 1, 0, `const ${c.page} = lazyRouteComponent(`, `  () => import("${c.pageImport}"),`, `  "${c.page}"`, ")")
  // import del schema
  if (c.schema && c.schemaImport) {
    let at = sibSchema ? R.L.findIndex((l) => l.includes(sibSchema) && /^import\b/.test(l)) : -1
    if (at < 0) at = R.L.findLastIndex((l) => /^import\b/.test(l))
    while (at < R.L.length && !/from\s+["']/.test(R.L[at])) at++
    R.L.splice(at + 1, 0, `import { ${c.schema} } from "${c.schemaImport}"`)
  }
  // routeTree
  const tr = R.L.findIndex((l) => /^const routeTree = /.test(l))
  const ti = R.L.findIndex((l, i) => i > tr && new RegExp(`^\\s+${sib.key}Route,\\s*$`).test(l))
  if (ti < 0) fail(`no encuentro ${sib.key}Route en routeTree`)
  R.L.splice(ti + 1, 0, `${/^(\s+)/.exec(R.L[ti])[1]}${c.key}Route,`)
  edits.push([ROUTER_F, R])
  // ROUTE_OWNERS
  const O = rd(OWNERS_F)
  const sibHref = `/app/${sib.path}`
  const mi = O.L.findIndex((l) => l.includes(`"${sibHref}",`) && /^  \w+: "/.test(l))
  const oi = O.L.findIndex((l) => l.startsWith(`  "${sibHref}": MENU.`))
  if (oi < 0) fail(`ROUTE_OWNERS no tiene la ruta hermana ${sibHref}`)
  const ownerKey = c.owner || c.key
  O.L.splice(oi + 1, 0, `  "${href}": MENU.${ownerKey},`)
  if (!c.owner) {
    if (mi < 0) fail(`MENU no tiene la clave de la hermana ${sibHref}`)
    O.L.splice(mi + 1, 0, `  ${c.key}: "${href}",`)
  }
  edits.push([OWNERS_F, O])
  return { edits, sib }
}

function addSuccessMessages(c) {
  const M = rd(MSG_F)
  const s = M.L.findIndex((l) => /^export const SUCCESS_MESSAGES = \{/.test(l))
  const e = M.L.findIndex((l, i) => i > s && /^\}( as const| satisfies .*)?;?\s*$/.test(l))
  if (s < 0 || e < 0) fail("success-messages.ts: no encuentro el objeto SUCCESS_MESSAGES o su cierre")
  if (M.L.slice(s, e).some((l) => new RegExp(`^  ${c.cc1}: \\{`).test(l))) return null
  M.L.splice(e, 0, `  ${c.cc1}: {`, '    created: "Registro guardado.",', '    updated: "Registro guardado.",', '    deleted: "Registro eliminado.",', "  },")
  return [MSG_F, M]
}

function cmdNewWire({ what, pos, opt }) {
  const [, area, entidad] = pos
  if (!area || !entidad || !opt.path) fail(`uso: fe new ${what} <área/nombre> <Entidad> --path <ruta/sin/barra> [--label "Título"] [--menu CODIGO] [--after <clave>] [--owner <claveMENU>] [--dry]`)
  if (!/^[A-Z][A-Za-z0-9]*$/.test(entidad)) fail("la Entidad va en PascalCase")
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(area)) fail("área/nombre en kebab-case")
  const path = String(opt.path).replace(/^[A-Za-z]:[\\/].*?[\\/]Git[\\/]/i, "").replace(/^\/+/, "")
  const PP = plural(entidad)
  const pl = kebab(PP)
  const key = typeof opt.key === "string" ? opt.key : camel(PP)
  const label = typeof opt.label === "string" ? opt.label : PP.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (x) => x.toUpperCase())
  const screen = what === "screen"
  if (screen && typeof opt.menu !== "string") fail("--menu CODIGO: código del menú (el de permisos-menu, p. ej. FESTIVOS)")
  const c = {
    key,
    path,
    label,
    after: typeof opt.after === "string" ? opt.after : undefined,
    owner: typeof opt.owner === "string" ? opt.owner : undefined,
    parent: typeof opt.parent === "string" ? opt.parent : undefined,
    crumb: typeof opt.crumb === "string" ? opt.crumb : undefined,
    page: typeof opt.page === "string" ? opt.page : `${PP}Page`,
    pageImport: typeof opt["page-file"] === "string" ? opt["page-file"] : `@/features/${area}/pages/${pl}-page`,
    schema: typeof opt.schema === "string" ? opt.schema : `${camel(entidad)}SearchSchema`,
    schemaImport: `@/features/${area}/api/schema`,
    cc1: camel(entidad),
  }
  if (what === "route" && opt["no-search"]) {
    c.schema = undefined
    c.schemaImport = undefined
  }
  const { edits, sib } = wireRoute(c)
  const extra = []
  const msg = screen ? addSuccessMessages(c) : null
  if (msg) edits.push(msg)
  const files = []
  if (screen) {
    const slug = kebab(entidad)
    const ctx = { area, slug, plural: pl, cola: Boolean(opt.cola), campos: camposModel(opt.campos, opt) }
    const ruta = typeof opt.ruta === "string" ? opt.ruta.replace(/^[A-Za-z]:[\\/].*?[\\/]Git[\\/]/i, "/") : `/${pl}`
    const subst = (s) =>
      s
        .replaceAll("__PP__", PP)
        .replaceAll("__P__", entidad)
        .replaceAll("__cc1__", camel(entidad))
        .replaceAll("__cc__", key)
        .replaceAll("__c__", camel(entidad))
        .replaceAll("__s__", snake(entidad))
        .replaceAll("__UP__", snake(PP).toUpperCase())
        .replaceAll("__ruta__", ruta.startsWith("/") ? ruta : `/${ruta}`)
        .replaceAll("__pl__", pl)
        .replaceAll("__slug__", slug)
        .replaceAll("__area__", area)
        .replaceAll("__MENU__", String(opt.menu))
        .replaceAll("__label__", label)
    const all = { ...templates(ctx), ...screenTemplates(ctx.campos) }
    for (const [k, body] of Object.entries(all)) files.push([posix(join("src/features", area, subst(k))), subst(body)])
    if (opt.mock) {
      const mt = mockTemplates(ctx.campos)
      files.push([`src/mocks/db/${pl}.ts`, subst(mt.db)], [`src/mocks/handlers/${pl}.ts`, subst(mt.handlers)])
      edits.push(registerMock(key, pl))
    }
  }
  out(`hermana: ${sib.key} (${sib.path})  →  ${c.key} (${path})`)
  for (const [f, E] of edits) out(`${opt.dry ? "editaría" : "edita  "} ${f}`)
  for (const [f] of files) out(`${existsSync(f) ? "OMITE (existe)" : opt.dry ? "crearía" : "crea  "} ${f}`)
  void extra
  if (opt.dry) return
  for (const [f, E] of edits) writeFileSync(f, E.L.join(E.eol), "utf8")
  for (const [f, body] of files) {
    if (existsSync(f)) continue
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(f, body, "utf8")
  }
  out(`listo. Pendiente: campos reales en types.ts, schema.ts y el diálogo (grep TODO(fe)), el menú/permiso en el back y \`pnpm fe check --tsc\`.`)
}

function registerMock(key, pl) {
  const f = "src/mocks/handlers/index.ts"
  const I = rd(f)
  if (I.L.some((l) => l.includes(`${key}Handlers`))) fail(`mocks/handlers/index.ts ya registra ${key}Handlers`)
  const spread = I.L.findLastIndex((l) => /^ {2}\.\.\.\w+Handlers,\s*$/.test(l))
  const imp = I.L.findLastIndex((l) => /^import \{ \w+Handlers \} from "@\/mocks\/handlers\//.test(l))
  if (spread < 0 || imp < 0) fail("mocks/handlers/index.ts: no encuentro el import ni el spread de handlers")
  I.L.splice(spread + 1, 0, `  ...${key}Handlers,`)
  I.L.splice(imp + 1, 0, `import { ${key}Handlers } from "@/mocks/handlers/${pl}"`)
  return [f, I]
}

function cmdNewExtra({ what, pos, opt }) {
  const [, area, entidad] = pos
  if (!area || !entidad) fail(`uso: fe new ${what} <área/nombre> <Entidad> [--ruta /x] [--dry]`)
  if (!/^[A-Z][A-Za-z0-9]*$/.test(entidad) || !/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(area)) fail("Entidad en PascalCase y área/nombre en kebab-case")
  const PP = plural(entidad)
  const pl = kebab(PP)
  const key = typeof opt.key === "string" ? opt.key : camel(PP)
  const ruta0 = typeof opt.ruta === "string" ? opt.ruta.replace(/^[A-Za-z]:[\\/].*?[\\/]Git[\\/]/i, "/") : `/${pl}`
  const subst = (s) =>
    s
      .replaceAll("__PP__", PP)
      .replaceAll("__P__", entidad)
      .replaceAll("__cc1__", camel(entidad))
      .replaceAll("__cc__", key)
      .replaceAll("__c__", camel(entidad))
      .replaceAll("__s__", snake(entidad))
      .replaceAll("__ruta__", ruta0.startsWith("/") ? ruta0 : `/${ruta0}`)
      .replaceAll("__pl__", pl)
      .replaceAll("__slug__", kebab(entidad))
      .replaceAll("__area__", area)
  const files = []
  const edits = []
  if (what === "dialog") {
    const k = "components/dialog-save-__slug__.tsx"
    files.push([posix(join("src/features", area, subst(k))), subst(screenTemplates(camposModel(opt.campos, opt))[k])])
    const msg = addSuccessMessages({ cc1: camel(entidad) })
    if (msg) edits.push(msg)
  } else {
    const mt = mockTemplates(camposModel(opt.campos, opt))
    files.push([`src/mocks/db/${pl}.ts`, subst(mt.db)], [`src/mocks/handlers/${pl}.ts`, subst(mt.handlers)])
    edits.push(registerMock(key, pl))
  }
  for (const [f] of edits) out(`${opt.dry ? "editaría" : "edita  "} ${f}`)
  for (const [f] of files) out(`${existsSync(f) ? "OMITE (existe)" : opt.dry ? "crearía" : "crea  "} ${f}`)
  if (opt.dry) return
  for (const [f, E] of edits) writeFileSync(f, E.L.join(E.eol), "utf8")
  for (const [f, body] of files) {
    if (existsSync(f)) continue
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(f, body, "utf8")
  }
  out(what === "dialog" ? "siguiente: monta <DialogSave…> en la página (estado `formulario`) y ajusta los campos a types/schema." : "siguiente: el handler responde con la forma `{ rows }` de eval-col; ajusta los datos de ejemplo.")
}

// ---------- audit ----------
const AUDITS = [
  [/^\s*(export\s+)?(declare\s+)?(const\s+)?(enum|namespace)\s+\w/m, "enum/namespace prohibido (erasableSyntaxOnly): unión de literales o `as const`"],
  [/window\.confirm|\bconfirm\(/, "confirm nativo: usar confirm-remove-button / confirm-discard-dialog"],
  [/type=["']number["']/, 'type="number": los VARCHAR numéricos usan toDigitsOnly'],
  [/\bmax-w-(?!none)/, "max-w-*: páginas a todo el ancho (solo DialogContent)"],
  [/<Select\b(?![^>]*\bitems=)/, "<Select> sin items: toSelectItemsMap (si es el de ui/select)"],
  [/TODO\(fe\)/, "pendiente de scaffold: TODO(fe)"],
  [/useEffect\([^)]*\)\s*=>\s*\{\s*set[A-Z]/s, "useEffect que solo hace setState: derivar en render"],
  [/key=\{(i|idx|index)\}/, "índice como key"],
  [/\.sort\(\)|\bas any\b|@ts-ignore/, "as any / @ts-ignore / sort() sin comparador"],
  [/from "@\/features\/[^"]+\/pages\//, "importar una página de otro feature arrastra su chunk"],
]
function cmdAudit({ pos, opt }) {
  let files = pos.length ? pos : opt.changed || !pos.length ? changedFiles() : []
  files = files.filter(isCode)
  const L = []
  for (const f of files) {
    const t = read(f)
    const n = lines(t).length
    const issues = []
    // Las trampas se buscan solo en lo que el cambio añade (en un fichero nuevo, todo): lo antiguo no es de esta tarea.
    const nuevo = git(["ls-files", "--error-unmatch", f]).status !== 0
    const added = nuevo
      ? t
      : git(["diff", "-U0", "origin/dev", "--", f]).stdout
          .split("\n")
          .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
          .map((l) => l.slice(1))
          .join("\n")
    const sinDialogo = added.split("\n").filter((l) => !/DialogContent|AlertDialogContent|SheetContent/.test(l)).join("\n")
    for (const [re, msg] of AUDITS) if (re.test(/max-w-/.test(re.source) ? sinDialogo : added)) issues.push(msg)
    if (/@tanstack\/react-table/.test(t) && f.endsWith(".tsx") && !/^["']use no memo["']/.test(t.trimStart())) issues.push('TanStack Table sin "use no memo" en la primera línea')
    if ((t.match(/;\s*$/gm) || []).length >= 3) issues.push("punto y coma (oxfmt va sin)")
    const base = f.split("/").pop().replace(/\.(test\.)?tsx?$/, "")
    if (!/^[a-z0-9]+([-.][a-z0-9]+)*$/.test(base)) issues.push(`nombre no kebab-case: ${base}`)
    const antes = nuevo ? 0 : lines(git(["show", `origin/dev:${f}`]).stdout).length
    if (n > 500 && !/\.test\./.test(f) && (nuevo || antes <= 500 || n > antes + 40)) issues.push(`${n} líneas (> ~500${antes > 500 ? `, ya tenía ${antes}` : ""}): partir`)
    if (files.length <= 12 && !/\.(test|stories)\./.test(f) && !f.startsWith("src/components/ui/") && !f.startsWith("src/mocks/")) {
      for (const d of findDuplicates(f)) issues.push(`${d.blocks} bloques de 6 líneas iguales con ${d.file} (${d.pct}%): ¿reutilizar? (fe use / fe reuse)`)
      for (const h of homonyms(f)) issues.push(`${h.name} ya existe en ${h.others.slice(0, 2).join(", ")}: ¿es el mismo componente?`)
    }
    if (/\/api\/mutations\//.test(f) && /useMutation\(/.test(t) && !/invalidateQueries|invalidar|setQueryData/.test(t)) issues.push("useMutation sin invalidación en este fichero")
    if (issues.length) L.push(`${f}\n  - ${issues.join("\n  - ")}`)
  }
  out(L.length ? cap(L, Number(opt.max) || 80).join("\n") : `audit ok (${files.length} fichero(s))`)
}

// ---------- check ----------
function run(cmd, args, label, filter, max = 30) {
  const r = spawnSync(cmd, args, { encoding: "utf8", shell: process.platform === "win32", cwd: ROOT, maxBuffer: 64 * 1024 * 1024 })
  const text = stripAnsi(`${r.stdout || ""}\n${r.stderr || ""}`)
  const ls = text.split("\n").filter(Boolean)
  if (/not found|no se reconoce|ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL/.test(text) && r.status !== 0) {
    out(`${label}: no disponible (node_modules incompleto; falta pnpm install)`)
    return false
  }
  const keep = filter ? ls.filter(filter) : ls
  out(`${label}: ${r.status === 0 ? "ok" : `FALLA (exit ${r.status})`}`)
  if (r.status !== 0) for (const l of cap(keep.length ? keep : ls, max)) out(`  ${l.slice(0, 200)}`)
  return r.status === 0
}
function cmdCheck({ opt }) {
  const files = changedFiles(opt.base || "origin/dev").filter(isCode)
  if (!files.length) return out("check: sin ficheros de código cambiados frente a la base")
  out(`check: ${files.length} fichero(s)`)
  let ok = run("pnpm", ["exec", "oxlint", ...files], "oxlint", (l) => /error|warning|×|✗|\bx\b/i.test(l) || /^\s*[,╭]/.test(l))
  if (opt.test !== false) {
    const tests = files.filter((f) => !/\.test\./.test(f))
    ok = run("pnpm", ["exec", "vitest", "related", "--run", "--project", "unit", ...tests], "test relacionado", (l) => /FAIL|Error|✗|×|expected|Tests |Test Files/.test(l)) && ok
  }
  if (opt.tsc) ok = run("pnpm", ["exec", "tsc", "-b", "--noEmit"], "tsc", (l) => /error TS/.test(l), 25) && ok
  if (opt.doctor) {
    const json = join(process.env.TEMP || ".", "fe-doctor.json")
    spawnSync("npx", ["--yes", DOCTOR, "--yes", "--scope", "changed", "--base", opt.base || "origin/dev", "--include-untracked", "--no-telemetry", "--no-supply-chain", "--no-score", "--json", "--json-compact", "--json-out", json], { shell: process.platform === "win32", cwd: ROOT })
    if (existsSync(json)) {
      const d = JSON.parse(read(json))
      const errs = d.diagnostics.filter((x) => x.severity === "error")
      out(`react-doctor: ${errs.length} error(es), ${d.summary.warningCount} warning(s) nuevos`)
      for (const x of cap(errs, 15)) out(`  ${x.filePath}:${x.line} ${x.rule}`)
      ok = errs.length === 0 && ok
    } else out("react-doctor: sin ficheros de código cambiados")
  }
  const bad = changedFiles().filter(isCode)
  void bad
  process.exit(ok ? 0 : 1)
}

// ---------- grep acotado ----------
function cmdGrep({ pos, opt }) {
  const [pattern, where] = pos
  if (!pattern) fail("uso: fe grep <regex> [carpeta|feature] [-i] [--files] [--max=40]")
  let paths = ["src"]
  if (where) {
    if (existsSync(where)) paths = [where]
    else {
      const d = findFeatureDir(where)
      if (!Array.isArray(d)) paths = [d]
      else if (d.length === 1) paths = d
      else fail(`"${where}" no es carpeta ni feature único`)
    }
  }
  const extra = []
  if (opt.i) extra.push("-i")
  if (opt.files) extra.push("-l")
  const hits = gitGrep(pattern, paths, extra).filter((l) => !(opt.notest && /\.test\./.test(l)))
  const max = Number(opt.max) || 40
  const rows = hits.map((l) => l.replace(/^src\/features\//, "").replace(/^(.{0,200}).*$/, "$1"))
  out(`${hits.length} coincidencia(s)${hits.length > max ? `, mostrando ${max}` : ""}`)
  out(rows.slice(0, max).map((r) => r.slice(0, 170)).join("\n"))
}

// ---------- status ----------
function cmdStatus() {
  const branch = git(["branch", "--show-current"]).stdout.trim()
  const lr = git(["rev-list", "--left-right", "--count", "origin/dev...HEAD"]).stdout.trim().split(/\s+/)
  const dirty = git(["status", "--short"]).stdout.split("\n").filter(Boolean)
  const wts = git(["worktree", "list"]).stdout.split("\n").filter((l) => /front-wt/.test(l))
  out(`rama: ${branch || "(detached)"}  | frente a origin/dev: ${lr[1] ?? "?"} adelante, ${lr[0] ?? "?"} atrás | cwd: ${posix(ROOT).split("/").slice(-2).join("/")}`)
  out(`sin commit: ${dirty.length}${dirty.length ? "" : " (limpio)"}`)
  const byArea = collections(dirty.map((l) => areaOf(l.slice(3))))
  for (const [a, n] of byArea.slice(0, 12)) out(`  ${String(n).padStart(3)} ${a}`)
  if (dirty.length) out(cap(dirty.map((l) => "  " + l), 12).join("\n"))
  if (wts.length) out(`worktrees (${wts.length}): ${wts.map((w) => w.split(/\s+/)[0].split("/").pop()).join(", ")}`)
}
function areaOf(p) {
  const m = /src\/features\/([^/]+\/[^/]+|[^/]+)/.exec(posix(p))
  return m ? m[1] : posix(p).split("/").slice(0, 2).join("/")
}
function collections(arr) {
  const m = new Map()
  for (const a of arr) m.set(a, (m.get(a) || 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

// ---------- worktree ----------
function cmdWorktreeRm({ pos, opt }) {
  const name = pos[1]
  if (!name || !/^[a-z0-9-]+$/.test(name)) fail("uso: fe worktree rm <nombre> [--force] [--branch]   (solo ../front-wt/<nombre>)")
  const dest = resolve(ROOT, "..", "front-wt", name)
  const registered = git(["worktree", "list", "--porcelain"]).stdout.replaceAll("\\", "/")
  if (!registered.includes(posix(dest))) fail(`${posix(dest)} no es un worktree registrado (git worktree list)`)
  const g = (args) => spawnSync("git", ["-C", dest, ...args], { encoding: "utf8" })
  const dirty = g(["status", "--short"]).stdout.split("\n").filter(Boolean)
  const branch = g(["branch", "--show-current"]).stdout.trim()
  const ahead = g(["rev-list", "--count", "origin/dev..HEAD"]).stdout.trim()
  if (!opt.force && (dirty.length || (Number(ahead) > 0 && !g(["branch", "-r", "--contains", "HEAD"]).stdout.trim()))) {
    fail(`no se borra: ${dirty.length} cambio(s) sin commit y ${ahead} commit(s) sin subir en ${branch}. Revisa o usa --force.`)
  }
  // El enlace node_modules se quita ANTES (sin recorrerlo): `git worktree remove` seguiría la junction y borraría el node_modules real.
  const nm = join(dest, "node_modules")
  try {
    if (lstatSync(nm).isSymbolicLink()) {
      try {
        rmdirSync(nm)
      } catch {
        unlinkSync(nm)
      }
      out("✓ enlace node_modules quitado (el destino no se toca)")
    } else out("• node_modules es una carpeta real: se borra con el worktree")
  } catch {}
  const r = git(["worktree", "remove", "--force", dest])
  if (r.status !== 0) fail(`git worktree remove falló: ${r.stderr.trim()}`)
  out(`✓ worktree ${name} eliminado`)
  if (opt.branch && branch) {
    const d = git(["branch", opt.force || Number(ahead) === 0 ? "-D" : "-d", branch])
    out(d.status === 0 ? `✓ rama ${branch} borrada` : `• rama ${branch} conservada: ${d.stderr.trim().split("\n")[0]}`)
  }
}

function cmdWorktree({ pos, opt }) {
  if (pos[0] === "rm") return cmdWorktreeRm({ pos, opt })
  const [name, branch] = pos
  if (!name || !branch) fail("uso: fe worktree <nombre> <rama>   (crea ../front-wt/<nombre> desde origin/dev)")
  if (!/^[a-z0-9-]+$/.test(name)) fail("nombre en kebab-case")
  const dest = resolve(ROOT, "..", "front-wt", name)
  if (existsSync(dest)) fail(`ya existe ${posix(dest)}`)
  mkdirSync(dirname(dest), { recursive: true })
  const f = git(["fetch", "-q", "origin", "dev"])
  if (f.status !== 0) fail(`git fetch falló: ${f.stderr.trim()}`)
  const a = git(["worktree", "add", "-q", "--no-track", "-b", branch, dest, "origin/dev"])
  if (a.status !== 0) fail(`git worktree add falló: ${a.stderr.trim()}`)
  out(`✓ ${posix(dest)}  rama ${branch}`)
  const env = join(ROOT, ".env.local")
  if (!opt["no-env"] && existsSync(env)) {
    writeFileSync(join(dest, ".env.local"), readFileSync(env))
    out("✓ .env.local copiado")
  }
  const nm = join(ROOT, "node_modules")
  if (!opt["no-modules"] && existsSync(nm)) {
    try {
      symlinkSync(nm, join(dest, "node_modules"), "junction")
      out("✓ node_modules enlazado (junction)")
    } catch (e) {
      out(`✗ node_modules sin enlazar: ${e.message}`)
    }
  }
  out(`siguiente: cd ${posix(dest)}   (sin commit hasta que lo pidan; un PR por rama)`)
}

// ---------- dev ----------
const DEV_PORTS = [5173, 4173, 3000, 5177]
async function portOpen(port) {
  const net = await import("node:net")
  return new Promise((res) => {
    const s = net.connect({ port, host: "127.0.0.1" })
    s.once("connect", () => (s.destroy(), res(true)))
    s.once("error", () => res(false))
  })
}
async function cmdDev({ opt }) {
  const port = Number(opt.port) || 5173
  if (!DEV_PORTS.includes(port)) out(`⚠ ${port} no está en SSO_CORS_ALLOWED_ORIGINS (${DEV_PORTS.join("/")}): el gateway rechazará el Origin`)
  if (await portOpen(port)) return out(`ya hay un servidor en :${port} (no se levanta otro; comprueba que es este front: http://localhost:${port})`)
  const log = join(process.env.TEMP || ROOT, `fe-dev-${port}.log`)
  const fd = openSync(log, "w")
  const child = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["vite", "--port", String(port), "--strictPort"], { cwd: ROOT, detached: true, stdio: ["ignore", fd, fd], shell: process.platform === "win32" })
  child.unref()
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500))
    if (await portOpen(port)) return out(`✓ http://localhost:${port}  (log: ${posix(log)}, pid ${child.pid})`)
  }
  out(`✗ no respondió en 20 s; últimas líneas de ${posix(log)}:\n${stripAnsi(read(log)).split("\n").slice(-8).join("\n")}`)
}

// ---------- doc (bitácora del feature) ----------
function cmdDoc({ pos, opt }) {
  const [feature, ...rest] = pos
  const text = rest.join(" ").trim()
  if (!feature || !text) fail('uso: fe doc <feature> "texto" [--file src/…/docs/x.md]')
  let file = opt.file
  if (!file) {
    const d = findFeatureDir(feature)
    const dir = Array.isArray(d) ? (d.length === 1 ? d[0] : fail(`feature no único/inexistente: ${feature}`)) : d
    const docs = srcFiles(dir).filter((f) => /\/docs\/[^/]+\.md$/.test(f))
    if (docs.length !== 1) fail(`docs en ${dir}: ${docs.join(", ") || "ninguno"}. Indica --file.`)
    file = docs[0]
  }
  const t = read(file)
  const eol = eolOf(t)
  const day = new Date().toISOString().slice(0, 10)
  const line = `- ${day}: ${text}`
  const H = /^##\s+Bit[áa]cora.*$/m
  let res
  if (H.test(t)) {
    const i = t.search(H)
    const rest2 = t.slice(i)
    const next = rest2.slice(2).search(/\r?\n##\s/)
    const endAt = next < 0 ? t.length : i + 2 + next
    res = t.slice(0, endAt).replace(/\s+$/, "") + eol + line + eol + t.slice(endAt).replace(/^\r?\n?/, next < 0 ? "" : eol)
  } else res = t.replace(/\s+$/, "") + eol + eol + "## Bitácora" + eol + eol + line + eol
  writeFileSync(file, res, "utf8")
  out(`${file}: + ${line.slice(0, 100)}`)
}

// ---------- use / reuse / duplicados ----------
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
function importersOf(file) {
  const base = file.replace(/^src\//, "").replace(/\.tsx?$/, "")
  return gitGrep(`from\\s+["'][^"']*${escRe(base)}["']`, ["src"]).filter((l) => !l.startsWith(`${file}:`))
}
function exportedDefs(name) {
  return gitGrep(`^\\s*export\\s+(default\\s+)?(async\\s+)?(function|const|class)\\s+${escRe(name)}\\b`, ["src"]).filter((l) => !/\.test\./.test(l))
}

function cmdUse({ pos, opt }) {
  const name = pos[0]
  if (!name) fail("uso: fe use <Componente|hook|función>")
  const defs = exportedDefs(name)
  if (!defs.length) fail(`no hay ${name} exportado en src/ (prueba: fe find ${name})`)
  const cands = defs.map((l) => {
    const m = /^([^:]+):(\d+):/.exec(l)
    return { file: m[1], line: Number(m[2]), users: importersOf(m[1]) }
  })
  const canon = CANON[name] ? cands.find((c) => CANON[name].includes(c.file.replace(/^src\//, ""))) ?? cands.find((c) => CANON[name].includes(c.file)) : null
  const pick = canon ?? cands.sort((a, b) => b.users.length - a.users.length)[0]
  const L = []
  L.push(`${pick.file}:${pick.line}  ${name}  (${pick.users.length} importaciones${cands.length > 1 ? `; ${cands.length} homónimos${canon ? ", canónico elegido" : ", se muestra el más usado"}` : ""})`)
  const { L: src, decls } = outlineOf(read(pick.file))
  const d = decls.find((x) => x.name === name)
  if (d) {
    const doc = src.slice(d.commentStart, d.start).filter(Boolean)
    if (doc.length) L.push(...cap(doc, 8))
    const props = decls.find((x) => x.name === `${name}Props` || (x.name === "Props" && x.kind !== "function"))
    if (props) L.push(`-- props (${props.name}, líneas ${props.start + 1}-${props.end + 1})`, ...cap(src.slice(props.start, props.end + 1), 45))
    else {
      let e = d.start
      while (e < Math.min(d.start + 14, d.end) && !/\{\s*$|=>\s*\(?\s*$/.test(src[e])) e++
      L.push("-- firma", ...src.slice(d.start, e + 1))
    }
  }
  const seenAreas = new Set()
  const usos = []
  for (const u of pick.users) {
    const f = u.split(":")[0]
    if (/\.test\./.test(f) || seenAreas.has(areaOf(f))) continue
    const text = lines(read(f))
    const i = text.findIndex((s) => new RegExp(`<${escRe(name)}\\b|\\b${escRe(name)}\\(`).test(s))
    if (i < 0) continue
    seenAreas.add(areaOf(f))
    let e = i
    while (e < Math.min(i + 12, text.length - 1) && !/\/>\s*$|^\s*<\/|\)\s*$/.test(text[e]) ) e++
    const ind = Math.min(...text.slice(i, e + 1).filter((s) => s.trim()).map((s) => /^\s*/.exec(s)[0].length))
    usos.push(`-- uso en ${f}:${i + 1}\n${text.slice(i, e + 1).map((s) => s.slice(ind)).join("\n")}`)
    if (usos.length >= (Number(opt.n) || 2)) break
  }
  L.push(...usos)
  out(cap(L, Number(opt.max) || 120).join("\n"))
}

const STOP = new Set("de la el los las un una unos unas para con por en y o a al del que se su sus mi nuevo nueva nuevos crear hacer agregar the an of for to and with new create add make component componente hook funcion función".split(" "))
const tokensOf = (s) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP.has(t))

function cmdReuse({ pos, opt }) {
  const text = pos.join(" ").trim()
  if (opt.dup) return cmdDup({ pos: pos.length ? pos : changedFiles().filter(isCode), opt })
  if (!text) fail('uso: fe reuse "descripción de lo que vas a crear" (o --dup <ficheros>)')
  const toks = [...new Set(tokensOf(text))]
  if (!toks.length) fail("describe con alguna palabra concreta (p. ej. «tabla de acciones por fila»)")
  const rows = []
  for (const f of srcFiles("src").filter((x) => /\.tsx?$/.test(x) && !/\.(test|stories)\./.test(x) && !/^src\/(mocks)\//.test(x))) {
    const fileTok = tokensOf(f.split("/").pop().replace(/\.tsx?$/, ""))
    const t = read(f)
    const zone = /^src\/(components|hooks|lib)\/|\/commons\//.test(f) ? 1 : 0
    let i = 0
    for (const m of t.matchAll(/^export\s+(?:default\s+)?(?:async\s+)?(function|const|class|interface|type)\s+([A-Za-z_$][\w$]*)/gm)) {
      i++
      if (i > 12) break
      const nameTok = tokensOf(m[2])
      const hit = toks.filter((k) => nameTok.some((n) => n.includes(k) || k.includes(n)))
      const hitF = toks.filter((k) => fileTok.some((n) => n.includes(k) || k.includes(n)))
      const score = hit.length + 0.5 * hitF.length + zone * 0.5
      if (hit.length >= Math.min(2, toks.length) || (hit.length >= 1 && zone)) rows.push({ score, name: m[2], kind: m[1], file: f, line: t.slice(0, m.index).split("\n").length })
    }
  }
  rows.sort((a, b) => b.score - a.score)
  const top = rows.slice(0, Number(opt.max) || 12)
  out(`palabras: ${toks.join(", ")}`)
  if (!top.length) return out("sin candidatos con esas palabras: probablemente hay que crearlo (prueba otros sinónimos con fe grep)")
  for (const r of top.slice(0, 8)) r.n = importersOf(r.file).length
  for (const r of top) out(`${r.score.toFixed(1).padStart(4)}  ${r.name} (${r.kind})  ${r.file}:${r.line}${r.n != null ? `  ${r.n} importaciones` : ""}`)
  out("→ lee la firma con `fe use <nombre>` antes de crear algo nuevo")
}

let DUP_INDEX = null
const normLine = (s) => s.trim().replace(/\s+/g, " ").replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""')
function dupWindows(text) {
  const kept = lines(text).map(normLine).filter((s) => s.length >= 12 && !/^(import|export \{|\/\/|\*|\/\*)/.test(s))
  const w = []
  for (let i = 0; i + 6 <= kept.length; i++) w.push(kept.slice(i, i + 6).join("\n"))
  return w
}
function dupIndex() {
  if (DUP_INDEX) return DUP_INDEX
  DUP_INDEX = new Map()
  for (const f of srcFiles("src").filter((x) => /\.tsx?$/.test(x) && !/\.(test|stories)\./.test(x) && !x.startsWith("src/mocks/") && !x.startsWith("src/components/ui/"))) {
    for (const k of new Set(dupWindows(read(f)))) {
      const s = DUP_INDEX.get(k)
      if (s) s.add(f)
      else DUP_INDEX.set(k, new Set([f]))
    }
  }
  return DUP_INDEX
}
function findDuplicates(file) {
  const idx = dupIndex()
  const mine = [...new Set(dupWindows(read(file)))]
  const count = new Map()
  for (const k of mine) for (const f of idx.get(k) ?? []) if (f !== file) count.set(f, (count.get(f) ?? 0) + 1)
  return [...count.entries()].filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f, n]) => ({ file: f, blocks: n, pct: Math.round((100 * n) / Math.max(mine.length, 1)) }))
}
function homonyms(file) {
  const names = [...read(file).matchAll(/^export\s+(?:default\s+)?(?:async\s+)?(?:function|const)\s+([A-Z][\w$]*)/gm)].map((m) => m[1]).slice(0, 8)
  const res = []
  for (const n of names) {
    const others = exportedDefs(n).map((l) => l.split(":")[0]).filter((f) => f !== file)
    if (others.length) res.push({ name: n, others })
  }
  return res
}
function cmdDup({ pos }) {
  const files = pos.filter(isCode)
  if (!files.length) return out("dup: sin ficheros de código")
  for (const f of files) {
    const d = findDuplicates(f)
    const h = homonyms(f)
    out(`${f}: ${d.length || h.length ? "" : "sin duplicados"}`)
    for (const x of d) out(`  - ${x.blocks} bloques de 6 líneas iguales con ${x.file} (${x.pct}% del fichero)`)
    for (const x of h) out(`  - ${x.name} ya existe en ${x.others.slice(0, 3).join(", ")}`)
  }
}

// ---------- endpoint (docs/ENDPOINTS.md del SSO: local o desde el origin) ----------
function ssoLocalDoc() {
  const cands = [process.env.FE_SSO_DIR, resolve(ROOT, "..", "SSO"), resolve(ROOT, "..", "..", "SSO")].filter(Boolean)
  for (const c of cands) {
    const f = join(c, "docs", "ENDPOINTS.md")
    if (existsSync(f)) {
      const br = spawnSync("git", ["-C", c, "branch", "--show-current"], { encoding: "utf8" }).stdout.trim()
      return { text: read(f), from: `${posix(c)} (rama ${br || "?"})` }
    }
  }
  return null
}
function ssoRemoteDoc(opt) {
  const repo = process.env.FE_SSO_REPO || "colombia-evaluadora/SSO"
  const ref = typeof opt.ref === "string" ? opt.ref : "dev"
  const cache = join(process.env.TEMP || ROOT, `fe-sso-endpoints-${ref.replace(/[^\w.-]/g, "_")}.md`)
  if (!opt.refresh && existsSync(cache) && Date.now() - statSync(cache).mtimeMs < 6 * 3600e3) return { text: read(cache), from: `origin ${repo}@${ref} (caché ${posix(cache)})` }
  const r = spawnSync("gh", ["api", "-H", "Accept: application/vnd.github.raw", `repos/${repo}/contents/docs/ENDPOINTS.md?ref=${ref}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  if (r.status !== 0 || !r.stdout) fail(`no hay SSO clonado junto al front y gh no pudo leer ${repo}@${ref}: ${(r.stderr || "").trim().split("\n")[0]}\n(define FE_SSO_DIR con la ruta del clon, o autentica gh: gh auth status)`)
  writeFileSync(cache, r.stdout, "utf8")
  return { text: r.stdout, from: `origin ${repo}@${ref} (gh)` }
}
function endpointSummary(frag, opt) {
  const doc = opt.remote ? ssoRemoteDoc(opt) : (ssoLocalDoc() ?? ssoRemoteDoc(opt))
  const L = doc.text.split(/\r?\n/)
  const heads = []
  for (let i = 0; i < L.length; i++) {
    const m = /^### `(GET|POST|PUT|PATCH|DELETE) (\S+)`/.exec(L[i])
    if (m) heads.push({ i, method: m[1], path: m[2] })
  }
  const block = (h, k) => {
    let e = heads[k + 1]?.i ?? L.length
    for (let j = h.i + 1; j < e; j++) if (/^(<a id=|## )/.test(L[j])) { e = j; break }
    return L.slice(h.i, e)
  }
  const f = frag.toLowerCase()
  let hits = heads.map((h, k) => ({ h, k })).filter(({ h }) => h.path.toLowerCase().includes(f) && (!opt.method || h.method === String(opt.method).toUpperCase()))
  if (opt.fn) hits = heads.map((h, k) => ({ h, k })).filter(({ h, k }) => block(h, k).some((l) => l.includes(`\`${opt.fn}`)))
  const gen = L.find((l) => /^Estado:/.test(l)) ?? ""
  const out2 = [`fuente: ${doc.from}  ${gen}`.trim()]
  if (!hits.length) {
    const toks = tokensOf(frag)
    const near = heads.filter((h) => toks.some((t) => h.path.toLowerCase().includes(t))).slice(0, 6).map((h) => `${h.method} ${h.path}`)
    out2.push(`sin endpoints que contengan "${frag}".${near.length ? " Parecidos: " + near.join(" · ") : ""}`)
    return out2.join("\n")
  }
  out2.push(`${hits.length} endpoint(s)${hits.length > (Number(opt.max) || 5) ? `, mostrando ${Number(opt.max) || 5}` : ""}`)
  for (const { h, k } of hits.slice(0, Number(opt.max) || 5)) {
    const b = block(h, k)
    const get = (re) => b.map((l) => re.exec(l)).find(Boolean)?.[1]?.trim()
    const servicio = get(/\*\*Servicio:\*\* ([^·]+)/)
    const mig = get(/\*\*Migración dueña:\*\* ([^·]+)/)
    const gate = get(/\*\*Sección \(menú\/acción del gate\):\*\* ([^·]+?)(?:\s{2}|$)/)
    const fns = get(/\*\*Función:\*\* (.+)$/)
    const roles = get(/^- \*\*Roles:\*\* (.+)$/)
    const entradas = new Map()
    for (const l of b) {
      const m = /^\| (BODY|QUERY|PARAM|CONTEXT) \| ([^|]+) \| ([^|]+) \|$/.exec(l)
      if (m) entradas.set(m[1], [...(entradas.get(m[1]) ?? []), `${m[2].trim()}${/VARCHAR$/.test(m[3].trim()) ? "" : `:${m[3].trim()}`}`])
    }
    const sal = b.find((l) => l.startsWith("- **Salidas:**"))?.replace("- **Salidas:** ", "")
    out2.push(`\n${h.method} ${h.path}`, `  servicio ${servicio ?? "?"} · migración ${mig ?? "?"} · gate ${gate ?? "—"}`, `  fn: ${fns ?? "?"}`, `  roles: ${roles ?? "—"}`)
    for (const [o, ns] of entradas) out2.push(`  ${o}: ${ns.join(", ")}`)
    if (sal) out2.push(`  salidas: ${sal.length > 240 ? sal.slice(0, 240) + "…" : sal}`)
  }
  return out2.join("\n")
}
function cmdEndpoint({ pos, opt }) {
  const frag = pos.join(" ").trim()
  if (!frag && !opt.fn) fail("uso: fe endpoint <fragmento de ruta> [--method GET] [--fn fn_x] [--remote] [--ref dev] [--refresh]")
  out(endpointSummary(frag, opt))
}

// ---------- brief para un subagente ----------
function cmdBrief({ pos, opt }) {
  const feature = pos[0]
  if (!feature) fail('uso: fe brief <feature> [--fase "qué hace"] [--endpoint fragmento] [--out fichero]')
  const branch = git(["branch", "--show-current"]).stdout.trim()
  const map = captureOut(() => cmdMap({ pos: [feature], opt: { max: 14 } }))
  const L = [
    `BRIEF — ${typeof opt.fase === "string" ? opt.fase : "fase por definir"}`,
    "",
    `Repo: front_colombia_evaluadora · rama ${branch || "?"} (compruébala con \`git branch --show-current\`). Sin commit, sin push, sin cambiar de rama, sin worktrees, sin levantar la app.`,
    "",
    "Feature:",
    ...map.split("\n").map((s) => "  " + s),
    "",
  ]
  if (typeof opt.endpoint === "string") L.push("Contrato (ENDPOINTS.md del SSO):", ...endpointSummary(opt.endpoint, { max: 3 }).split("\n").map((s) => "  " + s), "")
  L.push(
    "Reglas:",
    "  - `Edit` exige `Read` previo en este mismo agente (empiezas sin estado de lectura): `Read` con offset/limit del tramo justo antes de editar.",
    "  - Lee y busca con `node scripts/fe.mjs` (map → outline → read --sym; grep; find; use <Componente>), no con sed -n/grep -rn/cat.",
    "  - UI intocable: no reestructures diálogos, tablas ni pestañas; no edites src/components/ui/ salvo icons.tsx. Si el contrato lo exige, devuélvelo como pregunta.",
    "  - Reutiliza antes de crear (`fe reuse \"…\"`, `fe use X`); `AccionesFila`, `SeccionPlegable` y `BotonQuitar` tienen homónimos: usa el de gestion-estudiantil/commons.",
    "  - Código sin comentarios salvo un porqué no obvio de una línea; sin enum; import type; sin punto y coma; kebab-case.",
    "  - Permisos: useMenuPermission + capacidades + puede_* por fila; nada por rol. Query key nueva → revisar RAICES (fe keys).",
    "  - Validaciones de campos: no las escribas a mano; `fe validaciones <módulo>` dice qué usa el módulo y `fe campo \"nombre:texto:80!\" …` / `fe new schema --campos` las fusionan (messages.ts, kind=, rangos).",
    "  - Verifica con `fe check` (oxlint + test relacionado); `--tsc` solo al cerrar la fase y en segundo plano.",
    "",
    "Devuelve (≤ 300 palabras): ficheros tocados, qué probaste (comando y resultado), errores exactos del backend y pendientes. No afirmes que algo pasa sin haber corrido el comando.",
  )
  const text = L.join("\n")
  if (typeof opt.out === "string") {
    writeFileSync(opt.out, text + "\n", "utf8")
    out(`brief escrito en ${posix(opt.out)} (${text.split(/\s+/).length} palabras)`)
  } else out(text)
}

// ---------- wait ----------
async function cmdWait({ pos, opt }) {
  const [target, pattern] = pos
  if (!target) fail("uso: fe wait <fichero> <patrón> [--timeout 120] | fe wait <url> [--code ^[23]]", 2)
  const timeout = (Number(opt.timeout) || 120) * 1000
  const interval = (Number(opt.interval) || 3) * 1000
  const t0 = Date.now()
  const isUrl = /^https?:\/\//.test(target)
  if (!isUrl && !pattern) fail("falta el patrón a esperar en el fichero", 2)
  const re = new RegExp(isUrl ? (typeof opt.code === "string" ? opt.code : "^[23]") : pattern)
  let last = ""
  while (Date.now() - t0 < timeout) {
    try {
      if (isUrl) {
        const r = await fetch(target, { signal: AbortSignal.timeout(Math.min(interval, 5000)) })
        last = String(r.status)
        if (re.test(last)) return out(`✓ ${target} respondió ${last} en ${Math.round((Date.now() - t0) / 1000)} s`)
      } else if (existsSync(target)) {
        const txt = read(target)
        const m = txt.split(/\r?\n/).find((l) => re.test(l))
        if (m) return out(`✓ patrón en ${target} tras ${Math.round((Date.now() - t0) / 1000)} s: ${m.slice(0, 160)}`)
        last = `${txt.split("\n").length} líneas, sin el patrón`
      } else last = "el fichero aún no existe"
    } catch (e) {
      last = String(e.message ?? e).slice(0, 80)
    }
    await new Promise((r) => setTimeout(r, interval))
  }
  out(`✗ tiempo agotado (${timeout / 1000} s). Último estado: ${last}`)
  process.exit(1)
}

// ---------- pr (cuerpo con la plantilla; crear es explícito) ----------
const CONV = /^(feat|fix|refactor|docs|chore|style|perf|test|build|ci|revert)(\([^)]+\))?!?: .+/
function cmdPr({ opt }) {
  const base = typeof opt.base === "string" ? opt.base : "dev"
  const branch = git(["branch", "--show-current"]).stdout.trim()
  if (!branch || ["dev", "test", "main"].includes(branch)) fail(`rama "${branch || "(detached)"}": un PR sale de una rama de trabajo`)
  git(["fetch", "-q", "origin", base])
  const subjects = git(["log", `origin/${base}..HEAD`, "--format=%s"]).stdout.split("\n").filter(Boolean)
  if (!subjects.length) fail(`no hay commits frente a origin/${base}`)
  const bodies = git(["log", `origin/${base}..HEAD`, "--format=%B"]).stdout
  if (/co-authored-by|generated with \[?claude/i.test(bodies)) fail("algún commit lleva coautoría o la firma de Claude: corrige los commits antes del PR")
  const behind = Number(git(["rev-list", "--count", `HEAD..origin/${base}`]).stdout.trim() || 0)
  const title = typeof opt.title === "string" ? opt.title : subjects.length === 1 ? subjects[0] : fail('varios commits: pasa --title "tipo(scope): descripción [taskId]"')
  const convOk = subjects.every((s) => CONV.test(s)) && CONV.test(title)
  const tpl = read(".github/pull_request_template.md")
  const eol = eolOf(tpl)
  const flags = (k) => String(opt[k] ?? "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean)
  const tipoMap = { feature: "Feature", feat: "Feature", bug: "Bug Fix", fix: "Bug Fix", refactor: "Refactor", ui: "UI/UX", ux: "UI/UX", responsive: "Responsive", performance: "Performance", perf: "Performance", docs: "Documentation", documentation: "Documentation" }
  const tipos = new Set(flags("tipo").map((t) => tipoMap[t]).filter(Boolean))
  if (!tipos.size) for (const s of subjects) { const m = CONV.exec(s); const t = { feat: "Feature", fix: "Bug Fix", refactor: "Refactor", docs: "Documentation", perf: "Performance" }[m?.[1]]; if (t) tipos.add(t) }
  const pantMap = { login: "Login", dashboard: "Dashboard", perfil: "Perfil", administracion: "Administración", otra: "Otra" }
  const pants = new Set(flags("pantallas").map((t) => pantMap[t]).filter(Boolean))
  const probMap = { local: "Probado localmente", responsive: "Responsive verificado", consola: "Sin errores en consola", flujo: "Flujo completo validado" }
  const probado = new Set(flags("probado").map((t) => probMap[t]).filter(Boolean))
  const checks = new Set()
  if (convOk) checks.add("Commits siguen la convención")
  if (behind === 0) checks.add("Rama actualizada con `main`")
  const marcar = (line) => {
    const m = /^- \[ \] (.+)$/.exec(line.replace(/\r$/, ""))
    if (!m) return line
    const on = tipos.has(m[1]) || pants.has(m[1]) || probado.has(m[1]) || checks.has(m[1])
    return on ? `- [x] ${m[1]}` : line
  }
  const resumen = typeof opt.resumen === "string" ? opt.resumen : ""
  let body = tpl
    .split(/\r?\n/)
    .map(marcar)
    .join(eol)
    .replace("<!-- Explica brevemente el cambio -->", [resumen, subjects.map((s) => `- ${s}`).join("\n")].filter(Boolean).join("\n\n"))
  if (opt.closes) body = body.replace(/Closes #\s*$/m, `Closes #${String(opt.closes).replace(/^#/, "")}`)
  const file = join(process.env.TEMP || ROOT, `fe-pr-${branch.replace(/[^\w.-]/g, "_")}.md`)
  writeFileSync(file, body, "utf8")
  out(`rama ${branch} → ${base} · ${subjects.length} commit(s) · atrás de origin/${base}: ${behind}`)
  out(`título: ${title}${CONV.test(title) ? "" : "  ⚠ no sigue type(scope): descripción"}`)
  out(`marcado: tipo ${[...tipos].join(", ") || "—"} · pantallas ${[...pants].join(", ") || "—"} · probado ${[...probado].join(", ") || "nada (solo lo que indiques con --probado)"} · convención ${convOk ? "ok" : "NO"} · rama al día ${behind === 0 ? "sí" : "NO (rebase)"}`)
  out(`cuerpo: ${posix(file)}`)
  const cmd = `gh pr create --base ${base} --title ${JSON.stringify(title)} --body-file ${posix(file)}`
  if (!opt.create) return out(`para crearlo (acción externa, confirma con el usuario):\n  ${cmd}`)
  const ls = git(["ls-remote", "--heads", "origin", branch]).stdout.trim()
  if (!ls) fail(`la rama ${branch} no está en origin: súbela primero (push lo decide el usuario)`)
  const r = spawnSync("gh", ["pr", "create", "--base", base, "--title", title, "--body-file", file], { encoding: "utf8", shell: false })
  out(r.status === 0 ? `✓ ${r.stdout.trim()}` : `✗ gh falló: ${(r.stderr || r.stdout).trim().split("\n")[0]}`)
  if (r.status !== 0) process.exit(1)
}

// ---------- test / labels / ci (misma lógica que los workflows: scripts/ci/clasificar.mjs) ----------
const clasificador = () => import(pathToFileURL(join(ROOT, "scripts/ci/clasificar.mjs")).href)
const NAVEGADOR = (t) => /^(storybook|e2e)$/i.test(t) || /^e2e\//.test(t)

/** Lo que el CI correría para este diff; sin --plan lo corre en local (unit siempre; storybook/e2e solo si se piden). */
async function cmdTest({ pos, opt }) {
  const { diff, planTests, correrUnit } = await clasificador()
  const pedido = opt.all ? "todo" : pos.join(" ")
  const plan = planTests(diff(opt.base || "origin/dev"), { pedido: `Tests: ${pedido}` })
  out(`unit: ${plan.unit} — ${plan.motivo}`)
  for (const f of cap(plan.relacionados, Number(opt.max) || 20, "ficheros")) out(`  related ${f}`)
  for (const f of plan.filtros) out(`  filtro  ${f}`)
  out(`build: ${plan.build ? "sí" : "no"} · storybook: ${plan.storybook ? "sí" : "no"} · e2e: ${plan.e2e.length ? plan.e2e.join(" ") : "—"}`)
  if (!plan.e2e.length && plan.e2eSugeridos.length) out(`  e2e sugeridos (fe test e2e): ${cap(plan.e2eSugeridos, 6, "specs").join(" ")}`)
  if (opt.plan) return
  let st = correrUnit(plan, { extra: opt.verbose ? [] : ["--reporter=dot"] })
  const pideNav = pos.some(NAVEGADOR)
  if (plan.storybook && pos.some((t) => /^storybook$/i.test(t))) st = spawnSync("pnpm", ["exec", "vitest", "run", "--project", "storybook"], { stdio: "inherit", cwd: ROOT, shell: process.platform === "win32" }).status || st
  if (plan.e2e.length && pideNav && pos.some((t) => /^e2e/i.test(t))) st = spawnSync("pnpm", ["exec", "playwright", "test", ...plan.e2e], { stdio: "inherit", cwd: ROOT, shell: process.platform === "win32" }).status || st
  else if (plan.storybook && !pideNav) out("storybook: el diff toca historias; córrelo con `fe test storybook` (Chromium)")
  process.exit(st ? 1 : 0)
}

/** Etiquetas que pr-clasificar.yml pondría a este PR; --catalogo regenera .github/labels.yml. */
async function cmdLabels({ opt }) {
  const { diff, etiquetas, catalogo } = await clasificador()
  if (opt.catalogo) {
    writeFileSync(join(ROOT, ".github/labels.yml"), catalogo())
    return out("escrito .github/labels.yml (commitéalo; label-sync.yml lo aplica al llegar a dev)")
  }
  const base = opt.base || "origin/dev"
  const titulo = typeof opt.title === "string" ? opt.title : git(["log", "--reverse", "--format=%s", `${base}..HEAD`]).stdout.split("\n")[0] || ""
  const d = diff(base)
  out(`título: ${titulo || "(sin commits; --title \"feat(x): …\")"} · ${d.ficheros.length} fichero(s), ${d.lineas} línea(s)`)
  for (const e of etiquetas(d, titulo)) out(`  ${e}`)
}

/** Lanza los workflows en GitHub para la rama actual (workflow_dispatch). Sin --run solo imprime el comando. */
function cmdCi({ pos, opt }) {
  const rama = opt.ref || git(["branch", "--show-current"]).stdout.trim()
  if (opt.status) {
    const r = spawnSync("gh", ["run", "list", "--branch", rama, "--limit", String(opt.max || 8)], { encoding: "utf8", cwd: ROOT, shell: process.platform === "win32" })
    return out((r.stdout || r.stderr).trim())
  }
  const tests = (typeof opt.tests === "string" ? opt.tests : pos.join(" ")).trim()
  const toks = tests.split(/[\s,]+/).filter(Boolean)
  const nav = toks.filter(NAVEGADOR)
  const unit = toks.filter((t) => !NAVEGADOR(t))
  const cmds = []
  if (unit.length || !nav.length) cmds.push(["workflow", "run", "ci.yml", "--ref", rama, "-f", `tests=${unit.join(" ")}`])
  if (nav.length) cmds.push(["workflow", "run", "tests-navegador.yml", "--ref", rama, "-f", `tests=${nav.join(" ")}`])
  const ahead = git(["rev-list", "--count", `origin/${rama}..HEAD`])
  if (ahead.status !== 0) out(`aviso: origin/${rama} no existe; haz push antes`)
  else if (ahead.stdout.trim() !== "0") out(`aviso: ${ahead.stdout.trim()} commit(s) sin push; el CI corre lo que hay en origin`)
  for (const c of cmds) {
    out(`gh ${c.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ")}`)
    if (opt.run) {
      const r = spawnSync("gh", c, { encoding: "utf8", cwd: ROOT })
      out(r.status === 0 ? "  lanzado" : `  FALLA: ${(r.stderr || "").trim()}`)
    }
  }
  if (!opt.run) out("(--run para lanzarlo; --status para ver las corridas)")
}

// ---------- batch ----------
async function cmdBatch({ pos }) {
  if (!pos.length) fail('uso: fe batch "map admin/x" "outline f.ts" "read f.ts --sym A"')
  BATCH = true
  for (const c of pos) {
    const words = [...c.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3])
    const [name, ...r] = words
    out(`$ fe ${c}`)
    try {
      if (name === "batch" || !CMDS[name]) throw new Error(`comando no admitido en batch: ${name}`)
      await CMDS[name](parseArgs(r))
    } catch (e) {
      out(`✗ ${String(e.message ?? e).split("\n")[0]}`)
    }
    out()
  }
  BATCH = false
}

// ---------- campo / validaciones / new schema ----------
function cmdCampo({ pos, opt }) {
  if (opt.tipos || !pos.length) {
    out("Tipos de campo (forma: nombre:tipo[:parámetro][!]  — ! = obligatorio; parámetro: máximo, min-max o A|B|C):")
    for (const [t, d] of Object.entries(TIPOS_CAMPO)) out(`  ${t.padEnd(24)} ${d.ayuda}`)
    out('\nEjemplo: pnpm fe campo "nombre:texto:80!" "correo:correo!" "inicio:fecha!" "fin:fecha!" --rango "inicio<fin" --fem descripcion')
    return
  }
  const C = camposModel(pos.join(","), { ...opt, libre: true })
  out("// api/schema.ts — imports y esquema (las validaciones de todos los campos fusionadas)")
  out(C.schemaImports)
  out(`\nexport const formSchema = z.object({\n${C.schemaFields}})${C.refine}`)
  out("\n// diálogo — valores iniciales")
  out(C.defaults.replace("__P__FormValues", "FormValues"))
  if (C.consts) out("\n" + C.consts.trimEnd())
  out("\n// diálogo — campos dentro de <form>")
  out(C.jsx.replaceAll("__slug__", "mi-form"))
}

const PAT_VALID = {
  "trim": /\.trim\(\)/g,
  "required(msg)": /\brequired\(/g,
  ".min(1,…)": /\.min\(1\b/g,
  "maxLength(msg)": /\bmaxLength\(/g,
  "minLength(msg)": /\bminLength\(/g,
  ".max(n)": /\.max\(\d/g,
  "correo": /\.email\(|invalidEmail/g,
  ".regex(…)": /\.regex\(/g,
  "url": /\.url\(|invalidUrl/g,
  "número (z.number)": /z\.(coerce\.)?number\(/g,
  ".int()": /\.int\(\)/g,
  "range(min,max)": /\brange\(\d/g,
  "enum": /z\.enum\(/g,
  "boolean": /z\.boolean\(/g,
  "array": /z\.array\(/g,
  "superRefine/refine (entre campos)": /\.(superRefine|refine)\(/g,
  "opcional/nullable": /\.(optional|nullish|nullable)\(/g,
  "catch/default (search params)": /\.(catch|default)\(/g,
  "fecha (DateField/invalidDate)": /invalidDate|date-value|date-time-value|DateField/g,
  "archivo/imagen": /imageFileSchema|optionalImageFile|fileTooLarge|invalidFileType/g,
  "input kind=": /\bkind=["{]/g,
  "sanitizador toXxxInput": /\bto(DigitsOnly|NitInput|PhoneInput|LettersOnly|PersonNameInput|SafeTextInput|AddressInput|AlphanumericDocInput|EmailInput|LongTextInput|PositiveDigitsInput)\b/g,
  "NumberField/valueAs": /NumberField|valueAs=/g,
  "SelectField (id de catálogo)": /SelectField|emptyValue/g,
}
function statsValidaciones(files) {
  const c = {}
  let ficheros = 0
  for (const f of files) {
    const t = read(f)
    if (!/from "zod"|kind=|useAppForm|<form\b|TextField|NumberField|DateField|SelectField/.test(t)) continue
    ficheros++
    for (const [k, re] of Object.entries(PAT_VALID)) {
      const n = (t.match(re) || []).length
      if (n) c[k] = (c[k] || 0) + n
    }
  }
  return { c, ficheros, total: Object.values(c).reduce((a, b) => a + b, 0) }
}
function cmdValidaciones({ pos, opt }) {
  const todos = srcFiles("src").filter((f) => /\.tsx?$/.test(f) && !/\.(test|stories)\./.test(f) && !f.startsWith("src/mocks/"))
  const repoSt = statsValidaciones(todos)
  const mod = pos[0]
  let propios = todos
  let titulo = "todo el repo"
  if (mod) {
    let dir = existsSync(mod) ? mod : findFeatureDir(mod)
    if (Array.isArray(dir)) dir = dir.length === 1 ? dir[0] : fail(`"${mod}" no es un módulo único: ${dir.join(", ")}`)
    propios = todos.filter((f) => f.startsWith(posix(dir) + "/"))
    titulo = posix(dir)
  }
  const st = mod ? statsValidaciones(propios) : repoSt
  out(`Validaciones de campos en ${titulo}: ${st.ficheros} ficheros con formularios/esquemas, ${st.total} apariciones`)
  const top = Object.entries(st.c).sort((a, b) => b[1] - a[1]).slice(0, Number(opt.max) || 9)
  out("Más usadas:")
  for (const [k, n] of top) out(`  ${String(n).padStart(5)}  ${k}`)
  if (mod && st.total) {
    const tipicas = Object.entries(st.c)
      .map(([k, n]) => ({ k, n, r: n / st.total / ((repoSt.c[k] || 1) / repoSt.total) }))
      .filter((x) => x.n >= 3 && x.r >= 1.5)
      .sort((a, b) => b.r - a.r)
      .slice(0, 6)
    if (tipicas.length) {
      out("Típicas de este módulo (más que en el resto del repo):")
      for (const x of tipicas) out(`  ×${x.r.toFixed(1)}  ${x.k}  (${x.n})`)
    }
  }
  out("\nBase común del repo (no la reescribas): lib/forms/messages.ts (required, maxLength, minLength, range, invalidEmail, invalidUrl, invalidDate),")
  out("lib/text-input.ts (kind=nombre|documento|telefono|correo|direccion|texto|texto-largo y sus patrones), lib/image-file.ts, lib/forms (TextField, NumberField, SelectField, DateField).")
  out('Compón varias a la vez: pnpm fe campo "nombre:texto:80!" "correo:correo!" --rango "inicio<fin"   ·   catálogo: pnpm fe campo --tipos')
}

function mergeImports(text, lineas) {
  let t = text
  for (const l of lineas.filter(Boolean)) {
    const m = /^import \{([^}]*)\} from "([^"]+)"$/.exec(l.trim())
    if (!m) continue
    const nuevos = m[1].split(",").map((s) => s.trim()).filter(Boolean)
    const re = new RegExp(`import \\{([^}]*)\\} from "${escRe(m[2])}"`)
    const ex = re.exec(t)
    if (ex) {
      const ya = ex[1].split(",").map((s) => s.trim()).filter(Boolean)
      const union = [...new Set([...ya, ...nuevos])].sort()
      t = t.replace(re, `import { ${union.join(", ")} } from "${m[2]}"`)
    } else {
      const ls = t.split("\n")
      const last = ls.findLastIndex((x) => /^import\b|^} from "/.test(x))
      ls.splice(last + 1, 0, l.trim())
      t = ls.join("\n")
    }
  }
  return t
}

function cmdNewSchema({ pos, opt }) {
  const [, area, entidad] = pos
  if (!area || !entidad) fail('uso: fe new schema <área/nombre> <Entidad> --campos "nombre:texto:80!,…" [--rango a<b] [--fem x] [--write] [--dry]')
  if (!/^[A-Z][A-Za-z0-9]*$/.test(entidad) || !/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(area)) fail("Entidad en PascalCase y área/nombre en kebab-case")
  const C = camposModel(opt.campos, opt)
  const c = camel(entidad)
  const bloque = `export const ${c}FormSchema = z.object({\n${C.schemaFields}})${C.refine}`
  const tipo = `export type ${entidad}FormValues = z.infer<typeof ${c}FormSchema>`
  const file = posix(join("src/features", area, "api/schema.ts"))
  const imports = C.schemaImports.split("\n")
  if (!opt.write) {
    out(`// ${file}`)
    out(imports.join("\n") + "\n\n" + bloque + "\n\n" + tipo)
    out(`\n(solo impreso; \`--write\` lo escribe en ${file}: crea el fichero o reemplaza el ${c}FormSchema existente y fusiona los imports)`)
    return
  }
  let nuevo
  if (!existsSync(file)) {
    nuevo = `import { z } from "zod"\n\n${imports.join("\n")}\n\n${bloque}\n\n${tipo}\n`
    out(`${opt.dry ? "crearía" : "crea  "} ${file}`)
  } else {
    const t0 = read(file)
    const eol = eolOf(t0)
    let t = t0.replace(/\r\n/g, "\n")
    const { L, decls } = outlineOf(t)
    const d = decls.find((x) => x.name === `${c}FormSchema`)
    if (d) {
      L.splice(d.start, d.end - d.start + 1, ...bloque.split("\n"))
      t = L.join("\n")
      out(`${opt.dry ? "reemplazaría" : "reemplaza"} ${c}FormSchema en ${file} (líneas ${d.start + 1}-${d.end + 1})`)
    } else {
      t = t.replace(/\s+$/, "") + `\n\n${bloque}\n\n${tipo}\n`
      out(`${opt.dry ? "añadiría" : "añade  "} ${c}FormSchema al final de ${file}`)
    }
    nuevo = mergeImports(t, imports).replace(/\n/g, eol)
  }
  if (!opt.dry) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, nuevo, "utf8")
  }
}

// ---------- main ----------
const [cmd, ...rest] = process.argv.slice(2)
const args = parseArgs(rest)
const CMDS = {
  map: cmdMap,
  find: cmdFind,
  outline: cmdOutline,
  read: cmdRead,
  route: cmdRoute,
  perm: cmdPerm,
  keys: cmdKeys,
  icon: cmdIcon,
  changed: cmdChanged,
  grep: cmdGrep,
  status: cmdStatus,
  worktree: cmdWorktree,
  dev: cmdDev,
  doc: cmdDoc,
  use: cmdUse,
  reuse: cmdReuse,
  endpoint: cmdEndpoint,
  brief: cmdBrief,
  wait: cmdWait,
  pr: cmdPr,
  batch: cmdBatch,
  campo: cmdCampo,
  validaciones: cmdValidaciones,
  "replace-sym": cmdReplaceSym,
  new: cmdNew,
  audit: cmdAudit,
  check: cmdCheck,
  test: cmdTest,
  labels: cmdLabels,
  ci: cmdCi,
}
if (!cmd || cmd === "help" || cmd === "--help") out(HELP)
else if (CMDS[cmd]) await CMDS[cmd](args)
else fail(`comando desconocido: ${cmd}\n\n${HELP}`)
void relative
