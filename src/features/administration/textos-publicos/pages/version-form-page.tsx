import { useRef, useState } from "react"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { z } from "zod"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { NoticeProvider, queueNotice } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, LockIcon, MegaphoneIcon, PencilIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { FormDisabledProvider, isFieldInvalid, useAppForm } from "@/lib/forms"
import { maxLength, required } from "@/lib/forms/messages"
import { htmlSeguro } from "@/features/comunicaciones/chat/lib/html-seguro"

import { useSaveBorrador, useVersionQuery, useVersionesQuery } from "@/features/administration/textos-publicos/api/queries"
import {
  ESTADO_VERSION_LABELS,
  LIMITES,
  MENSAJES,
  TEXTOS,
  TEXTO_LABELS,
  type TextoPublico,
  type VersionTexto,
} from "@/features/administration/textos-publicos/api/types"
import { DialogPublicar } from "@/features/administration/textos-publicos/components/dialog-publicar"
import { EditorTextoPublico } from "@/features/administration/textos-publicos/components/editor-texto-publico"
import { CLASES_TEXTO_PUBLICO } from "@/features/administration/textos-publicos/lib/clases"
import { fechaCorta, largoTexto } from "@/features/administration/textos-publicos/lib/texto"

const FORM_ID = "version-texto-form"
const numero = new Intl.NumberFormat("es-CO")

const schema = z.object({
  resumen: z
    .string()
    .trim()
    .min(1, required("El resumen del cambio"))
    .max(LIMITES.resumen, maxLength(LIMITES.resumen, "El resumen")),
  contenido: z
    .string()
    .refine((h) => largoTexto(h) > 0, required("El texto"))
    .refine((h) => largoTexto(h) <= LIMITES.contenido, maxLength(LIMITES.contenido, "El texto")),
})

type Valores = z.infer<typeof schema>

/**
 * S.13.TXT.2: nueva versión (parte del texto de la vigente, o de la elegida con «Nueva versión desde esta») y
 * modificar un borrador; con `soloLectura`, Ver. En su propia pantalla, con Cancelar, Guardar borrador y Publicar.
 */
export function VersionFormPage({ soloLectura = false }: { soloLectura?: boolean }) {
  const params = useParams({ strict: false }) as { texto?: string; versionId?: string }
  const { desde } = useSearch({ strict: false }) as { desde?: number }
  const texto = (TEXTOS as readonly string[]).includes(params.texto ?? "") ? (params.texto as TextoPublico) : "politica"
  const id = params.versionId ? Number(params.versionId) : null
  const version = useVersionQuery(id)
  const origen = useVersionQuery(id == null && desde ? Number(desde) : null)
  const versiones = useVersionesQuery(texto)

  const cargando =
    (id != null && version.isPending) || (id == null && desde != null && origen.isPending) || versiones.isPending
  const fallo = version.error ?? origen.error ?? versiones.error

  return (
    <NoticeProvider>
      {fallo ? (
        <ErrorNoticeBanner error={fallo} />
      ) : cargando ? (
        <Skeleton className="h-96" />
      ) : (
        <VersionForm
          key={version.data?.pkVersion ?? "nueva"}
          texto={texto}
          version={version.data ?? null}
          // Una versión nueva parte del texto de la vigente (o del de la versión elegida).
          contenidoInicial={
            (origen.data ?? versiones.data?.find((v) => v.estado === "VIGENTE"))?.contenido ?? ""
          }
          versiones={versiones.data ?? []}
          soloLectura={soloLectura || (version.data != null && version.data.estado !== "BORRADOR")}
        />
      )}
    </NoticeProvider>
  )
}

function VersionForm({
  texto,
  version,
  contenidoInicial,
  versiones,
  soloLectura,
}: {
  texto: TextoPublico
  version: VersionTexto | null
  contenidoInicial: string
  versiones: VersionTexto[]
  soloLectura: boolean
}) {
  const navigate = useNavigate()
  const listado = { to: paths.app.textosPublicos.getHref(), search: texto === "politica" ? {} : { tab: texto } }
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [publicando, setPublicando] = useState<VersionTexto | null>(null)
  const save = useSaveBorrador()
  const vigente = versiones.find((v) => v.estado === "VIGENTE")
  const numeroVersion = version?.version ?? Math.max(0, ...versiones.map((v) => v.version)) + 1

  const defaultValues: Valores = {
    resumen: version?.resumen ?? "",
    contenido: version?.contenido ?? contenidoInicial,
  }
  // Qué hace al guardar: solo guardar el borrador, o guardarlo y abrir Publicar. Ref y no estado: el botón lo fija
  // en el mismo clic que dispara el envío, antes de que se vuelva a pintar.
  const luegoPublicar = useRef(false)

  const form = useAppForm({
    defaultValues,
    validators: { onChange: schema, onSubmit: schema },
    onSubmit: async ({ value }) => {
      try {
        const guardada = await save.mutateAsync({
          texto,
          id: version?.pkVersion,
          resumen: value.resumen.trim(),
          contenido: value.contenido,
        })
        if (luegoPublicar.current) {
          setPublicando(guardada)
          return
        }
        queueNotice(MENSAJES.borrador)
        navigate(listado)
      } catch (err) {
        // 409: ya hay otro borrador de este texto; 400: validación del back.
        setNotice({ id: Date.now(), message: getErrorMessage(err) })
      }
    },
  })

  const sucioDe = (v: Valores) => JSON.stringify(v) !== JSON.stringify(defaultValues)

  function cancelar() {
    if (save.isPending) return
    if (!soloLectura && sucioDe(form.state.values)) setConfirmDiscard(true)
    else navigate(listado)
  }

  const titulo = version ? `Versión ${version.version}` : "Nueva versión"

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta={`Textos públicos › ${TEXTO_LABELS[texto]}`}
          onVolver={() => navigate(listado)}
          action={
            soloLectura ? (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" color="neutral" onClick={cancelar}>
                  <XIcon data-icon="inline-start" />
                  Cerrar
                </Button>
                {version?.estado === "BORRADOR" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    color="neutral"
                    onClick={() => navigate({ to: paths.app.textosPublicosEditar.getHref(texto, version.pkVersion) })}
                  >
                    <PencilIcon data-icon="inline-start" />
                    Modificar
                  </Button>
                ) : null}
              </div>
            ) : (
              <form.Subscribe selector={(s) => sucioDe(s.values)}>
                {(sucio) => (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" color="neutral" onClick={cancelar}>
                      <XIcon data-icon="inline-start" />
                      {sucio ? "Cancelar" : "Cerrar"}
                    </Button>
                    {/* Una versión nueva parte de la vigente: sin cambios no hay nada que guardar. */}
                    <Button
                      size="sm"
                      variant="outline"
                      color="neutral"
                      type="submit"
                      form={FORM_ID}
                      disabled={!sucio || save.isPending}
                      onClick={() => (luegoPublicar.current = false)}
                    >
                      {save.isPending && !luegoPublicar.current ? (
                        <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                      ) : (
                        <FloppyDiskIcon data-icon="inline-start" />
                      )}
                      Guardar borrador
                    </Button>
                    <Button
                      size="sm"
                      color="primary"
                      type="submit"
                      form={FORM_ID}
                      // Un borrador ya guardado se puede publicar sin cambios.
                      disabled={(!sucio && version == null) || save.isPending}
                      onClick={() => (luegoPublicar.current = true)}
                    >
                      {save.isPending && luegoPublicar.current ? (
                        <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                      ) : (
                        <MegaphoneIcon data-icon="inline-start" />
                      )}
                      Publicar
                    </Button>
                  </div>
                )}
              </form.Subscribe>
            )
          }
        >
          {titulo}
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" className="mb-4" />
        <Card className="rounded-md border border-border py-5">
          <CardContent>
            <FormDisabledProvider disabled={soloLectura}>
              <form
                id={FORM_ID}
                className="grid gap-6 md:grid-cols-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  form.handleSubmit()
                }}
              >
                <Field orientation="vertical" variant="outlined" className="gap-2">
                  <FieldLabel htmlFor="version-numero">
                    <span>
                      Versión<span data-required-mark="">*</span>
                    </span>
                  </FieldLabel>
                  <div
                    id="version-numero"
                    className="flex h-10 items-center justify-between rounded-sm border border-input bg-muted/30 px-3 text-sm tabular-nums"
                  >
                    {numeroVersion}
                    <LockIcon className="size-4 text-muted-foreground" aria-label="Solo lectura" />
                  </div>
                  <FieldDescription>
                    {version && version.estado !== "BORRADOR"
                      ? `${ESTADO_VERSION_LABELS[version.estado]} desde el ${fechaCorta(version.vigenteDesde)}.`
                      : "La asigna el sistema."}
                  </FieldDescription>
                </Field>
                <form.AppField name="resumen">
                  {(f) => (
                    <f.TextField
                      label="Resumen del cambio"
                      required
                      maxLength={LIMITES.resumen}
                      showCounter
                      className="md:col-span-3"
                      placeholder="Qué cambia respecto de la versión anterior"
                    />
                  )}
                </form.AppField>
                <form.Field name="contenido">
                  {(f) => {
                    const error = isFieldInvalid(f, form.state.submissionAttempts)
                      ? (f.state.meta.errors[0] as { message?: string } | undefined)?.message
                      : undefined
                    return (
                      <Field orientation="vertical" className="gap-2 md:col-span-4" data-invalid={Boolean(error) || undefined}>
                        <FieldLabel>
                          <span>
                            Texto<span data-required-mark="">*</span>
                          </span>
                        </FieldLabel>
                        {soloLectura ? (
                          <div
                            className={`max-h-[55vh] overflow-y-auto rounded-sm border border-input bg-muted/30 px-4 py-3 ${CLASES_TEXTO_PUBLICO}`}
                            // El HTML se sanea antes de mostrarlo (htmlSeguro).
                            dangerouslySetInnerHTML={{ __html: htmlSeguro(f.state.value) }}
                          />
                        ) : (
                          <EditorTextoPublico valor={f.state.value} onCambio={f.handleChange} invalido={Boolean(error)} />
                        )}
                        <div className="flex items-start justify-between gap-4 text-xs text-muted-foreground">
                          {error ? (
                            <FieldError>{error}</FieldError>
                          ) : (
                            <span>
                              Use la barra para dar formato: títulos de sección, negrita, listas y enlaces. La página
                              pública muestra cada título como una sección plegable.
                            </span>
                          )}
                          <span className="shrink-0 tabular-nums">
                            {numero.format(largoTexto(f.state.value))} / {numero.format(LIMITES.contenido)}
                          </span>
                        </div>
                      </Field>
                    )
                  }}
                </form.Field>
              </form>
            </FormDisabledProvider>
            {soloLectura ? null : (
              <p className="mt-4 text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
            )}
          </CardContent>
        </Card>
      </TableScreenBody>
      <ConfirmDiscardDialog open={confirmDiscard} onOpenChange={setConfirmDiscard} onConfirm={() => navigate(listado)} />
      {publicando ? (
        <DialogPublicar
          borrador={publicando}
          vigente={vigente}
          // Cancelar deja el borrador guardado: se vuelve al historial.
          onClose={() => {
            setPublicando(null)
            queueNotice(MENSAJES.borrador)
            navigate(listado)
          }}
          onPublicada={(v) => {
            queueNotice(v.estado === "VIGENTE" ? MENSAJES.publicada : MENSAJES.programada(fechaCorta(v.vigenteDesde)))
            navigate(listado)
          }}
        />
      ) : null}
    </TableScreen>
  )
}

/** Ver: la misma pantalla en solo lectura. */
export function VersionDetallePage() {
  return <VersionFormPage soloLectura />
}
