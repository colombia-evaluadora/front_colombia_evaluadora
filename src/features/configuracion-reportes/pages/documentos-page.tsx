import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { SelectOpciones } from "@/components/select-opciones"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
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
 * Documentos (R.1.LIS.1 a 3; informe 4.2): los documentos configurables del establecimiento con su estado. El
 * Administrador y el Gestor administrativo configuran; el Superadministrador solo consulta y elige el establecimiento.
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
  const { search, filtrar, elegirEstablecimiento, paginar } = useDocumentosFiltros()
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
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = useDocumentosQuery(params, !permiso.isLoading && (!soloLectura || establecimiento != null))
  const hayFiltros = Boolean(params.buscar || params.modulo || params.estado)

  const irAConfigurar = (d: DocumentoResumen) =>
    navigate({
      to: paths.app.configuracionReportesDocumentoConfigurar.getHref(d.id),
      search: { nombre: d.nombre, ...(establecimiento != null ? { establecimiento } : {}) },
    })

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            soloLectura && establecimientos.data?.length ? (
              <SelectOpciones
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
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            Documentos
            {soloLectura ? (
              <Badge variant="soft" color="neutral">
                Solo lectura
              </Badge>
            ) : null}
          </span>
        </TableScreenTitle>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="documentos-buscar"
            label="Buscar por documento"
            buscar={params.buscar}
            filtros={[
              { clave: "modulo", label: "Módulo", opciones: OPCIONES_MODULO },
              { clave: "estado", label: "Estado", opciones: OPCIONES_ESTADO },
            ]}
            valores={{ modulo: params.modulo, estado: params.estado }}
            onCambiar={filtrar}
          />
        </TableScreenToolbar>
      </TableScreenHeader>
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
