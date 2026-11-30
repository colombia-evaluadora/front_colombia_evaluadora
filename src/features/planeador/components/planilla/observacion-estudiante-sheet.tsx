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
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
  FileTextIcon,
  FileUploadOutlinedIcon,
  ImageIcon,
  HourglassIcon,
  InfoIcon,
  InsertLinkOutlinedIcon,
  SpinnerIcon,
  WarningCircleIcon,
  XIcon,
  ClipboardPasteIcon,
} from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import { ArchivoImage } from "@/features/files/components/archivo-image"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"
import {
  DialogEnlaceEvidencia,
  DialogSubirEvidencia,
  ENLACE_VALIDO,
  EnlaceImagen,
} from "@/features/planeador/components/planilla/dialogs-agregar-evidencia"
import { EvidenciaFavoritoButton } from "@/features/planeador/components/planilla/evidencia-favorito-button"
import {
  OBSERVACION_EVIDENCIAS_MAX,
  OBSERVACION_EVIDENCIA_MAX_MB,
  OBSERVACION_EVIDENCIA_TIPOS_LABEL,
  OBSERVACION_MAX_CARACTERES as MAX_CARACTERES,
  esEvidenciaImagen,
  extensionEvidencia,
} from "@/features/planeador/lib/observacion"
import { useMomentoRegistroCatalog } from "@/features/planeador/api/query/catalogos-lista-valor"
import type { CeldaEvidencia } from "@/features/planeador/api/types/planilla"


/** Evidencia que no es imagen (PDF, DOC…): tarjeta con ícono que la abre en otra pestaña. */
function EvidenciaDocumento({ evidencia }: { evidencia: CeldaEvidencia }) {
  const { data: url, isPending } = useArchivoViewUrl(evidencia.fkTarchivo)
  const nombre = evidencia.nombre ?? "Documento"

  return (
    <button
      type="button"
      title={nombre}
      aria-label={`Abrir ${nombre}`}
      disabled={!url || isPending}
      onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}
      className="flex size-20 flex-col items-center justify-center gap-1 rounded-md border bg-muted/40 px-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-60"
    >
      <FileTextIcon className="size-6" />
      <span className="font-semibold">{extensionEvidencia(evidencia.nombre)}</span>
      <span className="w-full truncate text-[10px]">{nombre}</span>
    </button>
  )
}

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
  const [evidenciaAmpliada, setEvidenciaAmpliada] = useState<CeldaEvidencia | null>(null)
  const [evidenciaAEliminar, setEvidenciaAEliminar] = useState<CeldaEvidencia | null>(null)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const [errorLocal, setErrorLocal] = useState<string | null>(null)
  const [dialogo, setDialogo] = useState<"archivo" | "enlace" | null>(null)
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
      setErrorLocal(null)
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
  const limiteEvidenciasAlcanzado = evidencias.length >= OBSERVACION_EVIDENCIAS_MAX

  function handleOpenChange(open: boolean) {
    if (!open && (texto !== textoGuardadoRef.current || enlace !== enlaceGuardadoRef.current || momento !== momentoGuardadoRef.current)) {
      setConfirmarSalida(true)
      return
    }
    onOpenChange(open)
  }

  function subirArchivo(archivo: File) {
    setErrorLocal(null)
    setDialogo(null)
    onAgregarEvidencia?.(archivo)
  }

  const mensajeErrorEvidencia = errorLocal ?? errorEvidencia ?? null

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
            <div className="flex justify-end gap-1">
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

          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold uppercase">Evidencias</p>
            <div className="flex flex-wrap items-start gap-2">
              {evidencias.map((evidencia) => (
                <div key={evidencia.pk} className="group relative">
                  {esEvidenciaImagen(evidencia.nombre) ? (
                    <button
                      type="button"
                      className="block cursor-zoom-in rounded-md"
                      aria-label="Ver evidencia en grande"
                      onClick={() => setEvidenciaAmpliada(evidencia)}
                    >
                      <ArchivoImage
                        archivoId={evidencia.fkTarchivo}
                        alt={evidencia.nombre ?? `Evidencia de ${estudiante?.nombreCompleto ?? ""}`}
                        className="size-20"
                      />
                    </button>
                  ) : (
                    <EvidenciaDocumento evidencia={evidencia} />
                  )}
                  {estudiante && esEvidenciaImagen(evidencia.nombre) && (
                    <EvidenciaFavoritoButton
                      pkTactividadEstudiante={estudiante.id}
                      pkTactividadSoporte={evidencia.pk}
                    />
                  )}
                  {onQuitarEvidencia && (
                    <Button
                      type="button"
                      variant="fill"
                      color="destructive"
                      size="icon-xs"
                      className="absolute -top-1.5 -right-1.5 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label="Quitar esta evidencia"
                      disabled={quitandoEvidenciaPk === evidencia.pk}
                      onClick={() => setEvidenciaAEliminar(evidencia)}
                    >
                      {quitandoEvidenciaPk === evidencia.pk ? (
                        <SpinnerIcon className="animate-spin" />
                      ) : (
                        <XIcon />
                      )}
                    </Button>
                  )}
                </div>
              ))}
              {tieneEnlace && !enlaceInvalido && (
                <div className="group relative">
                  <EnlaceImagen key={enlaceLimpio} url={enlaceLimpio} className="size-20 object-cover" />
                  <Button
                    type="button"
                    variant="fill"
                    color="destructive"
                    size="icon-xs"
                    className="absolute -top-1.5 -right-1.5 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label="Quitar el enlace"
                    onClick={() => setEnlace("")}
                  >
                    <XIcon />
                  </Button>
                </div>
              )}
              <Tooltip>
                {/* El trigger va en un `span`: un <button disabled> nativo no dispara el hover del Tooltip. */}
                <TooltipTrigger render={<span className="inline-flex" />}>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          color="neutral"
                          size="icon"
                          className="size-20 flex-col gap-1 text-xs"
                          disabled={sinAsistencia || agregandoEvidencia || limiteEvidenciasAlcanzado}
                        />
                      }
                    >
                      {agregandoEvidencia ? (
                        <SpinnerIcon className="size-5 animate-spin" />
                      ) : (
                        <ImageIcon className="size-5" />
                      )}
                      Agregar
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="min-w-48">
                      {/* Regla 61: archivos o enlace, no los dos. */}
                      <DropdownMenuItem
                        disabled={!onAgregarEvidencia || tieneEnlace || limiteEvidenciasAlcanzado}
                        onClick={() => setDialogo("archivo")}
                      >
                        <FileUploadOutlinedIcon />
                        Subir imagen o archivo
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled={tieneArchivos} onClick={() => setDialogo("enlace")}>
                        <InsertLinkOutlinedIcon />
                        {tieneEnlace ? "Cambiar enlace" : "Imagen por enlace"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TooltipTrigger>
                <TooltipContent>
                  {sinAsistencia
                    ? actividadSinComenzar
                      ? "La actividad todavía no comienza: no se puede adjuntar evidencia todavía."
                      : "Sin asistencia registrada todavía no se puede adjuntar evidencia."
                    : tieneArchivos
                      ? "Archivos adjuntos: quítalos para usar un enlace."
                      : tieneEnlace
                        ? "Hay un enlace: quítalo para adjuntar archivos."
                        : limiteEvidenciasAlcanzado
                          ? `Máximo ${OBSERVACION_EVIDENCIAS_MAX} evidencias por estudiante.`
                          : "Subir un archivo o pegar el enlace de una imagen."}
                </TooltipContent>
              </Tooltip>
            </div>
            <p className="text-xs text-muted-foreground">
              {OBSERVACION_EVIDENCIA_TIPOS_LABEL} · máx. {OBSERVACION_EVIDENCIA_MAX_MB} MB por archivo · hasta{" "}
              {OBSERVACION_EVIDENCIAS_MAX} archivos, o un enlace a una imagen
            </p>
            {tieneEnlace && enlace !== enlaceGuardadoRef.current && (
              <p className="text-xs text-muted-foreground">El enlace se guarda al pulsar Guardar.</p>
            )}
            <DialogSubirEvidencia
              open={dialogo === "archivo"}
              onOpenChange={(open) => !open && setDialogo(null)}
              cantidadActual={evidencias.length}
              subiendo={agregandoEvidencia}
              onSubir={subirArchivo}
            />
            <DialogEnlaceEvidencia
              open={dialogo === "enlace"}
              onOpenChange={(open) => !open && setDialogo(null)}
              inicial={enlaceLimpio}
              onConfirmar={(url) => {
                setEnlace(url)
                setDialogo(null)
              }}
            />
            {mensajeErrorEvidencia && (
              <p role="alert" className="flex items-start gap-1.5 text-xs text-red">
                <WarningCircleIcon className="mt-0.5 size-3.5 shrink-0" />
                {mensajeErrorEvidencia}
              </p>
            )}
          </div>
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

      <Dialog open={evidenciaAmpliada != null} onOpenChange={(open) => !open && setEvidenciaAmpliada(null)}>
        <DialogContent className="max-w-2xl p-2 sm:max-w-2xl">
          <DialogTitle className="sr-only">
            {evidenciaAmpliada?.nombre ?? "Evidencia ampliada"}
          </DialogTitle>
          {evidenciaAmpliada && (
            <ArchivoImage
              archivoId={evidenciaAmpliada.fkTarchivo}
              alt={evidenciaAmpliada.nombre ?? "Evidencia"}
              className="max-h-[80vh] w-full"
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={evidenciaAEliminar != null}
        onOpenChange={(open) => !open && setEvidenciaAEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Quitar esta evidencia?</AlertDialogTitle>
            <AlertDialogDescription>
              La evidencia se quita de la observación de este estudiante. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral">
              <XIcon data-icon="inline-start" />
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              color="destructive"
              onClick={() => {
                if (evidenciaAEliminar) onQuitarEvidencia?.(evidenciaAEliminar)
                setEvidenciaAEliminar(null)
              }}
            >
              <XIcon data-icon="inline-start" />
              Quitar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
