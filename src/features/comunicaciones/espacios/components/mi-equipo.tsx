import { useExternosQuery, type TipoExterno } from "@/features/comunicaciones/espacios/api/query/use-externos-espacio"
import type { Equipo } from "@/features/comunicaciones/espacios/api/query/use-foro-equipos-query"
import type { EspacioDetalle } from "@/features/comunicaciones/espacios/api/types"
import { ChatEspacio } from "@/features/comunicaciones/espacios/components/chat-espacio"

const TIPO: Record<TipoExterno, string> = { DOCUMENTOS: "documento", SESIONES: "sesión", PIZARRA: "pizarra" }

/** W.19.ESP.5: el estudiante ve solo su equipo: integrantes, conversación y recursos del equipo. */
export function MiEquipo({ detalle, equipo }: { detalle: EspacioDetalle; equipo: Equipo }) {
  const { espacio, puedeEscribir, herramientas } = detalle
  const recursos = (useExternosQuery(espacio.id).data ?? []).filter((r) => r.equipoId === equipo.id)

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold">
        {[equipo.nombre, espacio.grupo, espacio.asignatura].filter(Boolean).join(" · ")}
      </h2>
      <section>
        <h3 className="mb-2 text-sm font-medium">Integrantes ({equipo.miembros.length})</h3>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {equipo.miembros.map((m) => (
            <li key={m.usuarioId}>{m.nombre}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 text-sm font-medium">Conversación del equipo</h3>
        <ChatEspacio detalle={detalle} equipo={equipo.id} puedeEscribir={puedeEscribir && herramientas.includes("CHAT")} />
      </section>
      <section>
        <h3 className="mb-2 text-sm font-medium">Recursos del equipo</h3>
        {recursos.length === 0 ? (
          <p className="text-sm text-muted-foreground">El equipo todavía no tiene recursos.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {recursos.map((r) => (
              <li key={r.id}>
                <a href={r.enlace} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
                  {r.titulo}
                </a>{" "}
                ({TIPO[r.tipo]}){r.proposito && <span className="text-muted-foreground"> · Propósito: {r.proposito}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
