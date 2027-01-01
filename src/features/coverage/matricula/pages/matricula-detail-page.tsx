import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useEffect } from "react"
import { Link } from "@tanstack/react-router"
import { MatriculaLecturaContext } from "@/features/coverage/matricula/components/forms/form-create-matricula/fields"
import { DetalleConBusqueda } from "@/components/busqueda-detalle"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MarcaComplementaria, MatriculaStatusBadge } from "@/features/coverage/matricula/components/insignias-matricula"
import { AGE_SITUATION_LABELS } from "@/features/coverage/shared/api/ui-mappings"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TabNotasHomologadas } from "@/features/coverage/matricula/components/notas-homologadas/tab-notas-homologadas"
import type { MatriculaStatus } from "@/features/coverage/matricula/api/types/matricula"
import { useConNotasHomologadas } from "@/features/coverage/matricula/hooks/use-con-notas-homologadas"
import { useMatriculaGradeLabel } from "@/features/coverage/matricula/hooks/use-matricula-grade-label"
import { SpinnerIcon, XIcon } from "@/components/ui/icons"
import { NoticeOutlet, NoticeProvider, useNotify } from "@/components/notice/notice-context"

import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { coberturaMatriculaDetalleRoute } from "@/router"
import { useMatriculaDetailQuery } from "@/features/coverage/matricula/api/query/use-matricula-detail-query"
import { useMatriculaFieldConfigQuery } from "@/features/coverage/matricula/api/query/use-matricula-field-config-query"
import { useEstablecimientoDeSede } from "@/features/coverage/matricula/api/query/use-establecimiento-de-sede"
import { useMatriculaCampusesQuery } from "@/features/coverage/matricula/api/query/use-matricula-campuses-query"
import { useMunicipalitiesQuery } from "@/features/establishment/institution/api/query/use-municipalities"
import { MatriculaFormBody } from "@/features/coverage/matricula/components/forms/matricula-form-body"
import { MatriculaSoportesSection } from "@/features/coverage/matricula/components/forms/form-create-matricula/soportes-section"
import { MatriculaToolbar } from "@/features/coverage/matricula/components/matricula-toolbar"
import type { DepartmentOption } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import { applyGradeFieldRules, buildMatriculaFieldSettings } from "@/features/coverage/matricula/utils/matricula-field-settings"
import { resolveMatriculaMunicipioDepartments } from "@/features/coverage/matricula/utils/matricula-form-defaults"

// Igual que el botón Editar del listado: una matrícula cerrada no se corrige.
const NOTAS_NO_EDITABLES: MatriculaStatus[] = ["Reubicado", "Promovido"]

export function MatriculaDetailPage() {
  return (
    <NoticeProvider>
      <MatriculaDetailPageContent />
    </NoticeProvider>
  )
}

function MatriculaDetailPageContent() {
  const { matriculaId } = coberturaMatriculaDetalleRoute.useParams()
  const { accion } = coberturaMatriculaDetalleRoute.useSearch()
  const gradeLabel = useMatriculaGradeLabel()
  const { notify } = useNotify()
  const { data, isPending, isError, error } = useMatriculaDetailQuery(matriculaId)
  const { puedeEditar: puedeEditarSoportes } = useMenuPermission("MATRICULA")
  // La configuración de campos es la del colegio de la sede de la matrícula.
  const colegio = useEstablecimientoDeSede({
    sedeId: data?.details?.sedeId,
    sedeNombre: data?.details?.academic.campus,
  })
  const restricciones = data?.details?.restricciones
  const conNotas = useConNotasHomologadas(matriculaId)
  const { data: catalogs } = useMatriculaCampusesQuery()
  const { data: municipalities = [] } = useMunicipalitiesQuery()
  const {
    data: fieldConfig,
    isError: isFieldConfigError,
    error: fieldConfigError,
  } = useMatriculaFieldConfigQuery({ establecimientoId: colegio.establecimientoId, enabled: colegio.resuelto })
  const fieldSettings = applyGradeFieldRules(
    fieldConfig ? buildMatriculaFieldSettings(fieldConfig) : undefined,
    data?.details?.academic.grade,
  )

  useEffect(() => {
    if (isError) notify(getErrorMessage(error), { variant: "error" })
  }, [isError, error, notify])
  useEffect(() => {
    if (isFieldConfigError) notify(getErrorMessage(fieldConfigError), { variant: "error" })
  }, [isFieldConfigError, fieldConfigError, notify])

  const departments: DepartmentOption[] = (() => {
    const byName = new Map<string, DepartmentOption["municipalities"]>()
    for (const municipality of municipalities) {
      const list = byName.get(municipality.department.name) ?? []
      list.push({ id: municipality.id, name: municipality.name })
      byName.set(municipality.department.name, list)
    }
    return Array.from(byName.entries()).map(([name, municipalities]) => ({ name, municipalities }))
  })()

  const details = (data?.details ? resolveMatriculaMunicipioDepartments(data.details, municipalities) : null)

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          // Miga y «Cerrar» secundario, igual que Agregar y Editar matrícula (CLAUDE.md §13).
          ruta="Matrícula"
          action={
            <Button
              render={<Link to={paths.app.coberturaMatricula.getHref()} search={(prev) => ({ ...prev, accion: undefined })} />}
              variant="outline"
              color="neutral"
              size="sm"
              nativeButton={false}
            >
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          }
        >
          {data?.matricula ? `Detalle — ${data.matricula.firstName} ${data.matricula.lastName}` : "Detalle de matrícula"}
          {/* P.1: los badges del estado del registro junto al título, como en el listado. */}
          {data?.matricula && (
            <span className="ml-2 inline-flex flex-wrap gap-2 align-middle">
              <MatriculaStatusBadge status={data.matricula.status} />
              {restricciones && <MarcaComplementaria matricula={restricciones} />}
              {restricciones?.sinAutorizacion && (
                <Badge variant="soft" color="warning" className="rounded-full text-xs font-medium tracking-normal">
                  Sin autorización
                </Badge>
              )}
              {data.matricula.ageSituation && (
                <Badge
                  variant="soft"
                  color={data.matricula.ageSituation === "EXTRAEDAD" ? "orange" : "muted"}
                  className="rounded-full text-xs font-medium tracking-normal"
                >
                  {AGE_SITUATION_LABELS[data.matricula.ageSituation]}
                </Badge>
              )}
            </span>
          )}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      {isPending && (
        <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
          <SpinnerIcon className="animate-spin" />
          Cargando…
        </div>
      )}

      {isError && (
        <div className="p-10 text-center text-sm text-destructive">
          {getErrorMessage(error)}
        </div>
      )}

      {data?.status === "ok" && data.matricula && details && (
        <TableScreenBody>
          <Tabs defaultValue="datos">
            {conNotas && (
              <TabsList>
                <TabsTrigger value="datos">Datos de la matrícula</TabsTrigger>
                <TabsTrigger value="notas">Notas homologadas</TabsTrigger>
              </TabsList>
            )}
            <TabsContent value="datos" className="pt-4 first:pt-0">
              <div className="flex flex-col gap-6">
                {/* Ver detalle largo: buscador y acciones en una línea; cada sección como ficha (CLAUDE.md §13). */}
                <DetalleConBusqueda
                  acciones={<MatriculaToolbar matricula={data.matricula} abrirRetiro={accion === "retirar"} />}
                >
                <MatriculaLecturaContext value>
                <MatriculaFormBody
                  values={details}
                  onChange={() => {}}
                  catalogs={catalogs}
                  departments={departments}
                  disabled
                  fieldSettings={fieldSettings}
                  tipoMatricula={restricciones?.tipo === "COMPLEMENTARIA" ? "Complementaria" : "Principal"}
                  datosProtegidos={Boolean(restricciones?.sinAutorizacion || restricciones?.origenAdscripcion)}
                />
                </MatriculaLecturaContext>
                {/* Adjuntar y reemplazar se hacen en Editar; revisar, también aquí (manual §5.4). */}
                <MatriculaSoportesSection
                  matriculaId={data.matricula.id}
                  editable={false}
                  revisable={puedeEditarSoportes}
                  porAdscripcion={restricciones?.tipo === "COMPLEMENTARIA" && Boolean(restricciones?.origenAdscripcion)}
                />
                </DetalleConBusqueda>
              </div>
            </TabsContent>
            <TabsContent value="notas" className="pt-4">
              <TabNotasHomologadas
                matriculaId={matriculaId}
                contexto={[
                  `${data.matricula.firstName} ${data.matricula.lastName}`,
                  data.matricula.group,
                  data.matricula.campus,
                  data.matricula.shift,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                estudiante={`${data.matricula.firstName} ${data.matricula.lastName} (${[
                  gradeLabel(data.matricula.grade),
                  data.matricula.group,
                  data.matricula.institution,
                  data.matricula.shift,
                ]
                  .filter(Boolean)
                  .join(" · ")})`}
                editable={!NOTAS_NO_EDITABLES.includes(data.matricula.status)}
              />
            </TabsContent>
          </Tabs>
        </TableScreenBody>
      )}

      {data?.status === "error" && (
        <div className="p-10 text-center text-sm text-destructive">{data.message}</div>
      )}
    </TableScreen>
  )
}

