import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { DatePicker } from "@/components/date-picker"
import { TableScreen, TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider, queueNotice } from "@/components/notice/notice-context"
import { SelectOpciones } from "@/components/select-opciones"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { paths } from "@/config/paths"
import { formatDateValue, parseDateValue } from "@/lib/date-value"

import {
  usePautaFormularioQuery,
  useRegistrarPauta,
  type PautaFormulario,
  type ResultadoPauta,
} from "@/features/evaluacion-desempeno/api/instrumentos"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { desempenoPautaObservacionRoute } from "@/router"

const OBSERVACIONES_MAX = 2000
const COMENTARIO_MAX = 300

/**
 * Pauta de observación de clase (D.7.OBS.1; informe §2.1). La diligencian el evaluador y el apoyo; los criterios salen
 * del protocolo y no llevan puntaje. Al guardar queda en la carpeta como evidencia Observación de clase.
 */
export function PautaObservacionPage() {
  const { id } = desempenoPautaObservacionRoute.useParams()
  const evaluacionId = Number(id)
  const q = usePautaFormularioQuery(evaluacionId)
  const navigate = useNavigate()
  const volver = () => navigate({ to: paths.app.desempenoEvaluacionDetalle.getHref(evaluacionId), search: { pestana: "evidencias" } })

  return (
    <NoticeProvider>
      <TableScreen>
        {q.data ? (
          <FormPauta evaluacionId={evaluacionId} datos={q.data} onVolver={volver} />
        ) : (
          <>
            <TableScreenHeader>
              <TableScreenTitle ruta="Ficha de la evaluación" onVolver={volver}>
                Pauta de observación de clase
              </TableScreenTitle>
            </TableScreenHeader>
            <TableScreenBody>{q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
          </>
        )}
      </TableScreen>
    </NoticeProvider>
  )
}

type Resultados = Record<number, { resultado: ResultadoPauta | ""; comentario: string }>

function FormPauta({ evaluacionId, datos, onVolver }: { evaluacionId: number; datos: PautaFormulario; onVolver: () => void }) {
  const resultadosLista = useLista("ED_RESULTADO_PAUTA")
  const guardar = useRegistrarPauta()
  const [fecha, setFecha] = useState("")
  const [grupo, setGrupo] = useState("")
  const [area, setArea] = useState("")
  const [resultados, setResultados] = useState<Resultados>({})
  const [observaciones, setObservaciones] = useState("")
  const [intento, setIntento] = useState(false)

  const areas = datos.grupos.find((g) => String(g.id) === grupo)?.areas ?? []
  const faltaResultado = (criterio: number) => !resultados[criterio]?.resultado
  const errores = {
    fecha: !fecha ? "Elija la fecha de la observación." : null,
    grupo: !grupo ? "Elija el grupo." : null,
    area: !area ? "Elija el área." : null,
    resultados: datos.criterios.some((c) => faltaResultado(c.id)) ? "Elija el resultado de cada criterio." : null,
  }
  const valido = Object.values(errores).every((e) => e == null)
  const cambios = Boolean(fecha || grupo || area || observaciones || Object.keys(resultados).length)

  const fijar = (criterio: number, cambio: Partial<Resultados[number]>) =>
    setResultados((r) => ({ ...r, [criterio]: { ...{ resultado: "" as const, comentario: "" }, ...r[criterio], ...cambio } }))

  const enviar = () => {
    setIntento(true)
    if (!valido) return
    guardar.mutate(
      {
        evaluacionId,
        valores: {
          fecha,
          grupo: Number(grupo),
          area: Number(area),
          resultados: datos.criterios.map((c) => ({
            criterio: c.id,
            resultado: resultados[c.id].resultado as ResultadoPauta,
            comentario: resultados[c.id].comentario ?? "",
          })),
          observaciones,
        },
      },
      {
        onSuccess: () => {
          queueNotice("Pauta guardada en la carpeta de evidencias. Se avisó al evaluado.", { variant: "success" })
          onVolver()
        },
      },
    )
  }

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle ruta="Ficha de la evaluación" onVolver={onVolver}>
          Pauta de observación de clase — {datos.evaluado}
        </TableScreenTitle>
        <TableScreenActions>
          <Button variant="outline" onClick={onVolver} disabled={guardar.isPending}>
            <XIcon data-icon="inline-start" />
            {cambios ? "Cancelar" : "Cerrar"}
          </Button>
          <Button onClick={enviar} disabled={!cambios || guardar.isPending}>
            <FloppyDiskIcon data-icon="inline-start" />
            Guardar
          </Button>
        </TableScreenActions>
      </TableScreenHeader>
      <TableScreenBody className="flex flex-col gap-5">
        <ErrorNoticeBanner error={guardar.error} />
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          <Field variant="outlined" className="gap-2" data-invalid={(intento && errores.fecha) || undefined}>
            <FieldLabel htmlFor="pauta-fecha">
              <span>
                Fecha de la observación<span data-required-mark="">*</span>
              </span>
            </FieldLabel>
            <DatePicker
              id="pauta-fecha"
              value={parseDateValue(fecha)}
              onChange={(d) => setFecha(formatDateValue(d))}
              minDate={parseDateValue(datos.fechaDesde)}
              maxDate={parseDateValue(datos.fechaHasta)}
            />
            {intento && errores.fecha ? <FieldError>{errores.fecha}</FieldError> : null}
          </Field>
          <Field variant="outlined" className="gap-2" data-invalid={(intento && errores.grupo) || undefined}>
            <FieldLabel htmlFor="pauta-grupo">
              <span>
                Grupo<span data-required-mark="">*</span>
              </span>
            </FieldLabel>
            <SelectOpciones
              id="pauta-grupo"
              value={grupo}
              onValueChange={(v) => {
                setGrupo(v)
                setArea("")
              }}
              opciones={datos.grupos.map((g) => ({ value: String(g.id), label: g.nombre }))}
              placeholder={datos.grupos.length ? "Seleccione" : "El evaluado no tiene grupos asignados"}
            />
            {intento && errores.grupo ? <FieldError>{errores.grupo}</FieldError> : null}
          </Field>
          <Field variant="outlined" className="gap-2" data-invalid={(intento && errores.area) || undefined}>
            <FieldLabel htmlFor="pauta-area">
              <span>
                Área<span data-required-mark="">*</span>
              </span>
            </FieldLabel>
            <SelectOpciones
              id="pauta-area"
              value={area}
              onValueChange={setArea}
              disabled={!grupo}
              opciones={areas.map((a) => ({ value: String(a.id), label: a.nombre }))}
              placeholder="Seleccione"
            />
            {intento && errores.area ? <FieldError>{errores.area}</FieldError> : null}
          </Field>
          <CampoSoloLectura id="pauta-observador" label="Observador" valor={datos.observador} />
        </div>
        <p className="text-sm text-muted-foreground">Los campos marcados con * son obligatorios</p>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Criterio</TableHead>
              <TableHead className="w-64">
                Resultado<span data-required-mark="">*</span>
              </TableHead>
              <TableHead className="w-80">Comentario</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {datos.criterios.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="whitespace-normal">
                  <span className="block">{c.criterio}</span>
                  <span className="block text-xs text-muted-foreground">{c.referencia}</span>
                </TableCell>
                <TableCell>
                  <SelectOpciones
                    aria-label={`Resultado: ${c.criterio}`}
                    aria-invalid={(intento && faltaResultado(c.id)) || undefined}
                    variant="outlined"
                    value={resultados[c.id]?.resultado ?? ""}
                    onValueChange={(v) => fijar(c.id, { resultado: v as ResultadoPauta })}
                    opciones={resultadosLista.opciones}
                    placeholder="Seleccione"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    variant="outlined"
                    aria-label={`Comentario: ${c.criterio}`}
                    maxLength={COMENTARIO_MAX}
                    value={resultados[c.id]?.comentario ?? ""}
                    onChange={(e) => fijar(c.id, { comentario: e.target.value })}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {intento && errores.resultados ? <p className="text-sm text-destructive">{errores.resultados}</p> : null}

        <Field variant="outlined" className="gap-2">
          <FieldLabel htmlFor="pauta-observaciones">Observaciones generales</FieldLabel>
          <Textarea
            className={TEXTAREA_OUTLINED}
            id="pauta-observaciones"
            rows={4}
            maxLength={OBSERVACIONES_MAX}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
          />
          <CharacterCounter value={observaciones} max={OBSERVACIONES_MAX} />
        </Field>
      </TableScreenBody>
    </>
  )
}
