import { useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"

import { TableScreenActions, TableScreenBody } from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, PowerIcon, TrashIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useCambiarEstadoPlantilla, useEliminarPlantilla } from "@/features/configuracion-reportes/api/mutations/plantillas"
import { usePlantillasOpcionesQuery, usePlantillasQuery } from "@/features/configuracion-reportes/api/query/use-plantillas-query"
import {
  ESTADOS_PLANTILLA,
  ETIQUETA_ESTADO_PLANTILLA,
  ETIQUETA_ORIGEN_PLANTILLA,
  ORDEN_PLANTILLAS,
  ORIGENES_PLANTILLA,
  type ColumnaOrdenable,
  type PlantillaResumen,
  type PlantillasParams,
} from "@/features/configuracion-reportes/api/types-plantillas"
import { CabeceraPlantillas } from "@/features/configuracion-reportes/components/cabecera-plantillas"
import { TablaPlantillas } from "@/features/configuracion-reportes/components/tabla-plantillas"
import { usePlantillasFiltros } from "@/features/configuracion-reportes/hooks/use-plantillas-filtros"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { etiquetaModulo } from "@/features/configuracion-reportes/api/types"

const OPCIONES_ORIGEN = ORIGENES_PLANTILLA.map((o) => ({ value: o, label: ETIQUETA_ORIGEN_PLANTILLA[o] }))
const OPCIONES_ESTADO = ESTADOS_PLANTILLA.map((e) => ({ value: e, label: ETIQUETA_ESTADO_PLANTILLA[e] }))

const esOrdenable = (columna: string | undefined): columna is ColumnaOrdenable => Boolean(columna && columna in ORDEN_PLANTILLAS)

/** Pestaña Documentos de Plantillas base (R.2.DOC.1, 2 y CRE.1): el listado con sus filtros y las acciones por fila. */
export function PlantillasDocumentos() {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const permiso = useMenuPermission("CONFIG_REPORTES_PLANTILLAS")
  const { search, filtrar, elegirPestana } = usePlantillasFiltros()
  const opciones = usePlantillasOpcionesQuery()
  const cambiarEstado = useCambiarEstadoPlantilla()
  const eliminar = useEliminarPlantilla()
  const [dialogo, setDialogo] = useState<{ tipo: "inactivar" | "eliminar"; plantilla: PlantillaResumen } | null>(null)

  const params: PlantillasParams = {
    buscar: search.buscar ?? "",
    modulo: search.modulo ?? "",
    origen: search.origen ?? "",
    estado: search.estado ?? "",
    orden: esOrdenable(search.sortBy) ? search.sortBy : "",
    desc: search.sortDir === "desc",
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = usePlantillasQuery(params)

  const activar = (p: PlantillaResumen) =>
    cambiarEstado.mutate(
      { id: p.id, estado: "ACTIVO" },
      {
        onSuccess: () => notify(`«${p.nombre}» quedó Activo.`, { variant: "success" }),
        onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
      },
    )
  const cerrar = () => {
    cambiarEstado.reset()
    eliminar.reset()
    setDialogo(null)
  }

  return (
    <>
      <CabeceraPlantillas pestana="DOCUMENTOS" onPestana={elegirPestana}>
        <BuscadorFiltros
          id="plantillas-buscar"
          label="Buscar por documento"
          buscar={params.buscar}
          filtros={[
            { clave: "modulo", label: "Módulo", opciones: (opciones.data?.modulos ?? []).map((m) => ({ value: m, label: etiquetaModulo(m) })) },
            { clave: "origen", label: "Origen", opciones: OPCIONES_ORIGEN },
            { clave: "estado", label: "Estado", opciones: OPCIONES_ESTADO },
          ]}
          valores={{ modulo: params.modulo, origen: params.origen, estado: params.estado }}
          onCambiar={filtrar}
        />
        {permiso.puedeCrear && (
          <TableScreenActions>
            <Button size="sm" nativeButton={false} render={<Link to={paths.app.configuracionReportesPlantillaNueva.getHref()} />}>
              <ControlPointIcon data-icon="inline-start" />
              Nuevo documento
            </Button>
          </TableScreenActions>
        )}
      </CabeceraPlantillas>
      <TableScreenBody>
        <TablaPlantillas
          datos={q.data}
          isPending={q.isPending}
          error={q.error}
          onRetry={() => void q.refetch()}
          hayFiltros={Boolean(params.buscar || params.modulo || params.origen || params.estado)}
          permisos={permiso}
          onConfigurar={(p) =>
            void navigate({ to: paths.app.configuracionReportesPlantillaConfigurar.getHref(p.id), search: { nombre: p.nombre } })
          }
          onCambiarEstado={(p) => (p.puedeActivar ? activar(p) : setDialogo({ tipo: "inactivar", plantilla: p }))}
          onEliminar={(p) => setDialogo({ tipo: "eliminar", plantilla: p })}
        />
      </TableScreenBody>
      {dialogo?.tipo === "inactivar" && (
        <DialogoConfirmar
          titulo="Inactivar documento"
          accion="Inactivar"
          icono={<PowerIcon data-icon="inline-start" />}
          pendiente={cambiarEstado.isPending}
          error={cambiarEstado.error}
          onClose={cerrar}
          onConfirmar={() =>
            cambiarEstado.mutate(
              { id: dialogo.plantilla.id, estado: "INACTIVO" },
              {
                onSuccess: () => {
                  notify(`«${dialogo.plantilla.nombre}» quedó Inactivo.`, { variant: "success" })
                  cerrar()
                },
              },
            )
          }
        >
          <p>
            <strong>{dialogo.plantilla.nombre}</strong> dejará de ofrecerse. Los ya emitidos se conservan y se siguen verificando. Se puede volver a activar.
          </p>
        </DialogoConfirmar>
      )}
      {dialogo?.tipo === "eliminar" && (
        <DialogoConfirmar
          titulo="Eliminar documento"
          accion="Eliminar"
          icono={<TrashIcon data-icon="inline-start" />}
          destructiva
          pendiente={eliminar.isPending}
          error={eliminar.error}
          onClose={cerrar}
          onConfirmar={() =>
            eliminar.mutate(dialogo.plantilla.id, {
              onSuccess: () => {
                notify(`«${dialogo.plantilla.nombre}» se eliminó.`, { variant: "success" })
                cerrar()
              },
            })
          }
        >
          <p>
            Se eliminará <strong>{dialogo.plantilla.nombre}</strong> y lo que los establecimientos hayan ajustado de él.
          </p>
        </DialogoConfirmar>
      )}
    </>
  )
}
