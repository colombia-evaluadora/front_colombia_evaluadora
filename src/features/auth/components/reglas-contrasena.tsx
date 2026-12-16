import { CheckIcon, XIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import type { RequisitosServidor } from "@/features/auth/api/requisitos-contrasena"
import { passwordRules } from "@/features/auth/api/schema"
import { contieneDatosPersonales } from "@/features/auth/lib/datos-personales"

interface Props {
  valor: string
  id?: string
  className?: string
  /** Con sesión (Mi cuenta): activa la comprobación en vivo de «Sin su documento ni su nombre». */
  documento?: string
  nombres?: string[]
  /** Sin sesión: lo que respondió el SSO para este mismo valor. */
  servidor?: RequisitosServidor
}

/**
 * Requisitos de la contraseña a la vista (U.6.ESC.1a, S.8.PAS.1): cada uno pasa de × a ✓ mientras se escribe; sin
 * marca mientras no se ha comprobado. Fuente única de las reglas del front: `passwordRules`.
 */
export function ReglasContrasena({ valor, id, className, documento, nombres, servidor }: Props) {
  const escrito = valor.length > 0
  const conDatos = Boolean(documento || nombres?.length)
  const sinDatos = conDatos ? !contieneDatosPersonales(valor, documento, nombres) : (servidor?.sinDatosPersonales ?? null)
  return (
    <ul id={id} className={cn("grid gap-1 text-xs", className)} aria-label="Requisitos de la contraseña">
      {passwordRules.map((r) => (
        <Requisito key={r.label} texto={r.label} cumple={escrito ? r.test(valor) : null} />
      ))}
      <Requisito texto="Sin su documento ni su nombre" cumple={escrito ? sinDatos : null} />
      <Requisito texto="Distinta de las 3 últimas" cumple={escrito ? (servidor?.distintaDeUltimas ?? null) : null} />
    </ul>
  )
}

function Requisito({ texto, cumple }: { texto: string; cumple: boolean | null }) {
  return (
    <li
      className={cn(
        "flex items-center gap-1.5",
        cumple === null ? "text-muted-foreground" : cumple ? "text-green" : "text-red",
      )}
    >
      {cumple === null ? (
        <span aria-hidden className="mx-1 size-1.5 rounded-full bg-current" />
      ) : cumple ? (
        <CheckIcon className="size-3.5" aria-hidden />
      ) : (
        <XIcon className="size-3.5" aria-hidden />
      )}
      {texto}
      <span className="sr-only">{cumple === null ? " (sin comprobar)" : cumple ? " (cumplido)" : " (no se cumple)"}</span>
    </li>
  )
}
