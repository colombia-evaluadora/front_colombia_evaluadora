import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { FileUploadOutlinedIcon, ListChecksIcon } from "@/components/ui/icons"

import type { ColumnDef } from "@tanstack/react-table"

import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useAjustesVersionesQuery } from "@/features/gestion-estudiantil/inclusion/piar/api/query/use-piar-query"
import type { VersionAjuste } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { TablaDatos } from "@/features/gestion-estudiantil/inclusion/piar/components/tabla-datos"
import { TituloSensible } from "@/features/gestion-estudiantil/inclusion/piar/components/campos-datos-piar"
import { TarjetaAjuste } from "@/features/gestion-estudiantil/inclusion/piar/components/ficha/tarjeta-ajuste"
import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"
import { BotonSeccion, EnlaceArchivo, ListaDatos, Par, Vacio } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"
import type { FichaPiar } from "@/features/gestion-estudiantil/inclusion/piar/hooks/use-ficha-piar"
import { COLOR_COBERTURA } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"

const ICONO_SUBIR = <FileUploadOutlinedIcon data-icon="inline-start" />
const Titulo = ({ children }: { children: React.ReactNode }) => <span className="font-normal">{children}</span>

const siNo = (v: string | boolean | null | undefined) => v === true || v === "S" || v === "SI"

export function SeccionDatosExistentes({ ficha: { piar } }: { ficha: FichaPiar }) {
  const d = piar.datos_existentes
  return (
    <SeccionPlegable defaultAbierta={false} titulo={<TituloSensible>Datos existentes del estudiante</TituloSensible>} contentClassName="p-4 text-sm">
      <ListaDatos>
        <Par label="Identificación">{d?.identificacion ?? "—"}</Par>
        <Par label="Matrícula">{[piar.estudiante.grado_grupo, d?.jornada, d?.sede, piar.periodo_academico].filter(Boolean).join(" · ")}</Par>
        <Par label="Acudiente">{piar.acudiente?.nombre ?? "—"}</Par>
        <Par label="Hogar">{d?.convive_acudiente == null ? "Sin registrar" : siNo(d.convive_acudiente) ? "Convive con el acudiente" : "No convive con el acudiente"}</Par>
        <Par label="Trayectoria">
          {d?.fecha_ingreso ? `En el establecimiento desde ${formatFecha(d.fecha_ingreso)}` : "Sin fecha de ingreso"}
          {siNo(d?.repitente) ? "; repite el grado" : ""}
        </Par>
      </ListaDatos>
    </SeccionPlegable>
  )
}

export function SeccionRedes({ ficha: { piar, gestiona, setDialogo, quitar } }: { ficha: FichaPiar }) {
  const redes = piar.redes_apoyo ?? []
  return (
    <SeccionPlegable
      defaultAbierta={false}
      titulo={<TituloSensible>Redes de apoyo ({redes.length})</TituloSensible>}
      accion={<BotonSeccion disabled={!gestiona} onClick={() => setDialogo({ tipo: "red" })}>Agregar</BotonSeccion>}
      contentClassName="grid gap-2 p-4 text-sm"
    >
      {redes.map((r) => (
        <div key={r.id} className="flex items-start justify-between gap-3">
          <span><strong>{r.persona_institucion}</strong> · {r.tipo_integrante.nombre}{r.relacion && ` · ${r.relacion}`} — {r.apoyo}</span>
          <BotonQuitar label={`Quitar a ${r.persona_institucion}`} disabled={!gestiona} onClick={() => quitar(`/red-apoyo/${r.id}/eliminar`)} />
        </div>
      ))}
      {!redes.length && <Vacio>Sin integrantes.</Vacio>}
    </SeccionPlegable>
  )
}

export function SeccionInformes({ ficha: { piar, setDialogo, quitar } }: { ficha: FichaPiar }) {
  const informes = piar.informes_profesionales ?? []
  return (
    <SeccionPlegable
      defaultAbierta={false}
      titulo={<TituloSensible>Informes de profesionales ({informes.length} de 5)</TituloSensible>}
      accion={informes.length < 5 && <BotonSeccion icono={ICONO_SUBIR} disabled={!piar.puede_registrar_expediente} onClick={() => setDialogo({ tipo: "informes" })}>Adjuntar</BotonSeccion>}
      contentClassName="grid gap-2 p-4 text-sm"
    >
      {informes.map((i) => (
        <div key={i.id} className="flex items-center justify-between gap-3">
          <EnlaceArchivo archivo={{ id: i.fk_tarchivo, nombre: i.nombre }} />
          <BotonQuitar label={`Quitar ${i.nombre}`} disabled={!piar.puede_registrar_expediente} onClick={() => quitar(`/informes/${i.id}/eliminar`)} />
        </div>
      ))}
      {!informes.length && <Vacio>Sin informes.</Vacio>}
    </SeccionPlegable>
  )
}

export function SeccionAntecedentes({ ficha: { piar, setDialogo } }: { ficha: FichaPiar }) {
  const antecedentes = piar.antecedentes ?? []
  const externos = piar.documentos_externos ?? []
  return (
    <SeccionPlegable
      defaultAbierta={false}
      titulo={<TituloSensible>Antecedentes y documentos externos ({antecedentes.length + externos.length})</TituloSensible>}
      accion={
        <span className="flex flex-wrap gap-2">
          <BotonSeccion disabled={!piar.puede_registrar_expediente} onClick={() => setDialogo({ tipo: "antecedente" })}>Registrar antecedente</BotonSeccion>
          <BotonSeccion icono={ICONO_SUBIR} disabled={!piar.puede_registrar_expediente} onClick={() => setDialogo({ tipo: "externo" })}>Incorporar informe externo</BotonSeccion>
        </span>
      }
      contentClassName="grid gap-2 p-4 text-sm"
    >
      {antecedentes.map((a) => (
        <p key={a.id}>
          <strong>{a.necesidad}</strong> · {formatFecha(a.fecha)} · {a.fuente} — {a.descripcion}
          {a.apoyo_jornada && ` Apoyo: ${a.apoyo_jornada}.`} <span className="text-muted-foreground">Responsable: {a.responsable.nombre}</span>
        </p>
      ))}
      {externos.map((d) => (
        <p key={d.id}><EnlaceArchivo archivo={d.archivo} /> · {d.tipo.nombre} · {d.institucion} · recibido {formatFecha(d.fecha_recepcion)}</p>
      ))}
      {!antecedentes.length && !externos.length && <Vacio>Sin registros.</Vacio>}
    </SeccionPlegable>
  )
}

export function SeccionCobertura({ ficha: { piar, gestiona, setDialogo } }: { ficha: FichaPiar }) {
  return (
    <SeccionPlegable titulo={<Titulo>Cobertura por asignatura</Titulo>} contentClassName="overflow-x-auto p-4">
      <TablaDatos
        id="piar-cobertura"
        rows={piar.cobertura ?? []}
        rowId={(c) => String(c.fk_tasignatura)}
        growColumnId="justificacion"
        emptyMessage="El plan de estudio no tiene asignaturas."
        columns={[
          { id: "asignatura", header: "Asignatura", cell: ({ row }) => <span className="font-medium">{row.original.asignatura_nombre}</span> },
          { id: "cobertura", header: "Cobertura", cell: ({ row }) => <Badge variant="soft" color={COLOR_COBERTURA[row.original.cobertura]}><span>{row.original.cobertura_nombre}</span></Badge> },
          { id: "ajustes", header: () => <span className="block text-center">Ajustes</span>, cell: ({ row }) => <span className="block text-center tabular-nums">{piar.ajustes.filter((a) => a.fk_tasignatura === row.original.fk_tasignatura).length}</span> },
          { id: "justificacion", header: "Justificación", cell: ({ row }) => row.original.justificacion ?? "—" },
          {
            id: "revisado",
            header: "Revisado por y fecha",
            cell: ({ row }) => (row.original.revisado_en ? `${row.original.revisado_por ? `${row.original.revisado_por} · ` : ""}${formatFecha(row.original.revisado_en)}` : "—"),
          },
          {
            id: "actions",
            enableHiding: false,
            size: anchoAccionesFila(1),
            header: () => <span className="sr-only">Acciones</span>,
            cell: ({ row }) => (
              <AccionesFila
                etiqueta={`Acciones de ${row.original.asignatura_nombre}`}
                acciones={[
                  {
                    id: "cobertura",
                    label: "Revisar cobertura",
                    icon: <ListChecksIcon />,
                    onSelect: () => setDialogo({ tipo: "cobertura", fila: row.original }),
                    disabled: !gestiona,
                    motivo: "Solo quien gestiona el PIAR revisa la cobertura",
                  },
                ]}
              />
            ),
          },
        ]}
      />
    </SeccionPlegable>
  )
}

const CLASIFICACION: Record<string, string> = { CORRECCION_FORMA: "Corrección de forma", CAMBIO_SUSTANCIAL: "Cambio sustancial" }

function EstadoVersion({ v }: { v: VersionAjuste }) {
  if (v.estado === "PENDIENTE_ACUERDO") return <Badge variant="soft" color="warning"><span>Pendiente de acuerdo</span></Badge>
  if (v.estado === "REEMPLAZADA") return <Badge variant="soft" color="muted"><span>Reemplazada</span></Badge>
  return <Badge variant="soft" color="success"><span>{v.rige ? "Acordada · rige" : "Acordada"}</span></Badge>
}

const columnasVersiones: ColumnDef<VersionAjuste>[] = [
  { id: "version", accessorKey: "version", header: () => <span className="block text-center">Ver.</span>, cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.version}</span>, meta: { label: "Versión" } },
  { id: "ajuste", accessorKey: "ajuste", header: "Ajuste", cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.ajuste}</span> },
  { id: "clasificacion", accessorFn: (v) => (v.clasificacion ? CLASIFICACION[v.clasificacion] : "—"), header: "Clasificación" },
  { id: "motivo", accessorFn: (v) => v.motivo ?? "—", header: "Motivo", cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.motivo ?? "—"}</span> },
  { id: "autor", accessorFn: (v) => v.autor ?? "—", header: "Autor" },
  { id: "fecha", accessorFn: (v) => formatFecha(v.fecha), header: "Fecha" },
  { id: "estado", accessorKey: "estado", header: "Estado", cell: ({ row }) => <EstadoVersion v={row.original} /> },
]

/** FIC.8: historial de versiones de cada ajuste con más de una versión o una pendiente de acuerdo. */
export function SeccionVersionesAjustes({ ficha: { piar } }: { ficha: FichaPiar }) {
  const { data } = useAjustesVersionesQuery(piar.id, piar.ve_sensible && piar.estado.codigo !== "BORRADOR")
  if (!data?.length) return null
  return (
    <SeccionPlegable titulo={<Titulo>Versiones de los ajustes ({data.length})</Titulo>} contentClassName="grid gap-4 p-4 text-sm">
      {data.map((g) => (
        <div key={g.fk_tpiar_ajuste} className="grid gap-2">
          <strong>Ajuste de {g.area}</strong>
          <TablaDatos
            id="piar-versiones-ajuste"
            columns={columnasVersiones}
            rows={g.versiones}
            rowId={(v) => String(v.id)}
            emptyMessage="Sin versiones."
            growColumnId="ajuste"
            gestorColumnas
          />
        </div>
      ))}
    </SeccionPlegable>
  )
}

export function SeccionAjustes({ ficha: { piar, gestiona, estado, setDialogo } }: { ficha: FichaPiar }) {
  const borrador = estado === "BORRADOR"
  // AJU.6: en Vigente se modifica creando una versión; solo con permiso de gestión de orientación (el gate lo repite el backend).
  const gestion = useMenuPermission("INCLUSION_GESTION_ORIENTACION")
  const versionable = estado === "VIGENTE" && gestion.puedeEditar
  const { data: versiones } = useAjustesVersionesQuery(piar.id, piar.ve_sensible && !borrador)
  const pendiente = new Set((versiones ?? []).filter((g) => g.hay_pendiente).map((g) => g.fk_tpiar_ajuste))
  return (
    <SeccionPlegable
      titulo={<Titulo>Ajustes razonables ({piar.ajustes.length})</Titulo>}
      accion={borrador && <BotonSeccion disabled={!gestiona} onClick={() => setDialogo({ tipo: "ajuste" })}>Agregar ajuste</BotonSeccion>}
      contentClassName="grid gap-3 p-4"
    >
      {piar.ajustes.map((a, i) => <TarjetaAjuste key={a.id} ajuste={a} indice={i + 1} piarId={piar.id} editaAjuste={borrador} sensible puedeEditar puedeSeguimiento bloqueado={!gestiona} evidenciaBloqueada={!piar.puede_registrar_expediente} seguimientoBloqueado={!piar.puede_registrar_seguimiento} versionable={versionable} pendienteAcuerdo={pendiente.has(a.id)} onDialogo={setDialogo} />)}
      {!piar.ajustes.length && <Vacio>Sin ajustes.</Vacio>}
    </SeccionPlegable>
  )
}

export function SeccionActividades({ ficha: { piar, estado, setDialogo } }: { ficha: FichaPiar }) {
  const actividades = piar.actividades_familiares ?? []
  return (
    <SeccionPlegable
      defaultAbierta={estado === "BORRADOR"}
      titulo={<Titulo>Actividades familiares ({actividades.length})</Titulo>}
      accion={<BotonSeccion disabled={!piar.puede_modificar_actividades} onClick={() => setDialogo({ tipo: "actividad" })}>Agregar actividad</BotonSeccion>}
      contentClassName="grid gap-3 p-4 text-sm"
    >
      {actividades.map((a) => (
        <article key={a.id} className="grid gap-2 rounded-lg border border-border p-4">
          <header className="flex flex-wrap items-center gap-2">
            <strong>{a.actividad}</strong>
            <span className="ml-auto flex items-center gap-1">
              {estado === "BORRADOR" && (
                <BotonQuitar label={`Quitar ${a.actividad}`} disabled={!piar.puede_modificar_actividades} onClick={() => setDialogo({ tipo: "quitarActividad", actividad: a })} />
              )}
              <Button size="xs" variant="ghost" color="neutral" type="button" disabled={!piar.puede_modificar_actividades} onClick={() => setDialogo({ tipo: "actividad", actividad: a })}>Modificar</Button>
              <BotonSeccion disabled={!piar.puede_registrar_resultado_actividad} onClick={() => setDialogo({ tipo: "resultado", actividad: a })}>Registrar resultado</BotonSeccion>
            </span>
          </header>
          <ListaDatos>
            <Par label="Descripción">{a.descripcion}</Par>
            <Par label="Frecuencia acordada">{a.frecuencia}</Par>
            <Par label="Responsable acordado">{a.responsable}</Par>
            <Par label="Fecha de revisión">{formatFecha(a.fecha_revision)}</Par>
            <Par label="Resultado">{a.resultado ? `${a.resultado} (${formatFecha(a.fecha_resultado)})` : "—"}</Par>
          </ListaDatos>
        </article>
      ))}
      {!actividades.length && <Vacio>Sin actividades.</Vacio>}
    </SeccionPlegable>
  )
}
