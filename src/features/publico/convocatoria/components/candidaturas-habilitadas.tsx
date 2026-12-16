import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { CandidaturaPublica } from "@/features/publico/convocatoria/api/convocatoria"
import { iniciales } from "@/features/publico/convocatoria/lib/formato"

export function CandidaturasHabilitadas({ candidaturas }: { candidaturas: CandidaturaPublica[] }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-base font-semibold">Candidaturas habilitadas</h2>
      {candidaturas.length === 0 ? (
        <p className="text-muted-foreground text-sm">Aún no hay candidaturas habilitadas.</p>
      ) : (
        <ul className="flex flex-col divide-y border-b">
          {candidaturas.map((c, i) => (
            <li key={`${i}-${c.nombre}`} className="flex items-center gap-3 py-2.5">
              <Avatar size="lg" className="data-[size=lg]:size-12">
                {c.fotoUrl && <AvatarImage src={c.fotoUrl} alt="" />}
                <AvatarFallback>{iniciales(c.nombre)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-bold">{c.nombre}</p>
                {c.propuesta && <p className="text-muted-foreground text-sm">Propuesta: {c.propuesta}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
