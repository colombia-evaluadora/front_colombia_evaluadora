import { TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { coberturaInscritosRoute } from "@/router"

import { usePeriodosInscripcionesQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-reservas-cupo-query"
import type { PestanaInscripcion } from "@/features/coverage/inscripcion-reservas/api/schema"
import { ReservasCupoTable } from "@/features/coverage/inscripcion-reservas/components/table/reservas-cupo-table"
import { InscripcionesTable } from "@/features/coverage/inscripcion-reservas/components/table/inscripciones-table"
import { ConfiguracionTab } from "@/features/coverage/inscripcion-reservas/components/table/configuracion-tables"
import { SelectorEstablecimientoInscripcion } from "@/features/coverage/inscripcion-reservas/components/selector-establecimiento"
import {
  formatGrupoAdmision,
  useGrupoAdmisionQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"

const PESTANAS: { value: PestanaInscripcion; label: string }[] = [
  { value: "reservas", label: "Reservas de cupo" },
  { value: "inscripciones", label: "Inscripciones" },
  { value: "configuracion", label: "Configuración" },
]

/** Vista "Inscripción y reservas" (Cobertura Educativa, Sección 3). La gestión de la entidad territorial (3.10) está en PIGSE. */
export function InscripcionReservasPage() {
  const { tab = "reservas" } = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  const { data: periodos } = usePeriodosInscripcionesQuery()
  const { data: grupo } = useGrupoAdmisionQuery()
  const siguiente = periodos?.[0]

  // Reservas habla del período siguiente; Inscripciones, del grupo de admisión.
  const contexto =
    tab === "inscripciones"
      ? grupo && `Grupo: ${formatGrupoAdmision(grupo)}`
      : siguiente && `Período siguiente: ${siguiente.ciclo}`

  const encabezado = (
    <>
      <TableScreenTitle>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          Inscripción y reservas
          {contexto && (
            <Badge variant="soft" color="info" className="text-xs font-medium tracking-normal">
              {/* Fragmento y no string: el Badge no pasa a minúsculas «Anual · Ciclo 1». */}
              <>{contexto}</>
            </Badge>
          )}
        </span>
      </TableScreenTitle>
      <TableScreenTabs>
        <Tabs
          value={tab}
          onValueChange={(value) =>
            navigate({
              search: { tab: value === "reservas" ? undefined : (value as PestanaInscripcion) },
            })
          }
        >
          <TabsList className="border-b-0">
            {PESTANAS.map((p) => (
              <TabsTrigger key={p.value} value={p.value}>
                {p.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </TableScreenTabs>
      {/* Los filtros son del establecimiento anterior: solo queda la pestaña. */}
      <SelectorEstablecimientoInscripcion
        onCambio={() => navigate({ search: (prev) => ({ tab: prev.tab, conf: prev.conf }) })}
      />
    </>
  )

  if (tab === "reservas") return <ReservasCupoTable encabezado={encabezado} />
  if (tab === "inscripciones") return <InscripcionesTable encabezado={encabezado} />
  return <ConfiguracionTab encabezado={encabezado} />
}
