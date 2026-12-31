import { IdentificationCardIcon } from "@/components/ui/icons"
import type { PersonaRegistrada } from "@/features/coverage/shared/lib/persona-registrada"

const unir = (...partes: (string | null | undefined)[]) => partes.filter(Boolean).join(" · ")

/** Aspirante que ya existe (C.3.INS.4): datos para confirmar que es él, con su última matrícula y su acudiente. */
export function VerificacionAspirante({
  identidad,
  registrado,
}: {
  /** Documento, nombre completo y fecha de nacimiento, ya en texto. */
  identidad: string[]
  registrado: PersonaRegistrada | null
}) {
  const matricula = registrado?.ultimaMatricula
  const acudiente = registrado?.acudiente
  return (
    <section
      aria-label="Aspirante ya registrado"
      className="flex items-start gap-3 rounded-md border border-blue-stroke bg-blue-22 px-4 py-3 text-sm"
    >
      <IdentificationCardIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="flex flex-col gap-1">
        <p className="font-medium">El aspirante ya existe en la plataforma. Confirme que es él:</p>
        <p>{unir(...identidad)}</p>
        {matricula && (
          <p>
            Última matrícula: {unir(matricula.establecimiento, matricula.grado, matricula.anio)} ({matricula.estado})
          </p>
        )}
        {acudiente && (
          <p>Acudiente: {unir(acudiente.parentesco, acudiente.nombre, acudiente.correo, acudiente.telefono)}</p>
        )}
        <p>
          {acudiente ? "Se cargaron sus datos y los de su acudiente." : "Se cargaron sus datos."} Los de identidad quedan
          protegidos; domicilio, contacto y demás datos se pueden actualizar.
        </p>
      </div>
    </section>
  )
}
