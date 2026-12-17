import { useState, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"

import { BloqueBuscable, DetalleConBusqueda } from "@/components/busqueda-detalle"
import { FichaDatos } from "@/components/ficha-datos"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, PencilIcon, XIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"

import { useCampusSpecialtiesQuery } from "@/features/establishment/campuses/api/query/use-campus-specialties"
import type { CampusConditionsDetail, CampusDetail } from "@/features/establishment/campuses/api/types/campus"
import { CampusStatusBadge, PrincipalBadge } from "@/features/establishment/campuses/components/campus-badges"
import {
  CampusConditionsFicha,
  CampusPlantsDetail,
} from "@/features/establishment/campuses/components/detail/campus-detail-conditions"
import { CampusTicDetailView } from "@/features/establishment/campuses/components/detail/campus-detail-tic"
import { TablaDetalle } from "@/features/establishment/campuses/components/detail/tabla-detalle"
import { CampusAreaMap, CampusLocationMap } from "@/features/establishment/campuses/components/map/campus-maps"
import { fromInfluenceArea, parseLocation } from "@/features/establishment/campuses/lib/geo"
import type { CampusTicDetail } from "@/features/establishment/campuses/lib/tic"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

/** Caret a la izquierda del título, como en el formulario de la sede. */
const TRIGGER_CLASS =
  "flex-row-reverse justify-end items-center gap-2 py-3 text-base **:data-[slot=accordion-trigger-icon]:ml-0 **:data-[slot=accordion-trigger-icon]:size-4"
const ITEM_CLASS = "overflow-hidden rounded-lg border border-border bg-card"

const SECCIONES = ["datos", "especialidades", "condiciones", "tic", "plantas"]

// Sin texto en el prototipo: ayuda breve de los dos datos calculados (la misma del formulario).
const AYUDA_ATIENDE = "Lo calcula el sistema con las matrículas de la sede; no se edita aquí."

function Seccion({ value, titulo, children }: { value: string; titulo: string; children: ReactNode }) {
  return (
    <BloqueBuscable contar>
      <AccordionItem value={value} className={ITEM_CLASS}>
        <AccordionTrigger className={TRIGGER_CLASS}>{titulo}</AccordionTrigger>
        <AccordionContent className="pb-0">
          <div className="-mx-4 flex flex-col gap-4 rounded-b-lg bg-card p-4">{children}</div>
        </AccordionContent>
      </AccordionItem>
    </BloqueBuscable>
  )
}

function SpecialtiesTable({ campusId }: { campusId: number }) {
  const { data = [], isPending, isError, error } = useCampusSpecialtiesQuery(campusId)
  return (
    <TablaDetalle
      etiqueta="Especialidades de la sede"
      columnas={[
        { titulo: "Carácter" },
        { titulo: "Especialidad" },
        { titulo: "Nombre propio" },
        { titulo: "Convenio" },
        { titulo: "Estado" },
      ]}
      filas={data.map((e) => ({
        id: e.id,
        celdas: [e.characterName, e.specialtyName, e.ownName ?? "", e.agreement ?? "", e.status === "A" ? "Activo" : "Inactivo"],
        nodos: [undefined, undefined, undefined, undefined, <CampusStatusBadge key="estado" status={e.status} />],
        inactiva: e.status === "I",
      }))}
      vacio={
        isPending ? "Cargando especialidades…" : isError ? getErrorMessage(error) : "La sede aún no tiene especialidades."
      }
    />
  )
}

const coordenadas = (location: string) => {
  const punto = parseLocation(location)
  return punto ? `${punto[0].toFixed(6)}, ${punto[1].toFixed(6)}` : "Pendiente"
}

/** Ver detalle de la sede (E.2.DET.1; E.2.PRI.2 en la principal): fichas de solo lectura con buscador. */
export function CampusDetailView({
  campus,
  conditionsDetail,
  ticDetail,
}: {
  campus: CampusDetail
  conditionsDetail: CampusConditionsDetail | null
  ticDetail: CampusTicDetail | null
}) {
  const { puedeEditar } = useMenuPermission("SEDES_EDUCATIVAS", { onlineOnlyWrites: true })
  const [abiertas, setAbiertas] = useState(SECCIONES)
  const [buscando, setBuscando] = useState(false)
  const listHref = paths.app.establishments.campuses.getHref()
  const principal = campus.isPrincipal
  const location = parseLocation(campus.location)
  const vertices = fromInfluenceArea(campus.influenceArea).length
  // Como en el formulario: en la principal, Jornadas antes de los mapas (E.2.PRI.2); en las demás, después (E.2.DET.1).
  const jornadas = { etiqueta: "Jornadas", valor: campus.workSchedules.map((j) => j.name).join(", ") }

  const modificar = (
    <Button
      variant="outline"
      color="neutral"
      size="sm"
      disabled={!puedeEditar}
      {...(puedeEditar
        ? { render: <Link to={paths.app.establishments.campusEdit.getHref(campus.id)} />, nativeButton: false }
        : {})}
    >
      <PencilIcon data-icon="inline-start" />
      Modificar
    </Button>
  )

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta={
            <Link to={listHref} className="hover:text-foreground">
              Sedes
            </Link>
          }
          // Modo ver: en el encabezado solo Cerrar; Modificar va en la línea del buscador (CLAUDE.md §13).
          action={
            <Button render={<Link to={listHref} />} nativeButton={false} variant="outline" color="neutral" size="sm">
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {campus.name}
            {principal ? <PrincipalBadge /> : null}
            {campus.status === "I" ? <CampusStatusBadge status="I" /> : null}
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      <TableScreenBody>
        <DetalleConBusqueda onBuscandoChange={setBuscando} acciones={modificar}>
          <Accordion
            multiple
            value={buscando ? SECCIONES : abiertas}
            onValueChange={(valor) => !buscando && setAbiertas(valor as string[])}
            className="gap-4"
          >
            <Seccion value="datos" titulo="Datos de la sede">
              {principal ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ArrowCounterClockwiseIcon aria-hidden className="size-4 shrink-0" />
                  Sede principal: nombre, código DANE, barrio, comuna, dirección y teléfono vienen del establecimiento y se
                  cambian desde Establecimientos.
                </div>
              ) : null}
              <FichaDatos
                datos={[
                  { etiqueta: "Establecimiento", valor: campus.establishmentName },
                  { etiqueta: "Consecutivo de la sede", valor: principal ? "1" : campus.consecutive },
                  { etiqueta: "Nombre de la sede", valor: campus.name },
                  { etiqueta: "Código DANE antiguo", valor: campus.dane },
                  { etiqueta: "Zona", valor: campus.zoneName },
                  { etiqueta: "Barrio", valor: campus.neighborhood },
                  { etiqueta: "Comuna", valor: campus.commune },
                  { etiqueta: principal ? "Dirección" : "Dirección de la sede", valor: campus.address },
                  { etiqueta: principal ? "Teléfono" : "Teléfono de la sede", valor: campus.phone },
                  ...(principal ? [jornadas] : []),
                  { etiqueta: "Ubicación de la sede", valor: coordenadas(campus.location) },
                  { etiqueta: "Área de influencia", valor: vertices > 0 ? `Dibujada (${vertices} vértices)` : "Sin dibujar" },
                  ...(principal ? [] : [jornadas]),
                  {
                    etiqueta: "Atiende población con discapacidad, trastorno o condición",
                    valor: campus.attendsDisability ? "Sí" : "No",
                    ayuda: AYUDA_ATIENDE,
                  },
                  {
                    etiqueta: "Atiende población desplazada o desmovilizada del conflicto armado",
                    valor: campus.attendsConflictVictims ? "Sí" : "No",
                    ayuda: AYUDA_ATIENDE,
                  },
                ]}
              />
              {/* Los mapas no son datos: mientras se busca no se muestran. */}
              {buscando ? null : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold">Ubicación de la sede</h3>
                    <CampusLocationMap value={location} onChange={() => {}} readOnly />
                  </div>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold">Área de influencia</h3>
                    <CampusAreaMap value={campus.influenceArea} onChange={() => {}} location={location} readOnly />
                  </div>
                </div>
              )}
            </Seccion>

            <Seccion value="especialidades" titulo="Especialidades de la sede">
              <SpecialtiesTable campusId={campus.id} />
            </Seccion>

            {conditionsDetail ? (
              <Seccion value="condiciones" titulo="Condiciones de la sede">
                <CampusConditionsFicha conditions={conditionsDetail.conditions} />
              </Seccion>
            ) : null}

            {ticDetail ? (
              <Seccion value="tic" titulo="Tecnologías de la información y las comunicaciones (TIC)">
                <CampusTicDetailView detail={ticDetail} />
              </Seccion>
            ) : null}

            {conditionsDetail?.nonOfficial ? (
              <Seccion value="plantas" titulo="Otras plantas físicas">
                <CampusPlantsDetail plants={conditionsDetail.conditions.physicalPlants} />
              </Seccion>
            ) : null}
          </Accordion>
        </DetalleConBusqueda>
      </TableScreenBody>
    </TableScreen>
  )
}
