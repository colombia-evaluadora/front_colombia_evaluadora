import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { MagnifyingGlassIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { fechaCorta, horaMensaje } from "@/features/comunicaciones/chat/lib/chat-format"
import { textoPlano } from "@/features/comunicaciones/chat/lib/menciones"
import {
  useBusquedaEspacio,
  type FiltrosBusqueda,
  type Hallazgo,
} from "@/features/comunicaciones/espacios/api/query/use-foro-equipos-query"

const VACIO: FiltrosBusqueda = { texto: "", autor: "", desde: "", hasta: "" }

/**
 * Búsqueda del espacio (M.3.CHA.3): un campo arriba a la derecha y, al buscar, un panel de resultados
 * debajo, con autor, fecha y dónde está. Autor y fechas se afinan dentro del panel. El backend solo
 * devuelve lo que la persona puede consultar (Sección 5.2). Pulsar un resultado lo abre en su pestaña.
 */
export function BuscarEspacio({ espacioId, onIr }: { espacioId: number; onIr: (h: Hallazgo) => void }) {
  const [form, setForm] = useState(VACIO)
  const [filtros, setFiltros] = useState<FiltrosBusqueda | null>(null)
  const { data: hallazgos = [], isFetching, isError } = useBusquedaEspacio(espacioId, filtros)
  const hayFiltro = Object.values(form).some(Boolean)
  const set = (k: keyof FiltrosBusqueda, v: string) => setForm({ ...form, [k]: v })
  const cerrar = () => {
    setForm(VACIO)
    setFiltros(null)
  }

  const buscar = (e: FormEvent) => {
    e.preventDefault()
    setFiltros(hayFiltro ? { ...form } : null)
  }

  return (
    <section aria-label="Buscar en el espacio" className="relative w-full sm:w-80">
      <form onSubmit={buscar}>
        <div className="relative">
          <MagnifyingGlassIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            variant="outlined"
            className="pl-8"
            aria-label="Buscar texto o archivo"
            placeholder="Buscar en el espacio"
            value={form.texto}
            onChange={(e) => set("texto", e.target.value)}
          />
        </div>
        {filtros && (
          <div className="absolute top-full right-0 z-20 mt-1 w-[min(32rem,calc(100vw-2rem))] space-y-2 rounded-md border bg-popover p-3 text-sm shadow-md">
            <div className="flex flex-wrap items-end gap-2">
              <Input
                variant="outlined"
                className="min-w-32 flex-1"
                aria-label="Autor"
                placeholder="Autor"
                value={form.autor}
                onChange={(e) => set("autor", e.target.value)}
              />
              <Input variant="outlined" placeholder="Agregar" className="w-36" type="date" aria-label="Desde" value={form.desde} onChange={(e) => set("desde", e.target.value)} />
              <Input variant="outlined" placeholder="Agregar" className="w-36" type="date" aria-label="Hasta" value={form.hasta} onChange={(e) => set("hasta", e.target.value)} />
              <Button type="submit" size="sm" variant="outline" color="neutral" disabled={!hayFiltro}>
                Filtrar
              </Button>
              <Button type="button" size="icon-sm" variant="ghost" color="neutral" aria-label="Cerrar la búsqueda" onClick={cerrar}>
                <XIcon />
              </Button>
            </div>
            {isFetching ? (
              <p className="text-muted-foreground">Buscando…</p>
            ) : isError ? (
              <p className="text-red">No se pudo buscar.</p>
            ) : hallazgos.length === 0 ? (
              <p className="text-muted-foreground">Sin resultados.</p>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">
                  {hallazgos.length} {hallazgos.length === 1 ? "resultado" : "resultados"}
                </p>
                <ul className="max-h-80 divide-y overflow-y-auto">
                  {hallazgos.map((h) => (
                    <li key={h.participacion.id}>
                      <button
                        type="button"
                        className="w-full rounded px-1 py-2 text-left hover:bg-muted"
                        onClick={() => {
                          onIr(h)
                          cerrar()
                        }}
                      >
                        <span className="block text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">{h.participacion.autor}</span> ·{" "}
                          {fechaCorta(h.participacion.fecha)} {horaMensaje(h.participacion.fecha)} ·{" "}
                          {h.donde === "FORO" ? "Foro" : "Chat"}
                          {h.equipoId ? " de equipo" : ""}
                        </span>
                        <span className="line-clamp-2">
                          {textoPlano(h.participacion.texto ?? "", h.participacion.menciones) ||
                            h.participacion.adjuntos.map((a) => a.nombre).join(", ") ||
                            "Adjunto"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </form>
    </section>
  )
}
