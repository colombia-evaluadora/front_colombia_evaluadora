import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { OnlineOnlyTooltip } from "@/components/offline/online-only-tooltip"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { InfoIcon, PaperPlaneTiltIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { useResponderEncuesta } from "@/features/portal/encuestas/api/mutations/use-responder-encuesta"
import { LISTA_RESPUESTA_ENCUESTA } from "@/features/portal/encuestas/api/query/use-encuesta-query"
import type { EncuestaPortal } from "@/features/portal/encuestas/api/types"
import { PantallaEncuesta } from "@/features/portal/encuestas/components/pantalla-encuesta"

export const COMENTARIOS_MAX = 500

/** Responder (Evaluación del Desempeño, 2.1): una respuesta por afirmación y comentarios opcionales; se envía una sola vez. */
export function FormEncuesta({ encuesta, matriculaId }: { encuesta: EncuestaPortal; matriculaId: number }) {
  const { notify } = useNotify()
  const opciones = useCatalogo(LISTA_RESPUESTA_ENCUESTA)
  const responder = useResponderEncuesta()
  const sinConexion = useOnlineOnly()
  const [respuestas, setRespuestas] = useState<Record<number, number>>({})
  const [comentarios, setComentarios] = useState("")
  const [intentoEnviar, setIntentoEnviar] = useState(false)

  const hayCambios = Object.keys(respuestas).length > 0 || comentarios.trim() !== ""
  const faltan = encuesta.afirmaciones.filter((a) => respuestas[a.id] == null)

  const descartar = () => {
    setRespuestas({})
    setComentarios("")
    setIntentoEnviar(false)
  }

  const enviar = () => {
    setIntentoEnviar(true)
    if (faltan.length > 0) {
      notify(`Falta responder ${faltan.length === 1 ? "1 afirmación" : `${faltan.length} afirmaciones`}.`, { variant: "error" })
      return
    }
    responder.mutate(
      { encuestaId: encuesta.id, matriculaId, respuestas, comentarios },
      {
        onSuccess: () => notify("Respuestas enviadas. Gracias por responder.", { variant: "success" }),
        onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
      },
    )
  }

  return (
    <PantallaEncuesta
      titulo={encuesta.titulo}
      acciones={
        <>
          {hayCambios && (
            <Button type="button" variant="outline" color="neutral" onClick={descartar} disabled={responder.isPending}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
          )}
          <OnlineOnlyTooltip tooltip={sinConexion.tooltip}>
            <Button type="button" onClick={enviar} disabled={!hayCambios || responder.isPending || sinConexion.disabled}>
              {responder.isPending ? <Spinner data-icon="inline-start" /> : <PaperPlaneTiltIcon data-icon="inline-start" />}
              Enviar respuestas
            </Button>
          </OnlineOnlyTooltip>
        </>
      }
    >
      <Alert variant="info">
        <InfoIcon aria-hidden="true" />
        <AlertDescription>Su respuesta es anónima: no se guarda quién la envió.</AlertDescription>
      </Alert>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Afirmación</TableHead>
            <TableHead>
              Respuesta<span className="text-red">*</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {encuesta.afirmaciones.map((a) => {
            const elegida = respuestas[a.id]
            const falta = intentoEnviar && elegida == null
            return (
              <TableRow key={a.id}>
                <TableCell className="whitespace-normal [overflow-wrap:anywhere]" id={`afirmacion-${a.id}`}>
                  {a.texto}
                </TableCell>
                <TableCell>
                  <ToggleGroup
                    value={elegida == null ? [] : [String(elegida)]}
                    onValueChange={(v) => {
                      const id = v[0]
                      if (id) setRespuestas((prev) => ({ ...prev, [a.id]: Number(id) }))
                    }}
                    multiple={false}
                    spacing={0}
                    variant="outline"
                    aria-labelledby={`afirmacion-${a.id}`}
                    aria-invalid={falta || undefined}
                    disabled={responder.isPending}
                  >
                    {opciones.map((o) => (
                      <ToggleGroupItem key={o.value} value={o.value} size="sm">
                        {o.label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  {falta && <FieldError className="mt-1">Elija una respuesta.</FieldError>}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <Field variant="outlined">
        <FieldLabel htmlFor="encuesta-comentarios">Comentarios</FieldLabel>
        <Textarea
          kind="texto-largo"
          id="encuesta-comentarios"
          placeholder="Agregar"
          rows={3}
          value={comentarios}
          maxLength={COMENTARIOS_MAX}
          className={TEXTAREA_OUTLINED}
          disabled={responder.isPending}
          onChange={(e) => setComentarios(e.target.value)}
        />
        <span className="flex justify-end">
          <CharacterCounter value={comentarios} max={COMENTARIOS_MAX} />
        </span>
      </Field>
    </PantallaEncuesta>
  )
}
