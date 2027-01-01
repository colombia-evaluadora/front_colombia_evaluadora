"use no memo"

import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { paths } from "@/config/paths"
import { FileTextIcon, InfoIcon, PencilIcon } from "@/components/ui/icons"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import { gestionAcademicaReferentesCurricularesDetalleRoute } from "@/router"
import { useCurricularReferenceQuery } from "@/features/academic-management/curricular-references/api/query/use-curricular-reference"
import {
  curricularReferenceStatusBadge,
  curricularReferenceStatusLabel,
  formatLastModifiedDate,
  nombreVisible,
} from "@/features/academic-management/curricular-references/api/ui-mappings"
import { ManageCurricularReferenceDialog } from "@/features/academic-management/curricular-references/components/dialogs/dialog-manage"
import { useEducationLevelsQuery } from "@/features/academic-management/curricular-references/api/query/use-education-levels"
import { useEvaluationTypesQuery, usePedagogicalApproachesQuery } from "@/features/academic-management/curricular-references/api/query/catalogos-lista-valor"
import { formatPersonShort } from "@/features/academic-management/commons/utils/persona"
import { TabStatements } from "@/features/academic-management/curricular-references/components/statements/tab-statements"
import type { CurricularReference } from "@/features/academic-management/curricular-references/api/types/curricular-reference"

const PANEL_CLASS =
  "rounded-lg border bg-background p-3"

function Chips({ items }: { items: { id: number; name: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Badge
          key={item.id}
          variant="soft"
          color="muted"
          className="rounded-full px-2.5 py-0.5 text-xs normal-case tracking-normal"
        >
          {/* Como nodo: el Badge pasa a minúsculas los textos sueltos. */}
          <span>{nombreVisible(item.name)}</span>
        </Badge>
      ))}
    </div>
  )
}

// A.1.GES.1: lectura de la configuración del referente, en la ficha de datos del proyecto.
function GeneralInfoTab({ reference }: { reference: CurricularReference }) {
  const modifiedAt = formatLastModifiedDate(reference.lastModifiedAt)
  const modified = [modifiedAt, formatPersonShort(reference.lastModifiedBy)].filter(Boolean).join(" · ")
  const datos: DatoFicha[] = [
    { etiqueta: "Enfoque pedagógico", valor: reference.pedagogicalApproach?.name || "—" },
    { etiqueta: "Tipo de evaluación", valor: reference.evaluationType?.name || "—" },
    {
      etiqueta: "Áreas o dimensiones",
      valor: reference.areas.length === 0 ? "—" : <Chips items={reference.areas} />,
      ancho: true,
    },
    { etiqueta: "Rótulo de Nivel 1", valor: reference.level1 || "—" },
    { etiqueta: "Rótulo de Nivel 2", valor: reference.level2 || "—" },
    { etiqueta: "Rótulo de Área", valor: reference.areaLabel || "—" },
    { etiqueta: "Rótulo de Secuencia de Actividades", valor: reference.instrument || "—" },
    { etiqueta: "Rótulo de Ejecución", valor: reference.executionLabel || "—" },
    {
      // Derivado de los componentes de Nivel 1: vacío = aún sin contenido.
      etiqueta: "Grados vinculados",
      valor: reference.gradosVinculados.length === 0 ? "—" : <Chips items={reference.gradosVinculados} />,
    },
    {
      etiqueta: "Información adicional de la Secuencia de Actividades",
      valor: reference.instrumentDescription || "—",
      ancho: true,
    },
    { etiqueta: "Normatividad", valor: reference.regulation || "—", ancho: true },
    { etiqueta: "Última modificación", valor: modified || "—" },
  ]
  return <FichaDatos datos={datos} />
}

export function CurricularReferenceDetailPage() {
  return (
    <NoticeProvider>
      <CurricularReferenceDetailPageContent />
    </NoticeProvider>
  )
}

function CurricularReferenceDetailPageContent() {
  const { curricularReferenceId } = gestionAcademicaReferentesCurricularesDetalleRoute.useParams()
  const id = Number(curricularReferenceId)

  // Con un id que no es número la consulta ni se lanza y quedaría «cargando».
  const idValido = Number.isSafeInteger(id) && id > 0
  const { data: reference, isPending, isError, error } = useCurricularReferenceQuery(idValido ? id : NaN)
  const [editorOpen, setEditorOpen] = useState(false)
  const soloEnLinea = useOnlineOnly()
  const { puedeEditar } = useMenuPermission("REFERENTES_CURRICULARES")
  const navigate = useNavigate()

  const { data: educationLevels = [] } = useEducationLevelsQuery()
  const { data: pedagogicalApproaches = [] } = usePedagogicalApproachesQuery()
  const { data: evaluationTypes = [] } = useEvaluationTypesQuery()

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Referentes curriculares"
          // Conserva los filtros del listado al volver.
          onVolver={() => navigate({ to: paths.app.gestionAcademicaReferentesCurriculares.getHref(), search: (prev: Record<string, unknown>) => prev } as never)}
        >
          Detalle del referente
        </TableScreenTitle>
      </TableScreenHeader>

      <TableScreenBody>
        <NoticeOutlet className="mb-4" />
        {idValido && isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : isError || !reference ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-6 text-center text-sm text-muted-foreground">
            {isError ? getErrorMessage(error) : "No se encontró el referente curricular."}
            <Button
              type="button"
              variant="outline"
              color="neutral"
              size="sm"
              onClick={() => navigate({ to: paths.app.gestionAcademicaReferentesCurriculares.getHref() })}
            >
              Ir al listado de referentes
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 text-sm">
            <div className="relative">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="max-w-full pr-10 font-heading text-lg font-bold break-words">
                  {reference.name}
                </h2>
                {reference.educationLevels.map((level) => (
                  <Badge
                    key={level.id}
                    variant="soft"
                    color="muted"
                    className="rounded-full px-3 py-1 text-sm normal-case tracking-normal"
                  >
                    <span>{nombreVisible(level.name)}</span>
                  </Badge>
                ))}
                <Badge
                  {...curricularReferenceStatusBadge(reference.active)}
                  className="rounded-full px-3 py-1 text-sm normal-case tracking-normal"
                >
                  {curricularReferenceStatusLabel(reference.active)}
                </Badge>
              </div>
              {reference.description ? (
                <p className="mt-2 max-w-full pr-10 text-sm break-words text-muted-foreground">
                  {reference.description}
                </p>
              ) : null}

              {puedeEditar ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span className="absolute top-0 right-0 inline-flex" />
                  }
                >
                  <Button
                    type="button"
                    variant="outline"
                    color="neutral"
                    size="sm"
                    disabled={soloEnLinea.disabled}
                    onClick={() => setEditorOpen(true)}
                  >
                    <PencilIcon data-icon="inline-start" />
                    Editar
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{soloEnLinea.tooltip ?? "Editar referente curricular"}</TooltipContent>
              </Tooltip>
              ) : null}
            </div>

            <Tabs defaultValue="general">
              <TabsList>
                <TabsTrigger value="general">
                  <span className="inline-flex items-center gap-1.5">
                    <InfoIcon />
                    Información general
                  </span>
                </TabsTrigger>
                {reference.level1 ? (
                  <TabsTrigger value="level1">
                    <span className="inline-flex max-w-48 items-center gap-1.5">
                      <FileTextIcon className="shrink-0" />
                      <span className="truncate" title={reference.level1}>
                        {reference.level1}
                      </span>
                    </span>
                  </TabsTrigger>
                ) : null}
              </TabsList>
              <TabsContent value="general" className={PANEL_CLASS}>
                <GeneralInfoTab reference={reference} />
              </TabsContent>
              {reference.level1 ? (
                <TabsContent value="level1" className={PANEL_CLASS}>
                  <TabStatements reference={reference} />
                </TabsContent>
              ) : null}
            </Tabs>

            <ManageCurricularReferenceDialog
              // Cada referente con su formulario: al pasar a otro no se arrastran los valores del anterior.
              key={id}
              open={editorOpen}
              onOpenChange={setEditorOpen}
              curricularReferenceId={id}
              educationLevels={educationLevels}
              pedagogicalApproaches={pedagogicalApproaches}
              evaluationTypes={evaluationTypes}
            />
          </div>
        )}
      </TableScreenBody>
    </TableScreen>
  )
}
