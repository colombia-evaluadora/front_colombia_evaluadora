import { CharacterCounter } from "@/components/ui/character-counter"
import { CheckIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { PreguntaIntento, RespuestaIntento } from "@/features/comunicaciones/cuestionario/api/types"
import { RespuestaArchivos } from "@/features/comunicaciones/cuestionario/components/respuesta-archivos"
import { esDeArchivo, esDeOpciones, esMultiple } from "@/features/comunicaciones/cuestionario/lib/intento"

const MAX_TEXTO = 5000
const ESPERA_GUARDADO_MS = 800

const puntos = (n: number) => `${n.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} puntos`

/** Una pregunta del intento: opciones, texto o archivos; guarda sola al cambiar (W.19.CUE.2). */
export function PreguntaIntentoCampo({
  p,
  pkIntento,
  numero,
  total,
  soloLectura,
  onGuardar,
}: {
  p: PreguntaIntento
  pkIntento: number
  numero: number
  total: number
  soloLectura: boolean
  onGuardar: (r: RespuestaIntento, espera?: number) => void
}) {
  const texto = p.respuestaTexto ?? ""
  const elegidas = p.respuestaOpciones ?? []
  const multiple = esMultiple(p.tipo)

  const escribir = (valor: string) =>
    onGuardar({ pkPregunta: p.pkPregunta, opciones: [], texto: valor || null }, ESPERA_GUARDADO_MS)

  const elegir = (pkOpcion: number, marcada: boolean) => {
    const opciones = multiple ? (marcada ? [...elegidas, pkOpcion] : elegidas.filter((x) => x !== pkOpcion)) : [pkOpcion]
    onGuardar({ pkPregunta: p.pkPregunta, opciones, texto: null })
  }

  return (
    <section className="space-y-3" aria-label={`Pregunta ${numero} de ${total}`}>
      <p className="text-sm text-muted-foreground">
        Pregunta {numero} de {total} · {p.tipo} · {puntos(p.puntajeMax)}
      </p>
      <h2 className="text-lg font-semibold">{p.enunciado}</h2>
      {esDeOpciones(p.tipo) ? (
        <fieldset className="space-y-2" disabled={soloLectura}>
          <legend className="sr-only">{p.enunciado}</legend>
          {p.opciones.map((o) => (
            <label key={o.pkOpcion} className="flex items-center gap-2 text-sm">
              <input
                type={multiple ? "checkbox" : "radio"}
                name={`pregunta-${p.pkPregunta}`}
                className="size-4 accent-primary"
                checked={elegidas.includes(o.pkOpcion)}
                disabled={soloLectura}
                onChange={(ev) => elegir(o.pkOpcion, ev.target.checked)}
              />
              <span className={cn(o.esCorrecta && "font-semibold")}>{o.texto}</span>
              {o.esCorrecta && (
                <span className="flex items-center gap-1 text-xs text-green">
                  <CheckIcon aria-hidden className="size-4" />
                  Correcta
                </span>
              )}
            </label>
          ))}
        </fieldset>
      ) : esDeArchivo(p.tipo) ? (
        <RespuestaArchivos
          pkIntento={pkIntento}
          pkPregunta={p.pkPregunta}
          archivos={p.archivos ?? []}
          soloLectura={soloLectura}
          onCambiar={(archivos) => onGuardar({ pkPregunta: p.pkPregunta, opciones: [], texto: null, archivos })}
        />
      ) : (
        <div className="space-y-1">
          <Textarea
            aria-label="Su respuesta"
            className={cn(TEXTAREA_OUTLINED, "min-h-40")}
            value={texto}
            maxLength={MAX_TEXTO}
            disabled={soloLectura}
            onChange={(e) => escribir(e.target.value)}
          />
          <CharacterCounter value={texto} max={MAX_TEXTO} />
        </div>
      )}
    </section>
  )
}
