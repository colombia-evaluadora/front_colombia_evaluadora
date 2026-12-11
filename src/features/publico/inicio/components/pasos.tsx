import { useEffect, useRef, useState } from "react"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  EnvelopeIcon,
  FileTextIcon,
  ListNumbersIcon,
  PersonAddIcon,
  UserIcon,
} from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { cn } from "@/lib/utils"
import type { Icono } from "@/features/publico/inicio/contenido"

const PASOS: { icono: Icono; titulo: string; texto: string; detalle: string }[] = [
  {
    icono: UserIcon,
    titulo: "Datos",
    texto: "Del aspirante y de su acudiente.",
    detalle: "Documento, fecha de nacimiento y un correo de contacto.",
  },
  {
    icono: ListNumbersIcon,
    titulo: "Opciones de cupo",
    texto: "Grado y hasta 3 opciones.",
    detalle: "En orden de preferencia, de uno o de varios establecimientos.",
  },
  {
    icono: EnvelopeIcon,
    titulo: "Código al correo",
    texto: "Válido por 15 minutos.",
    detalle: "Confirma que el correo es suyo; nadie más puede inscribir por usted.",
  },
  {
    icono: FileTextIcon,
    titulo: "Comprobante",
    texto: "Con el número de inscripción.",
    detalle: "Guárdelo: con él consulta el estado de cada opción.",
  },
]

// Recorrido en zigzag por el centro (coordenadas 0-100 en x y 0-PASOS*100 en y).
const ALTO = PASOS.length * 100
const NODOS = PASOS.map((_, i) => ({ x: i % 2 === 0 ? 38 : 62, y: i * 100 + 50 }))
const CAMINO =
  NODOS.reduce((d, n, i) => {
    if (i === 0) return `M50 0 C50 25 ${n.x} 25 ${n.x} ${n.y}`
    const p = NODOS[i - 1]
    return `${d} C${p.x} ${p.y + 50} ${n.x} ${n.y - 50} ${n.x} ${n.y}`
  }, "") + ` C${NODOS.at(-1)!.x} ${ALTO - 25} 50 ${ALTO - 25} 50 ${ALTO}`

export function Pasos() {
  const ref = useRef<HTMLOListElement>(null)
  const [avance, setAvance] = useState(0)

  useEffect(() => {
    const lista = ref.current
    if (!lista) return
    let frame = 0
    const medir = () => {
      frame = 0
      const { top, height } = lista.getBoundingClientRect()
      setAvance(Math.min(Math.max((window.innerHeight * 0.6 - top) / height, 0), 1))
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

  return (
    <section id="como-inscribir" className="bg-muted/60 dark:bg-muted/30 scroll-mt-16">
      <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:px-8">
        <div className="max-w-3xl">
          <h2 className="text-foreground text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Inscribirse toma cuatro pasos.
          </h2>
          <p className="text-muted-foreground mt-4 text-xl leading-relaxed">
            Unos minutos, sin papeles y sin ir al establecimiento.
          </p>
        </div>

        <ol ref={ref} className="relative mt-14">
          <svg
            className="pointer-events-none absolute inset-0 hidden size-full lg:block"
            viewBox={`0 0 100 ${ALTO}`}
            preserveAspectRatio="none"
            aria-hidden
          >
            <path
              d={CAMINO}
              fill="none"
              className="stroke-border"
              strokeWidth={3}
              strokeDasharray="2 8"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={CAMINO}
              fill="none"
              className="stroke-primary"
              strokeWidth={4}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - avance}
            />
          </svg>
          <span className="bg-border absolute top-0 bottom-0 left-6 w-0.5 lg:hidden" aria-hidden>
            <span className="bg-primary block w-full" style={{ height: `${avance * 100}%` }} />
          </span>

          {PASOS.map((p, i) => {
            const alcanzado = avance >= (i + 0.5) / PASOS.length - 0.05
            const derecha = i % 2 === 1
            return (
              <li key={p.titulo} className="relative flex min-h-56 items-center lg:min-h-64">
                <span
                  className={cn(
                    "absolute left-6 lg:left-[var(--x)] grid size-12 -translate-x-1/2 place-items-center rounded-full border-4 text-lg font-semibold tabular-nums transition-all duration-500 lg:size-14",
                    alcanzado
                      ? "bg-primary text-primary-foreground border-background scale-110 shadow-lg"
                      : "bg-background text-muted-foreground border-border",
                  )}
                  style={{ "--x": `${NODOS[i].x}%` } as React.CSSProperties}
                >
                  {i + 1}
                </span>
                <div
                  className={cn(
                    "bg-background ml-16 w-full rounded-3xl border p-6 transition-all duration-500 lg:ml-0 lg:w-[32%]",
                    derecha ? "lg:ml-auto" : "",
                    alcanzado ? "translate-y-0 shadow-xl" : "translate-y-3 shadow-none",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "grid size-10 place-items-center rounded-xl transition-colors",
                        alcanzado ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                      )}
                    >
                      <p.icono className="size-5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-foreground text-lg font-semibold">{p.titulo}</p>
                      <p className="text-muted-foreground text-sm">{p.texto}</p>
                    </div>
                  </div>
                  <p className="text-foreground mt-4 leading-relaxed">{p.detalle}</p>
                </div>
              </li>
            )
          })}
        </ol>

        <div className="mt-10 flex justify-center">
          <Button
            color="primary"
            size="lg"
            className="rounded-full px-6"
            nativeButton={false}
            render={<Link to={paths.publico.inscribir.getHref()} />}
          >
            <PersonAddIcon data-icon="inline-start" />
            Inscribir un aspirante
          </Button>
        </div>
      </div>
    </section>
  )
}
