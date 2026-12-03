"use no memo"

import { useCallback, useMemo, useState } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { ControlPointIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { useNotify } from "@/components/notice/notice-context"
import { useDataTable } from "@/hooks/use-data-table"
import { useUser } from "@/lib/auth"
import { getErrorMessage } from "@/lib/api-client"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import { useUnidadCriteriosQuery } from "@/features/planeador/api/query/use-unidad-criterios-query"
import { useUnidadValoracionesQuery } from "@/features/planeador/api/query/use-unidad-valoraciones-query"
import { useUpdateCriterioUnidad } from "@/features/planeador/api/mutations/update-criterio-unidad"
import { useDeleteCriterioUnidad } from "@/features/planeador/api/mutations/delete-criterio-unidad"
import type { CriterioUnidad, UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { DialogAgregarCriterio } from "@/features/planeador/components/dialogs/dialog-agregar-criterio"
import { SinEscalaAviso } from "@/features/planeador/components/sin-escala-aviso"
import {
  createCriteriosUnidadColumns,
  EdicionCriterioProvider,
  type BorradorCriterio,
  type EdicionCriterio,
  type ErroresCriterio,
} from "@/features/planeador/components/unidades/columns-criterios-unidad"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { validarIndicador, validarNombreCriterio } from "@/features/planeador/lib/criterio-unidad-validaciones"
import { useRotuloUnidad } from "@/features/planeador/lib/unidad-instrumento-label"

type Filtro = "todos" | "mios"

const SIN_ERRORES: ErroresCriterio = { indicadores: [] }

function formatoNota(valor: number | null | undefined): string {
  return valor == null ? "" : valor.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

function rangoTexto(min: number | null | undefined, max: number | null | undefined): string {
  return min == null || max == null ? "" : `${formatoNota(min)} – ${formatoNota(max)}`
}

/** Pestaña Rúbricas de la unidad (A.2.UNI.RUB.1-4): criterios con la escala y edición en línea. */
export function UnidadRubricasTab({ unidad, rotuloUnidad }: { unidad: UnidadTematica; rotuloUnidad?: string }) {
  const rotulo = useRotuloUnidad(unidad, rotuloUnidad)
  const { notify } = useNotify()
  const soloEnLinea = useOnlineOnly()
  const { data: usuario } = useUser()
  const { puedeCrear, puedeEditar, puedeEliminar } = usePlaneadorSoloLectura()
  const { data: valoraciones = [], isSuccess: valoracionesCargadas } = useUnidadValoracionesQuery(unidad.id)
  const { data: criterios = [], isPending, isError, error, refetch } = useUnidadCriteriosQuery(unidad.id)

  const [filtro, setFiltro] = useState<Filtro>("todos")
  const [agregando, setAgregando] = useState(false)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [borrador, setBorrador] = useState<BorradorCriterio>({ nombre: "", indicadores: [] })
  const [errores, setErrores] = useState<ErroresCriterio>(SIN_ERRORES)
  const [eliminando, setEliminando] = useState<CriterioUnidad | null>(null)
  const actualizar = useUpdateCriterioUnidad()
  const eliminar = useDeleteCriterioUnidad()

  const sinEscala = valoracionesCargadas && valoraciones.length === 0

  // La autoría la decide el backend con `created_by` (PK del usuario); se compara con la sesión.
  const esMio = useCallback(
    (criterio: CriterioUnidad) => {
      if (criterio.createdBy == null) return false
      const mios = [usuario?.id, usuario && "userId" in usuario ? usuario.userId : undefined]
      return mios.some((id) => id != null && String(id) === criterio.createdBy)
    },
    [usuario],
  )

  const filas = useMemo(() => (filtro === "mios" ? criterios.filter(esMio) : criterios), [criterios, filtro, esMio])

  // Niveles de la escala con su rango; sin escala, los de los criterios guardados.
  const niveles = useMemo(
    () =>
      valoraciones.length > 0
        ? valoraciones.map((v) => ({ nombre: v.nombre, rango: rangoTexto(v.notaMinima, v.notaMaxima) }))
        : (criterios[0]?.niveles ?? []).map((n) => ({ nombre: n.nombre, rango: rangoTexto(n.rangoMin, n.rangoMax) })),
    [valoraciones, criterios],
  )

  const iniciarEdicion = useCallback((criterio: CriterioUnidad) => {
    setBorrador({ nombre: criterio.nombre, indicadores: criterio.niveles.map((n) => n.descripcion) })
    setErrores(SIN_ERRORES)
    setEditandoId(criterio.id)
  }, [])

  const columns = useMemo(
    () =>
      createCriteriosUnidadColumns({
        niveles,
        esMio,
        puedeEditar,
        puedeEliminar,
        onModificar: iniciarEdicion,
        onEliminar: setEliminando,
      }),
    [niveles, esMio, puedeEditar, puedeEliminar, iniciarEdicion],
  )

  const { table } = useDataTable({
    columns,
    data: filas,
    pageCount: 1,
    getRowId: (c) => String(c.id),
    pageIndex: 0,
    pageSize: filas.length || 1,
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "unidad-detalle-rubricas-column-visibility",
  })

  const guardar = useCallback(() => {
    const criterio = criterios.find((c) => c.id === editandoId)
    if (!criterio) return
    const nuevos: ErroresCriterio = {
      nombre: validarNombreCriterio(borrador.nombre),
      indicadores: criterio.niveles.map((_, i) => validarIndicador(borrador.indicadores[i] ?? "")),
    }
    setErrores(nuevos)
    if (nuevos.nombre || nuevos.indicadores.some(Boolean)) return
    actualizar.mutate(
      {
        unidadId: unidad.id,
        criterioId: criterio.id,
        criterio: {
          nombre: borrador.nombre.trim(),
          niveles: criterio.niveles.map((n, i) => ({ ...n, descripcion: borrador.indicadores[i].trim() })),
        },
      },
      {
        onSuccess: () => {
          notify(SUCCESS_MESSAGES.criterioUnidad.updated)
          setEditandoId(null)
        },
        onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
      },
    )
  }, [actualizar, borrador, criterios, editandoId, notify, unidad.id])

  const edicion = useMemo<EdicionCriterio>(
    () => ({
      editandoId,
      borrador,
      errores,
      guardando: actualizar.isPending || soloEnLinea.disabled,
      onNombre: (nombre) => setBorrador((b) => ({ ...b, nombre })),
      onIndicador: (indice, valor) =>
        setBorrador((b) => ({ ...b, indicadores: b.indicadores.map((v, i) => (i === indice ? valor : v)) })),
      onGuardar: guardar,
      onCancelar: () => setEditandoId(null),
    }),
    [editandoId, borrador, errores, actualizar.isPending, soloEnLinea.disabled, guardar],
  )

  function confirmarEliminar() {
    if (!eliminando) return
    eliminar.mutate(
      { unidadId: unidad.id, criterioId: eliminando.id },
      {
        onSuccess: () => {
          notify(SUCCESS_MESSAGES.criterioUnidad.deleted)
          setEliminando(null)
        },
        onError: (e) => {
          setEliminando(null)
          notify(getErrorMessage(e), { variant: "error" })
        },
      },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">
          <TituloConAyuda
            titulo={`Criterios de ${rotulo.toLowerCase()}`}
            ayuda="Cada criterio se describe en todos los niveles de la escala de valoración; las actividades de la unidad usan estos criterios."
          />
        </h4>
        <div className="flex flex-wrap items-center gap-4">
          <RadioGroup
            value={filtro}
            onValueChange={(v) => setFiltro(v as Filtro)}
            className="flex w-auto flex-row items-center gap-4"
            aria-label="Criterios a mostrar"
          >
            <Label className="flex items-center gap-2 text-sm font-normal">
              <RadioGroupItem value="todos" />
              Todos
            </Label>
            <Label className="flex items-center gap-2 text-sm font-normal">
              <RadioGroupItem value="mios" />
              Solo los míos
            </Label>
          </RadioGroup>
          {puedeCrear && (
            <Button
              type="button"
              color="primary"
              size="sm"
              disabled={sinEscala || soloEnLinea.disabled}
              title={soloEnLinea.tooltip ?? undefined}
              onClick={() => setAgregando(true)}
            >
              <ControlPointIcon data-icon="inline-start" />
              Agregar criterio
            </Button>
          )}
        </div>
      </div>
      {sinEscala && <SinEscalaAviso />}
      <EdicionCriterioProvider value={edicion}>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={() => void refetch()}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage={
            filtro === "mios" ? "No ha creado criterios en esta unidad." : `Esta ${rotulo.toLowerCase()} no tiene criterios definidos.`
          }
        />
      </EdicionCriterioProvider>
      <div className="flex justify-end">
        <DataTableViewOptions table={table} />
      </div>

      {puedeCrear && <DialogAgregarCriterio unidadId={unidad.id} open={agregando} onOpenChange={setAgregando} />}

      <AlertDialog open={eliminando != null} onOpenChange={(abierto) => !abierto && !eliminar.isPending && setEliminando(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar criterio</AlertDialogTitle>
            <AlertDialogDescription>
              {`¿Eliminar el criterio «${eliminando?.nombre ?? ""}» de la rúbrica?`}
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
              onClick={confirmarEliminar}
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
