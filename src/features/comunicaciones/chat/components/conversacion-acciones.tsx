import { useChatRuta } from "@/features/comunicaciones/chat/hooks/use-chat-ruta"
import { EditarActividad } from "@/features/comunicaciones/chat/components/editar-actividad"
import { EditarGrupoDialog } from "@/features/comunicaciones/chat/components/editar-grupo-dialog"
import {
  ETIQUETA_EDITAR,
  bloqueoActividad,
  esActividadEditable,
  esCategoriaActividad,
  gestionaActividad,
} from "@/features/comunicaciones/chat/lib/actividad-editable"
import { CHAT_FUNCIONES, PROXIMAMENTE } from "@/features/comunicaciones/chat/lib/funciones-disponibles"
import { useState, type ReactNode } from "react"
import { VotacionRapidaDialog } from "@/features/comunicaciones/chat/components/votacion-rapida-dialog"
import { useChatAccess } from "@/features/comunicaciones/chat/api/use-chat-access"
import { ReportarDialog } from "@/features/comunicaciones/chat/components/moderacion-dialog"
import { useCerrarEleccion } from "@/features/comunicaciones/chat/api/mutations/use-crear-eleccion"
import { EliminarDeBandejaDialog } from "@/features/comunicaciones/chat/components/eliminar-de-bandeja-dialog"
import { accionesBandeja, esComunicadoRecibido } from "@/features/comunicaciones/chat/lib/acciones-bandeja"
import { MiembrosDialog } from "@/features/comunicaciones/chat/components/miembros-dialog"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuCheckboxItem,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { Conversacion } from "@/features/comunicaciones/chat/api/types"
import { SILENCIOS, subtituloSilencio } from "@/features/comunicaciones/chat/lib/silencios"
import { MEDIOS_ALERTA, alertasDe, describirAlertas } from "@/features/comunicaciones/chat/lib/alertas"
import { useAlertasConversacion } from "@/features/comunicaciones/chat/api/mutations/use-ajustes-chat"
import {
  useArchivarConversacion,
  useDuplicarConversacion,
  useEliminarConversacion,
  useOcultarConversacion,
  useMarcarLeido,
  useMarcarNoLeido,
  useRenombrarConversacion,
  useSalirConversacion,
  useSilenciarConversacion,
} from "@/features/comunicaciones/chat/api/mutations/use-acciones-conversacion"
import { ArchiveIcon, BellIcon, BellRingingIcon, BellSlashIcon, ChatReadIcon, ChatUnreadIcon, CopyIcon, DotsThreeVerticalIcon, EyeSlashIcon, LightningIcon, PencilSimpleIcon, PersonAddIcon, PersonRemoveIcon, SignOutIcon, TrashIcon, UnarchiveIcon, WarningIcon, XIcon, XSquareIcon } from "@/components/ui/icons"

// Los items del menú base van en mayúsculas; el diseño del chat los pide en oración.
const ITEM = "gap-3 py-2.5 text-sm font-normal tracking-normal normal-case [&_svg]:size-5!"


type Dialogo = "participantes" | "reportar" | "ocultar" | "renombrar" | "editarActividad" | "eliminar" | "salir" | "votacion" | "cerrarEleccion" | null

interface ConversacionAccionesProps {
  conversacion: Conversacion
  // "fila": editar, eliminar y menú en la lista; "encabezado": solo el menú.
  variante: "fila" | "encabezado"
  activa?: boolean
  // La conversación deja de estar disponible en la vista actual.
  onSalida: () => void
  className?: string
}

export function ConversacionAcciones({
  conversacion: c,
  variante,
  activa = false,
  onSalida,
  className,
}: ConversacionAccionesProps) {
  const { notify } = useNotify()
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const [nombre, setNombre] = useState(c.nombre)

  const silenciar = useSilenciarConversacion()
  const cambiarAlertas = useAlertasConversacion()
  const alertas = alertasDe(c)
  const marcarLeido = useMarcarLeido()
  const marcarNoLeido = useMarcarNoLeido()
  const duplicar = useDuplicarConversacion()
  const archivar = useArchivarConversacion()
  const renombrar = useRenombrarConversacion()
  const eliminar = useEliminarConversacion()
  const salir = useSalirConversacion()
  const ocultar = useOcultarConversacion()
  const cerrarEleccion = useCerrarEleccion()

  const { puedeGestionar, perfil } = useChatAccess()
  const { portal } = useChatRuta()
  // Foros (CANAL) y grupos se administran igual: solo quien administra (`esAdmin`). El canal de una
  // actividad lo gestiona además su creador (mientras siga dentro) y los directivos miembros.
  const esCanal = c.tipo === "CANAL" || c.tipo === "GRUPO"
  const gestionaCanal =
    esCanal && (esCategoriaActividad(c.categoria) ? gestionaActividad(c, perfil) : (c.esAdmin ?? puedeGestionar))
  const creadorGrupo = c.tipo === "GRUPO" && !!(c.esCreador || c.esAdmin)
  // Comunicado recibido: "Eliminar de mi bandeja", nunca "Salir del foro" (acciones-bandeja.ts).
  const { eliminarDeBandeja, salir: destinoSalir } = accionesBandeja(c)
  const comunicadoRecibido = esComunicadoRecibido(c)
  const onError = (error: unknown) => notify(getErrorMessage(error), { variant: "error" })
  const cerrar = () => setDialogo(null)

  // Elección, encuesta, evaluación o comunicado propios: el lápiz abre "Editar …" con todos sus
  // datos; un grupo, "Editar grupo" (descripción, imagen y quién escribe); un foro solo se renombra.
  const actividadEditable = esActividadEditable(c, perfil)
  // QA 79: en curso no se edita ni elimina; finalizada no se edita. El back valida igual (409).
  const bloqueo = bloqueoActividad(c)
  const abrirRenombrar = () => {
    if (bloqueo.editar) return
    if (actividadEditable) {
      setDialogo("editarActividad")
      return
    }
    setNombre(c.nombre)
    setDialogo("renombrar")
  }

  const botonFila = cn(
    "grid size-7 place-items-center rounded-md focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
    activa ? "hover:bg-white/20" : "hover:bg-muted",
  )

  return (
    <div className={cn("flex items-center", className)}>
      {variante === "fila" && gestionaCanal && (
        <>
          <button
            type="button"
            aria-label={`Editar ${c.nombre}`}
            // aria-disabled (no `disabled`) para que el title siga mostrando el motivo al pasar el mouse.
            aria-disabled={!!bloqueo.editar || undefined}
            title={bloqueo.editar ?? "Editar"}
            onClick={abrirRenombrar}
            className={cn(botonFila, bloqueo.editar && "cursor-not-allowed opacity-40 hover:bg-transparent")}
          >
            <PencilSimpleIcon className="size-4.5" />
          </button>
          <button
            type="button"
            aria-label={`Eliminar ${c.nombre}`}
            aria-disabled={!!bloqueo.eliminar || undefined}
            title={bloqueo.eliminar ?? "Eliminar"}
            onClick={() => {
              if (!bloqueo.eliminar) setDialogo("eliminar")
            }}
            className={cn(botonFila, bloqueo.eliminar && "cursor-not-allowed opacity-40 hover:bg-transparent")}
          >
            <TrashIcon className="size-4.5" />
          </button>
        </>
      )}
      {/* El overlay de acciones tapa los indicadores de la fila: la campana tachada se repite junto
          a la flecha para que el silencio siga visible al pasar el mouse (como WhatsApp). */}
      {variante === "fila" && c.silenciadoHasta && (
        <BellSlashIcon aria-label="Silenciado" role="img" className="mx-0.5 size-4 shrink-0 opacity-60" />
      )}

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Opciones de ${c.nombre}`}
          className={cn(
            variante === "fila"
              ? botonFila
              : "grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none data-popup-open:bg-muted/60",
          )}
        >
          <DotsThreeVerticalIcon className={variante === "fila" ? "size-4.5" : "size-5"} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align={variante === "fila" ? "start" : "end"} className="w-60">
          <DropdownMenuItem className={ITEM} onClick={() => setDialogo("reportar")}>
            <WarningIcon />
            <span className="flex-1">Reportar conversación</span>
          </DropdownMenuItem>
          {/* Mensajería y comunicados recibidos (M.2.RET.2, §4.3): elecciones, encuestas y evaluaciones tienen su ciclo. */}
          {(eliminarDeBandeja || portal) && (
            <DropdownMenuItem className={cn(ITEM, "text-red")} onClick={() => setDialogo("ocultar")}>
              <EyeSlashIcon />
              <span className="flex-1">Eliminar de mi bandeja</span>
            </DropdownMenuItem>
          )}
          {!portal && (
            <>
          {/* M.2.BAN.2: en un grupo, quien lo creó agrega y retira participantes (abre el panel de
              participantes existente, "Añadir personas a…"). */}
          {creadorGrupo && (
            <>
              <DropdownMenuItem className={ITEM} onClick={() => setDialogo("participantes")}>
                <PersonAddIcon />
                Agregar participantes
              </DropdownMenuItem>
              <DropdownMenuItem className={ITEM} onClick={() => setDialogo("participantes")}>
                <PersonRemoveIcon />
                Retirar participante
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          {gestionaCanal && (
            <DropdownMenuItem
              className={ITEM}
              disabled={!CHAT_FUNCIONES.votacionRapida}
              onClick={() => setDialogo("votacion")}
            >
              <LightningIcon />
              <span className="flex-1">Votación rápida</span>
              {!CHAT_FUNCIONES.votacionRapida && <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tracking-normal text-muted-foreground normal-case">{PROXIMAMENTE}</span>}
            </DropdownMenuItem>
          )}
          {actividadEditable && (
            <DropdownMenuItem
              className={ITEM}
              disabled={!!bloqueo.editar}
              title={bloqueo.editar ?? undefined}
              onClick={() => setDialogo("editarActividad")}
            >
              <PencilSimpleIcon />
              <span className="flex flex-col">
                {ETIQUETA_EDITAR[c.categoria as keyof typeof ETIQUETA_EDITAR]}
                {bloqueo.editar && <span className="text-xs text-muted-foreground">{bloqueo.editar}</span>}
              </span>
            </DropdownMenuItem>
          )}
          {/* Solo quien gestiona la elección puede cerrarla, y solo mientras sigue abierta. */}
          {c.categoria === "VOTACION" && gestionaCanal && c.actividadAbierta && (
            <DropdownMenuItem className={ITEM} onClick={() => setDialogo("cerrarEleccion")}>
              <XSquareIcon />
              Cerrar proceso electoral
            </DropdownMenuItem>
          )}
          {/* Como WhatsApp: un solo ítem según el estado real (comms-service solo devuelve
              `silenciadoHasta` mientras el silencio está vigente). Silenciada: "Desactivar silencio"
              (DURACION NINGUNA) con el fin en relativo; si no, submenú 8 horas / 1 semana / Siempre. */}
          {c.silenciadoHasta ? (
            <DropdownMenuItem
              className={cn(ITEM, "items-start")}
              disabled={!CHAT_FUNCIONES.activarNotificaciones || silenciar.isPending}
              onClick={() =>
                silenciar.mutate(
                  { id: c.id, duracion: "NINGUNA" },
                  { onSuccess: () => notify(`Notificaciones activadas en ${c.nombre}.`), onError },
                )
              }
            >
              <BellIcon className="mt-0.5" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span>Desactivar silencio de notificaciones</span>
                <span className="text-xs font-normal tracking-normal text-muted-foreground normal-case">
                  {subtituloSilencio(c.silenciadoHasta)}
                </span>
              </span>
              {!CHAT_FUNCIONES.activarNotificaciones && <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tracking-normal text-muted-foreground normal-case">{PROXIMAMENTE}</span>}
            </DropdownMenuItem>
          ) : (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className={ITEM}>
              <BellSlashIcon />
              Silenciar notificaciones
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-36">
              {SILENCIOS.map((s) => (
                <DropdownMenuItem
                  key={s.valor}
                  className={ITEM}
                  onClick={() =>
                    silenciar.mutate(
                      { id: c.id, duracion: s.valor },
                      { onSuccess: () => notify(s.aviso), onError },
                    )
                  }
                >
                  {s.etiqueta}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          )}
          {/* Tipo de alerta (HU 7): por qué medios avisa esta conversación. El sonido va con la campana. */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className={ITEM}>
              <BellRingingIcon />
              Tipo de alerta
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-40">
              {MEDIOS_ALERTA.map((medio) => (
                <DropdownMenuCheckboxItem
                  key={medio.clave}
                  className={ITEM}
                  checked={alertas[medio.clave]}
                  disabled={cambiarAlertas.isPending || (medio.clave === "sonido" && !alertas.campana)}
                  onCheckedChange={(v) => {
                    const nuevas = { ...alertas, [medio.clave]: v }
                    cambiarAlertas.mutate(
                      { id: c.id, alertas: nuevas },
                      { onSuccess: () => notify(`Alertas de ${c.nombre}: ${describirAlertas(nuevas).toLowerCase()}.`), onError },
                    )
                  }}
                >
                  {medio.etiqueta}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          {c.noLeidos > 0 ? (
            <DropdownMenuItem
              className={ITEM}
              onClick={() => marcarLeido.mutate(c.id, { onError })}
            >
              <ChatReadIcon />
              Marcar como leído
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className={ITEM}
              onClick={() => {
                // La conversación abierta se cierra ANTES de marcarla: abierta y a la vista, la
                // página la vuelve a leer apenas su contador sube (chat-page) y la marca se perdía
                // en el acto. `mutateAsync` porque este menú se desmonta al cerrar (el aviso igual sale).
                if (activa) onSalida()
                marcarNoLeido
                  .mutateAsync(c.id)
                  .then(() => notify(`${c.nombre} quedó como no leído.`))
                  .catch(onError)
              }}
            >
              <ChatUnreadIcon />
              Marcar como no leído
            </DropdownMenuItem>
          )}
          {gestionaCanal && (
            <DropdownMenuItem
              className={ITEM}
              disabled={!CHAT_FUNCIONES.duplicar}
              onClick={() =>
                duplicar.mutate(c.id, {
                  onSuccess: (copia) => notify(`Se creó ${copia.nombre}.`),
                  onError,
                })
              }
            >
              <CopyIcon />
              <span className="flex-1">Duplicar</span>
              {!CHAT_FUNCIONES.duplicar && <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tracking-normal text-muted-foreground normal-case">{PROXIMAMENTE}</span>}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className={ITEM}
            onClick={() =>
              archivar.mutate(
                { id: c.id, archivar: !c.archivada },
                {
                  onSuccess: () =>
                    notify(
                      c.archivada
                        ? `${c.nombre} volvió a tus conversaciones.`
                        : `${c.nombre} se movió a Archivados.`,
                    ),
                  onError,
                },
              )
            }
          >
            {c.archivada ? <UnarchiveIcon /> : <ArchiveIcon />}
            {c.archivada ? "Desarchivar" : "Archivar"}
          </DropdownMenuItem>
          {destinoSalir && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem className={ITEM} onClick={() => setDialogo("salir")}>
                <SignOutIcon />
                Salir {destinoSalir}
              </DropdownMenuItem>
            </>
          )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {gestionaCanal && (
        <VotacionRapidaDialog
          conversacionId={c.id}
          open={dialogo === "votacion"}
          onClose={cerrar}
        />
      )}

      <Confirmacion
        open={dialogo === "cerrarEleccion"}
        onClose={cerrar}
        titulo="Cerrar proceso electoral"
        accion="Cerrar votación"
        colorAccion="primary"
        pendiente={cerrarEleccion.isPending}
        onConfirmar={() =>
          cerrarEleccion.mutate(c.id, {
            onSuccess: () => {
              notify("Cerraste la votación. Ya no se reciben más votos.")
              cerrar()
            },
            onError,
          })
        }
      >
        <strong className="block font-semibold text-foreground">
          ¿Deseas finalizar manualmente este proceso electoral?
        </strong>
        Al cerrar la votación, los participantes ya no podrán votar y los resultados quedarán
        disponibles según la configuración definida.
      </Confirmacion>

      <EliminarDeBandejaDialog
        open={dialogo === "ocultar"}
        conversacion={c.nombre}
        comunicado={comunicadoRecibido}
        pendiente={ocultar.isPending}
        error={ocultar.isError ? ocultar.error : null}
        onClose={() => {
          ocultar.reset()
          cerrar()
        }}
        onConfirmar={() =>
          ocultar.mutate(c.id, {
            onSuccess: () => {
              notify(`${c.nombre} se eliminó de tu bandeja.`)
              cerrar()
              onSalida()
            },
          })
        }
      />

      {creadorGrupo && (
        <MiembrosDialog conversacion={c} open={dialogo === "participantes"} onClose={cerrar} />
      )}

      <EditarActividad conversacion={c} open={dialogo === "editarActividad"} onClose={cerrar} />
      <ReportarDialog
        conversacionId={c.id}
        nombre={c.nombre}
        open={dialogo === "reportar"}
        onClose={cerrar}
        onReportada={() => {
          cerrar()
          notify("Conversación reportada.")
        }}
      />

      {/* Grupo: nombre, descripción, imagen y quién escribe; foro: solo el nombre. */}
      {c.tipo === "GRUPO" && (
        <EditarGrupoDialog conversacion={c} open={dialogo === "renombrar"} onClose={cerrar} />
      )}

      <Dialog open={dialogo === "renombrar" && c.tipo !== "GRUPO"} onOpenChange={(open) => !open && cerrar()}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const limpio = nombre.trim()
              if (!limpio || renombrar.isPending) return
              renombrar.mutate(
                { id: c.id, nombre: limpio },
                {
                  onSuccess: () => {
                    notify(c.tipo === "GRUPO" ? "Grupo actualizado." : "Foro actualizado.")
                    cerrar()
                  },
                  onError,
                },
              )
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>{c.tipo === "GRUPO" ? "Editar grupo" : "Editar foro"}</DialogTitle>
              <DialogDescription>El nuevo nombre lo verán todos los miembros.</DialogDescription>
            </DialogHeader>
            <Field variant="outlined">
              <FieldLabel htmlFor={`renombrar-${c.id}`}>
                {c.tipo === "GRUPO" ? "Nombre del grupo" : "Nombre del foro"}*
              </FieldLabel>
              <Input placeholder="Agregar"
                id={`renombrar-${c.id}`}
                autoFocus
                value={nombre}
                maxLength={80}
                onChange={(e) => setNombre(e.target.value)}
              />
            </Field>
            <DialogFooter>
              <Button variant="outline" color="neutral"
                type="button"
                onClick={cerrar}
                disabled={renombrar.isPending}
              >
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={!nombre.trim() || renombrar.isPending}
                aria-busy={renombrar.isPending}
              >
                Guardar cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Confirmacion
        open={dialogo === "eliminar"}
        onClose={cerrar}
        titulo={`¿Eliminar ${c.nombre}?`}
        accion={c.tipo === "GRUPO" ? "Eliminar grupo" : "Eliminar foro"}
        pendiente={eliminar.isPending}
        onConfirmar={() =>
          eliminar.mutate(c.id, {
            onSuccess: () => {
              notify(`Se eliminó ${c.nombre}.`)
              cerrar()
              if (activa) onSalida()
            },
            onError,
          })
        }
      >
        Se borrarán {c.tipo === "GRUPO" ? "el grupo" : "el foro"} y sus mensajes para todos los miembros. Esta acción no se puede
        deshacer.
      </Confirmacion>

      <Confirmacion
        open={dialogo === "salir"}
        onClose={cerrar}
        titulo={`¿Salir de ${c.nombre}?`}
        accion={`Salir ${destinoSalir}`}
        pendiente={salir.isPending}
        onConfirmar={() =>
          salir.mutate(c.id, {
            onSuccess: () => {
              notify(`Saliste de ${c.nombre}.`)
              cerrar()
              if (activa) onSalida()
            },
            onError,
          })
        }
      >
        {/* Un grupo no tiene sucesión (decisión de Natalia, comms-service `salir`): si sale quien lo
            creó, el grupo sigue pero nadie puede agregar ni quitar participantes. */}
        {c.tipo === "GRUPO" && c.esAdmin
          ? "Eres quien creó el grupo. Si sales, el grupo seguirá y sus miembros podrán seguir conversando, pero quedará sin administrador: nadie podrá agregar ni quitar participantes, y tú no podrás volver."
          : c.tipo === "GRUPO"
            ? "Dejarás de recibir sus mensajes. Para volver, quien creó el grupo tendrá que agregarte de nuevo."
            : "Dejarás de recibir sus mensajes. Para volver, un administrador tendrá que agregarte de nuevo. Si eres el último administrador, la persona más antigua del foro pasará a administrarlo."}
      </Confirmacion>
    </div>
  )
}

function Confirmacion({
  open,
  onClose,
  titulo,
  accion,
  colorAccion = "destructive",
  pendiente,
  onConfirmar,
  children,
}: {
  open: boolean
  onClose: () => void
  titulo: string
  accion: string
  colorAccion?: "destructive" | "primary"
  pendiente: boolean
  onConfirmar: () => void
  children: ReactNode
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && !pendiente && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={pendiente}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color={colorAccion}
            disabled={pendiente}
            aria-busy={pendiente}
            onClick={onConfirmar}
          >
            {accion}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
