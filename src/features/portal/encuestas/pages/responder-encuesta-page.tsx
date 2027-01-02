import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider, queueNotice } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldLabel } from "@/components/ui/field"
import { CheckIcon, InfoIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { paths } from "@/config/paths"

import {
  useAfirmacionesQuery,
  useEncuestasPortalQuery,
  useResponderEncuesta,
  type RespuestaEncuesta,
} from "@/features/evaluacion-desempeno/api/instrumentos"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { portalEncuestaResponderRoute } from "@/router"

const COMENTARIOS_MAX = 500

/**
 * Responder una encuesta anónima (D.7.ENC.3 y 4; Regla 35): una respuesta por afirmación, una sola vez y sin edición.
 * El back solo guarda que la persona respondió, sin vincularla con lo que respondió.
 */
export function ResponderEncuestaPage() {
  const { id } = portalEncuestaResponderRoute.useParams()
  const { estudiante } = portalEncuestaResponderRoute.useSearch()
  const encuestaId = Number(id)
  const navigate = useNavigate()
  const encuestas = useEncuestasPortalQuery()
  const afirmaciones = useAfirmacionesQuery(encuestaId)
  const valores = useLista("ED_RESPUESTA_ENCUESTA")
  const responder = useResponderEncuesta()
  const [respuestas, setRespuestas] = useState<Record<number, RespuestaEncuesta>>({})
  const [comentarios, setComentarios] = useState("")
  const [intento, setIntento] = useState(false)

  const encuesta = encuestas.data?.find((e) => e.id === encuestaId && (estudiante == null || e.estudianteId === estudiante))
  const lista = afirmaciones.data ?? []
  const completa = lista.length > 0 && lista.every((a) => respuestas[a.id])
  const volver = () => navigate({ to: paths.app.portalEncuestas.getHref() })

  const enviar = () => {
    setIntento(true)
    if (!completa || !encuesta) return
    responder.mutate(
      {
        encuestaId,
        estudianteId: encuesta.estudianteId,
        respuestas: lista.map((a) => ({ afirmacion: a.id, respuesta: respuestas[a.id] })),
        comentarios,
      },
      {
        onSuccess: () => {
          queueNotice("Respuesta enviada. Gracias por responder.", { variant: "success" })
          volver()
        },
      },
    )
  }

  return (
    <NoticeProvider>
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle ruta="Encuestas" onVolver={volver}>
            {encuesta ? `${encuesta.titulo} · ${encuesta.docente}` : "Encuesta"}
          </TableScreenTitle>
          <TableScreenActions>
            <Button onClick={enviar} disabled={!encuesta?.puedeResponder || responder.isPending}>
              <CheckIcon data-icon="inline-start" />
              Enviar respuestas
            </Button>
          </TableScreenActions>
        </TableScreenHeader>
        <TableScreenBody className="flex flex-col gap-5">
          <Alert>
            <InfoIcon aria-hidden="true" />
            <AlertDescription>Su respuesta es anónima: no se guarda quién la envió.</AlertDescription>
          </Alert>
          <ErrorNoticeBanner error={responder.error ?? afirmaciones.error ?? encuestas.error} />
          {afirmaciones.isPending ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <Table aria-label="Afirmaciones de la encuesta">
              <TableHeader>
                <TableRow>
                  <TableHead>Afirmación</TableHead>
                  <TableHead>
                    Respuesta<span data-required-mark="">*</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lista.map((a) => (
                  <TableRow key={a.id} aria-invalid={(intento && !respuestas[a.id]) || undefined}>
                    <TableCell className="whitespace-normal">{a.texto}</TableCell>
                    <TableCell>
                      <RadioGroup
                        aria-label={a.texto}
                        value={respuestas[a.id] ?? ""}
                        onValueChange={(v) => setRespuestas((r) => ({ ...r, [a.id]: v as RespuestaEncuesta }))}
                        className="flex flex-wrap gap-4"
                      >
                        {valores.opciones.map((o) => (
                          <label key={o.value} className="flex items-center gap-2 text-sm">
                            <RadioGroupItem value={o.value} />
                            {o.label}
                          </label>
                        ))}
                      </RadioGroup>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {intento && !completa ? <p className="text-sm text-destructive">Responda cada afirmación.</p> : null}
          <Field variant="outlined" className="gap-2">
            <FieldLabel htmlFor="encuesta-comentarios">Comentarios</FieldLabel>
            <Textarea
              className={TEXTAREA_OUTLINED}
              id="encuesta-comentarios"
              rows={4}
              maxLength={COMENTARIOS_MAX}
              value={comentarios}
              onChange={(e) => setComentarios(e.target.value)}
            />
            <CharacterCounter value={comentarios} max={COMENTARIOS_MAX} />
          </Field>
        </TableScreenBody>
      </TableScreen>
    </NoticeProvider>
  )
}
