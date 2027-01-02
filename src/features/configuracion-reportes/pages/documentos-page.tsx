import { useEffect, useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { SelectOpciones } from "@/components/select-opciones"
import { TableScreen, TableScreenBody, TableScreenToolbar } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useDocumentosQuery } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import { useEstablecimientosOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-establecimientos-opciones-query"
import {
  ESTADOS_DOCUMENTO,
  ETIQUETA_ESTADO_DOCUMENTO,
  MODULOS_DOCUMENTO,
  type DocumentoResumen,
  type DocumentosParams,
} from "@/features/configuracion-reportes/api/types"
import { CabeceraDocumentos } from "@/features/configuracion-reportes/components/cabecera-documentos"
import { EncabezadoPieContenido } from "@/features/configuracion-reportes/components/encabezado-pie-contenido"
import { DialogRestablecerDocumento } from "@/features/configuracion-reportes/components/dialog-restablecer-documento"
import { DialogVistaPrevia } from "@/features/configuracion-reportes/components/dialog-vista-previa"
import { TablaDocumentos } from "@/features/configuracion-reportes/components/tabla-documentos"
import { useDocumentosFiltros } from "@/features/configuracion-reportes/hooks/use-documentos-filtros"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"

const OPCIONES_MODULO = MODULOS_DOCUMENTO.map((m) => ({ value: m, label: m }))
const OPCIONES_ESTADO = ESTADOS_DOCUMENTO.map((e) => ({
  value: e,
  label: ETIQUETA_ESTADO_DOCUMENTO[e],
}))

/**
 * Documentos (R.1.LIS.1 a 3 y R.1.ENC; informe 4.2): los documentos configurables del establecimiento con su estado y, en la
 * pestaña Encabezado y pie, el encabezado y pie de sus documentos. El Administrador y el Gestor administrativo configuran; el Superadministrador solo consulta y elige el establecimiento.
 */
export function DocumentosPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <DocumentosContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function DocumentosContent() {
  const navigate = useNavigate()
  const permiso = useMenuPermission("CONFIG_REPORTES_DOCUMENTOS")
  const soloLectura = !permiso.isLoading && permiso.puedeVer && !permiso.puedeEditar
  const { search, filtrar, elegirEstablecimiento, paginar, ordenar, elegirPestana } = useDocumentosFiltros()
  const establecimientos = useEstablecimientosOpcionesQuery(soloLectura)
  const [vistaPrevia, setVistaPrevia] = useState<DocumentoResumen | null>(null)
  const [aRestablecer, setARestablecer] = useState<DocumentoResumen | null>(null)

  // Solo el Superadministrador elige establecimiento; los demás ven el suyo y el back lo resuelve.
  const establecimiento = soloLectura ? (search.establecimiento ?? establecimientos.data?.[0]?.id ?? null) : null
  const params: DocumentosParams = {
    buscar: search.buscar ?? "",
    modulo: search.modulo ?? "",
    estado: search.estado ?? "",
    establecimiento,
    orden: search.orden,
    desc: search.desc,
    page: search.page,
    pageSize: search.pageSize,
  }
  const pestana = search.pestana ?? "DOCUMENTOS"
  const listo = !permiso.isLoading && (!soloLectura || establecimiento != null)
  const q = useDocumentosQuery(params, listo && pestana === "DOCUMENTOS")
  const hayFiltros = Boolean(params.buscar || params.modulo || params.estado)

  // El total llega en las filas: una página fuera de rango viene vacía y sin total, así que se vuelve a la primera.
  const fueraDeRango = params.page > 0 && !q.isPlaceholderData && q.data?.rows.length === 0
  useEffect(() => {
    if (fueraDeRango) paginar({ page: 0 })
  }, [fueraDeRango, paginar])

  const selector =
    soloLectura && establecimientos.data?.length ? (
      <SelectOpciones
        variant="outlined"
        id="documentos-establecimiento"
        aria-label="Establecimiento"
        className="w-64"
        opciones={establecimientos.data.map((e) => ({
          value: String(e.id),
          label: e.nombre,
        }))}
        value={establecimiento != null ? String(establecimiento) : ""}
        onValueChange={(v) => elegirEstablecimiento(v ? Number(v) : null)}
      />
    ) : undefined

  if (pestana === "ENCABEZADO") {
    return (
      <EncabezadoPieContenido
        referencia={{ establecimiento }}
        habilitado={listo}
        soloLectura={soloLectura}
        selector={selector}
        onPestana={elegirPestana}
      />
    )
  }

  const irAConfigurar = (d: DocumentoResumen) =>
    navigate({
      to: paths.app.configuracionReportesDocumentoConfigurar.getHref(d.id),
      search: {
        nombre: d.nombre,
        ...(establecimiento != null ? { establecimiento } : {}),
        lista: {
          buscar: search.buscar,
          modulo: search.modulo,
          estado: search.estado,
          orden: search.orden,
          desc: search.desc,
          page: search.page,
          pageSize: search.pageSize,
        },
      },
    })

  return (
    <>
      <CabeceraDocumentos pestana="DOCUMENTOS" onPestana={elegirPestana} soloLectura={soloLectura} acciones={selector}>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="documentos-buscar"
            label="Buscar por documento"
            buscar={params.buscar}
            filtros={[
              { clave: "modulo", termino: "módulo", label: "Módulo", opciones: OPCIONES_MODULO },
              { clave: "estado", label: "Estado", opciones: OPCIONES_ESTADO },
            ]}
            valores={{ modulo: params.modulo, estado: params.estado }}
            onCambiar={filtrar}
          />
        </TableScreenToolbar>
      </CabeceraDocumentos>
      <TableScreenBody>
        <TablaDocumentos
          datos={q.data}
          isPending={q.isPending}
          isError={q.isError}
          error={q.error}
          onRetry={() => void q.refetch()}
          page={params.page}
          pageSize={params.pageSize}
          onPage={(page) => paginar({ page })}
          onPageSize={(pageSize) => paginar({ pageSize, page: 0 })}
          orden={params.orden}
          desc={params.desc}
          onOrdenar={ordenar}
          hayFiltros={hayFiltros}
          onConfigurar={irAConfigurar}
          onVistaPrevia={setVistaPrevia}
          onRestablecer={setARestablecer}
        />
      </TableScreenBody>
      {vistaPrevia && (
        <DialogVistaPrevia documento={{ id: vistaPrevia.id, nombre: vistaPrevia.nombre, establecimiento }} onClose={() => setVistaPrevia(null)} />
      )}
      {aRestablecer && (
        <DialogRestablecerDocumento documento={{ id: aRestablecer.id, nombre: aRestablecer.nombre, establecimiento }} onClose={() => setARestablecer(null)} />
      )}
    </>
  )
}
