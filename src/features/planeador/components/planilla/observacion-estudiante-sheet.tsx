import { useEffect, useRef, useState } from "react"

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
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  BrushIcon,
  CheckIcon,
  CopyIcon,
  HourglassIcon,
  InfoIcon,
  SpinnerIcon,
  WarningCircleIcon,
  XIcon,
  ClipboardPasteIcon,
} from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import { ENLACE_VALIDO } from "@/features/planeador/components/planilla/dialogs-agregar-evidencia"
import { ObservacionEvidenciasSeccion } from "@/features/planeador/components/planilla/observacion-evidencias-seccion"
import { OBSERVACION_MAX_CARACTERES as MAX_CARACTERES } from "@/features/planeador/lib/observacion"
import { useMomentoRegistroCatalog } from "@/features/planeador/api/query/catalogos-lista-valor"
import type { CeldaEvidencia } from "@/features/planeador/api/types/planilla"


function iniciales(nombreCompleto: string): string {
  const partes = nombreCompleto.trim().split(/\s+/)
  return ((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase()
}

export interface EstudianteObservable {
  id: number
  nombreCompleto: string
  observacion: string | null
  /** Regla 61: enlace guardado; `undefined` si la vista no lo trae. */
  enlace?: string | null
  /** Momento guardado (VALOR: INICIO/PROCESO/CIERRE); `undefined` si la vista no lo trae. */
  momento?: string | null
  fecha: string | null
  /** Corrección pendiente del coordinador: los campos de arriba son la propuesta. */
  pendienteAprobacion?: boolean
}


interface ObservacionEstudianteSheetProps {
  estudiante: EstudianteObservable | null
  contexto: string
  evidencias?: CeldaEvidencia[]
  guardando?: boolean
  onOpenChange: (open: boolean) => void
  /** `enlace` solo viaja si cambió: omitido no lo toca, vacío lo quita. */
  onGuardar: (estudiante: EstudianteObservable, texto: string, enlace?: string, momento?: string) => void
  onAgregarEvidencia?: (archivo: File) => void
  agregandoEvidencia?: boolean
  onQuitarEvidencia?: (evidencia: CeldaEvidencia) => void
  quitandoEvidenciaPk?: number | null
  /** Error del backend al agregar/quitar evidencia: se muestra en la sección. */
  errorEvidencia?: string | null
  /** Error del backend al guardar: dentro del sheet, no detrás de su overlay. */
  errorGuardar?: string | null
  actividadSinComenzar?: boolean
  /** «Duplicar en…»: copia el texto guardado a los estudiantes Pendientes de calificar. */
  onDuplicar?: () => void
}

export function ObservacionEstudianteSheet({
  estudiante,
  contexto,
  evidencias = [],
  guardando,
  onOpenChange,
  onGuardar,
  onAgregarEvidencia,
  agregandoEvidencia,
  onQuitarEvidencia,
  quitandoEvidenciaPk,
  errorEvidencia,
  errorGuardar,
  actividadSinComenzar,
  onDuplicar,
}: ObservacionEstudianteSheetProps) {
  const [texto, setTexto] = useState("")
  // "Momento": id de TLISTA_VALOR (MOMENTO_REGISTRO), borrador local sin persistir.
  const [momento, setMomento] = useState("")
  const { data: momentos = [] } = useMomentoRegistroCatalog()
  const [copiado, setCopiado] = useState(false)
  const [errorPortapapeles, setErrorPortapapeles] = useState<string | null>(null)

  async function copiarObservacion() {
    try {
      setErrorPortapapeles(null)
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1500)
    } catch {
      setErrorPortapapeles("No se pudo copiar la observación.")
    }
  }

  async function pegarObservacion() {
    try {
      setErrorPortapapeles(null)
      const pegado = await navigator.clipboard.readText()
      if (pegado) setTexto(pegado.slice(0, MAX_CARACTERES))
    } catch {
      setErrorPortapapeles("No se pudo pegar: el navegador no permitió leer el portapapeles. Usa Ctrl+V.")
    }
  }
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const textoGuardadoRef = useRef("")
  const [enlace, setEnlace] = useState("")
  const enlaceGuardadoRef = useRef("")
  const momentoGuardadoRef = useRef("")

  useEffect(() => {
    if (estudiante) {
      textoGuardadoRef.current = estudiante.observacion ?? ""
      setTexto(textoGuardadoRef.current)
      enlaceGuardadoRef.current = estudiante.enlace ?? ""
      setEnlace(enlaceGuardadoRef.current)
      setMomento("")
      momentoGuardadoRef.current = ""
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estudiante?.id])

  // Precarga el momento guardado; espera al catálogo para resolver su id.
  // Sin momento guardado (null), arranca en el predeterminado de Listas valor.
  useEffect(() => {
    const guardado = estudiante?.momento?.trim().toUpperCase()
    if (!guardado) {
      const predeterminado = estudiante?.momento !== undefined ? momentos.find((m) => m.predeterminado) : undefined
      if (predeterminado) setMomento((actual) => actual || String(predeterminado.id))
      return
    }
    const match = momentos.find((m) => m.nombre.trim().toUpperCase() === guardado)
    if (!match) return
    momentoGuardadoRef.current = String(match.id)
    setMomento((actual) => actual || String(match.id))
  }, [estudiante?.id, estudiante?.momento, momentos])

  const sinAsistencia = estudiante?.fecha == null
  const enlaceLimpio = enlace.trim()
  const enlaceInvalido = enlaceLimpio !== "" && !ENLACE_VALIDO.test(enlaceLimpio)
  // Regla 61: archivos o enlace, no los dos.
  const tieneEnlace = enlaceLimpio !== ""
  const tieneArchivos = evidencias.length > 0
  const puedeGuardar =
    (Boolean(texto.trim()) || tieneArchivos || tieneEnlace) && !enlaceInvalido && !sinAsistencia && !guardando

  function handleOpenChange(open: boolean) {
    if (!open && (texto !== textoGuardadoRef.current || enlace !== enlaceGuardadoRef.current || momento !== momentoGuardadoRef.current)) {
      setConfirmarSalida(true)
      return
    }
    onOpenChange(open)
  }

  return (
    <Sheet open={estudiante != null} onOpenChange={handleOpenChange}>
      <SheetContent className="gap-0 p-0">
        <SheetHeader className="pb-4">
          <SheetTitle>Observación individual</SheetTitle>
          {estudiante && (
            <>
              <div className="flex items-center gap-3">
                <Avatar size="lg">
                  <AvatarFallback>{iniciales(estudiante.nombreCompleto)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-semibold">{estudiante.nombreCompleto}</p>
                  {estudiante.fecha && (
                    <p className="text-xs text-muted-foreground">Asistencia: {estudiante.fecha}</p>
                  )}
                  {estudiante.pendienteAprobacion && (
                    <p className="flex items-center gap-1 text-xs text-orange">
                      <HourglassIcon className="size-3.5 shrink-0" />
                      Corrección pendiente de aprobación del coordinador
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{contexto}</p>
            </>
          )}
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-8">
          <div className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
            <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
            {sinAsistencia
              ? actividadSinComenzar
                ? "Esta actividad todavía no comienza: se podrá observar a este estudiante cuando empiece."
                : "Este estudiante no tiene asistencia registrada en la ventana de la actividad. Regístrala desde Asistencia para poder observarlo."
              : "La observacion que se añada se utilizara para construir el informe del periodo en el estudiante."}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-end gap-1">
              {onDuplicar && (
                <Button
                  type="button"
                  variant="outline"
                  color="neutral"
                  size="sm"
                  disabled={!estudiante?.observacion?.trim() || texto !== textoGuardadoRef.current}
                  title={
                    !estudiante?.observacion?.trim()
                      ? "Guarda la observación para poder duplicarla."
                      : texto !== textoGuardadoRef.current
                        ? "Guarda los cambios para duplicar el texto guardado."
                        : undefined
                  }
                  onClick={onDuplicar}
                >
                  <CopyIcon data-icon="inline-start" />
                  Duplicar en…
                </Button>
              )}
              {/* Copiar/pegar para repetir la observación en otro estudiante. */}
              <Tooltip>
                <TooltipTrigger render={<span className="inline-flex" />}>
                  <Button
                    type="button"
                    variant="outline"
                    color="neutral"
                    size="icon-xs"
                    disabled={!texto}
                    aria-label="Copiar observación"
                    onClick={copiarObservacion}
                  >
                    {copiado ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{copiado ? "Copiada" : "Copiar observación"}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger render={<span className="inline-flex" />}>
                  <Button
                    type="button"
                    variant="outline"
                    color="neutral"
                    size="icon-xs"
                    aria-label="Pegar observación"
                    onClick={pegarObservacion}
                  >
                    <ClipboardPasteIcon className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Pegar observación</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger render={<span className="inline-flex" />}>
                  <Button
                    type="button"
                    variant="outline"
                    color="neutral"
                    size="icon-xs"
                    disabled={!texto}
                    aria-label="Borrar toda la observación"
                    onClick={() => setTexto("")}
                  >
                    <BrushIcon className="size-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Borrar toda la observación</TooltipContent>
              </Tooltip>
            </div>
            <Field variant="outlined">
              <FieldLabel htmlFor="observacion-estudiante">Observación</FieldLabel>
              <Textarea kind="texto-largo"
                id="observacion-estudiante"
                value={texto}
                maxLength={MAX_CARACTERES}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Escribe la observación de este estudiante para esta actividad…"
                className={cn("min-h-40 max-h-96 resize-y", TEXTAREA_OUTLINED)}
              />
              <span className="self-end text-xs text-muted-foreground">
                {texto.length}/{MAX_CARACTERES}
              </span>
              {errorPortapapeles && (
                <p role="alert" className="text-destructive text-xs">
                  {errorPortapapeles}
                </p>
              )}
            </Field>

            <Field variant="outlined" className="mt-4">
              <FieldLabel htmlFor="momento-estudiante">
                Momento del registro{" "}
              </FieldLabel>
              <Select value={momento} onValueChange={(v) => setMomento(v ? String(v) : "")}>
                <SelectTrigger id="momento-estudiante">
                  <SelectValue>
                    {(v) => momentos.find((m) => String(m.id) === v)?.nombre ?? "Seleccione"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {momentos.map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <ObservacionEvidenciasSeccion
            estudianteId={estudiante?.id}
            estudianteNombre={estudiante?.nombreCompleto ?? ""}
            evidencias={evidencias}
            sinAsistencia={sinAsistencia}
            actividadSinComenzar={actividadSinComenzar}
            enlace={enlaceLimpio}
            enlaceInvalido={enlaceInvalido}
            enlaceSinGuardar={enlace !== enlaceGuardadoRef.current}
            onEnlace={setEnlace}
            onAgregarEvidencia={onAgregarEvidencia}
            agregandoEvidencia={agregandoEvidencia}
            onQuitarEvidencia={onQuitarEvidencia}
            quitandoEvidenciaPk={quitandoEvidenciaPk}
            error={errorEvidencia ?? null}
          />
        </div>

        <SheetFooter className="flex-row flex-wrap items-center justify-end gap-2">
          {errorGuardar && (
            <p role="alert" className="mr-auto flex min-w-0 flex-1 items-start gap-1.5 text-xs text-red">
              <WarningCircleIcon className="mt-0.5 size-3.5 shrink-0" />
              {errorGuardar}
            </p>
          )}
          <Button
            type="button"
            color="primary"
            disabled={!puedeGuardar}
            onClick={() => {
              if (!estudiante) return
              textoGuardadoRef.current = texto
              const enlaceCambio = enlaceLimpio !== enlaceGuardadoRef.current
              enlaceGuardadoRef.current = enlaceLimpio
              setEnlace(enlaceLimpio)
              const momentoNombre = momentos.find((m) => String(m.id) === momento)?.nombre
              onGuardar(estudiante, texto, enlaceCambio ? enlaceLimpio : undefined, momentoNombre)
            }}
          >
            {guardando ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" />
            )}
            Guardar
          </Button>
        </SheetFooter>
      </SheetContent>

      <AlertDialog open={confirmarSalida} onOpenChange={(open) => !open && setConfirmarSalida(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Salir sin guardar los cambios?</AlertDialogTitle>
            <AlertDialogDescription>
              La observación que escribiste todavía no se ha guardado. Si sales ahora, se pierde.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral">
              <XIcon data-icon="inline-start" />
              Seguir editando
            </AlertDialogCancel>
            <AlertDialogAction
              color="destructive"
              onClick={() => {
                setConfirmarSalida(false)
                onOpenChange(false)
              }}
            >
              Salir sin guardar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  )
}
