import { Link } from "@tanstack/react-router"

import { TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ClipboardTextIcon, ClockCounterClockwiseIcon, FilePdfIcon, FileTextIcon, FileUploadOutlinedIcon, FloppyDiskIcon, LockIcon, PaperclipIcon, ProhibitIcon, XIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { useRegreso } from "@/features/gestion-estudiantil/commons/hooks/use-regreso"
import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { descargarPlan } from "@/features/gestion-estudiantil/inclusion/piar/api/descargas"
import type { FichaPiar } from "@/features/gestion-estudiantil/inclusion/piar/hooks/use-ficha-piar"
import { COLOR_ESTADO, esEditable, sinAjustesTodas } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"

const SECUNDARIO = { size: "sm", variant: "outline", color: "neutral" } as const

export function EncabezadoFicha({ ficha }: { ficha: FichaPiar }) {
  const regreso = useRegreso({ ruta: "Inclusión y orientación", to: paths.app.inclusionOrientacion.getHref() })
  const { piar, estado, setDialogo, form, guardando, hayCambios, documento, abrirActivacion } = ficha
  const trasladado = piar.fk_tpiar_origen != null
  const borrador = estado === "BORRADOR"
  return (
    <TableScreenHeader>
      <TableScreenTitle
        className="flex-wrap"
        ruta={regreso.ruta}
        // El regreso es la miga; «Cancelar» solo mientras se puede modificar.
        onVolver={regreso.volver}
        action={
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2 max-md:ml-0 max-md:justify-start">
            {estado === "REVISION_CONCLUIDA" && <Button size="sm" disabled={!piar.puede_nueva_version} onClick={() => setDialogo({ tipo: "nuevaVersion" })}>Iniciar nueva versión</Button>}
            {piar.ve_sensible && (
              <Button {...SECUNDARIO} render={<Link to={paths.app.piarHistorial.getHref(piar.id)} />} nativeButton={false}>
                <ClockCounterClockwiseIcon data-icon="inline-start" />
                Historial
              </Button>
            )}
            {trasladado && borrador && <Button {...SECUNDARIO} disabled={!piar.puede_activar} onClick={abrirActivacion}>Activar PIAR</Button>}
            {estado !== "REVISION_CONCLUIDA" && (
              <Button {...SECUNDARIO} disabled={!piar.puede_cerrar} onClick={() => setDialogo({ tipo: "cerrar" })}>
                <LockIcon data-icon="inline-start" />
                Cerrar PIAR
              </Button>
            )}
            {esEditable(estado) && piar.puede_modificar && (
              <Button {...SECUNDARIO} onClick={regreso.volver}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
            )}
            {borrador && sinAjustesTodas(piar) && <Button {...SECUNDARIO} disabled={!piar.puede_concluir_revision} onClick={() => setDialogo({ tipo: "concluir" })}>Concluir revisión sin ajustes</Button>}
            {esEditable(estado) && piar.ve_sensible && (
              <Button size="sm" disabled={!piar.puede_modificar || guardando || !hayCambios} onClick={() => form.handleSubmit()}>
                <IconoCarga cargando={guardando}><FloppyDiskIcon data-icon="inline-start" /></IconoCarga>
                Guardar
              </Button>
            )}
            {piar.ve_sensible && (
              <AccionesFila
                modo="menu"
                etiqueta="Más acciones del PIAR"
                acciones={[
                  { id: "evidencia", label: "Registrar evidencia directa", icon: <PaperclipIcon />, disabled: !piar.puede_registrar_expediente || !piar.ajustes.length, onSelect: () => setDialogo({ tipo: "evidencia" }) },
                  { id: "antecedente", label: "Registrar antecedente", icon: <ClipboardTextIcon />, disabled: !piar.puede_registrar_expediente, onSelect: () => setDialogo({ tipo: "antecedente" }) },
                  { id: "externo", label: "Incorporar informe externo", icon: <FileUploadOutlinedIcon />, disabled: !piar.puede_registrar_expediente, onSelect: () => setDialogo({ tipo: "externo" }) },
                  { id: "anular", label: "Anular PIAR", icon: <ProhibitIcon />, disabled: !piar.puede_anular, onSelect: () => setDialogo({ tipo: "anular" }) },
                  { id: "borrador", label: "Generar borrador del PIAR", icon: <FileTextIcon />, separada: true, onSelect: () => documento(descargarPlan(piar.id)) },
                  { id: "emitir", label: "Emitir versión del PIAR", icon: <FilePdfIcon />, disabled: !piar.puede_emitir, onSelect: () => setDialogo({ tipo: "emitir" }) },
                ]}
              />
            )}
          </div>
        }
      >
        <span className="flex flex-wrap items-center gap-2">
          PIAR · {piar.estudiante.nombre} · {piar.estudiante.grado_grupo}
          <Badge variant="soft" color={COLOR_ESTADO[estado] ?? "muted"}><span>{piar.estado.nombre}</span></Badge>
          {trasladado && <Badge variant="soft" color="info">Traslado</Badge>}
        </span>
      </TableScreenTitle>
    </TableScreenHeader>
  )
}
