import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  DotsThreeVerticalIcon,
  EyeSlashIcon,
  FileDownloadOutlinedIcon,
  PushPinIcon,
  SpeakerXIcon,
  XIcon,
} from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { CharacterCounter } from "@/components/ui/character-counter"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { TextoFormateado } from "@/features/comunicaciones/chat/components/texto-formateado"
import { fechaCorta, horaMensaje } from "@/features/comunicaciones/chat/lib/chat-format"
import { descargarAdjunto, pesoLegible } from "@/features/comunicaciones/chat/lib/archivo-adjunto"
import { decodificarMenciones } from "@/features/comunicaciones/chat/lib/menciones"
import {
  useAccionesParticipacion,
  useSilenciar,
} from "@/features/comunicaciones/espacios/api/mutations/use-acciones-espacio"
import type { EspacioDetalle, Participacion } from "@/features/comunicaciones/espacios/api/types"

type TipoDialogo = "editar" | "ocultar" | "silenciar"

/**
 * Una intervención del chat o del foro. Oculta: se ve "Oculta por el moderador" sin texto ni
 * adjuntos. Editar y retirar: el autor, 15 minutos. Fijar, ocultar y silenciar: el docente propietario.
 * `extra` agrega acciones del foro (marcar solución).
 */
export function ParticipacionItem({
  espacio,
  p,
  esDocente,
  etiqueta,
  extra,
  columnas = false,
  burbuja = false,
}: {
  espacio: EspacioDetalle
  p: Participacion
  esDocente: boolean
  etiqueta?: string
  extra?: { label: string; onClick: () => void }[]
  /** Foro (M.3.CHA.1): autor y fecha en una columna a la izquierda, el texto a la derecha. */
  columnas?: boolean
  /** Chat (M.3.CHA.2): burbujas, las propias a la derecha; la oculta, una línea sin burbuja. */
  burbuja?: boolean
}) {
  const id = espacio.espacio.id
  const { notify } = useNotify()
  const acciones = useAccionesParticipacion(id)
  const { silenciar } = useSilenciar(id)
  const [dialogo, setDialogo] = useState<TipoDialogo | null>(null)
  const [valor, setValor] = useState("")
  const abierto = espacio.espacio.estado === "ABIERTO"
  const moderar = espacio.puedeAdministrar && !p.oculta && !p.retirada
  const fallar = (error: unknown) => notify(getErrorMessage(error), { variant: "error" })

  const abrir = (tipo: TipoDialogo) => {
    setValor(tipo === "editar" ? decodificarMenciones(p.texto ?? "", p.menciones) : "")
    setDialogo(tipo)
  }

  const confirmar = () => {
    const texto = valor.trim()
    if (!texto || !dialogo) return
    const cerrar = { onSuccess: () => setDialogo(null), onError: fallar }
    if (dialogo === "editar") acciones.editar.mutate({ mensaje: p.id, texto }, cerrar)
    if (dialogo === "ocultar") acciones.ocultar.mutate({ mensaje: p.id, motivo: texto }, cerrar)
    if (dialogo === "silenciar") silenciar.mutate({ usuario: p.autorId, motivo: texto }, cerrar)
  }

  const hayMenu = abierto && (moderar || p.editable || (extra?.length ?? 0) > 0)
  // Al docente no se le silencia: el backend solo admite estudiantes de la actividad.
  const puedeSilenciar = moderar && !p.esPropia
  const propia = burbuja && p.esPropia

  return (
    <article
      id={`participacion-${p.id}`}
      className={cn(
        burbuja ? "flex flex-col gap-1" : "rounded-md border p-3",
        burbuja && (propia ? "items-end" : "items-start"),
        // M.3.CHA.2: la oculta va en una sola línea, «Autor · hora · Oculta por el moderador.», en cursiva.
        burbuja && p.oculta && "flex-row flex-wrap items-center gap-1 text-sm text-muted-foreground italic",
        columnas && "md:grid md:grid-cols-[9rem_minmax(0,1fr)_auto] md:gap-x-4",
        !burbuja && p.meMenciona && "border-yellow-stroke bg-yellow-22/60",
      )}
    >
      <header
        className={cn(
          "flex items-start justify-between gap-2",
          columnas && "md:contents",
          burbuja && "items-center",
          propia && "flex-row-reverse",
        )}
      >
        <p
          className={cn(
            "flex flex-wrap items-center gap-2 text-sm",
            burbuja && "gap-1 text-xs text-muted-foreground",
            columnas && "md:col-start-1 md:row-start-1 md:flex-col md:items-start md:gap-0.5",
          )}
        >
          <span className={cn(!burbuja && "font-medium")}>{p.autor}</span>
          <span className="text-xs text-muted-foreground">
            {burbuja && "· "}
            {burbuja
              ? horaMensaje(p.fecha)
              : columnas
                ? fechaCorta(p.fecha)
                : `${fechaCorta(p.fecha)} · ${horaMensaje(p.fecha)}`}
            {p.editada && " · Editado"}
          </span>
          {p.fijada && (
            <Badge variant="soft" color="info">
              <PushPinIcon data-icon="inline-start" aria-hidden />
              Fijado
            </Badge>
          )}
          {etiqueta && (
            <Badge variant="soft" color="success">
              {etiqueta}
            </Badge>
          )}
        </p>
        {hayMenu && (
          <div className={cn(columnas && "md:col-start-3 md:row-start-1")}>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    color="neutral"
                    size="icon-sm"
                    aria-label={`Acciones de la participación de ${p.autor}`}
                  >
                    <DotsThreeVerticalIcon />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                {p.editable && (
                  <DropdownMenuItem onClick={() => abrir("editar")}>Editar</DropdownMenuItem>
                )}
                {p.editable && (
                  <DropdownMenuItem
                    onClick={() => acciones.retirar.mutate(p.id, { onError: fallar })}
                  >
                    Retirar
                  </DropdownMenuItem>
                )}
                {moderar && (
                  <DropdownMenuItem
                    onClick={() =>
                      acciones.fijar.mutate(
                        { mensaje: p.id, fijado: !p.fijada },
                        { onError: fallar },
                      )
                    }
                  >
                    {p.fijada ? "Desfijar mensaje" : "Fijar mensaje"}
                  </DropdownMenuItem>
                )}
                {extra?.map((x) => (
                  <DropdownMenuItem key={x.label} onClick={x.onClick}>
                    {x.label}
                  </DropdownMenuItem>
                ))}
                {moderar && (
                  <DropdownMenuItem onClick={() => abrir("ocultar")}>
                    <EyeSlashIcon aria-hidden />
                    Ocultar
                  </DropdownMenuItem>
                )}
                {puedeSilenciar && (
                  <DropdownMenuItem onClick={() => abrir("silenciar")}>
                    <SpeakerXIcon aria-hidden />
                    Silenciar en este espacio
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </header>

      <div
        className={cn(
          "min-w-0",
          columnas && "md:col-start-2 md:row-start-1 md:[&>*:first-child]:mt-0",
          burbuja &&
            !p.oculta &&
            !p.retirada &&
            "max-w-[85%] rounded-xl border px-3 py-2 text-sm [&>*:first-child]:mt-0",
          burbuja && !p.oculta && !p.retirada && (propia ? "border-blue-stroke bg-blue-22" : "bg-muted/40"),
          burbuja && p.meMenciona && "border-yellow-stroke bg-yellow-22/60",
        )}
      >
        {p.oculta ? (
          <p
            className={cn(
              "flex items-start gap-1.5 text-sm text-muted-foreground italic",
              burbuja ? "items-center" : "mt-1",
            )}
          >
            {burbuja && <span aria-hidden>·</span>}
            <EyeSlashIcon aria-hidden className="mt-0.5 size-4 shrink-0 not-italic" />
            Oculta por el moderador.
            {esDocente && p.motivoOculta ? ` Motivo: ${p.motivoOculta}` : ""}
          </p>
        ) : p.retirada ? (
          <p className="mt-1 text-sm text-muted-foreground italic">
            El autor retiró esta participación.
          </p>
        ) : (
          <>
            {p.texto && (
              <div className="mt-1">
                <TextoFormateado texto={p.texto} menciones={p.menciones} />
              </div>
            )}
            {p.adjuntos.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2">
                {p.adjuntos
                  .filter((a) => !a.eliminadoEn && a.archivoId)
                  .map((a) => (
                    <li key={a.archivoId}>
                      <Button
                        variant="outline"
                        color="neutral"
                        size="sm"
                        onClick={() =>
                          descargarAdjunto(a.archivoId as number, a.nombre).catch(fallar)
                        }
                      >
                        <FileDownloadOutlinedIcon data-icon="inline-start" aria-hidden />
                        {a.nombre} {a.peso ? `(${pesoLegible(a.peso)})` : ""}
                      </Button>
                    </li>
                  ))}
              </ul>
            )}
          </>
        )}
      </div>

      <Dialog open={dialogo !== null} onOpenChange={(o) => !o && setDialogo(null)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>
              {dialogo === "editar" && "Editar participación"}
              {dialogo === "ocultar" && `Ocultar participación de ${p.autor}`}
              {dialogo === "silenciar" && `Silenciar a ${p.autor} en este espacio`}
            </DialogTitle>
          </DialogHeader>
          {dialogo === "silenciar" && (
            <p className="text-sm text-muted-foreground">
              <strong className="font-semibold text-foreground">{p.autor}</strong> no podrá escribir en este espacio hasta que usted lo reactive. Sus
              participaciones anteriores se conservan.
            </p>
          )}
          {/* M.3.MOD.2: explica qué ve el autor antes de pedir el motivo. */}
          {dialogo === "ocultar" && (
            <p className="text-sm text-muted-foreground">
              La participación no se borra: su autor la verá como «Oculta por el moderador» y se
              ocultan también sus adjuntos.
            </p>
          )}
          <Field variant="outlined">
            <FieldLabel htmlFor={`valor-${p.id}`}>
              {dialogo === "editar" ? "Texto *" : "Motivo *"}
            </FieldLabel>
            <Textarea
              id={`valor-${p.id}`}
              className={TEXTAREA_OUTLINED}
              placeholder={dialogo === "editar" ? undefined : "Describa el motivo"}
              value={valor}
              maxLength={dialogo === "editar" ? 4000 : 500}
              onChange={(e) => setValor(e.target.value)}
            />
            {dialogo !== "editar" && <CharacterCounter value={valor} max={500} />}
          </Field>
          <DialogFooter>
            <Button variant="outline" color="neutral" onClick={() => setDialogo(null)}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
            <Button
              disabled={!valor.trim()}
              onClick={confirmar}
              color={dialogo === "editar" ? "primary" : "destructive"}
            >
              {dialogo === "editar" && "Guardar"}
              {dialogo === "ocultar" && "Ocultar"}
              {dialogo === "silenciar" && "Silenciar en este espacio"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  )
}
