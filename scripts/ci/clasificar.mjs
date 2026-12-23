#!/usr/bin/env node
// clasificar.mjs — fuente única de cómo se clasifica un diff del front.
//
// La usan los workflows (pr-clasificar.yml, ci.yml, tests-navegador.yml) y la CLI
// (`pnpm fe labels|test|ci`), así que lo que ves en local es lo que hará el CI.
// Sin dependencias (Node >= 22).
//
//   node scripts/ci/clasificar.mjs etiquetas [--base ref] [--titulo "feat(x): …"] [--json]
//   node scripts/ci/clasificar.mjs tests     [--base ref] [--evento pull_request|push|workflow_dispatch]
//                                            [--pedido "…"] [--etiquetas "a,b"] [--json] [--github-output]
//   node scripts/ci/clasificar.mjs catalogo  [--write | --check]   (.github/labels.yml)
//
// `--files a b c` sustituye al diff (útil para probar). Todo sale por stdout;
// con --github-output además escribe `clave=valor` en $GITHUB_OUTPUT.
import { spawnSync } from "node:child_process"
import { appendFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..")
const git = (args) => spawnSync("git", args, { encoding: "utf8", cwd: ROOT, maxBuffer: 64 * 1024 * 1024 })
const lista = (s) => s.split("\n").map((l) => l.replace(/\r$/, "").trim()).filter(Boolean)

// ---------- diff ----------
/** Ficheros del diff `base...HEAD` (+ lo no commiteado en local). Incluye borrados en `borrados`. */
export function diff(base = "origin/dev", { local = true } = {}) {
  const vivos = new Set(lista(git(["diff", "--name-only", "--diff-filter=d", `${base}...HEAD`]).stdout))
  const borrados = new Set(lista(git(["diff", "--name-only", "--diff-filter=D", `${base}...HEAD`]).stdout))
  if (local) {
    for (const f of lista(git(["diff", "--name-only", "--diff-filter=d", "HEAD"]).stdout)) vivos.add(f)
    for (const f of lista(git(["ls-files", "-o", "--exclude-standard"]).stdout)) vivos.add(f)
  }
  let lineas = 0
  for (const l of lista(git(["diff", "--numstat", `${base}...HEAD`]).stdout)) {
    const [a, d, f] = l.split("\t")
    if (/pnpm-lock\.yaml$|routeTree\.gen\.ts$/.test(f) || a === "-") continue
    lineas += Number(a) + Number(d)
  }
  return { ficheros: [...vivos], borrados: [...borrados], lineas }
}

// ---------- etiquetas ----------
export const AREAS = () =>
  readdirSync(join(ROOT, "src/features"), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()

/** [etiqueta, regex, descripción]. El orden no importa: un fichero puede dar varias. */
export const CAPAS = [
  ["capa:componentes", /^src\/components\//, "Componentes compartidos (src/components)"],
  ["capa:lib", /^src\/(lib|hooks|types|config)\//, "Utilidades, hooks y config compartidos"],
  ["capa:router", /^src\/(router\.tsx|routes\/|lib\/paths|lib\/route)/, "Rutas, router y migas"],
  ["capa:offline-pwa", /^src\/(sw\/|lib\/offline\/)|^playwright\.pwa|^public\/manifest/, "Service worker y modo sin conexión"],
  ["capa:mocks", /^src\/mocks\//, "Handlers MSW y datos de ejemplo"],
  ["capa:tests", /\.test\.tsx?$|^e2e\//, "Tests unitarios o E2E"],
  ["capa:storybook", /\.stories\.tsx?$|^\.storybook\//, "Historias y config de Storybook"],
  ["capa:estilos", /\.css$/, "Hojas de estilo"],
  ["capa:dependencias", /^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml)$/, "Dependencias"],
  ["capa:config", /^(vite\.config\.ts|tsconfig[^/]*\.json|\.oxlintrc\.json|\.oxfmtrc\.json|playwright[^/]*\.config\.ts|wrangler[^/]*\.jsonc|worker\/)/, "Build, tipos, lint, Worker"],
  ["capa:ci-cd", /^(\.github\/|scripts\/)/, "Workflows y scripts"],
  ["capa:docs", /^(docs\/|openspec\/)|\.md$/, "Documentación"],
  ["capa:claude", /^(\.claude\/|CLAUDE\.md$)/, "Instrucciones y skills de Claude"],
]

/** Conventional Commit del título → tipo. Los tipos son los del historial. */
export const TIPOS = {
  feat: ["Funcionalidad nueva", "0e8a16"],
  fix: ["Corrección", "d73a4a"],
  refactor: ["Refactor sin cambio de comportamiento", "c5def5"],
  perf: ["Rendimiento", "fbca04"],
  style: ["Solo estilos / UI", "f9d0c4"],
  test: ["Solo tests", "bfdadc"],
  docs: ["Documentación", "0075ca"],
  ci: ["CI/CD", "5319e7"],
  chore: ["Mantenimiento", "ededed"],
}
export const TAMANOS = [
  ["tamano:XS", 10],
  ["tamano:S", 100],
  ["tamano:M", 400],
  ["tamano:L", 1000],
  ["tamano:XL", Infinity],
]
export const TITULO_RE = /^(\w+)(\([^)]+\))?!?: .+/

export function etiquetas({ ficheros, borrados = [], lineas = 0 }, titulo = "") {
  const out = new Set()
  for (const f of [...ficheros, ...borrados]) {
    const m = f.match(/^src\/features\/([^/]+)\//)
    if (m) out.add(`area:${m[1]}`)
    for (const [et, re] of CAPAS) if (re.test(f)) out.add(et)
  }
  const t = titulo.match(TITULO_RE)
  if (t && TIPOS[t[1]]) out.add(`tipo:${t[1]}`)
  out.add(TAMANOS.find(([, max]) => lineas < max)[0])
  return [...out].sort()
}
export const PREFIJOS_AUTO = ["area:", "capa:", "tipo:", "tamano:"]

// ---------- plan de tests ----------
// Cambiar cualquiera de estos invalida el grafo de imports de `vitest related`:
// se corre la suite unitaria completa.
const GLOBALES = /^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|vite\.config\.ts|vitest\.shims\.d\.ts|tsconfig[^/]*\.json|src\/test\/|src\/setup-tests|scripts\/ci\/clasificar\.mjs$)/
const CODIGO = /^src\/.*\.(ts|tsx|js|jsx|mjs)$/
const STORYBOOK = /\.stories\.tsx?$|^\.storybook\/|^src\/components\/ui\//
// Feature (o carpeta) → prefijo de los specs E2E que la ejercitan.
const E2E_MAPA = [
  [/^src\/features\/comunicaciones\//, "chat"],
  [/^src\/(features\/offline\/|lib\/offline\/|sw\/)/, "offline"],
  [/^src\/(sw\/|lib\/offline\/)|^playwright\.pwa/, "pwa"],
  [/^src\/features\/planeador\//, "planeador"],
  [/^src\/features\/evaluacion-desempeno\//, "evaluacion"],
  [/^src\/features\/establishment\//, "funcionario"],
  [/^src\/features\/academic-management\/reports\//, "informes"],
  [/^src\/features\/portal\//, "portal"],
  [/^src\/features\/inicio\//, "inicio"],
  [/^src\/features\/(auth|cuenta)\//, "sesion"],
  [/^src\/features\/publico\/|^src\/lib\/captcha/, "captcha"],
]
const UMBRAL_COMPLETO = 150 // con más ficheros, `related` cuesta lo mismo que la suite entera
export const SHARDS = 3

/**
 * Interpreta lo que pide el autor (línea `Tests: …` del cuerpo del PR o input del dispatch).
 * Palabras: `todo` (suite unit entera), `ninguno` (no correr unit), `storybook`, `e2e`
 * (los specs que el mapa elija). Rutas: `e2e/…` → specs; lo demás → filtros de vitest.
 */
export function leerPedido(texto = "") {
  texto = texto.replace(/<!--[\s\S]*?-->/g, "") // las instrucciones de la plantilla no cuentan
  const m = texto.match(/^\s*(?:[-*]\s*)?tests?\s*:\s*(.+)$/im)
  const crudo = m ? m[1] : texto.includes("\n") ? "" : texto
  const p = { todo: false, ninguno: false, storybook: false, e2e: false, specs: [], filtros: [] }
  for (const tok of crudo.split(/[\s,]+/).map((s) => s.trim().replace(/^`|`$/g, "")).filter(Boolean)) {
    const k = tok.toLowerCase()
    if (["todo", "todos", "all", "completo"].includes(k)) p.todo = true
    else if (["ninguno", "none", "skip"].includes(k)) p.ninguno = true
    else if (k === "storybook") p.storybook = true
    else if (k === "e2e") p.e2e = true
    else if (/^e2e\//.test(tok)) p.specs.push(tok)
    else p.filtros.push(tok)
  }
  return p
}

function specsE2E(ficheros) {
  const todos = existsSync(join(ROOT, "e2e"))
    ? readdirSync(join(ROOT, "e2e"), { recursive: true }).map((f) => `e2e/${String(f).replaceAll("\\", "/")}`).filter((f) => /\.spec\.ts$/.test(f))
    : []
  const prefijos = new Set()
  for (const f of ficheros) for (const [re, pre] of E2E_MAPA) if (re.test(f)) prefijos.add(pre)
  const sel = new Set(ficheros.filter((f) => /^e2e\/.*\.spec\.ts$/.test(f)))
  for (const s of todos) {
    const nombre = s.slice(4)
    if ([...prefijos].some((p) => nombre.startsWith(p))) sel.add(s)
  }
  return [...sel].sort()
}

/**
 * @returns {{unit: "ninguno"|"selectivo"|"completo", relacionados: string[], filtros: string[], shards: number[],
 *   build: boolean, storybook: boolean, e2e: string[], e2eSugeridos: string[], motivo: string}}
 */
export function planTests({ ficheros, borrados = [] }, { evento = "pull_request", pedido = "", etiquetasPr = [] } = {}) {
  const p = leerPedido(pedido)
  const todos = [...ficheros, ...borrados]
  const codigo = ficheros.filter((f) => CODIGO.test(f))
  const global = todos.find((f) => GLOBALES.test(f))
  const build = todos.some((f) => /^(src\/|public\/|index\.html|worker\/)/.test(f) || GLOBALES.test(f) || /^(vite|tsconfig)/.test(f))

  // `relacionados` → `vitest related` (sigue el grafo de imports); `filtros` → `vitest run <filtros>`
  // (subcadenas de ruta). Un fichero borrado no tiene grafo: se filtra por su carpeta.
  let unit, motivo
  let relacionados = []
  let filtros = []
  const dirsBorrados = [...new Set(borrados.filter((f) => CODIGO.test(f)).map((f) => f.replace(/\/[^/]+$/, "/")))]
  if (p.ninguno && !p.todo) [unit, motivo] = ["ninguno", "pedido: ninguno"]
  else if (p.todo || evento === "push") [unit, motivo] = ["completo", p.todo ? "pedido: todo" : "push a la rama: suite entera"]
  else if (global) [unit, motivo] = ["completo", `cambio global (${global})`]
  else if (codigo.length > UMBRAL_COMPLETO) [unit, motivo] = ["completo", `${codigo.length} ficheros de código (> ${UMBRAL_COMPLETO})`]
  else {
    relacionados = codigo
    filtros = [...new Set([...p.filtros, ...dirsBorrados])]
    unit = relacionados.length || filtros.length ? "selectivo" : "ninguno"
    motivo = unit === "ninguno" ? "el diff no toca código de src/" : [relacionados.length && `${relacionados.length} fichero(s) de código`, p.filtros.length && `filtros pedidos: ${p.filtros.join(" ")}`, dirsBorrados.length && `${dirsBorrados.length} carpeta(s) con borrados`].filter(Boolean).join(" + ")
  }

  const etq = new Set(etiquetasPr)
  const storybook = p.storybook || etq.has("tests:storybook") || todos.some((f) => STORYBOOK.test(f))
  const e2eSugeridos = specsE2E(todos)
  const pideE2e = p.e2e || etq.has("tests:e2e")
  const e2e = p.specs.length ? p.specs : pideE2e ? (e2eSugeridos.length ? e2eSugeridos : ["e2e/"]) : todos.filter((f) => /^e2e\/.*\.spec\.ts$/.test(f))
  const shards = unit === "completo" ? Array.from({ length: SHARDS }, (_, i) => i + 1) : unit === "ninguno" ? [] : [1]
  return { unit, relacionados, filtros, shards, build, storybook, e2e, e2eSugeridos, motivo }
}

/** Corre vitest según el plan. Devuelve el código de salida. */
export function correrUnit(plan, { shard, extra = [] } = {}) {
  const vitest = (a) => {
    console.log(`> vitest ${a.join(" ")}`)
    return spawnSync("pnpm", ["exec", "vitest", ...a, ...extra], { stdio: "inherit", cwd: ROOT, shell: process.platform === "win32" }).status ?? 1
  }
  // En CI, caché en disco de módulos transformados (node_modules/.experimental-vitest-cache, guardada con
  // actions/cache): transform 126 s → 10 s acumulados en la suite completa. VITEST_SIN_CACHE=1 la apaga.
  const cache = process.env.CI && !process.env.VITEST_SIN_CACHE ? ["--experimental.fsModuleCache"] : []
  const base = ["--project", "unit", "--passWithNoTests", ...cache]
  console.log(`unit: ${plan.unit} — ${plan.motivo}`)
  if (plan.unit === "ninguno") return 0
  if (plan.unit === "completo") return vitest(["run", ...base, ...(shard ? ["--shard", String(shard)] : [])])
  let st = 0
  if (plan.relacionados.length) st = vitest(["related", "--run", ...base, ...plan.relacionados]) || st
  if (plan.filtros.length) st = vitest(["run", ...base, ...plan.filtros]) || st
  return st
}

// ---------- catálogo (.github/labels.yml) ----------
export function catalogo() {
  const yml = (n, c, d) => `- name: "${n}"\n  color: "${c}"\n  description: "${d}"`
  return [
    "# GENERADO por `node scripts/ci/clasificar.mjs catalogo --write` (o `pnpm fe labels --catalogo`).",
    "# No editar a mano: las reglas viven en scripts/ci/clasificar.mjs. label-sync.yml lo aplica a GitHub.",
    "# area:/capa:/tipo:/tamano: los pone solo pr-clasificar.yml; tests:* los pone una persona.",
    "",
    "# ───────── Área (auto: src/features/<área>/) ─────────",
    ...AREAS().map((a) => yml(`area:${a}`, "1f6feb", `Cambios en src/features/${a}/`)),
    "",
    "# ───────── Capa (auto, por ruta) ─────────",
    ...CAPAS.map(([n, , d]) => yml(n, "6f42c1", d)),
    "",
    "# ───────── Tipo (auto, del título Conventional Commit) ─────────",
    ...Object.entries(TIPOS).map(([t, [d, c]]) => yml(`tipo:${t}`, c, d)),
    "",
    "# ───────── Tamaño (auto: líneas +/- sin lockfile) ─────────",
    ...TAMANOS.map(([n, max], i) => yml(n, ["c2e0c6", "9be9a8", "fbca04", "f66a0a", "b60205"][i], max === Infinity ? "1000 líneas o más" : `Menos de ${max} líneas cambiadas`)),
    "",
    "# ───────── Tests bajo pedido (manual) ─────────",
    yml("tests:e2e", "e99695", "Corre los E2E de Playwright que toca el diff (tests-navegador.yml)"),
    yml("tests:storybook", "e99695", "Corre los tests de interacción de Storybook (tests-navegador.yml)"),
    "",
  ].join("\n")
}

// ---------- CLI ----------
function args(argv) {
  const opt = {}
  const pos = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--files") {
      opt.files = []
      while (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) opt.files.push(argv[++i])
    } else if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=")
      if (v !== undefined) opt[k] = v
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--") && ["base", "titulo", "evento", "pedido", "etiquetas", "shard"].includes(k)) opt[k] = argv[++i]
      else opt[k] = true
    } else pos.push(a)
  }
  return { pos, opt }
}
function salidaGithub(obj) {
  const f = process.env.GITHUB_OUTPUT
  if (!f) return
  appendFileSync(f, Object.entries(obj).map(([k, v]) => `${k}=${typeof v === "string" ? v : JSON.stringify(v)}`).join("\n") + "\n")
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { pos, opt } = args(process.argv.slice(2))
  const ci = !!process.env.GITHUB_ACTIONS
  const cmd = pos[0]
  const sinDiff = cmd === "catalogo" || (cmd === "correr-unit" && process.env.PLAN_JSON)
  const d = sinDiff ? null : opt.files ? { ficheros: opt.files, borrados: [], lineas: 0 } : diff(opt.base || "origin/dev", { local: !ci })
  if (cmd === "etiquetas") {
    const e = etiquetas(d, opt.titulo || process.env.PR_TITULO || "")
    if (opt["github-output"]) salidaGithub({ etiquetas: e.join(",") })
    console.log(opt.json ? JSON.stringify(e) : e.join("\n"))
  } else if (cmd === "tests") {
    const plan = planTests(d, {
      evento: opt.evento || process.env.GITHUB_EVENT_NAME || "pull_request",
      pedido: opt.pedido || process.env.PEDIDO_TESTS || "",
      etiquetasPr: (opt.etiquetas || process.env.PR_ETIQUETAS || "").split(",").filter(Boolean),
    })
    if (opt["github-output"])
      salidaGithub({ unit: plan.unit, relacionados: plan.relacionados, filtros: plan.filtros, shards: plan.shards, build: String(plan.build), storybook: String(plan.storybook), e2e: plan.e2e, motivo: plan.motivo })
    console.log(opt.json ? JSON.stringify(plan, null, 2) : `unit: ${plan.unit} (${plan.motivo})\n${[...plan.relacionados.map((a) => `  related ${a}`), ...plan.filtros.map((a) => `  filtro  ${a}`)].join("\n")}\nbuild: ${plan.build}\nstorybook: ${plan.storybook}\ne2e: ${plan.e2e.join(" ") || "—"}${plan.e2eSugeridos.length && !plan.e2e.length ? `\n  sugeridos (label tests:e2e o "Tests: e2e"): ${plan.e2eSugeridos.join(" ")}` : ""}`)
  } else if (cmd === "correr-unit") {
    // Ejecuta la parte unitaria del plan (la misma en CI y en `pnpm fe test`).
    // En CI el plan llega ya calculado por el job `plan` (PLAN_JSON): no hace falta historial.
    const plan = process.env.PLAN_JSON ? JSON.parse(process.env.PLAN_JSON) : planTests(d, {
      evento: opt.evento || process.env.GITHUB_EVENT_NAME || "pull_request",
      pedido: opt.pedido || process.env.PEDIDO_TESTS || "",
    })
    process.exit(correrUnit(plan, { shard: opt.shard }))
  } else if (cmd === "catalogo") {
    const f = join(ROOT, ".github/labels.yml")
    const nuevo = catalogo()
    const actual = existsSync(f) ? readFileSync(f, "utf8").replace(/\r\n/g, "\n") : ""
    if (opt.write) {
      writeFileSync(f, nuevo)
      console.log(`escrito ${f}`)
    } else if (opt.check) {
      if (actual !== nuevo) {
        console.error("::error file=.github/labels.yml::desfasado: corre `pnpm fe labels --catalogo` y commitea")
        process.exit(1)
      }
      console.log("labels.yml al día")
    } else console.log(nuevo)
  } else {
    console.error("uso: clasificar.mjs etiquetas|tests|catalogo [opciones] (ver cabecera)")
    process.exit(2)
  }
}
