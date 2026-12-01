import { useState, type ReactNode } from "react"

import { TableScreenBody, TableScreenHeader, TableScreenToolbar } from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import type { AccionesTiempo } from "@/features/gestion-estudiantil/convivencia/components/cabecera-convivencia"
import {
  exportarTiempo,
  useAccesoTiempoQuery,
  useBalanceTiempoQuery,
  useEstablecimientoTiempo,
  useLlamadosTiempoQuery,
  useMapaTiempoQuery,
  useSemanasTiempoQuery,
} from "@/features/gestion-estudiantil/convivencia/tiempo/api/use-tiempo"
import { BarraFiltrosTiempo } from "@/features/gestion-estudiantil/convivencia/tiempo/components/filtros-tiempo"
import { BloqueBalance } from "@/features/gestion-estudiantil/convivencia/tiempo/components/bloque-balance"
import { BloqueLlamados } from "@/features/gestion-estudiantil/convivencia/tiempo/components/bloque-llamados"
import { BloqueMapa } from "@/features/gestion-estudiantil/convivencia/tiempo/components/bloque-mapa"
import { BloqueSemanas } from "@/features/gestion-estudiantil/convivencia/tiempo/components/bloque-semanas"
import { BloqueTiempo } from "@/features/gestion-estudiantil/convivencia/tiempo/components/bloque-tiempo"
import { DialogParametrosTiempo } from "@/features/gestion-estudiantil/convivencia/tiempo/components/dialog-parametros-tiempo"
import { useFiltrosTiempo } from "@/features/gestion-estudiantil/convivencia/tiempo/hooks/use-filtros-tiempo"

interface Props {
  cabecera: (tiempo: AccionesTiempo) => ReactNode
}

const AYUDAS = {
  semanas:
    "Situaciones de convivencia por semana y tipo. Las semanas se cuentan por la fecha de los hechos; si no se conoce, por la fecha de conocimiento.",
  llamados: "Estudiantes que superan el número de situaciones definido en Parámetros dentro del período elegido.",
  mapa: "Situaciones según el día de la semana y la franja de dos horas de la hora de los hechos.",
  balance: "Por grupo: situaciones y anotaciones negativas frente a anotaciones positivas y reconocimientos. No muestra estudiantes ni autores.",
}

/** «En el tiempo» (G.2.TIE.*): los bloques salen del `acceso` del servidor; el menú solo confirma el permiso. */
export function TabEnElTiempo({ cabecera }: Props) {
  const { notify } = useNotify()
  const est = useEstablecimientoTiempo()
  const acceso = useAccesoTiempoQuery(est)
  const a = acceso.data
  const detalle = useMenuPermission("CONVIVENCIA_TIEMPO_DETALLE")
  const parametros = useMenuPermission("CONVIVENCIA_TIEMPO_PARAM")
  const f = useFiltrosTiempo(a)
  const [parametrosAbierto, setParametrosAbierto] = useState(false)
  const [exportando, setExportando] = useState(false)

  const semanas = useSemanasTiempoQuery(est, f.efectivos, a?.ve_semanas === true)
  const llamados = useLlamadosTiempoQuery(est, f.efectivos, a?.ve_llamados === true && detalle.puedeVer)
  const mapa = useMapaTiempoQuery(est, f.efectivos, a?.ve_mapa === true)
  const balance = useBalanceTiempoQuery(est, f.efectivos, a?.ve_balance === true)

  const onExportar = async () => {
    if (est == null) return
    setExportando(true)
    const r = await exportarTiempo(est, f.efectivos)
    setExportando(false)
    notify(r.message, r.status === "error" ? { variant: "error" } : undefined)
  }

  const acciones: AccionesTiempo = {
    puedeVerParametros: a?.puede_ver_parametros === true && parametros.puedeVer,
    puedeExportar: a?.puede_exportar === true,
    exportando,
    onParametros: () => setParametrosAbierto(true),
    onExportar,
  }

  // Territorial: solo cifras agregadas y sin filtros de sede o jornada.
  const conFiltros = a != null && a.modo !== "TERRITORIAL"
  const vacio =
    semanas.data != null &&
    semanas.data.every((s) => !s.total && !s.tipo_i && !s.tipo_ii_etiqueta && !s.tipo_iii_etiqueta) &&
    (a?.ve_llamados !== true || (llamados.data?.length ?? 0) === 0)

  return (
    <>
      <TableScreenHeader>
        {cabecera(acciones)}
        <TableScreenToolbar>{conFiltros ? <BarraFiltrosTiempo f={f} /> : <span />}</TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-4 px-(--screen-spacing) pb-6">
          {acceso.isError ? (
            <p className="py-10 text-center text-sm text-red" role="alert">
              No se pudo cargar la vista de convivencia en el tiempo.
            </p>
          ) : a == null ? null : vacio ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              No hay situaciones de convivencia en el período elegido.
            </p>
          ) : (
            <>
              {a.ve_semanas && (
                <BloqueTiempo
                  titulo="Situaciones por semana"
                  ayuda={AYUDAS.semanas}
                  pending={semanas.isPending}
                  error={semanas.error}
                  onRetry={() => semanas.refetch()}
                >
                  <BloqueSemanas filas={semanas.data ?? []} acceso={a} />
                </BloqueTiempo>
              )}
              {a.ve_llamados && detalle.puedeVer && (
                <BloqueTiempo
                  titulo="Estudiantes con llamados repetidos"
                  ayuda={AYUDAS.llamados}
                  pending={llamados.isPending}
                  error={llamados.error}
                  onRetry={() => llamados.refetch()}
                  nota={llamados.data ? `${llamados.data.length} ${llamados.data.length === 1 ? "estudiante" : "estudiantes"}` : undefined}
                >
                  <BloqueLlamados filas={llamados.data ?? []} />
                </BloqueTiempo>
              )}
              {a.ve_mapa && (
                <BloqueTiempo
                  titulo="Mapa de calor"
                  ayuda={AYUDAS.mapa}
                  pending={mapa.isPending}
                  error={mapa.error}
                  onRetry={() => mapa.refetch()}
                >
                  <BloqueMapa filas={mapa.data ?? []} />
                </BloqueTiempo>
              )}
              {a.ve_balance && (
                <BloqueTiempo
                  titulo="Balance con anotaciones positivas"
                  ayuda={AYUDAS.balance}
                  pending={balance.isPending}
                  error={balance.error}
                  onRetry={() => balance.refetch()}
                >
                  <BloqueBalance filas={balance.data ?? []} />
                </BloqueTiempo>
              )}
            </>
          )}
        </div>
      </TableScreenBody>
      <DialogParametrosTiempo
        open={parametrosAbierto}
        onOpenChange={setParametrosAbierto}
        establecimiento={est}
        puedeEditar={a?.puede_editar_parametros === true && parametros.puedeEditar}
      />
    </>
  )
}
