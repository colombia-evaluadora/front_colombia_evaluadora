import { Badge } from "@/components/ui/badge"
import { CaretRightIcon, ChalkboardTeacherIcon, UsersIcon, UserIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { detallePerfil, PERFIL_LABEL, type Perfil } from "@/features/navigation/lib/perfil"

const DESCRIPCION: Record<Perfil, string> = {
  FUNCIONARIO: "Lo que le corresponde según su cargo en el establecimiento.",
  ACUDIENTE: "El avance, la matrícula y las comunicaciones de los estudiantes a su cargo.",
  ESTUDIANTE: "Su avance académico, horario y comunicaciones.",
}

const ICONO: Record<Perfil, typeof UserIcon> = {
  FUNCIONARIO: ChalkboardTeacherIcon,
  ACUDIENTE: UsersIcon,
  ESTUDIANTE: UserIcon,
}

/** Tarjetas de perfil; la página de login marca «Último usado» y el modal del menú, «Perfil actual». */
export function SelectorPerfiles({
  perfiles,
  marcado,
  etiquetaMarcado,
  perfilesCuenta,
  ocupado,
  onElegir,
}: {
  perfiles: Perfil[]
  marcado: Perfil | null
  etiquetaMarcado: string
  /** Líneas de Mi cuenta («Funcionario · IE Central (…)»): dan el detalle de cada tarjeta. */
  perfilesCuenta?: readonly string[] | null
  /** Cambio en curso: no se puede elegir otro. */
  ocupado?: boolean
  onElegir: (perfil: Perfil) => void | Promise<void>
}) {
  return (
    <>
      {perfiles.map((perfil) => {
        const Icon = ICONO[perfil]
        const esMarcado = marcado === perfil
        return (
          <button
            key={perfil}
            type="button"
            disabled={ocupado}
            onClick={() => void onElegir(perfil)}
            className={cn(
              "bg-card hover:border-primary focus-visible:ring-ring/40 flex items-center gap-3 rounded-lg border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60",
              esMarcado && "border-primary bg-primary/5 border-2",
            )}
          >
            <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{PERFIL_LABEL[perfil]}</span>
              <span className="text-muted-foreground block text-sm">
                {detallePerfil(perfil, perfilesCuenta) ?? DESCRIPCION[perfil]}
              </span>
            </span>
            {esMarcado && (
              <Badge variant="soft" color="info">
                {etiquetaMarcado}
              </Badge>
            )}
            <CaretRightIcon className="text-muted-foreground size-5 shrink-0" aria-hidden />
          </button>
        )
      })}
    </>
  )
}
