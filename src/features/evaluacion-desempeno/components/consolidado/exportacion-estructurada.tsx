import { useState } from "react"
import { useMutation } from "@tanstack/react-query"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BotonExportar } from "@/components/boton-exportar"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Field, FieldLabel } from "@/components/ui/field"
import { ArrowLeftIcon, EyeIcon, FileDownloadOutlinedIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/api-client"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import {
  columnasExportacion,
  exportarEstructurada,
  useExportacionQuery,
  useOpcionesExportacionQuery,
} from "@/features/evaluacion-desempeno/api/query/use-consolidado-query"
import type { AgruparConsolidado, ExportacionParams, FilaExportacion, FormatoExportacion } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"

/**
 * Exportar resultados (estructurada) (D.8.EXP.1 y 2, Etapa 3; informe §2.2): solo el Administrador y el Supervisor
 * territorial. Formato provisional (Excel o CSV) hasta que responda la decisión pendiente «Remisión de los protocolos a
 * la secretaría». Solo En firme, sin nombres ni calificaciones, con Reservado bajo el grupo mínimo (Reglas 3 y 11).
 */
export function ExportacionEstructurada({ agruparInicial }: { agruparInicial: AgruparConsolidado }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <BotonExportar onClick={() => setAbierto(true)} />
      {abierto ? <DialogoExportacion agruparInicial={agruparInicial} onClose={() => setAbierto(false)} /> : null}
    </>
  )
}

function DialogoExportacion({ agruparInicial, onClose }: { agruparInicial: AgruparConsolidado; onClose: () => void }) {
  const { notify } = useNotify()
  const opciones = useOpcionesExportacionQuery()
  const agrupaciones = useLista("ED_AGRUPAR_CONSOLIDADO")
  const formatos = useLista("ED_FORMATO_EXPORTACION")
  const [ciclo, setCiclo] = useState<number | null>(null)
  const [establecimientos, setEstablecimientos] = useState<number[]>([])
  const [agrupar, setAgrupar] = useState<AgruparConsolidado>(agruparInicial)
  const [formato, setFormato] = useState<FormatoExportacion>("XLSX")
  const [previa, setPrevia] = useState(false)

  const cicloElegido = ciclo ?? opciones.data?.ciclos[0] ?? null
  const params: ExportacionParams | null = cicloElegido == null ? null : { ciclo: cicloElegido, establecimientos, agrupar }
  const etiquetaGrupo = agrupaciones.etiqueta(agrupar)

  const exportar = useMutation({
    mutationFn: () => exportarEstructurada(params!, formato, etiquetaGrupo),
    onSuccess: (r) => {
      if (r.status === "error") {
        notify(r.message, { variant: "error" })
        return
      }
      notify(r.message)
      onClose()
    },
    onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
  })

  if (previa && params) {
    return (
      <VistaPrevia
        params={params}
        etiquetaGrupo={etiquetaGrupo}
        exportando={exportar.isPending}
        onVolver={() => setPrevia(false)}
        onExportar={() => exportar.mutate()}
        onClose={onClose}
      />
    )
  }

  const sinCiclos = opciones.data != null && opciones.data.ciclos.length === 0
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Exportar resultados (estructurada)</DialogTitle>
        </DialogHeader>
        <ErrorNoticeBanner error={opciones.error} />
        {opciones.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <ComboOpciones
              id="exportacion-ciclo"
              label="Ciclo"
              required
              value={cicloElegido == null ? "" : String(cicloElegido)}
              options={(opciones.data?.ciclos ?? []).map((a) => ({ value: String(a), label: String(a) }))}
              onChange={(v) => setCiclo(v ? Number(v) : null)}
              description={sinCiclos ? "No hay ciclos con evaluaciones en firme." : undefined}
            />
            <Field variant="outlined" className="gap-2">
              <FieldLabel htmlFor="exportacion-establecimientos">Establecimientos*</FieldLabel>
              <SubjectsMultiSelect
                id="exportacion-establecimientos"
                options={(opciones.data?.establecimientos ?? []).map((e) => ({ id: e.id, label: e.nombre }))}
                value={establecimientos}
                onChange={setEstablecimientos}
                placeholder="Todos los de mi alcance"
                emptyMessage="No hay establecimientos en su alcance."
              />
            </Field>
            <ComboOpciones
              id="exportacion-agrupar"
              label="Agrupar por"
              required
              value={agrupar}
              options={agrupaciones.opciones}
              onChange={(v) => v && setAgrupar(v as AgruparConsolidado)}
            />
            <MarcoOpciones id="exportacion-formato" label="Formato" required>
              <RadioGroup
                aria-labelledby="exportacion-formato-label"
                className="flex min-h-10 flex-wrap items-center gap-x-6 gap-y-2"
                value={formato}
                onValueChange={(v) => setFormato(v as FormatoExportacion)}
              >
                {formatos.opciones.map((o) => (
                  <label key={o.value} className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value={o.value} />
                    {o.label}
                  </label>
                ))}
              </RadioGroup>
            </MarcoOpciones>
            <CampoSoloLectura
              id="exportacion-grupo-minimo"
              label="Grupo mínimo para mostrar resultados"
              valor={opciones.data ? String(opciones.data.grupoMinimo) : null}
            />
          </div>
        )}
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" color="neutral" disabled={!params} onClick={() => setPrevia(true)}>
              <EyeIcon data-icon="inline-start" />
              Vista previa del archivo
            </Button>
            <Button type="button" variant="outline" color="neutral" disabled={exportar.isPending} onClick={onClose}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
            <Button type="button" disabled={!params || exportar.isPending} onClick={() => exportar.mutate()}>
              {exportar.isPending ? <Spinner data-icon="inline-start" /> : <FileDownloadOutlinedIcon data-icon="inline-start" />}
              Exportar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** D.8.EXP.2: la estructura del archivo con los mismos datos que se exportan. */
function VistaPrevia({
  params,
  etiquetaGrupo,
  exportando,
  onVolver,
  onExportar,
  onClose,
}: {
  params: ExportacionParams
  etiquetaGrupo: string
  exportando: boolean
  onVolver: () => void
  onExportar: () => void
  onClose: () => void
}) {
  const q = useExportacionQuery(params)
  const columnas = columnasExportacion(params.agrupar, etiquetaGrupo)
  const numerica = (id: string) => ["en_firme", "sobresaliente", "satisfactorio", "no_satisfactorio"].includes(id)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Vista previa del archivo</DialogTitle>
        </DialogHeader>
        <ErrorNoticeBanner error={q.error} />
        {q.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {columnas.map((c) => (
                    <TableHead key={c.id} className={numerica(c.id) ? "text-center" : undefined}>
                      {c.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {(q.data ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columnas.length} className="text-center text-muted-foreground">
                      No hay evaluaciones en firme para exportar.
                    </TableCell>
                  </TableRow>
                ) : (
                  (q.data ?? []).map((f) => (
                    <TableRow key={`${f.establecimiento}-${f.grupo}`}>
                      {columnas.map((c) => (
                        <TableCell key={c.id} className={numerica(c.id) ? "text-center tabular-nums" : undefined}>
                          {celda(f, c.id)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" disabled={exportando} onClick={onVolver}>
            <ArrowLeftIcon data-icon="inline-start" />
            Volver
          </Button>
          <Button type="button" disabled={exportando || q.isPending} onClick={onExportar}>
            {exportando ? <Spinner data-icon="inline-start" /> : <FileDownloadOutlinedIcon data-icon="inline-start" />}
            Exportar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function celda(f: FilaExportacion, id: string) {
  const nivel = (v: number | null) => (v == null ? <em className="text-muted-foreground">Reservado</em> : v)
  switch (id) {
    case "ciclo":
      return f.ciclo
    case "codigo_dane":
      return f.codigoDane ?? "—"
    case "establecimiento":
      return f.establecimiento
    case "grupo":
      return f.grupo
    case "en_firme":
      return f.enFirme
    case "sobresaliente":
      return nivel(f.sobresaliente)
    case "satisfactorio":
      return nivel(f.satisfactorio)
    default:
      return nivel(f.noSatisfactorio)
  }
}
