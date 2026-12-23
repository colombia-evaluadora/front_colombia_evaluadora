import { Button } from "@/components/ui/button"
import { FileUploadOutlinedIcon, PencilIcon } from "@/components/ui/icons"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { descargarActa } from "@/features/gestion-estudiantil/inclusion/piar/api/descargas"
import type { Participante, VersionActual } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { TablaDatos } from "@/features/gestion-estudiantil/inclusion/piar/components/tabla-datos"
import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"
import { BotonSeccion, EnlaceArchivo } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"
import type { FichaPiar } from "@/features/gestion-estudiantil/inclusion/piar/hooks/use-ficha-piar"

interface TablaParticipantesProps {
  version: VersionActual
  quitable: boolean
  bloqueado: boolean
  /** La copia se entrega al activar la versión: en Borrador no hay columna. */
  conCopia: boolean
  puedeRegistrarCopia: boolean
  onQuitar: (id: number) => void
  onEditar: (p: Participante) => void
  onCopia: (p: Participante) => void
}

function TablaParticipantes({ version, quitable, bloqueado, conCopia, puedeRegistrarCopia, onQuitar, onEditar, onCopia }: TablaParticipantesProps) {
  const medios = useCatalogo("MEDIO_ENTREGA_PIAR")
  const copiaDe = (p: Participante) => {
    if (!p.debe_firmar) return "—"
    if (!p.copia_fecha)
      return (
        <Button size="xs" variant="outline" color="neutral" type="button" disabled={!puedeRegistrarCopia} onClick={() => onCopia(p)}>
          Registrar copia
        </Button>
      )
    const medio = medios.find((m) => m.value === String(p.copia_fk_medio))?.label
    return `${formatFecha(p.copia_fecha)}${medio ? ` (${medio})` : ""}`
  }
  return (
    <TablaDatos
      id="piar-participantes"
      rows={version.participantes}
      rowId={(p) => String(p.id)}
      growColumnId="persona"
      emptyMessage="Sin participantes."
      columns={[
        { id: "persona", header: "Persona", cell: ({ row }) => row.original.nombre },
        { id: "calidad", header: "Calidad en que participa", cell: ({ row }) => row.original.otra_calidad ?? row.original.calidad.nombre },
        { id: "firmar", header: "Debe firmar", cell: ({ row }) => (row.original.debe_firmar ? "Sí" : "No") },
        { id: "firma", header: "Estado de firma", cell: ({ row }) => (row.original.estado_firma === "FIRMO" ? "Firmó" : row.original.debe_firmar ? "Pendiente" : "—") },
        ...(conCopia ? [{ id: "copia", header: "Copia entregada", cell: ({ row }: { row: { original: Participante } }) => copiaDe(row.original) }] : []),
        {
          id: "actions",
          enableHiding: false,
          header: () => null,
          cell: ({ row }) =>
            quitable && (
              <span className="inline-flex items-center gap-1">
                <Button size="xs" variant="outline" color="neutral" type="button" disabled={bloqueado} onClick={() => onEditar(row.original)}>Modificar</Button>
                <BotonQuitar label="Quitar participante" disabled={bloqueado} onClick={() => onQuitar(row.original.id)} />
              </span>
            ),
        },
      ]}
    />
  )
}

export function SeccionActa({ ficha }: { ficha: FichaPiar }) {
  const { piar, version, estado, gestiona, acta, setDialogo, documento, abrirActivacion, quitar } = ficha
  if (!version) return null
  const borrador = estado === "BORRADOR"
  const bloqueado = !borrador || !gestiona
  // Un cambio sustancial abre una versión Pendiente de acuerdo que también recoge sus firmas (fn_piar_validar_version_preparable).
  const preparable = ["VERSION_TRABAJO", "PENDIENTE_ACUERDO"].includes(version.estado.codigo)
  return (
    <SeccionPlegable
      defaultAbierta={borrador}
      titulo={<span className="font-normal">Acta de acuerdo</span>}
      accion={
        estado === "VIGENTE" && (
          <span className="flex flex-wrap gap-2">
            <BotonSeccion icono={<PencilIcon data-icon="inline-start" />} disabled={!piar.puede_actualizar_acuerdo} onClick={() => setDialogo({ tipo: "actualizar" })}>Actualizar acuerdo</BotonSeccion>
            {!version.copia && <BotonSeccion disabled={!piar.puede_registrar_copia_familia} onClick={() => setDialogo({ tipo: "copia" })}>Registrar copia a los que faltan</BotonSeccion>}
          </span>
        )
      }
      contentClassName="grid gap-5 p-4 text-sm"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <acta.AppField name="fecha_acuerdo">{(f) => <f.DateField label="Fecha del acuerdo" disabled={bloqueado} />}</acta.AppField>
        <p className="self-center">Versión del plan: <strong>{version.numero}</strong> · {version.estado.nombre}</p>
        <div className="sm:col-span-2">
          <acta.AppField name="compromisos_establecimiento">{(f) => <f.TextareaField kind="texto-largo" label="Compromisos del establecimiento" maxLength={3000} disabled={bloqueado} />}</acta.AppField>
        </div>
        <div className="sm:col-span-2">
          <acta.AppField name="compromisos_familia">{(f) => <f.TextareaField kind="texto-largo" label="Compromisos de la familia" maxLength={3000} disabled={bloqueado} />}</acta.AppField>
        </div>
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <strong className="font-medium">Participantes y firmantes</strong>
          {preparable && <BotonSeccion disabled={!gestiona} onClick={() => setDialogo({ tipo: "participante" })}>Agregar participante</BotonSeccion>}
        </div>
        <TablaParticipantes
          version={version}
          quitable={preparable}
          bloqueado={!gestiona}
          conCopia={!borrador && !preparable}
          puedeRegistrarCopia={estado === "VIGENTE" && Boolean(piar.puede_registrar_copia_familia)}
          onQuitar={(id) => quitar(`/participantes/${id}/eliminar`)}
          onEditar={(fila) => setDialogo({ tipo: "participante", fila })}
          onCopia={(firmante) => setDialogo({ tipo: "copia", firmante })}
        />
      </div>
      {version.acta && <p>Acta firmada: <EnlaceArchivo archivo={version.acta} /></p>}
      {version.copia && <p className="text-muted-foreground">Copia entregada a todos los firmantes; la última, el {formatFecha(version.copia.fecha)} ({version.copia.medio}).</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="outline" color="neutral" type="button" onClick={() => documento(descargarActa(piar.id, version.id))}>Generar borrador del acta</Button>
        {borrador && (
          <>
            <Button size="sm" variant="outline" color="neutral" type="button" disabled={!piar.puede_activar} onClick={abrirActivacion}>
              <FileUploadOutlinedIcon data-icon="inline-start" />
              Cargar acta
            </Button>
            <span className="text-xs text-muted-foreground">PDF o imagen, máximo 10 MB. Al cargarla, el PIAR se activa.</span>
          </>
        )}
      </div>
    </SeccionPlegable>
  )
}
