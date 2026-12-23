import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"

import { DetalleConBusqueda } from "@/components/busqueda-detalle"
import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { SeccionDetalle } from "@/components/seccion-detalle"
import { Accordion } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PencilIcon, ShieldIcon, UserIcon, XIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { CATALOGS } from "@/lib/catalogs"

import { ArchivoImage } from "@/features/files/components/archivo-image"
import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { useCatalogQuery } from "@/features/establishment/employees/api/query/use-catalogs"
import { useGradosEscalafonQuery } from "@/features/establishment/employees/api/query/use-funcionario-contexto"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import type { FuncionarioFicha } from "@/features/establishment/employees/api/types/funcionario"
import { ESTADO_FUNCIONARIO_BADGE, ESTADO_FUNCIONARIO_LABELS } from "@/features/establishment/employees/api/ui-mappings"
import { AnexosSection } from "@/features/establishment/employees/components/forms/anexos-section"
import { SinAutorizacionAviso, SinAutorizacionBadge } from "@/features/establishment/employees/components/sin-autorizacion"
import { enmascararCorreo, enmascararTelefono } from "@/features/establishment/employees/utils/enmascarar"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

const SECCIONES = ["datos", "complementaria", "anexos"]

const formatFecha = (value: string) => (value ? value.split("-").reverse().join("/") : "")

/** Nombre de un catálogo por id; si no está en la lista, el que trae la ficha. */
const nombreDe = (items: { id: number; name: string }[], id: number | null, respaldo: string) =>
  id == null ? "" : (items.find((i) => i.id === id)?.name ?? respaldo)

interface EmployeeDetailProps {
  ficha: FuncionarioFicha
  establishmentId: number
  establishmentName: string
}

/** Ver detalle del funcionario: fichas de solo lectura con buscador (no el formulario deshabilitado). */
export function EmployeeDetail({ ficha, establishmentId, establishmentName }: EmployeeDetailProps) {
  const { puedeEditar } = useMenuPermission("FUNCIONARIOS")
  const [abiertas, setAbiertas] = useState(SECCIONES)
  const [buscando, setBuscando] = useState(false)
  const listHref = paths.app.establishments.officials.getHref()
  const search = { establecimiento: establishmentId }
  const restringido = ficha.dataRestricted
  const c = ficha.complementary
  const n = ficha.complementaryNames

  const { data: documentTypes = [] } = useCatalogQuery<CatalogItem>(CATALOGS.DOCUMENT_TYPES)
  const { data: genders = [] } = useCatalogQuery<CatalogItem>(CATALOGS.GENDERS)
  const { data: employeeClasses = [] } = useCatalogQuery<CatalogItem>(CATALOGS.EMPLOYEE_CLASSES)
  const { data: teachingLevels = [] } = useCatalogQuery<CatalogItem>(CATALOGS.EDUCATION_LEVELS)
  const { data: educationLevels = [] } = useCatalogQuery<CatalogItem>(CATALOGS.HIGHEST_EDUCATION_LEVELS)
  const { data: fundingSources = [] } = useCatalogQuery<CatalogItem>(CATALOGS.FUNDING_SOURCES)
  const { data: employmentTypes = [] } = useCatalogQuery<CatalogItem>(CATALOGS.EMPLOYMENT_TYPES)
  const { data: statutes = [] } = useQuery(selectCategoryQueryOptions("ESTATUTO_DOCENTE"))
  const { data: grades = [] } = useGradosEscalafonQuery(c.statuteId)

  const nombreCompleto = [ficha.firstName, ficha.middleName, ficha.lastName, ficha.secondLastName].filter(Boolean).join(" ")
  // Regla 116: sin autorización, documento, contacto, nacimiento, género y dirección van como «—».
  const oculto = (valor: string) => (restringido ? "" : valor)

  const datosPersonales: DatoFicha[] = [
    { etiqueta: "Tipo de documento", valor: oculto(nombreDe(documentTypes, ficha.documentTypeId, ficha.documentTypeName) || ficha.documentTypeName) },
    { etiqueta: "Número de documento", valor: oculto(ficha.identification) },
    { etiqueta: "Primer nombre", valor: ficha.firstName },
    { etiqueta: "Segundo nombre", valor: ficha.middleName },
    { etiqueta: "Primer apellido", valor: ficha.lastName },
    { etiqueta: "Segundo apellido", valor: ficha.secondLastName },
    { etiqueta: "Fecha de nacimiento", valor: oculto(formatFecha(ficha.birthDate)) },
    { etiqueta: "Género", valor: oculto(nombreDe(genders, ficha.genderId, ficha.genderName) || ficha.genderName) },
    { etiqueta: "Correo electrónico", valor: oculto(enmascararCorreo(ficha.email)) },
    { etiqueta: "Teléfono", valor: oculto(enmascararTelefono(ficha.phone)) },
    { etiqueta: "Usuario de soporte", valor: ficha.isSupport ? "Sí" : "No", ayuda: "Solo lo marca el Superadministrador." },
  ]

  const statuteName =
    c.statuteId == null ? "" : (statutes.find((s) => s.pk_lista_valor === c.statuteId)?.nombre ?? n.statuteId)
  const gradeName = c.gradeId == null ? "" : (grades.find((g) => g.pk_lista_valor === c.gradeId)?.nombre ?? n.gradeId)
  const complementaria: DatoFicha[] = [
    { etiqueta: "Clase de funcionario", valor: nombreDe(employeeClasses, c.employeeClassId, n.employeeClassId) },
    { etiqueta: "Tipo de vinculación", valor: nombreDe(employmentTypes, c.employmentTypeId, n.employmentTypeId) },
    { etiqueta: "Fuente de recursos", valor: nombreDe(fundingSources, c.fundingSourceId, n.fundingSourceId) },
    { etiqueta: "Estatuto docente", valor: statuteName },
    { etiqueta: "Grado escalafón", valor: gradeName },
    { etiqueta: "Nivel educativo alcanzado", valor: nombreDe(educationLevels, c.educationLevelId, n.educationLevelId) },
    { etiqueta: "Nivel educativo de enseñanza", valor: nombreDe(teachingLevels, c.teachingLevelId, n.teachingLevelId) },
    { etiqueta: "Dirección", valor: oculto(c.address) },
  ]

  const acciones = puedeEditar ? (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        render={<Link to={paths.app.establishments.officialRoles.getHref(ficha.id)} search={search} />}
        nativeButton={false}
        variant="outline"
        color="neutral"
        size="sm"
      >
        <ShieldIcon data-icon="inline-start" />
        Roles y permisos
      </Button>
      <Button
        render={<Link to={paths.app.establishments.officialEdit.getHref(ficha.id)} search={search} />}
        nativeButton={false}
        variant="outline"
        color="neutral"
        size="sm"
      >
        <PencilIcon data-icon="inline-start" />
        Modificar
      </Button>
    </div>
  ) : null

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta={
            <Link to={listHref} search={search} className="hover:text-foreground">
              Funcionarios
            </Link>
          }
          // Modo ver: en el encabezado solo Cerrar; las acciones van en la línea del buscador (CLAUDE.md §13).
          action={
            <Button render={<Link to={listHref} search={search} />} nativeButton={false} variant="outline" color="neutral" size="sm">
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {nombreCompleto}
            <Badge {...ESTADO_FUNCIONARIO_BADGE[ficha.status]}>{ESTADO_FUNCIONARIO_LABELS[ficha.status]}</Badge>
            {restringido ? <SinAutorizacionBadge /> : null}
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      <TableScreenBody>
        <DetalleConBusqueda onBuscandoChange={setBuscando} acciones={acciones}>
          <Accordion
            multiple
            value={buscando ? SECCIONES : abiertas}
            onValueChange={(valor) => !buscando && setAbiertas(valor as string[])}
            className="gap-4"
          >
            <SeccionDetalle value="datos" titulo="Datos personales">
              {restringido && !buscando ? <SinAutorizacionAviso /> : null}
              <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[9rem_1fr]">
                {/* La foto no es un dato: mientras se busca no se muestra. */}
                {buscando ? null : (
                  <ArchivoImage
                    archivoId={ficha.photoArchivoId}
                    alt="Foto del funcionario"
                    className="size-36 rounded-lg border border-border object-cover"
                    fallback={
                      <div
                        role="img"
                        aria-label="Sin foto"
                        className="grid size-36 place-items-center rounded-lg border border-border bg-muted text-muted-foreground"
                      >
                        <UserIcon className="size-16" aria-hidden />
                      </div>
                    }
                  />
                )}
                <FichaDatos datos={datosPersonales} className={buscando ? "md:col-span-2" : undefined} />
              </div>
            </SeccionDetalle>

            {ficha.establishmentIsOfficial ? (
              <SeccionDetalle
                value="complementaria"
                titulo="Información complementaria"
                extra={
                  <Badge variant="outline" color="neutral">
                    Establecimiento oficial
                  </Badge>
                }
              >
                <FichaDatos datos={complementaria} />
              </SeccionDetalle>
            ) : null}

            <SeccionDetalle value="anexos" titulo="Documentos anexos">
              <AnexosSection
                establishmentName={establishmentName}
                annexes={ficha.annexes}
                pending={[]}
                readOnly
                adding={false}
                onAddingChange={() => {}}
                onAdd={async () => {}}
                onRemove={async () => {}}
                onRemovePending={() => {}}
              />
            </SeccionDetalle>
          </Accordion>
        </DetalleConBusqueda>
      </TableScreenBody>
    </TableScreen>
  )
}
