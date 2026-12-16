import { PublicBand } from "@/components/public/public-page"
import { MagnifyingGlassIcon, ShieldCheckIcon } from "@/components/ui/icons"

import { FormularioCodigo } from "@/features/verificacion/components/formulario-codigo"

/** U.4.RES.4: sin datos, con el código que escribió para corregirlo. */
export function NoEncontrado({ codigo, onVerificar }: { codigo: string; onVerificar: (codigo: string) => void }) {
  return (
    <PublicBand
      icon={ShieldCheckIcon}
      title="Verificar un documento"
      subtitle="Resultado de la verificación."
      breadcrumb={["Verificar un documento"]}
      width="md"
      backToHome
    >
      <div className="flex flex-col gap-6">
        <div role="alert" className="flex flex-col items-center gap-2 text-center">
          <span className="bg-red-22 text-red flex size-16 items-center justify-center rounded-full">
            <MagnifyingGlassIcon className="size-8" aria-hidden />
          </span>
          <h2 className="text-xl font-bold">Documento no encontrado</h2>
          <p className="text-muted-foreground text-sm">
            No hay ningún documento con el código <span className="break-all">{codigo}</span>. Revise que lo haya
            escrito bien.
          </p>
        </div>
        <FormularioCodigo key={codigo} inicial={codigo} onVerificar={onVerificar} />
      </div>
    </PublicBand>
  )
}
