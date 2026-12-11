import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { LockIcon, LockOpenIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"

import { useCicloQuery } from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import type { PestanaCiclo } from "@/features/evaluacion-desempeno/api/schema"
import type { CicloDetalle } from "@/features/evaluacion-desempeno/api/types"
import { AvanceCiclo } from "@/features/evaluacion-desempeno/components/ciclos/avance-ciclo"
import { DialogCerrarCiclo, DialogReabrirCiclo } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { EstadoCicloBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { ParticipantesTab } from "@/features/evaluacion-desempeno/components/ciclos/participantes-tab"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { desempenoCicloDetalleRoute } from "@/router"

/**
 * Detalle del ciclo (D.1.CIC.5) con la pestaña Participantes (D.1.PAR.1). El avance y las cantidades por estado no
 * llevan nombres ni calificaciones (Regla 3); los participantes, con nombres, solo los ve quien administra el
 * establecimiento del ciclo. La entidad territorial entra desde «Ciclos de los establecimientos» y ve el avance.
 */
export function CicloDetallePage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <DetalleContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function DetalleContent() {
  const { id } = desempenoCicloDetalleRoute.useParams()
  const navigate = useNavigate()
  const q = useCicloQuery(Number(id))
  const volver = () => navigate({ to: paths.app.desempenoCiclos.getHref(), search: { page: 0, pageSize: 50 } })

  if (!q.data) {
    return (
      <>
        <TableScreenHeader>
          <TableScreenTitle ruta="Ciclos" onVolver={volver}>
            Detalle del ciclo
          </TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>{q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
      </>
    )
  }
  return <Detalle ciclo={q.data} volver={volver} />
}

function Detalle({ ciclo, volver }: { ciclo: CicloDetalle; volver: () => void }) {
  const search = desempenoCicloDetalleRoute.useSearch()
  const navigate = desempenoCicloDetalleRoute.useNavigate()
  const [dialogo, setDialogo] = useState<"cerrar" | "reabrir" | null>(null)
  const pestana: PestanaCiclo = ciclo.puedeVerParticipantes ? (search.pestana ?? "avance") : "avance"

  const nombre = ciclo.tipo === "RECTORES" ? `Ciclo de rectores ${ciclo.anio}` : `Ciclo ${ciclo.anio}`
  // La entidad territorial ve ciclos de varios establecimientos: el título dice de cuál.
  const titulo = `${nombre} · Calendario ${ciclo.calendario}${!ciclo.puedeVerParticipantes && ciclo.establecimiento ? ` — ${ciclo.establecimiento}` : ""}`

  const accion = ciclo.puedeReabrir ? (
    <Button size="sm" variant="outline" color="neutral" onClick={() => setDialogo("reabrir")}>
      <LockOpenIcon data-icon="inline-start" />
      Reabrir ciclo
    </Button>
  ) : ciclo.puedeVerParticipantes ? (
    <Button size="sm" variant="outline" color="neutral" disabled={!ciclo.puedeCerrar} onClick={() => setDialogo("cerrar")}>
      <LockIcon data-icon="inline-start" />
      Cerrar ciclo
    </Button>
  ) : null

  const cabecera = (
    <>
      <TableScreenTitle ruta="Ciclos" onVolver={volver} action={accion}>
        <span className="flex flex-wrap items-center gap-3">
          {titulo}
          <EstadoCicloBadge estado={ciclo.estado} />
        </span>
      </TableScreenTitle>
      {ciclo.puedeVerParticipantes ? (
        <TableScreenTabs>
          <Tabs
            value={pestana}
            onValueChange={(v) => navigate({ search: { pestana: v as PestanaCiclo, page: 0, pageSize: search.pageSize }, replace: true })}
          >
            <TabsList className="border-b-0" aria-label="Secciones del ciclo">
              <TabsTrigger value="avance">Avance</TabsTrigger>
              <TabsTrigger value="participantes">Participantes</TabsTrigger>
            </TabsList>
          </Tabs>
        </TableScreenTabs>
      ) : null}
    </>
  )

  return (
    <>
      {pestana === "participantes" ? (
        <ParticipantesTab ciclo={ciclo} cabecera={cabecera} />
      ) : (
        <>
          <TableScreenHeader>
            {cabecera}
            <NoticeOutlet className="mx-(--screen-spacing) mt-4" />
          </TableScreenHeader>
          <TableScreenBody>
            <AvanceCiclo ciclo={ciclo} />
          </TableScreenBody>
        </>
      )}
      {dialogo === "cerrar" && <DialogCerrarCiclo ciclo={ciclo} onClose={() => setDialogo(null)} />}
      {dialogo === "reabrir" && <DialogReabrirCiclo ciclo={ciclo} onClose={() => setDialogo(null)} />}
    </>
  )
}
