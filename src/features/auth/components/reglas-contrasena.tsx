import { CheckIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { passwordRules } from "@/features/auth/api/schema"

/** Reglas que solo el servidor puede comprobar (Administración del Sistema §13.1): se listan sin marcar. */
const REGLAS_SERVIDOR = ["Sin su documento ni su nombre", "Distinta de las 3 últimas"]

/**
 * Requisitos de la contraseña a la vista (U.6.ESC.1a, S.8.PAS.1): cada regla se marca en verde al cumplirse mientras
 * se escribe; las que comprueba el servidor quedan sin marcar. Fuente única de las reglas: `passwordRules`.
 */
export function ReglasContrasena({ valor, id, className }: { valor: string; id?: string; className?: string }) {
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
      {REGLAS_SERVIDOR.map((r) => (
        <li key={r} className="flex items-center gap-1.5 text-muted-foreground">
          <span aria-hidden className="mx-1 size-1.5 rounded-full bg-current" />
          {r}
        </li>
      ))}
    </ul>
  )
}
