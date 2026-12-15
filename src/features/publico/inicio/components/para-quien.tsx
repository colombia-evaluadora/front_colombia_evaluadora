import { useEffect, useRef, useState } from "react"

import {
  BellIcon,
  CalendarDotsIcon,
  ChartBarIcon,
  CheckCircleFillIcon,
  ClipboardCheckIcon,
  FilePdfIcon,
  NotebookIcon,
  UsersIcon,
} from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { MaquetaApp } from "@/features/publico/inicio/components/maqueta-app"

const ROLES = [
  {
    id: "directivos",
    rol: "Directivos",
    titulo: "Cada sede, a la vista",
    frase: "Matrícula, cobertura e indicadores para decidir a tiempo.",
    puntos: ["Matrícula y cupos", "Periodos y planes de estudio", "Informes y consolidados"],
    tarjeta: "bg-primary text-primary-foreground",
    chip: "bg-white/20 text-white",
  },
  {
    id: "docentes",
    rol: "Docentes",
    titulo: "Menos papeleo, más clase",
    frase: "Planeador, planilla de notas y asistencia, incluso sin conexión.",
    puntos: ["Unidades y actividades", "Calificación por criterios", "Asistencia en dos toques"],
    tarjeta: "bg-green text-white",
    chip: "bg-white/20 text-white",
  },
  {
    id: "familias",
    rol: "Familias",
    titulo: "El estudiante, en su celular",
    frase: "Notas, boletines y mensajes del establecimiento, siempre al día.",
    puntos: ["Boletines en PDF", "Avisos y comunicados", "Documentos con QR"],
    tarjeta: "bg-purple text-white",
    chip: "bg-white/20 text-white",
  },
] as const

/** Sección fija mientras se hace scroll: cada tramo de pantalla muestra un rol. */
export function ParaQuien() {
  const ref = useRef<HTMLElement>(null)
  const [activo, setActivo] = useState(0)

  useEffect(() => {
    const seccion = ref.current
    if (!seccion) return
    let frame = 0
    const medir = () => {
      frame = 0
      const { top, height } = seccion.getBoundingClientRect()
      const recorrido = height - window.innerHeight
      const avance = recorrido > 0 ? Math.min(Math.max(-top / recorrido, 0), 0.999) : 0
      setActivo(Math.floor(avance * ROLES.length))
    }
    const alMover = () => {
      if (!frame) frame = requestAnimationFrame(medir)
    }
    medir()
    window.addEventListener("scroll", alMover, { passive: true })
    window.addEventListener("resize", alMover)
    return () => {
      window.removeEventListener("scroll", alMover)
      window.removeEventListener("resize", alMover)
      cancelAnimationFrame(frame)
    }
  }, [])

  const irA = (i: number) => {
    const seccion = ref.current
    if (!seccion) return
    const recorrido = seccion.offsetHeight - window.innerHeight
    window.scrollTo({
      top: seccion.offsetTop + (recorrido * (i + 0.5)) / ROLES.length,
      behavior: "smooth",
    })
  }

  const rol = ROLES[activo]

  return (
    <section
      id="para-quien"
      ref={ref}
      className="relative bg-muted/60 dark:bg-muted/30"
      style={{ height: `${ROLES.length * 100}dvh` }}
    >
      <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-6 py-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-3xl">
              <h2 className="text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
                Cada quien ve lo suyo.
              </h2>
              <p className="text-muted-foreground mt-4 text-xl leading-relaxed">
                Una misma plataforma con una vista para cada persona del establecimiento.
              </p>
            </div>
            <div role="tablist" aria-label="Para quién" className="flex gap-2">
              {ROLES.map((r, i) => (
                <button
                  key={r.id}
                  role="tab"
                  type="button"
                  aria-selected={activo === i}
                  onClick={() => irA(i)}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring border",
                    activo === i
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background text-foreground hover:bg-muted",
                  )}
                >
                  {r.rol}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid items-center gap-5 lg:grid-cols-[0.8fr_2fr_0.8fr]">
            <div
              key={`t-${rol.id}`}
              className={cn(
                "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-6 flex gap-4 lg:min-h-56 flex-col justify-between rounded-3xl p-7 motion-safe:duration-500",
                rol.tarjeta,
              )}
            >
              <p className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
                {rol.titulo}
              </p>
              <span
                className={cn(
                  "mt-6 self-start rounded-full px-4 py-1.5 text-sm font-medium",
                  rol.chip,
                )}
              >
                {rol.rol}
              </span>
            </div>

            <div className="bg-background rounded-3xl border p-2 shadow-xl">
              <div
                key={`m-${rol.id}`}
                className="motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-500"
              >
                {rol.id === "directivos" && <PantallaDirectivos />}
                {rol.id === "docentes" && <MaquetaApp />}
                {rol.id === "familias" && <PantallaFamilias />}
              </div>
            </div>

            <div
              key={`f-${rol.id}`}
              className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-6 hidden min-h-56 flex-col justify-between bg-background text-foreground rounded-3xl border p-7 lg:flex motion-safe:duration-500"
            >
              <p className="text-xl leading-snug font-semibold tracking-tight">{rol.frase}</p>
              <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
                {rol.puntos.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <CheckCircleFillIcon className="size-4 text-green" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mx-auto mt-10 flex max-w-xs gap-2" aria-hidden>
            {ROLES.map((r, i) => (
              <span
                key={r.id}
                className={cn(
                  "h-1 flex-1 rounded-full transition-colors duration-500",
                  i <= activo ? "bg-foreground" : "bg-foreground/15",
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const SEDES = [
  { nombre: "Sede principal", matricula: 92 },
  { nombre: "Sede San José", matricula: 78 },
  { nombre: "Sede El Bosque", matricula: 64 },
  { nombre: "Sede Rural", matricula: 41 },
]

function PantallaDirectivos() {
  return (
    <div aria-hidden className="bg-background rounded-2xl p-5 select-none">
      <div className="flex items-center justify-between">
        <p className="text-foreground font-semibold">Inicio · Indicadores</p>
        <span className="bg-muted text-muted-foreground rounded-full px-3 py-0.5 text-xs">
          Año lectivo 2026
        </span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <Cifra icono={UsersIcon} valor="2.418" texto="Matriculados" />
        <Cifra icono={CalendarDotsIcon} valor="95 %" texto="Asistencia" />
        <Cifra icono={ClipboardCheckIcon} valor="87 %" texto="Notas al día" />
      </div>
      <p className="text-muted-foreground mt-5 text-xs font-medium">Ocupación de cupos por sede</p>
      <ul className="mt-2 space-y-2.5">
        {SEDES.map((s) => (
          <li
            key={s.nombre}
            className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-xs"
          >
            <span className="text-foreground truncate">{s.nombre}</span>
            <span className="bg-muted h-2 overflow-hidden rounded-full">
              <span
                className="bg-primary block h-full rounded-full"
                style={{ width: `${s.matricula}%` }}
              />
            </span>
            <span className="text-foreground text-right tabular-nums">{s.matricula} %</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PantallaFamilias() {
  return (
    <div
      aria-hidden
      className="bg-background grid gap-4 rounded-2xl p-5 select-none sm:grid-cols-2"
    >
      <div>
        <p className="text-foreground font-semibold">Hola, familia Pérez</p>
        <p className="text-muted-foreground text-xs">Mariana · 5.° B</p>
        <ul className="mt-4 space-y-2">
          {[
            { a: "Matemáticas", n: "4,5" },
            { a: "Lenguaje", n: "4,8" },
            { a: "Ciencias naturales", n: "4,2" },
            { a: "Inglés", n: "3,9" },
          ].map((m) => (
            <li
              key={m.a}
              className="bg-muted/60 flex items-center justify-between rounded-xl px-3 py-2 text-xs"
            >
              <span className="text-foreground">{m.a}</span>
              <span className="text-foreground font-semibold tabular-nums">{m.n}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        <Aviso icono={FilePdfIcon} titulo="Boletín del periodo 2" texto="Listo para descargar" />
        <Aviso icono={BellIcon} titulo="Reunión de padres" texto="Viernes 7:00 a. m." />
        <Aviso icono={NotebookIcon} titulo="Tarea de ciencias" texto="Entrega el lunes" />
        <Aviso icono={ChartBarIcon} titulo="Asistencia" texto="98 % en el periodo" />
      </div>
    </div>
  )
}

function Cifra({
  icono: Icono,
  valor,
  texto,
}: {
  icono: typeof UsersIcon
  valor: string
  texto: string
}) {
  return (
    <div className="bg-muted/60 rounded-xl p-3">
      <Icono className="text-primary size-4" />
      <p className="text-foreground mt-2 text-lg font-semibold tabular-nums">{valor}</p>
      <p className="text-muted-foreground text-[11px]">{texto}</p>
    </div>
  )
}

function Aviso({
  icono: Icono,
  titulo,
  texto,
}: {
  icono: typeof UsersIcon
  titulo: string
  texto: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border p-3">
      <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-lg">
        <Icono className="size-4" />
      </span>
      <span>
        <span className="text-foreground block text-xs font-semibold">{titulo}</span>
        <span className="text-muted-foreground block text-[11px]">{texto}</span>
      </span>
    </div>
  )
}
