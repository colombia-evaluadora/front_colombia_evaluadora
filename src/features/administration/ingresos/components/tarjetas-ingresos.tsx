import { CalendarIcon, CheckCircleIcon, ProhibitIcon, UsersIcon, type Icon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import type { FiltroEstado, ResumenIngresos } from "@/features/administration/ingresos/api/types/ingreso"

interface Tarjeta {
  estado: FiltroEstado | ""
  label: string
  cuenta: Exclude<keyof ResumenIngresos, "roles">
  icon: Icon
  iconClassName: string
}

const TARJETAS: Tarjeta[] = [
  { estado: "", label: "Usuarios", cuenta: "total", icon: UsersIcon, iconClassName: "bg-blue/10 text-blue" },
  { estado: "INGRESARON", label: "Han ingresado", cuenta: "ingresaron", icon: CheckCircleIcon, iconClassName: "bg-green/10 text-green" },
  { estado: "NUNCA", label: "Nunca han ingresado", cuenta: "nunca", icon: ProhibitIcon, iconClassName: "bg-red/10 text-red" },
  { estado: "AUSENTE", label: "Más de 30 días sin ingresar", cuenta: "ausentes", icon: CalendarIcon, iconClassName: "bg-yellow/10 text-yellow" },
]

const numero = new Intl.NumberFormat("es-CO")

/** Cada tarjeta cuenta a un grupo de usuarios y, al pulsarla, deja la tabla solo con ellos. */
export function TarjetasIngresos({
  resumen,
  estado,
  onElegir,
}: {
  resumen: ResumenIngresos | undefined
  estado: FiltroEstado | ""
  onElegir: (estado: FiltroEstado | "") => void
}) {
  return (
    <div role="group" aria-label="Filtrar por ingreso" className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {TARJETAS.map((t) => (
        <button
          key={t.label}
          type="button"
          aria-pressed={estado === t.estado}
          onClick={() => onElegir(t.estado)}
          className={cn(
            "flex cursor-pointer items-center gap-3 rounded-lg bg-card p-5 text-left ring-1 ring-foreground/5 transition-shadow outline-none ring-inset hover:ring-primary/50 focus-visible:ring-2 focus-visible:ring-ring",
            estado === t.estado && "ring-2 ring-primary",
          )}
        >
          <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", t.iconClassName)}>
            <t.icon weight="fill" className="size-5" />
          </span>
          <span className="flex flex-col">
            <span className="text-2xl font-bold text-foreground">{resumen ? numero.format(resumen[t.cuenta]) : "—"}</span>
            <span className="text-sm text-muted-foreground">{t.label}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
