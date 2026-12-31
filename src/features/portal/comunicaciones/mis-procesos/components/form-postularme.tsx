import { useRef, useState } from "react"

import { CampoAdjunto, type AdjuntoGuardado } from "@/components/campo-adjunto"
import { NoticeOutlet, useNotify } from "@/components/notice/notice-context"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { FileUploadOutlinedIcon, PaperPlaneTiltIcon, PersonIcon, RemoveCircleOutlineIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { fotoComoDataUrl } from "@/features/comunicaciones/chat/lib/foto-candidato"
import {
  useAccionProceso,
  useAdjuntarDocumento,
  type MiProceso,
  type Postulacion,
} from "@/features/comunicaciones/procesos/api/procesos"
import { useEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"
import { usePostulacionProcesoQuery } from "@/features/portal/comunicaciones/mis-procesos/api/use-postulacion-proceso-query"
import {
  faltantesPostulacion,
  MAX_PROPUESTA,
  requiereAutorizacion,
  sinAnio,
} from "@/features/portal/comunicaciones/mis-procesos/utils/mis-procesos"
import { avisarExito } from "@/features/portal/utils/avisos"

const EXTENSIONES = ".pdf,.doc,.docx,.jpg,.jpeg,.png"
const MAX_DOCUMENTOS = 5
const FOTO_MAX_MB = 5
const FOTO_TIPOS = ["image/jpeg", "image/png"]

type Adjunto = File | AdjuntoGuardado

const guardados = (p: Postulacion | null | undefined, tipo: "SOPORTE" | "AUTORIZACION"): AdjuntoGuardado[] =>
  (p?.documentos ?? [])
    .filter((d) => (tipo === "AUTORIZACION") === (d.tipo === "AUTORIZACION"))
    .map((d) => ({ id: d.id, nombre: d.nombre, tamano: d.peso, fijo: true }))

const nuevos = (a: Adjunto[]) => a.filter((x): x is File => x instanceof File)

/** M.4.POS.3: Personero estudiantil 2027 › Postularme. Crea la postulación (o retoma el borrador), sube los documentos y la presenta. */
export function FormPostularme({ m, onSalir }: { m: MiProceso; onSalir: () => void }) {
  const borrador = usePostulacionProcesoQuery(m.postulacion)
  if (m.postulacion && borrador.isPending) {
    return <Skeleton className="h-64 w-full" />
  }
  return <Formulario key={borrador.data?.id ?? "nueva"} m={m} borrador={borrador.data ?? null} onSalir={onSalir} />
}

function Formulario({ m, borrador, onSalir }: { m: MiProceso; borrador: Postulacion | null; onSalir: () => void }) {
  const { notify } = useNotify()
  const { estudiante } = useEstudiantePortal()
  const accion = useAccionProceso()
  const adjuntar = useAdjuntarDocumento()
  const [propuesta, setPropuesta] = useState(borrador?.propuesta ?? "")
  const [foto, setFoto] = useState<File | null>(null)
  const [quitarFoto, setQuitarFoto] = useState(false)
  const [errorFoto, setErrorFoto] = useState<string | null>(null)
  const [documentos, setDocumentos] = useState<Adjunto[]>(guardados(borrador, "SOPORTE"))
  const [autorizacion, setAutorizacion] = useState<Adjunto[]>(guardados(borrador, "AUTORIZACION"))
  const [acepta, setAcepta] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)

  const exigeAutorizacion = requiereAutorizacion(estudiante != null)
  const faltan = faltantesPostulacion(
    { propuesta, acepta, documentos: documentos.length, autorizaciones: autorizacion.length },
    exigeAutorizacion,
  )
  const postulante = estudiante ? `${estudiante.nombre} · ${estudiante.gradoGrupo}` : ""
  const fotoActual = quitarFoto ? null : (foto?.name ?? (borrador?.foto ? "Fotografía guardada" : null))

  const presentar = async () => {
    setEnviando(true)
    try {
      let id = m.postulacion
      if (!id) {
        const creada = await accion.mutateAsync({
          ruta: `/elecciones/${m.eleccion}/postulaciones`,
          cuerpo: { PROPUESTA: propuesta.trim(), USUARIO: null },
        })
        id = (creada.rows[0] as { id: number }).id
      }
      const fotoDatos = foto ? await fotoComoDataUrl(foto) : quitarFoto ? null : (borrador?.foto ?? null)
      await accion.mutateAsync({
        ruta: `/postulaciones/${id}`,
        metodo: "put",
        cuerpo: { PROPUESTA: propuesta.trim(), FOTO: fotoDatos },
      })
      for (const archivo of nuevos(documentos)) {
        await adjuntar.mutateAsync({ postulacion: id, archivo, tipo: "SOPORTE" })
      }
      for (const archivo of nuevos(autorizacion)) {
        await adjuntar.mutateAsync({ postulacion: id, archivo, tipo: "AUTORIZACION" })
      }
      await accion.mutateAsync({ ruta: `/postulaciones/${id}/presentar`, cuerpo: { ACEPTA: "S" } })
      avisarExito(notify, "Postulación presentada.")
      onSalir()
    } catch (e) {
      notify(getErrorMessage(e), { variant: "error" })
    }
    setEnviando(false)
  }

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" color="neutral" disabled={enviando} onClick={onSalir}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              <Button disabled={faltan.length > 0 || enviando} title={faltan.length ? `Falta: ${faltan.join(", ")}` : undefined} onClick={() => void presentar()}>
                <PaperPlaneTiltIcon data-icon="inline-start" />
                Presentar postulación
              </Button>
            </div>
          }
        >
          {m.nombre} › Postularme
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field variant="outlined">
              <FieldLabel>Representación a la que aspira</FieldLabel>
              <Input readOnly value={sinAnio(m.nombre)} />
            </Field>
            <Field variant="outlined">
              <FieldLabel>Postulante</FieldLabel>
              <Input readOnly value={postulante} />
            </Field>
          </div>

          <Field variant="outlined">
            <FieldLabel>
              Propuesta o presentación <span className="text-red">*</span>
            </FieldLabel>
            <Textarea
              className={TEXTAREA_OUTLINED}
              maxLength={MAX_PROPUESTA}
              value={propuesta}
              onChange={(e) => setPropuesta(e.target.value)}
            />
            <CharacterCounter value={propuesta} max={MAX_PROPUESTA} />
          </Field>

          <section aria-label="Fotografía" className="flex flex-col gap-2">
            <h2 className="text-sm font-medium">Fotografía</h2>
            <div className="flex flex-wrap items-center gap-3">
              <span aria-hidden className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground">
                <PersonIcon className="size-8" />
              </span>
              <input
                ref={entrada}
                type="file"
                accept="image/jpeg,image/png"
                className="sr-only"
                aria-label="Elegir fotografía"
                onChange={(e) => {
                  const elegida = e.target.files?.[0] ?? null
                  e.target.value = ""
                  if (elegida && !FOTO_TIPOS.includes(elegida.type)) {
                    setErrorFoto("La fotografía debe ser JPG o PNG.")
                    return
                  }
                  if (elegida && elegida.size > FOTO_MAX_MB * 1024 * 1024) {
                    setErrorFoto(`La fotografía no puede superar ${FOTO_MAX_MB} MB.`)
                    return
                  }
                  setErrorFoto(null)
                  setFoto(elegida)
                  setQuitarFoto(false)
                }}
              />
              <Button variant="outline" color="neutral" onClick={() => entrada.current?.click()}>
                <FileUploadOutlinedIcon data-icon="inline-start" />
                {fotoActual ? "Cambiar foto" : "Agregar foto"}
              </Button>
              {fotoActual && (
                <Button
                  variant="outline"
                  color="neutral"
                  onClick={() => {
                    setFoto(null)
                    setErrorFoto(null)
                    setQuitarFoto(true)
                  }}
                >
                  <RemoveCircleOutlineIcon data-icon="inline-start" />
                  Quitar
                </Button>
              )}
              {fotoActual && <span className="text-sm text-muted-foreground">{fotoActual}</span>}
            </div>
            {errorFoto ? <FieldError>{errorFoto}</FieldError> : null}
          </section>

          <CampoAdjunto
            id="postulacion-documentos"
            label="Documentos exigidos"
            required
            archivos={documentos}
            onChange={setDocumentos}
            accept={EXTENSIONES}
            max={MAX_DOCUMENTOS}
            placeholder="Agregar documento"
          />
          <CampoAdjunto
            id="postulacion-autorizacion"
            label="Autorización del acudiente"
            required={exigeAutorizacion}
            archivos={autorizacion}
            onChange={setAutorizacion}
            accept={EXTENSIONES}
            placeholder="Agregar documento"
          />

          <section aria-label="Aceptación" className="flex flex-col gap-2">
            <h2 className="text-sm font-medium">
              Aceptación <span className="text-red">*</span>
            </h2>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={acepta} onCheckedChange={(c) => setAcepta(Boolean(c))} />
              Acepto las condiciones del proceso y la publicación de mi candidatura
            </label>
          </section>
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
        </div>
      </TableScreenBody>
    </TableScreen>
  )
}
