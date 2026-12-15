import { CheckIcon, XIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { passwordRules } from "@/features/auth/api/schema"
import { contieneDatosPersonales } from "@/features/auth/lib/datos-personales"

const REGLA_DATOS_PERSONALES = "Sin su documento ni su nombre"
const REGLA_ULTIMAS = "Distinta de las 3 últimas"

interface Props {
  valor: string
  id?: string
  className?: string
  /** Con sesión (Mi cuenta): activa la comprobación en vivo de «Sin su documento ni su nombre». */
  documento?: string
  nombres?: string[]
}

/**
 * Requisitos de la contraseña a la vista (U.6.ESC.1a, S.8.PAS.1): cada regla se marca en verde al cumplirse mientras
 * se escribe; las que solo comprueba el servidor quedan sin marcar. Fuente única de las reglas: `passwordRules`.
 */
export function ReglasContrasena({ valor, id, className, documento, nombres }: Props) {
  const conDatos = Boolean(documento || nombres?.length)
  const incumpleDatos = conDatos && valor.length > 0 && contieneDatosPersonales(valor, documento, nombres)
  const cumpleDatos = conDatos && valor.length > 0 && !incumpleDatos
  return (
    <ul id={id} className={cn("grid gap-1 text-xs", className)} aria-label="Requisitos de la contraseña">
      {passwordRules.map((r) => {
        const ok = valor.length > 0 && r.test(valor)
        return (
          <li key={r.label} className={cn("flex items-center gap-1.5", ok ? "text-green" : "text-muted-foreground")}>
            {ok ? <CheckIcon className="size-3.5" aria-hidden /> : <span aria-hidden className="mx-1 size-1.5 rounded-full bg-current" />}
            {r.label}
            <span className="sr-only">{ok ? " (cumplido)" : " (pendiente)"}</span>
          </li>
        )
      })}
      <li className={cn("flex items-center gap-1.5", cumpleDatos ? "text-green" : incumpleDatos ? "text-red" : "text-muted-foreground")}>
        {cumpleDatos ? (
          <CheckIcon className="size-3.5" aria-hidden />
        ) : incumpleDatos ? (
          <XIcon className="size-3.5" aria-hidden />
        ) : (
          <span aria-hidden className="mx-1 size-1.5 rounded-full bg-current" />
        )}
        {REGLA_DATOS_PERSONALES}
        {conDatos ? <span className="sr-only">{cumpleDatos ? " (cumplido)" : incumpleDatos ? " (no cumplido)" : " (pendiente)"}</span> : null}
      </li>
      <li className="flex items-center gap-1.5 text-muted-foreground">
        <span aria-hidden className="mx-1 size-1.5 rounded-full bg-current" />
        {REGLA_ULTIMAS}
      </li>
    </ul>
  )
}
