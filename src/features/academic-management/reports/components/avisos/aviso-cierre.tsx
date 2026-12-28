import * as React from "react"

import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { useRotuloArea } from "@/features/academic-management/reports/lib/rotulo-area-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowRightIcon, LockIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Pagination } from "@/components/pagination"
import { toPageCount } from "@/lib/pagination"

import {
  useCierreDefinitivasPendientesQuery,
  useCierreHabilitacionesPendientesQuery,
  useCierreSinNotaFinalQuery,
  type CierreParams,
} from "@/features/academic-management/reports/api/query/use-cierre-query"
import type { CierreSinNotaFinal } from "@/features/academic-management/reports/api/types"
import { AvisoSeccion } from "@/features/academic-management/reports/components/avisos/aviso-seccion"
import {
  DialogCerrarSinCalificar,
  type CierreSinCalificarDestino,
} from "@/features/academic-management/reports/components/dialogs/dialog-cerrar-sin-calificar"
import { formatFecha } from "@/features/coverage/matricula/components/notas-homologadas/nota-format"

const MOTIVO_NO_CIERRA = "No puedes cerrar esta asignatura como Sin calificar: lo hace el Rector o el Gestor administrativo."
const SIN_PERIODO = "Esta habilitación no tiene período de evaluación asignado"
const PAGE_SIZE_POR_DEFECTO = 10

interface Props {
  alcance: CierreParams
  onIrAlGrupo: (grupoId: number, periodoId: number) => void
  onIrAPlanilla: (grupoId: number, asignaturaId: number, periodoId: number) => void
  onCerrada: (mensaje: string) => void
}

const cabecera = (texto: string, aDerecha?: boolean) => (
  <TableHead className={aDerecha ? "text-right" : undefined}>{texto}</TableHead>
)

/** A.5.CIE.1-3: lo que frena el cierre académico (definitivas, habilitaciones y asignaturas sin nota final). */
export function AvisosCierre({ alcance, onIrAlGrupo, onIrAPlanilla, onCerrada }: Props) {
  const rotuloArea = useRotuloArea()
  const definitivas = useCierreDefinitivasPendientesQuery(alcance)
  const [pageHabilitaciones, setPageHabilitaciones] = React.useState(0)
  const [sizeHabilitaciones, setSizeHabilitaciones] = React.useState(PAGE_SIZE_POR_DEFECTO)
  const habilitaciones = useCierreHabilitacionesPendientesQuery({
    ...alcance,
    pageIndex: pageHabilitaciones,
    pageSize: sizeHabilitaciones,
  })
  const [pageIndex, setPageIndex] = React.useState(0)
  const [pageSize, setPageSize] = React.useState(PAGE_SIZE_POR_DEFECTO)
  const sinNota = useCierreSinNotaFinalQuery({ ...alcance, pageIndex, pageSize })
  const [cierre, setCierre] = React.useState<CierreSinCalificarDestino | null>(null)

  const filasDefinitivas = definitivas.data ?? []
  const filasHabilitaciones = habilitaciones.data?.rows ?? []
  const totalHabilitaciones = habilitaciones.data?.total ?? 0
  const filasSinNota: CierreSinNotaFinal[] = sinNota.data?.rows ?? []
  const totalSinNota = sinNota.data?.total ?? 0

  return (
    <>
      {filasDefinitivas.length > 0 && (
        <AvisoSeccion
          titulo={`Definitivas pendientes para el cierre académico (${filasDefinitivas.length})`}
          descripcion="El cierre académico de estos grupos no se ejecutará hasta que se guarden sus definitivas:"
        >
          <Table>
            <TableHeader>
              <TableRow>
                {cabecera("Grado/Grupo")}
                {cabecera("Período")}
                {cabecera("Estudiantes", true)}
                {cabecera("Estado del período")}
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filasDefinitivas.map((f) => (
                <TableRow key={`${f.grupoId}-${f.periodoId}`}>
                  <TableCell>{f.grupoEtiqueta}</TableCell>
                  <TableCell>{f.periodo}</TableCell>
                  <TableCell className="text-right tabular-nums">{f.estudiantes}</TableCell>
                  <TableCell>
                    {f.noCalificableDesde ? `No calificable desde ${formatFecha(f.noCalificableDesde)}` : "No calificable"}
                  </TableCell>
                  <TableCell>
                    <Button type="button" variant="link" color="primary" size="xs" onClick={() => onIrAlGrupo(f.grupoId, f.periodoId)}>
                      Ir al grupo
                      <ArrowRightIcon data-icon="inline-end" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </AvisoSeccion>
      )}

      {totalHabilitaciones > 0 && (
        <AvisoSeccion
          titulo={`Habilitaciones pendientes para el cierre académico (${totalHabilitaciones})`}
          descripcion="El cierre académico de estos estudiantes espera a que se resuelva su habilitación:"
        >
          <Table>
            <TableHeader>
              <TableRow>
                {cabecera("Responsable de enseñanza")}
                {cabecera("Grado/Grupo")}
                {cabecera(rotuloArea)}
                {cabecera("Estudiante")}
                {cabecera("Estado")}
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filasHabilitaciones.map((f) => (
                <TableRow key={`${f.matriculaId}-${f.asignaturaId}-${f.actividadId ?? "x"}`}>
                  <TableCell>
                    {f.responsable ?? <span className="italic text-muted-foreground">Sin Responsable de enseñanza</span>}
                  </TableCell>
                  <TableCell>{f.grupoEtiqueta}</TableCell>
                  <TableCell>{f.asignatura}</TableCell>
                  <TableCell>{f.estudiante}</TableCell>
                  <TableCell>
                    <Badge variant="soft" color="warning">
                      {f.estadoTexto}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Tooltip>
                      <TooltipTrigger render={<span className="inline-flex" />}>
                        <Button
                          type="button"
                          variant="link"
                          color="primary"
                          size="xs"
                          disabled={f.periodoEvaluacionId == null}
                          onClick={() => f.periodoEvaluacionId != null && onIrAPlanilla(f.grupoId, f.asignaturaId, f.periodoEvaluacionId)}
                        >
                          Ir a la planilla
                          <ArrowRightIcon data-icon="inline-end" />
                        </Button>
                      </TooltipTrigger>
                      {f.periodoEvaluacionId == null && <TooltipContent>{SIN_PERIODO}</TooltipContent>}
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            pageIndex={pageHabilitaciones}
            pageCount={toPageCount(totalHabilitaciones, sizeHabilitaciones)}
            canPrev={pageHabilitaciones > 0}
            canNext={(pageHabilitaciones + 1) * sizeHabilitaciones < totalHabilitaciones}
            totalCount={totalHabilitaciones}
            pageSize={sizeHabilitaciones}
            onPageChange={setPageHabilitaciones}
            onPageSizeChange={(size) => {
              setSizeHabilitaciones(size)
              setPageHabilitaciones(0)
            }}
          />
        </AvisoSeccion>
      )}

      {totalSinNota > 0 && (
        <AvisoSeccion
          titulo={`${pluralizarRotulo(rotuloArea)} sin nota final para el cierre académico (${totalSinNota})`}
          descripcion="El cierre académico de estos estudiantes espera a que se registre la nota:"
        >
          <Table>
            <TableHeader>
              <TableRow>
                {cabecera("Estudiante")}
                {cabecera("Grado/Grupo")}
                {cabecera(rotuloArea)}
                {cabecera("Responsable de enseñanza")}
                {cabecera("Períodos sin nota")}
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filasSinNota.map((f) => (
                <TableRow key={`${f.matriculaId}-${f.asignaturaId}`}>
                  <TableCell>{f.estudiante}</TableCell>
                  <TableCell>{f.grupoEtiqueta}</TableCell>
                  <TableCell>{f.asignatura}</TableCell>
                  <TableCell>
                    {f.responsable ?? <span className="italic text-muted-foreground">Sin Responsable de enseñanza</span>}
                  </TableCell>
                  <TableCell>
                    {f.periodosSinNota} · {f.causa}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger render={<span className="inline-flex" />}>
                          <Button
                            type="button"
                            variant="link"
                            color="primary"
                            size="xs"
                            disabled={f.periodos.length === 0}
                            onClick={() => onIrAPlanilla(f.grupoId, f.asignaturaId, f.periodos[0].id)}
                          >
                            Ir a la planilla
                          </Button>
                        </TooltipTrigger>
                        {f.periodos.length === 0 && <TooltipContent>{SIN_PERIODO}</TooltipContent>}
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger render={<span className="inline-flex" />}>
                          <Button
                            type="button"
                            variant="outline"
                            color="destructive"
                            size="xs"
                            disabled={!f.puedeCerrar}
                            onClick={() =>
                              setCierre({
                                matriculaId: f.matriculaId,
                                asignaturaId: f.asignaturaId,
                                estudiante: f.estudiante,
                                asignatura: f.asignatura,
                              })
                            }
                          >
                            <LockIcon data-icon="inline-start" />
                            Cerrar como Sin calificar
                          </Button>
                        </TooltipTrigger>
                        {!f.puedeCerrar && <TooltipContent>{MOTIVO_NO_CIERRA}</TooltipContent>}
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            pageIndex={pageIndex}
            pageCount={toPageCount(totalSinNota, pageSize)}
            canPrev={pageIndex > 0}
            canNext={(pageIndex + 1) * pageSize < totalSinNota}
            totalCount={totalSinNota}
            pageSize={pageSize}
            onPageChange={setPageIndex}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPageIndex(0)
            }}
          />
        </AvisoSeccion>
      )}

      <DialogCerrarSinCalificar destino={cierre} onOpenChange={(open) => !open && setCierre(null)} onCerrada={onCerrada} />
    </>
  )
}
