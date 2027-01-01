"use no memo"

import { formaCalculoConRotulo } from "@/features/planeador/lib/metodo-calculo-info"
import { useMemo, useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ControlPointIcon, LinkIcon, TrashIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { useNotify } from "@/components/notice/notice-context"
import { useDataTable } from "@/hooks/use-data-table"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { planeadorRoute } from "@/router"

import { useUnidadActividadesQuery } from "@/features/planeador/api/query/use-unidad-actividades-query"
import { useUnidadReferenteQuery } from "@/features/planeador/api/query/use-unidad-referente-query"
import { useDeleteActividad } from "@/features/planeador/api/mutations/delete-actividad"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { ROTULO_ACTIVIDAD_FALLBACK } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import type { UnidadActividad, UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { DialogAgregarActividad } from "@/features/planeador/components/dialogs/dialog-agregar-actividad"
import { DialogDesvincularActividad } from "@/features/planeador/components/dialogs/dialog-desvincular-actividad"
import {
  createActividadesUnidadColumns,
  type ModoValorActividad,
} from "@/features/planeador/components/unidades/columns-actividades-unidad"
import { UnidadActividadesSinAsignar } from "@/features/planeador/components/unidades/unidad-actividades-sin-asignar"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"
import { formatoDecimal } from "@/features/academic-management/commons/utils/numeros"
import { articuloDefinidoRotulo, pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { pesoLibreSin, pesoPorGrupo } from "@/features/planeador/lib/unidad-peso"
import { avisoRecalculo } from "@/features/planeador/lib/unidad-recalculo"
import { useRotuloUnidad } from "@/features/planeador/lib/unidad-instrumento-label"

/** Pestaña Actividades / Experiencias de la unidad (A.2.UNI.ACV.*): vinculadas, sin asignar y sus acciones. */
export function UnidadActividadesTab({ unidad, rotuloUnidad: rotuloConocido }: { unidad: UnidadTematica; rotuloUnidad?: string }) {
  const rotuloUnidad = useRotuloUnidad(unidad, rotuloConocido)
  const rotulo = unidad.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK
  const plural = pluralizarRotulo(rotulo)
  const { notify } = useNotify()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const soloEnLinea = useOnlineOnly()
  const permisos = usePlaneadorSoloLectura()
  // Regla 28: mientras se recalculan los pesos la pestaña no escribe nada.
  const recalculando = unidad.recalculando === true
  const puedeCrear = permisos.puedeCrear
  const puedeEditar = permisos.puedeEditar && !recalculando
  const puedeEliminar = permisos.puedeEliminar && !recalculando
  const { sedeId, anio, jornadaId, funcionario } = usePlaneadorDocenteScope()
  const { data: referente } = useUnidadReferenteQuery(unidad.id)
  const esFormativa = referente?.esFormativo ?? false
  const { data: vinculadas = [], isPending, isError, error, refetch } = useUnidadActividadesQuery(unidad.id)

  const [vinculando, setVinculando] = useState(false)
  const [desvinculando, setDesvinculando] = useState<UnidadActividad | null>(null)
  const [eliminando, setEliminando] = useState<UnidadActividad | null>(null)

  // La forma de cálculo decide la columna de valor; Preescolar no pondera ni suma.
  const modo: ModoValorActividad = esFormativa
    ? "ninguno"
    : unidad.metodoCalculo === "Ponderado"
      ? "peso"
      : unidad.metodoCalculo === "Suma de puntos"
        ? "puntaje"
        : "ninguno"
  const cuentan = useMemo(() => vinculadas.filter((a) => !a.esRefuerzo), [vinculadas])
  const pesos = useMemo(() => pesoPorGrupo(vinculadas), [vinculadas])
  const totalPuntos = useMemo(() => cuentan.reduce((s, a) => s + (a.notaMaxima ?? 0), 0), [cuentan])

  const eliminar = useDeleteActividad({
    mutationConfig: {
      onSuccess: (resultado) => {
        if (resultado.status === "error") {
          notify(resultado.message, { variant: "error" })
        } else {
          notify(`${rotulo} eliminad${rotulo.toLowerCase().endsWith("o") ? "o" : "a"} correctamente.`)
          void queryClient.invalidateQueries({ queryKey: planeadorKeys.unidad.all })
          void queryClient.invalidateQueries({ queryKey: planeadorKeys.unidades.all })
        }
        setEliminando(null)
      },
      onError: (e) => {
        notify(getErrorMessage(e), { variant: "error" })
        setEliminando(null)
      },
    },
  })

  const columns = useMemo(
    () =>
      createActividadesUnidadColumns({
        rotulo,
        modo,
        esFormativa,
        pesos,
        puedeEditar,
        puedeEliminar,
        soloLectura: recalculando,
        onVer: (a) =>
          void navigate({
            to: planeadorRoute.id,
            search: { sede: sedeId, ano: anio, jornada: jornadaId, docente: funcionario, actividad: String(a.actividadId) },
          }),
        onModificar: (a) =>
          void navigate({ to: paths.app.planeadorActividadEditar.getHref(String(a.actividadId)) }),
        onDesvincular: setDesvinculando,
        onEliminar: setEliminando,
      }),
    [rotulo, modo, esFormativa, pesos, puedeEditar, puedeEliminar, recalculando, navigate, sedeId, anio, jornadaId, funcionario],
  )

  const { table } = useDataTable({
    columns,
    data: vinculadas,
    pageCount: 1,
    getRowId: (a) => String(a.id),
    pageIndex: 0,
    pageSize: vinculadas.length || 1,
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "unidad-detalle-actividades-column-visibility",
  })

  const todas = articuloDefinidoRotulo(rotulo) === "el" ? "todos los" : "todas las"

  return (
    <div className="flex flex-col gap-6">
      {recalculando && (
        <Alert variant="warning" role="status">
          <WarningIcon aria-hidden="true" />
          <AlertDescription>{avisoRecalculo(rotulo, formaCalculoConRotulo(unidad.calculoDefinitiva, rotulo) ?? unidad.metodoCalculo)}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <h4 className="text-sm font-semibold">
              <TituloConAyuda
                titulo={`${plural} ${articuloDefinidoRotulo(rotuloUnidad) === "la" ? "de la" : "del"} ${rotuloUnidad.toLowerCase()}`}
                ayuda={`${plural} vinculad${rotulo.toLowerCase().endsWith("o") ? "o" : "a"}s a ${articuloDefinidoRotulo(rotuloUnidad) === "la" ? "la" : "el"} ${rotuloUnidad.toLowerCase()}.`}
              />
            </h4>
            {modo === "peso" &&
              [...pesos].map(([grupo, total]) => {
                const etiqueta = pesos.size > 1 ? `Suma de pesos de ${grupo}` : "Suma de pesos"
                return (
                  <div key={grupo} className="flex items-center gap-3 text-sm">
                    <span>
                      {`${etiqueta}: `}
                      <strong>{`${formatoDecimal(total)}% de 100%`}</strong>
                    </span>
                    <Progress value={Math.min(total, 100)} max={100} className="w-32" aria-label={etiqueta} />
                  </div>
                )
              })}
            {modo === "puntaje" && (
              <span className="text-sm">
                {"Total de puntos: "}
                <strong>{formatoDecimal(totalPuntos).replace(/,0$/, "")}</strong>
              </span>
            )}
            {!esFormativa && unidad.metodoCalculo === "Promedio simple" && (
              <span className="text-muted-foreground text-sm">
                {`Con Promediar, ${todas} ${plural.toLowerCase()} pesan igual: no se asigna peso ni puntaje.`}
              </span>
            )}
          </div>
          {puedeCrear && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                color="neutral"
                size="sm"
                disabled={recalculando}
                nativeButton={recalculando}
                render={
                  recalculando ? undefined : (
                    <Link to={paths.app.planeadorActividadCrear.getHref()} search={{ unidadId: String(unidad.id) }} />
                  )
                }
              >
                <ControlPointIcon data-icon="inline-start" />
                {`Agregar ${rotulo.toLowerCase()}`}
              </Button>
              <Button
                type="button"
                color="primary"
                size="sm"
                disabled={soloEnLinea.disabled || recalculando}
                title={soloEnLinea.tooltip ?? undefined}
                onClick={() => setVinculando(true)}
              >
                <LinkIcon data-icon="inline-start" />
                {`Vincular ${rotulo.toLowerCase()}`}
              </Button>
            </div>
          )}
        </div>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={() => void refetch()}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage={`Aún no hay ${plural.toLowerCase()} vinculad${rotulo.toLowerCase().endsWith("o") ? "o" : "a"}s. Use + Agregar ${rotulo.toLowerCase()} o vincule una de ${articuloDefinidoRotulo(rotulo) === "el" ? "los" : "las"} ${plural.toLowerCase()} sin asignar.`}
        />
        <div className="flex justify-end">
          <DataTableViewOptions table={table} />
        </div>
      </div>

      <UnidadActividadesSinAsignar unidad={unidad} rotulo={rotulo} modo={modo} soloLectura={recalculando} />

      <DialogAgregarActividad
        unidad={unidad}
        rotulo={rotulo}
        modo={modo === "peso" ? "ponderar" : modo === "puntaje" ? "sumatoria" : "ninguno"}
        open={vinculando}
        onOpenChange={setVinculando}
      />
      <DialogDesvincularActividad
        actividad={desvinculando}
        rotulo={rotulo}
        rotuloUnidad={rotuloUnidad}
        pondera={modo === "peso"}
        esFormativa={esFormativa}
        onClose={() => setDesvinculando(null)}
      />
      <AlertDialog open={eliminando != null} onOpenChange={(abierto) => !abierto && !eliminar.isPending && setEliminando(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{`Eliminar ${rotulo.toLowerCase()}`}</AlertDialogTitle>
            <AlertDialogDescription>
              {`Se eliminará permanentemente ${articuloDefinidoRotulo(rotulo)} ${rotulo.toLowerCase()} «${eliminando?.nombre ?? ""}». Esta acción no se puede deshacer.`}
              {modo === "peso" && eliminando && eliminando.ponderacion > 0
                ? ` La eliminación dejará ${formatoDecimal(pesoLibreSin(pesos, eliminando))}% libre en ${articuloDefinidoRotulo(rotuloUnidad)} ${rotuloUnidad.toLowerCase()}. Ajuste los pesos restantes para cerrar el 100%.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral" disabled={eliminar.isPending}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </AlertDialogCancel>
            <Button
              type="button"
              color="destructive"
              disabled={eliminar.isPending || soloEnLinea.disabled}
              aria-busy={eliminar.isPending}
              onClick={() => eliminando && eliminar.mutate(eliminando.actividadId)}
            >
              {eliminar.isPending ? <Spinner data-icon="inline-start" /> : <TrashIcon data-icon="inline-start" />}
              Eliminar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
