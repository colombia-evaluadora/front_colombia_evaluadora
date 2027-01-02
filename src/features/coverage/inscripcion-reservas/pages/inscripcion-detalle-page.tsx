import { useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { format, parseISO } from "date-fns"

import { avisar } from "@/lib/avisar"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import {
  BloqueBuscable,
  CoincideTodoContext,
  coincideBusqueda,
  DetalleConBusqueda,
  normalizarBusqueda,
  useBusquedaDetalle,
} from "@/components/busqueda-detalle"
import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { SeccionDetalle } from "@/components/seccion-detalle"
import { Accordion } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import {
  CheckSquareIcon,
  EyeIcon,
  FileUploadOutlinedIcon,
  PencilIcon,
  PlusCircleIcon,
  XCircleIcon,
  XIcon,
} from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { coberturaInscripcionDetalleRoute } from "@/router"

import { useInscripcionDetalleQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import type { InscripcionDetalle } from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"
import {
  ESTADO_INSCRIPCION_UI,
  ESTADO_OPCION_UI,
  REVISION_SOPORTE_UI,
} from "@/features/coverage/inscripcion-reservas/api/ui-mappings-inscripcion"
import { AnularInscripcionDialog } from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-acciones-inscripcion"
import {
  AmpliarInscripcionDialog,
  ElegirOpcionDialog,
  type InscripcionObjetivo,
} from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-ampliar-elegir"
import { AvisoAutorizacionPendiente } from "@/features/autorizacion-datos/components/aviso-autorizacion-pendiente"
import { Marca } from "@/features/coverage/inscripcion-reservas/components/table/columns-inscripciones"
import { useOperaInscripcion } from "@/features/coverage/inscripcion-reservas/hooks/use-opera-inscripcion"

const proximamente = (accion: string) => avisar(`${accion}: próximamente.`, { variant: "info" })

const SECCIONES = ["opciones", "datos", "personas", "soportes"]
const VOLVER = { to: paths.app.coberturaInscritos.getHref(), search: { tab: "inscripciones" as const } }

/** Ver detalle de una inscripción (Cobertura, Sección 3.3). */
export function InscripcionDetallePage() {
  const { inscripcionId } = coberturaInscripcionDetalleRoute.useParams()
  const { data, isPending, isError, error } = useInscripcionDetalleQuery(inscripcionId)
  const { opera } = useOperaInscripcion()
  const navigate = useNavigate()
  const volver = () => navigate(VOLVER)
  // Mientras se busca se abren todas las secciones (las cerradas no muestran datos); al borrar vuelven a como estaban.
  const [abiertas, setAbiertas] = useState(SECCIONES)
  const [buscando, setBuscando] = useState(false)

  if (isPending) {
    return (
      <TableScreen>
        <TableScreenBody>
          <Skeleton className="h-96 w-full" />
        </TableScreenBody>
      </TableScreen>
    )
  }
  if (isError) {
    return (
      <TableScreen>
        <TableScreenBody>
          <p className="p-10 text-center text-sm text-red">{getErrorMessage(error)}</p>
        </TableScreenBody>
      </TableScreen>
    )
  }

  const e = data.estudiante
  const nombre = [e.primerNombre, e.segundoNombre, e.primerApellido, e.segundoApellido]
    .filter(Boolean)
    .join(" ")
  // Una inscripción anulada o ya admitida no se edita ni se anula.
  const editable = data.estado !== "ANULADA" && data.estado !== "ADMITIDA"
  // Regla 81: sin autorización el back no devuelve personas ni soportes (nada que editar).
  const restringido = data.datosRestringidos
  const vivas = data.opciones.filter((o) => o.estado !== "DESCARTADA")
  // Regla 27: Inscrita o En lista de espera y menos de tres opciones (el back valida cierre y sorteo).
  const ampliable =
    (data.estado === "INSCRITA" || data.estado === "EN_LISTA_ESPERA") && vivas.length < 3
  // Regla 38: elegir con dos o más Admitidas, o quedarse con la única y descartar las demás.
  const elegible =
    data.estado === "POR_ELEGIR" ||
    (vivas.some((o) => o.estado === "ADMITIDA") &&
      vivas.some((o) => o.estado !== "ADMITIDA" && o.estado !== "NO_ADMITIDA"))
  const objetivo = { inscripcionId: data.id, aspirante: nombre, grado: data.grado }

  // «Modificar» en modo ver es secundario y va en la línea del buscador (§13); no hay acción principal.
  const acciones =
    opera && (editable || elegible) ? (
      <div className="flex flex-wrap justify-end gap-2">
        {elegible && <AccionBoton accion="elegir" objetivo={objetivo} />}
        {ampliable && <AccionBoton accion="ampliar" objetivo={objetivo} />}
        {editable && <AnularBoton id={data.id} numeroInscripcion={data.numeroInscripcion} />}
        {editable && !restringido && (
          <Button
            variant="outline"
            color="neutral"
            nativeButton={false}
            render={<Link to={paths.app.coberturaInscripcionEditar.getHref(data.id)} />}
          >
            <PencilIcon data-icon="inline-start" />
            Modificar
          </Button>
        )}
      </div>
    ) : null

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Inscripción y reservas"
          onVolver={volver}
          action={
            <Button type="button" variant="outline" color="neutral" size="sm" onClick={volver}>
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {nombre || `Inscripción ${data.numeroInscripcion}`}
            <span className="inline-flex text-sm font-normal">
              <Marca {...ESTADO_INSCRIPCION_UI[data.estado]} />
            </span>
          </span>
        </TableScreenTitle>
      </TableScreenHeader>

      <TableScreenBody>
        {restringido && (
          <div className="mb-4">
            <AvisoAutorizacionPendiente>
              El acudiente no ha autorizado el tratamiento de datos a este establecimiento: solo se
              ven número, grado y opciones. Los datos del estudiante, del acudiente y los soportes
              aparecen cuando lo autorice (desde Consultar inscripción o Mi cuenta).
            </AvisoAutorizacionPendiente>
          </div>
        )}
        {/* Ver detalle largo: fichas de solo lectura con buscador de datos y las acciones a la derecha (§13). */}
        <DetalleConBusqueda acciones={acciones} onBuscandoChange={setBuscando}>
          <Accordion
            multiple
            value={buscando ? SECCIONES : abiertas}
            onValueChange={(v) => !buscando && setAbiertas(v as string[])}
            className="gap-4"
          >
            {/* Las tablas no son pares etiqueta/valor: se ocultan mientras se busca. */}
            <SeccionDetalle value="opciones" titulo="Opciones de cupo" contar={false}>
              <Opciones d={data} />
            </SeccionDetalle>
            <SeccionDetalle value="datos" titulo="Datos de la inscripción">
                <FichaDatos
                  datos={[
                    { etiqueta: "Número de inscripción", valor: data.numeroInscripcion },
                    { etiqueta: "Grado", valor: data.grado },
                    { etiqueta: "Estado", valor: ESTADO_INSCRIPCION_UI[data.estado].label },
                    { etiqueta: "Documento del hermano", valor: data.documentoHermano },
                  ]}
                />
            </SeccionDetalle>
            {!restringido && (
              <SeccionDetalle value="personas" titulo="Información del estudiante y del acudiente" contar={false}>
                <Personas d={data} />
              </SeccionDetalle>
            )}
            {!restringido && (
              <SeccionDetalle value="soportes" titulo="Archivo de soporte" contar={false}>
                <Soportes d={data} />
              </SeccionDetalle>
            )}
          </Accordion>
        </DetalleConBusqueda>
      </TableScreenBody>
    </TableScreen>
  )
}

// Con su propio estado: la página retorna antes de tiempo mientras carga.
function AnularBoton(inscripcion: { id: string; numeroInscripcion: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <Button variant="outline" color="destructive" onClick={() => setAbierto(true)}>
        <XCircleIcon data-icon="inline-start" />
        Anular inscripción
      </Button>
      <AnularInscripcionDialog
        inscripcion={abierto ? inscripcion : null}
        onOpenChange={setAbierto}
      />
    </>
  )
}

function AccionBoton({
  accion,
  objetivo,
}: {
  accion: "ampliar" | "elegir"
  objetivo: InscripcionObjetivo
}) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <Button variant="outline" color="neutral" onClick={() => setAbierto(true)}>
        {accion === "ampliar" ? (
          <PlusCircleIcon data-icon="inline-start" />
        ) : (
          <CheckSquareIcon data-icon="inline-start" />
        )}
        {accion === "ampliar" ? "Ampliar inscripción" : "Elegir opción"}
      </Button>
      {accion === "ampliar" ? (
        <AmpliarInscripcionDialog objetivo={abierto ? objetivo : null} onOpenChange={setAbierto} />
      ) : (
        <ElegirOpcionDialog objetivo={abierto ? objetivo : null} onOpenChange={setAbierto} />
      )}
    </>
  )
}

function Opciones({ d }: { d: InscripcionDetalle }) {
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>#</TableHead>
            <TableHead>Establecimiento</TableHead>
            <TableHead>Sede</TableHead>
            <TableHead>Jornada</TableHead>
            <TableHead>Sorteo</TableHead>
            <TableHead>Estado de la opción</TableHead>
            <TableHead>Hermano verificado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {d.opciones.map((o) => (
            <TableRow key={o.preferencia}>
              <TableCell className="tabular-nums">{o.preferencia}</TableCell>
              <TableCell>{o.establecimiento}</TableCell>
              <TableCell>{o.sede}</TableCell>
              <TableCell>{o.jornada}</TableCell>
              <TableCell className="tabular-nums">{o.numeroSorteo ?? "—"}</TableCell>
              <TableCell>
                <Marca {...ESTADO_OPCION_UI[o.estado]} />
              </TableCell>
              <TableCell>
                {o.hermanoVerificado == null ? (
                  "—"
                ) : (
                  <Marca label={o.hermanoVerificado ? "Sí" : "No"} color="neutral" punto={false} />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  )
}

function Personas({ d }: { d: InscripcionDetalle }) {
  const e = d.estudiante
  const a = d.acudiente
  return (
    <div className="flex flex-col gap-4">
      <BloqueFicha
        titulo="Estudiante"
        datos={[
          { etiqueta: "Tipo de documento", valor: e.tipoDocumento },
          { etiqueta: "Documento", valor: e.documento },
          { etiqueta: "Primer nombre", valor: e.primerNombre },
          { etiqueta: "Segundo nombre", valor: e.segundoNombre },
          { etiqueta: "Primer apellido", valor: e.primerApellido },
          { etiqueta: "Segundo apellido", valor: e.segundoApellido },
          { etiqueta: "Género", valor: e.genero },
          {
            etiqueta: "Fecha de nacimiento",
            valor: e.fechaNacimiento ? format(parseISO(e.fechaNacimiento), "dd/MM/yyyy") : "",
          },
          { etiqueta: "País de origen", valor: e.paisOrigen },
          { etiqueta: "Lugar de nacimiento (municipio)", valor: e.lugarNacimiento },
          { etiqueta: "Lugar de expedición del documento (municipio)", valor: e.lugarExpedicion, ancho: true },
          { etiqueta: "Etnia/Resguardo", valor: e.etnia },
          { etiqueta: "Lengua materna", valor: e.lenguaMaterna },
          { etiqueta: "Condición migratoria", valor: e.condicionMigratoria },
          { etiqueta: "Dirección", valor: e.direccion },
          { etiqueta: "Barrio", valor: e.barrio },
          { etiqueta: "Lugar de residencia (municipio)", valor: e.lugarResidencia },
          { etiqueta: "Teléfono", valor: e.telefono },
          { etiqueta: "Correo electrónico", valor: e.email },
        ]}
      />
      <BloqueFicha
        titulo="Acudiente"
        datos={[
          { etiqueta: "Parentesco", valor: a.parentesco },
          { etiqueta: "Tipo de documento", valor: a.tipoDocumento },
          { etiqueta: "Documento", valor: a.documento },
          { etiqueta: "Nombre", valor: a.nombre },
          { etiqueta: "Primer apellido", valor: a.primerApellido },
          { etiqueta: "Segundo apellido", valor: a.segundoApellido },
          { etiqueta: "Teléfono", valor: a.telefono },
          { etiqueta: "Correo electrónico", valor: a.email },
          { etiqueta: "Lugar de expedición del documento (municipio)", valor: a.lugarExpedicion, ancho: true },
          { etiqueta: "Dirección", valor: a.direccion },
          { etiqueta: "Lugar de residencia (municipio)", valor: a.lugarResidencia },
          { etiqueta: "Profesión", valor: a.profesion },
          { etiqueta: "Entidad donde trabaja", valor: a.entidad },
          { etiqueta: "Cargo", valor: a.cargoEntidad },
          { etiqueta: "Teléfono de la entidad", valor: a.telefonoEntidad },
          { etiqueta: "Dirección de la entidad", valor: a.direccionEntidad, ancho: true },
        ]}
      />
    </div>
  )
}

/** Subtítulo + ficha; si lo buscado está en el subtítulo («acudiente»), la ficha se ve entera (§13). */
function BloqueFicha({ titulo, datos }: { titulo: string; datos: DatoFicha[] }) {
  const busqueda = useBusquedaDetalle()
  const tituloCoincide = normalizarBusqueda(busqueda) !== "" && coincideBusqueda(titulo, busqueda)
  return (
    <BloqueBuscable contar className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{titulo}</h3>
      <CoincideTodoContext value={tituloCoincide}>
        <FichaDatos datos={datos} />
      </CoincideTodoContext>
    </BloqueBuscable>
  )
}

function Soportes({ d }: { d: InscripcionDetalle }) {
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Soporte</TableHead>
            <TableHead>Archivo</TableHead>
            <TableHead>Revisión</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {d.soportes.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="whitespace-normal">{s.nombre}</TableCell>
              <TableCell>{s.archivo ?? "—"}</TableCell>
              <TableCell>
                <Marca {...REVISION_SOPORTE_UI[s.revision]} />
              </TableCell>
              <TableCell>
                {s.archivo ? (
                  <Button variant="link" size="sm" onClick={() => proximamente("Revisar soporte")}>
                    <EyeIcon data-icon="inline-start" />
                    Revisar soporte
                  </Button>
                ) : (
                  <Button variant="link" size="sm" onClick={() => proximamente("Cargar soporte")}>
                    <FileUploadOutlinedIcon data-icon="inline-start" />
                    Cargar
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  )
}
