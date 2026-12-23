import { useState, type ReactNode } from "react"
import { useNavigate } from "@tanstack/react-router"

import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTabs,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { ClipboardTextIcon, ControlPointIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"

import { useCiclosEstablecimientosQuery, useCiclosQuery } from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import { useContextoDesempenoQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import type { PestanaCiclos } from "@/features/evaluacion-desempeno/api/schema"
import type { CicloResumen, CiclosParams, EstadoCiclo } from "@/features/evaluacion-desempeno/api/types"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { CicloRectoresTab } from "@/features/evaluacion-desempeno/components/ciclos/ciclo-rectores-tab"
import { DialogAbrirCiclo, DialogCerrarCiclo, DialogReabrirCiclo } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { TablaCiclos } from "@/features/evaluacion-desempeno/components/ciclos/tabla-ciclos"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { useCalendarios, useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { desempenoCiclosRoute } from "@/router"

/** Años del filtro Año: desde el primer ciclo del sistema (2024) hasta el actual. */
const opcionesAnio = () => {
  const actual = new Date().getFullYear()
  return Array.from({ length: Math.max(actual - 2023, 1) }, (_, i) => String(actual - i)).map((a) => ({ value: a, label: a }))
}

/**
 * Ciclos de Evaluación del Desempeño (D.1; informe, Sección 9). Una misma ruta con dos vistas, según el contexto de
 * la persona: el establecimiento ve sus ciclos (D.1.CIC.1) y la entidad territorial, los ciclos de los
 * establecimientos y el ciclo de rectores (D.1.REC.1 y 2). Siempre solo cantidades: nunca nombres ni calificaciones
 * en los listados de ciclos (Regla 3).
 */
export function CiclosDesempenoPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <CiclosContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function CiclosContent() {
  const contexto = useContextoDesempenoQuery()
  if (!contexto.data) {
    return (
      <>
        <TableScreenHeader>
          <TableScreenTitle>Ciclos de evaluación</TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>{contexto.isError ? <ErrorNoticeBanner error={contexto.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
      </>
    )
  }
  return contexto.data.nivel === "TERRITORIAL" ? (
    <VistaTerritorial puedeGestionar={contexto.data.puedeGestionarCiclos} />
  ) : (
    <CiclosEstablecimiento puedeGestionar={contexto.data.puedeGestionarCiclos} />
  )
}

/** Filtros de ciclos desde la URL (los mismos en las dos vistas). */
function useParamsCiclos(): [CiclosParams, (c: { buscar: string; valores: Record<string, string> }) => void, (p: { page?: number; pageSize?: number }) => void] {
  const search = desempenoCiclosRoute.useSearch()
  const navigate = desempenoCiclosRoute.useNavigate()
  const params: CiclosParams = {
    buscar: search.buscar ?? "",
    anio: search.anio ?? null,
    calendario: search.calendario ?? "",
    estado: search.estado ?? "",
    page: search.page,
    pageSize: search.pageSize,
  }
  const filtrar = ({ buscar, valores }: { buscar: string; valores: Record<string, string> }) =>
    navigate({
      search: (prev) => ({
        ...prev,
        buscar: buscar || undefined,
        anio: valores.anio ? Number(valores.anio) : undefined,
        calendario: valores.calendario || undefined,
        estado: (valores.estado || undefined) as EstadoCiclo | undefined,
        page: 0,
      }),
      replace: true,
    })
  const paginar = (p: { page?: number; pageSize?: number }) => navigate({ search: (prev) => ({ ...prev, ...p }), replace: true })
  return [params, filtrar, paginar]
}

// --- Vista del establecimiento (D.1.CIC.1 a 4) --------------------------------------------------------------

function CiclosEstablecimiento({ puedeGestionar }: { puedeGestionar: boolean }) {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const estados = useLista("ED_ESTADO_CICLO")
  const calendarios = useCalendarios()
  const [params, filtrar, paginar] = useParamsCiclos()
  const q = useCiclosQuery(params)
  const [abrir, setAbrir] = useState(false)
  const [aCerrar, setACerrar] = useState<CicloResumen | null>(null)
  const hayFiltros = Boolean(params.buscar || params.anio || params.calendario || params.estado)

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Ciclos de evaluación</TableScreenTitle>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="desempeno-ciclos-buscar"
            label="Buscar por año o calendario"
            buscar={params.buscar}
            filtros={[
              { clave: "anio", label: "Año", opciones: opcionesAnio() },
              { clave: "calendario", label: "Calendario", opciones: calendarios.opciones },
              { clave: "estado", label: "Estado", opciones: estados.opciones },
            ]}
            valores={{ anio: params.anio ? String(params.anio) : "", calendario: params.calendario, estado: params.estado }}
            onCambiar={filtrar}
          />
          <TableScreenActions>
            <Button
              size="sm"
              variant="outline"
              color="neutral"
              onClick={() => navigate({ to: paths.app.desempenoEncuestasCiclo.getHref(), search: { page: 0, pageSize: 10 } })}
            >
              <ClipboardTextIcon data-icon="inline-start" />
              Encuestas
            </Button>
            <Button size="sm" disabled={!puedeGestionar} onClick={() => setAbrir(true)}>
              <ControlPointIcon data-icon="inline-start" />
              Abrir ciclo
            </Button>
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <TablaCiclos
          territorial={false}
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
          accionCerrar
          accionReabrir={false}
          onVer={(c) => navigate({ to: paths.app.desempenoCicloDetalle.getHref(c.id), search: {} })}
          onCerrar={setACerrar}
          onReabrir={() => {}}
        />
      </TableScreenBody>
      {abrir && (
        <DialogAbrirCiclo
          onClose={() => setAbrir(false)}
          onAbierto={() => {
            setAbrir(false)
            notify("Ciclo abierto. Se generaron los participantes propuestos.", { variant: "success" })
          }}
        />
      )}
      {aCerrar && <DialogCerrarCiclo ciclo={aCerrar} onClose={() => setACerrar(null)} />}
    </>
  )
}

// --- Vista territorial (D.1.REC) ----------------------------------------------------------------------------

const PESTANAS: { value: PestanaCiclos; label: string }[] = [
  { value: "establecimientos", label: "Ciclos de los establecimientos" },
  { value: "rectores", label: "Ciclo de rectores" },
]

/**
 * Vista territorial: el Administrador territorial gestiona el ciclo de rectores y reabre ciclos; el Supervisor
 * territorial (y las demás funciones territoriales) solo consultan los ciclos de los establecimientos.
 */
function VistaTerritorial({ puedeGestionar }: { puedeGestionar: boolean }) {
  const search = desempenoCiclosRoute.useSearch()
  const navigate = desempenoCiclosRoute.useNavigate()
  const visibles = puedeGestionar ? PESTANAS : PESTANAS.slice(0, 1)
  const pestana: PestanaCiclos = puedeGestionar ? (search.pestana ?? "establecimientos") : "establecimientos"

  const tabs = (
    <Tabs value={pestana} onValueChange={(v) => navigate({ search: { pestana: v as PestanaCiclos, page: 0, pageSize: search.pageSize }, replace: true })}>
      <TabsList className="border-b-0" aria-label="Ciclos">
        {visibles.map((p) => (
          <TabsTrigger key={p.value} value={p.value}>
            {p.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )

  return pestana === "rectores" ? <CicloRectoresTab tabs={tabs} /> : <CiclosEstablecimientosTab tabs={tabs} puedeGestionar={puedeGestionar} />
}

function CiclosEstablecimientosTab({ tabs, puedeGestionar }: { tabs: ReactNode; puedeGestionar: boolean }) {
  const navigate = useNavigate()
  const estados = useLista("ED_ESTADO_CICLO")
  const [params, filtrar, paginar] = useParamsCiclos()
  const q = useCiclosEstablecimientosQuery(params)
  const [aReabrir, setAReabrir] = useState<CicloResumen | null>(null)
  const hayFiltros = Boolean(params.buscar || params.anio || params.estado)

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Ciclos — Ciclos de los establecimientos</TableScreenTitle>
        <TableScreenTabs>{tabs}</TableScreenTabs>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="desempeno-ciclos-establecimientos-buscar"
            label="Buscar por establecimiento"
            buscar={params.buscar}
            filtros={[
              { clave: "anio", label: "Año", opciones: opcionesAnio() },
              { clave: "estado", label: "Estado", opciones: estados.opciones },
            ]}
            valores={{ anio: params.anio ? String(params.anio) : "", estado: params.estado }}
            onCambiar={filtrar}
          />
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <TablaCiclos
          territorial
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
          accionCerrar={false}
          accionReabrir={puedeGestionar}
          onVer={(c) => navigate({ to: paths.app.desempenoCicloDetalle.getHref(c.id), search: {} })}
          onCerrar={() => {}}
          onReabrir={setAReabrir}
        />
      </TableScreenBody>
      {aReabrir && <DialogReabrirCiclo ciclo={aReabrir} onClose={() => setAReabrir(null)} />}
    </>
  )
}
