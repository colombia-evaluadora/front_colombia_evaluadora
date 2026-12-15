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
        <ul className="flex flex-col gap-3">
          {candidaturas.map((c, i) => (
            <li key={`${i}-${c.nombre}`} className="flex items-start gap-3">
              <Avatar size="lg">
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
