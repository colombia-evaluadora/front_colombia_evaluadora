import { useState } from "react"

import { TableScreenActions, TableScreenBody } from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, PowerIcon, TrashIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useEliminarModelo, useGuardarModelo } from "@/features/configuracion-reportes/api/mutations/modelos-graficos"
import { useModelosGraficosQuery } from "@/features/configuracion-reportes/api/query/use-modelos-graficos-query"
import { usePlantillasOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-plantillas-query"
import { ESTADOS_MODELO, ETIQUETA_ESTADO_PLANTILLA, type ModeloPlantilla, type ModelosParams } from "@/features/configuracion-reportes/api/types-plantillas"
import { CabeceraPlantillas } from "@/features/configuracion-reportes/components/cabecera-plantillas"
import { DialogModelo } from "@/features/configuracion-reportes/components/dialog-modelo"
import { TablaModelos } from "@/features/configuracion-reportes/components/tabla-modelos"
import { usePlantillasFiltros } from "@/features/configuracion-reportes/hooks/use-plantillas-filtros"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"

const OPCIONES_ESTADO = ESTADOS_MODELO.map((e) => ({ value: e, label: ETIQUETA_ESTADO_PLANTILLA[e] }))
const SI_NO = [
  { value: "S", label: "Sí" },
  { value: "N", label: "No" },
]

type Dialogo = { tipo: "formulario"; modelo: ModeloPlantilla | null } | { tipo: "inactivar" | "eliminar"; modelo: ModeloPlantilla } | null

/** Pestaña Modelos gráficos (R.2.MOD.1 a 3): el diseño de los documentos que se imprimen con uno, con su predeterminado. */
export function PlantillasModelos() {
  const { notify } = useNotify()
  const permiso = useMenuPermission("CONFIG_REPORTES_PLANTILLAS")
  const { search, filtrar, elegirPestana } = usePlantillasFiltros()
  const opciones = usePlantillasOpcionesQuery()
  const cambiarEstado = useGuardarModelo()
  const eliminar = useEliminarModelo()
  const [dialogo, setDialogo] = useState<Dialogo>(null)

  const params: ModelosParams = {
    buscar: search.buscar ?? "",
    estado: search.estado === "BORRADOR" ? "" : (search.estado ?? ""),
    predeterminado: search.predeterminado ?? "",
    enUso: search.enUso ?? "",
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = useModelosGraficosQuery(params)
  const cerrar = () => {
    cambiarEstado.reset()
    eliminar.reset()
    setDialogo(null)
  }
  const activar = (m: ModeloPlantilla) =>
    cambiarEstado.mutate(
      { id: m.id, estado: "ACTIVO" },
      {
        onSuccess: () => notify(`El modelo «${m.nombre}» quedó Activo.`, { variant: "success" }),
        onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
      },
    )

  return (
    <>
      <CabeceraPlantillas pestana="MODELOS" onPestana={elegirPestana}>
        <BuscadorFiltros
          id="modelos-buscar"
          label="Buscar por documento o modelo"
          buscar={params.buscar}
          filtros={[
            { clave: "estado", label: "Estado", opciones: OPCIONES_ESTADO },
            { clave: "predeterminado", label: "Predeterminado", opciones: SI_NO },
            { clave: "enUso", label: "En uso", opciones: SI_NO },
          ]}
          valores={{ estado: params.estado, predeterminado: params.predeterminado, enUso: params.enUso }}
          onCambiar={filtrar}
        />
        {permiso.puedeCrear && (
          <TableScreenActions>
            <Button type="button" size="sm" disabled={!opciones.data} onClick={() => setDialogo({ tipo: "formulario", modelo: null })}>
              <ControlPointIcon data-icon="inline-start" />
              Nuevo modelo
            </Button>
          </TableScreenActions>
        )}
      </CabeceraPlantillas>
      <TableScreenBody>
        <TablaModelos
          datos={q.data}
          isPending={q.isPending}
          error={q.error}
          onRetry={() => void q.refetch()}
          hayFiltros={Boolean(params.buscar || params.estado || params.predeterminado || params.enUso)}
          permisos={permiso}
          onModificar={(modelo) => setDialogo({ tipo: "formulario", modelo })}
          onCambiarEstado={(m) => (m.estado === "ACTIVO" ? setDialogo({ tipo: "inactivar", modelo: m }) : activar(m))}
          onEliminar={(modelo) => setDialogo({ tipo: "eliminar", modelo })}
        />
      </TableScreenBody>
      {dialogo?.tipo === "formulario" && (
        <DialogModelo modelo={dialogo.modelo} documentos={opciones.data?.documentosModelo ?? []} onClose={() => setDialogo(null)} />
      )}
      {dialogo?.tipo === "inactivar" && (
        <DialogoConfirmar
          titulo="Inactivar modelo"
          accion="Inactivar"
          icono={<PowerIcon data-icon="inline-start" />}
          destructiva
          pendiente={cambiarEstado.isPending}
          error={cambiarEstado.error}
          onClose={cerrar}
          onConfirmar={() =>
            cambiarEstado.mutate(
              { id: dialogo.modelo.id, estado: "INACTIVO" },
              {
                onSuccess: () => {
                  notify(`El modelo «${dialogo.modelo.nombre}» quedó Inactivo.`, { variant: "success" })
                  cerrar()
                },
              },
            )
          }
        >
          <p>
            <strong>{dialogo.modelo.nombre}</strong> dejará de ofrecerse para {dialogo.modelo.documento}. Los establecimientos que ya lo eligieron lo conservan.
          </p>
        </DialogoConfirmar>
      )}
      {dialogo?.tipo === "eliminar" && (
        <DialogoConfirmar
          titulo="Eliminar modelo"
          accion="Eliminar"
          icono={<TrashIcon data-icon="inline-start" />}
          destructiva
          pendiente={eliminar.isPending}
          error={eliminar.error}
          onClose={cerrar}
          onConfirmar={() =>
            eliminar.mutate(dialogo.modelo.id, {
              onSuccess: () => {
                notify(`El modelo «${dialogo.modelo.nombre}» se eliminó.`, { variant: "success" })
                cerrar()
              },
            })
          }
        >
          <p>
            Se eliminará el modelo <strong>{dialogo.modelo.nombre}</strong> de {dialogo.modelo.documento}.
          </p>
        </DialogoConfirmar>
      )}
    </>
  )
}
