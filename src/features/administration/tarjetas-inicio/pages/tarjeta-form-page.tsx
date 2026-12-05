import { useState, type ReactNode } from "react"
import { useNavigate, useParams } from "@tanstack/react-router"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { FormSectionHeading } from "@/components/form-section-heading"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { NoticeProvider, queueNotice } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { CheckIcon, FloppyDiskIcon, PencilIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { FormDisabledProvider, isFieldInvalid, useAppForm } from "@/lib/forms"

import { useCatalogosTarjetaQuery, useSaveTarjeta, useTarjetaQuery } from "@/features/administration/tarjetas-inicio/api/queries"
import {
  cambiaLoQueMide,
  graficasPermitidas,
  tarjetaFormSchema,
  toConfig,
  toFormValues,
  type TarjetaFormValues,
} from "@/features/administration/tarjetas-inicio/api/schema"
import {
  BARRAS_LABELS,
  BLOQUE_LABELS,
  COMPARAR_CON_LABELS,
  ESCALA_COLOR_LABELS,
  ESTADO_LABELS,
  ESTILO_CIFRA_LABELS,
  ESTILO_TENDENCIA_LABELS,
  GRAFICA_LABELS,
  LECTURA_LABELS,
  LIMITES,
  MENSAJES,
  MOSTRAR_COMO_LABELS,
  ORDEN_LISTA_LABELS,
  QUE_MIDE_LABELS,
  type CatalogosTarjeta,
  type Tarjeta,
} from "@/features/administration/tarjetas-inicio/api/types"
import { DialogConfirmar } from "@/features/administration/tarjetas-inicio/components/dialog-confirmar"
import { VistaPreviaTarjeta } from "@/features/administration/tarjetas-inicio/components/vista-previa-tarjeta"

const FORM_ID = "tarjeta-form"
const LISTADO = paths.app.tarjetasInicio.getHref()
const opciones = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }))

/**
 * S.14.EDI.1 a 1d (nueva y modificar) y Ver detalle (solo lectura), en su propia pantalla con Cancelar y Guardar
 * en el encabezado y la Vista previa de la tarjeta (Sección 4.5). Una tarjeta base solo se ve.
 */
export function TarjetaFormPage({ soloLectura = false }: { soloLectura?: boolean }) {
  const { tarjetaId } = useParams({ strict: false }) as { tarjetaId?: string }
  const id = tarjetaId ? Number(tarjetaId) : null
  const tarjeta = useTarjetaQuery(id)
  const catalogos = useCatalogosTarjetaQuery()

  return (
    <NoticeProvider>
      {tarjeta.isError ? (
        <ErrorNoticeBanner error={tarjeta.error} />
      ) : catalogos.isError ? (
        <ErrorNoticeBanner error={catalogos.error} />
      ) : (id != null && tarjeta.isPending) || catalogos.isPending ? (
        <Skeleton className="h-96" />
      ) : (
        <TarjetaForm
          key={tarjeta.data?.pkTarjeta ?? "nueva"}
          tarjeta={tarjeta.data ?? null}
          catalogos={catalogos.data}
          soloLectura={soloLectura || tarjeta.data?.origen === "BASE"}
        />
      )}
    </NoticeProvider>
  )
}

function TarjetaForm({
  tarjeta,
  catalogos,
  soloLectura,
}: {
  tarjeta: Tarjeta | null
  catalogos: CatalogosTarjeta
  soloLectura: boolean
}) {
  const navigate = useNavigate()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [confirmarCambio, setConfirmarCambio] = useState<TarjetaFormValues | null>(null)
  const save = useSaveTarjeta()
  const defaultValues = toFormValues(tarjeta)

  async function guardar(value: TarjetaFormValues) {
    try {
      await save.mutateAsync({ id: tarjeta?.pkTarjeta, config: toConfig(value) })
      queueNotice(MENSAJES.guardada)
      navigate({ to: LISTADO })
    } catch (err) {
      // 409: título repetido; 400: validación del back.
      setNotice({ id: Date.now(), message: getErrorMessage(err) })
      setConfirmarCambio(null)
    }
  }

  const form = useAppForm({
    defaultValues,
    validators: { onChange: tarjetaFormSchema, onSubmit: tarjetaFormSchema },
    onSubmit: async ({ value }) => {
      // Regla 55: cambiar lo que mide una publicada pide confirmación.
      if (tarjeta?.estado === "PUBLICADA" && cambiaLoQueMide(tarjeta, toConfig(value))) {
        setConfirmarCambio(value)
        return
      }
      await guardar(value)
    },
  })

  function cancelar() {
    if (save.isPending) return
    if (!soloLectura && JSON.stringify(form.state.values) !== JSON.stringify(defaultValues)) setConfirmDiscard(true)
    else navigate({ to: LISTADO })
  }

  const titulo = tarjeta ? tarjeta.titulo : "Nueva tarjeta"

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Tarjetas del Inicio"
          onVolver={() => navigate({ to: LISTADO })}
          action={
            <form.Subscribe selector={(s) => JSON.stringify(s.values) !== JSON.stringify(defaultValues)}>
              {(sucio) =>
                soloLectura ? (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" color="neutral" onClick={cancelar}>
                      <XIcon data-icon="inline-start" />
                      Cerrar
                    </Button>
                    {tarjeta?.origen === "PROPIA" && tarjeta.estado !== "ARCHIVADA" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        color="neutral"
                        onClick={() => navigate({ to: paths.app.tarjetasInicioEditar.getHref(tarjeta.pkTarjeta) })}
                      >
                        <PencilIcon data-icon="inline-start" />
                        Modificar
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <p className="mr-2 hidden text-xs text-muted-foreground sm:block">
                      Los campos marcados con * son obligatorios
                    </p>
                    <Button size="sm" variant="outline" color="neutral" onClick={cancelar}>
                      <XIcon data-icon="inline-start" />
                      {sucio ? "Cancelar" : "Cerrar"}
                    </Button>
                    <Button size="sm" color="primary" type="submit" form={FORM_ID} disabled={!sucio || save.isPending}>
                      {save.isPending ? (
                        <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                      ) : (
                        <FloppyDiskIcon data-icon="inline-start" />
                      )}
                      Guardar
                    </Button>
                  </div>
                )
              }
            </form.Subscribe>
          }
        >
          {titulo}
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" className="mb-4" />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Card className="rounded-md border border-border py-5">
            <CardContent>
              <FormDisabledProvider disabled={soloLectura}>
                <form
                  id={FORM_ID}
                  onSubmit={(e) => {
                    e.preventDefault()
                    form.handleSubmit()
                  }}
                >
                  <form.Subscribe selector={(s) => ({ values: s.values, intentos: s.submissionAttempts })}>
                    {({ values: v }) => (
                      <Campos form={form} v={v} catalogos={catalogos} tarjeta={tarjeta} soloLectura={soloLectura} />
                    )}
                  </form.Subscribe>
                </form>
              </FormDisabledProvider>
            </CardContent>
          </Card>
          <aside className="grid content-start gap-2">
            <FormSectionHeading>Vista previa</FormSectionHeading>
            <form.Subscribe selector={(s) => s.values}>
              {(v) => (
                <VistaPreviaTarjeta
                  v={v}
                  indicador={catalogos.indicadores.find((i) => i.codigo === v.indicador)}
                  listado={catalogos.listados.find((l) => l.codigo === v.listado)}
                />
              )}
            </form.Subscribe>
            <p className="text-xs text-muted-foreground">Cifras de ejemplo: así se vería en el Inicio.</p>
          </aside>
        </div>
      </TableScreenBody>
      <ConfirmDiscardDialog open={confirmDiscard} onOpenChange={setConfirmDiscard} onConfirm={() => navigate({ to: LISTADO })} />
      <DialogConfirmar
        open={confirmarCambio != null}
        titulo={`Cambiar lo que mide «${tarjeta?.titulo ?? ""}»`}
        texto={`Cambiará lo que ven las personas de ${tarjeta?.roles.length ?? 0} ${tarjeta?.roles.length === 1 ? "rol" : "roles"}.`}
        accion="Guardar"
        icono={<CheckIcon data-icon="inline-start" />}
        pendiente={save.isPending}
        onConfirmar={() => confirmarCambio && guardar(confirmarCambio)}
        onClose={() => setConfirmarCambio(null)}
      />
    </TableScreen>
  )
}

type Form = ReturnType<typeof useTarjetaFormHook>
// Solo para tipar `form` en `Campos` sin repetir la firma de useAppForm.
function useTarjetaFormHook() {
  return useAppForm({
    defaultValues: toFormValues(null),
    validators: { onChange: tarjetaFormSchema, onSubmit: tarjetaFormSchema },
  })
}

/** Los campos de la Sección 4.5; cada uno aparece solo si aplica a Qué mide y a la Gráfica elegidas. */
function Campos({
  form,
  v,
  catalogos,
  tarjeta,
  soloLectura,
}: {
  form: Form
  v: TarjetaFormValues
  catalogos: CatalogosTarjeta
  tarjeta: Tarjeta | null
  soloLectura: boolean
}) {
  const indicador = catalogos.indicadores.find((i) => i.codigo === v.indicador)
  const listado = catalogos.listados.find((l) => l.codigo === v.listado)
  const esIndicador = v.queMide === "INDICADOR"
  const esConteo = v.queMide === "CONTEO"
  const categorias = (esIndicador ? indicador?.categorias : listado?.categorias) ?? []
  const conFecha = esIndicador ? Boolean(indicador?.conFecha) : Boolean(listado?.conFecha)
  const graficas = graficasPermitidas(v.queMide, v.bloque, indicador, conFecha)
  const g = v.grafica
  const variacionAplica = g === "CIFRA_LINEA" || g === "CIFRA_BARRAS"
  const nivel = v.mostrarNivel && esIndicador
  const variacion = v.mostrarVariacion && variacionAplica
  const filtrosOpciones = (listado?.filtros ?? []).flatMap((f) =>
    f.valores.map((valor) => ({ value: `${f.codigo}:${valor}`, label: `${f.nombre}: ${valor}` })),
  )

  return (
    <div className="grid gap-x-6 gap-y-6 md:grid-cols-2">
      <FormSectionHeading className="md:col-span-2">Datos de la tarjeta</FormSectionHeading>
      <form.AppField name="titulo">
        {(f) => <f.TextField label="Título" required maxLength={LIMITES.titulo.max} showCounter placeholder="Ej. Rendimiento en mis grupos" />}
      </form.AppField>
      <form.AppField name="bloque">
        {(f) => (
          <Opciones
            id="tarjeta-bloque"
            label="Bloque"
            required
            value={f.state.value}
            onChange={(x) => f.handleChange(x as TarjetaFormValues["bloque"])}
            options={opciones(BLOQUE_LABELS)}
            disabled={soloLectura}
            error={isFieldInvalid(f, form.state.submissionAttempts) ? errorDe(f.state.meta.errors) : undefined}
            descripcion="Requiere su atención solo con Conteo de un listado y gráfica Cifra o Cifra con lista."
          />
        )}
      </form.AppField>
      <form.AppField name="ficha">
        {(f) => (
          <f.TextareaField
            label="Ficha (texto del icono de información)"
            required
            maxLength={LIMITES.ficha.max}
            showCounter
            rows={3}
            className="md:col-span-2"
            description="Qué mide, cómo se lee y cómo se calcula, en el lenguaje de quien usa el Inicio."
          />
        )}
      </form.AppField>
      <form.AppField name="queMide">
        {(f) => (
          <Opciones
            id="tarjeta-que-mide"
            label="Qué mide"
            required
            value={f.state.value}
            onChange={(x) => {
              f.handleChange(x as TarjetaFormValues["queMide"])
              // Cambia el origen: lo que dependía del anterior se limpia.
              form.setFieldValue("indicador", "")
              form.setFieldValue("listado", "")
              form.setFieldValue("agruparPor", "")
              form.setFieldValue("agruparColumnasPor", "")
              form.setFieldValue("filtrosFijos", [])
              form.setFieldValue("grafica", "")
              if (x === "CONTEO") form.setFieldValue("mostrarNivel", false)
            }}
            options={opciones(QUE_MIDE_LABELS)}
            disabled={soloLectura}
            error={isFieldInvalid(f, form.state.submissionAttempts) ? errorDe(f.state.meta.errors) : undefined}
          />
        )}
      </form.AppField>
      {esIndicador ? (
        <form.AppField
          name="indicador"
          listeners={{
            onChange: ({ value: codigo }) => {
              // El indicador trae su lectura (Mayor es mejor / peor / Sin juicio), que se puede cambiar.
              const ind = catalogos.indicadores.find((i) => i.codigo === codigo)
              form.setFieldValue("agruparPor", "")
              if (ind) form.setFieldValue("lectura", ind.lectura)
            },
          }}
        >
          {(f) => (
            <f.SelectField
              label="Indicador"
              required
              options={catalogos.indicadores.map((i) => ({ value: i.codigo, label: i.nombre }))}
              description="Uno de los del Anexo B: fija su cálculo, su lectura y su vista de origen."
            />
          )}
        </form.AppField>
      ) : esConteo ? (
        <form.AppField
          name="listado"
          listeners={{
            onChange: () => {
              form.setFieldValue("agruparPor", "")
              form.setFieldValue("agruparColumnasPor", "")
              form.setFieldValue("filtrosFijos", [])
              form.setFieldValue("textoFila", "")
              form.setFieldValue("detalleFila", "")
            },
          }}
        >
          {(f) => (
            <f.SelectField
              label="Listado"
              required
              options={catalogos.listados.map((l) => ({ value: l.codigo, label: l.nombre }))}
              description="Solo los listados elegibles."
            />
          )}
        </form.AppField>
      ) : (
        <span className="hidden md:block" />
      )}

      {esConteo && listado ? (
        <>
          <form.AppField name="mensaje">
            {(f) => (
              <f.TextField
                label="Mensaje bajo la cifra"
                required
                maxLength={LIMITES.mensaje.max}
                showCounter
                placeholder="Ej. citaciones y compromisos vencidos"
                description="La frase que describe la cifra; sin datos personales."
              />
            )}
          </form.AppField>
          <form.AppField name="filtrosFijos">
            {(f) => (
              <MarcoOpciones
                id="tarjeta-filtros"
                label="Filtros fijos"
                contentClassName="flex-col items-start"
                error={isFieldInvalid(f, form.state.submissionAttempts) ? errorDe(f.state.meta.errors) : undefined}
                descripcion={`Hasta ${LIMITES.filtros}, del propio listado. Se suman a los del Inicio.`}
              >
                {filtrosOpciones.map((o) => {
                  const marcado = f.state.value.includes(o.value)
                  return (
                    <label key={o.value} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={marcado}
                        disabled={soloLectura || (!marcado && f.state.value.length >= LIMITES.filtros)}
                        onCheckedChange={(c) =>
                          f.handleChange(c === true ? [...f.state.value, o.value] : f.state.value.filter((x) => x !== o.value))
                        }
                      />
                      {o.label}
                    </label>
                  )
                })}
              </MarcoOpciones>
            )}
          </form.AppField>
        </>
      ) : null}

      {v.queMide ? (
        <>
          <FormSectionHeading className="md:col-span-2">Gráfica</FormSectionHeading>
          <form.AppField
            name="grafica"
            listeners={{
              onChange: ({ value: x }) => {
                // La variación solo aplica a Cifra con línea de cantidad y Cifra con barras.
                if (x !== "CIFRA_LINEA" && x !== "CIFRA_BARRAS") form.setFieldValue("mostrarVariacion", false)
              },
            }}
          >
            {(f) => (
              <f.SelectField
                label="Gráfica"
                required
                options={graficas.map((x) => ({ value: x, label: GRAFICA_LABELS[x] }))}
              />
            )}
          </form.AppField>
          {g === "CIFRA_BARRAS" || g === "CIFRA_MAPA" ? (
            <form.AppField name="agruparPor">
              {(f) => (
                <f.SelectField
                  label={g === "CIFRA_MAPA" ? "Agrupar por (filas)" : "Agrupar por"}
                  required
                  options={categorias.map((c) => ({ value: c.codigo, label: c.nombre }))}
                />
              )}
            </form.AppField>
          ) : (
            <span className="hidden md:block" />
          )}
          {g === "CIFRA_BARRAS" ? (
            <form.AppField name="barras">
              {(f) => (
                <Opciones
                  id="tarjeta-barras"
                  label="Barras"
                  required
                  value={f.state.value}
                  onChange={f.handleChange}
                  options={opciones(BARRAS_LABELS)}
                  disabled={soloLectura}
                  descripcion="Apiladas solo si cada elemento se reparte en partes (p. ej. valoraciones)."
                />
              )}
            </form.AppField>
          ) : null}
          {g === "CIFRA_LINEA" ? (
            <form.AppField name="estiloCifra">
              {(f) => (
                <Opciones
                  id="tarjeta-estilo-cifra"
                  label="Estilo de la cifra"
                  required
                  value={f.state.value}
                  onChange={f.handleChange}
                  options={opciones(ESTILO_CIFRA_LABELS)}
                  disabled={soloLectura}
                  descripcion="Anillo solo para un porcentaje de avance o cumplimiento hacia el 100 %."
                />
              )}
            </form.AppField>
          ) : null}
          {g === "CIFRA_TENDENCIA" ? (
            <form.AppField name="estiloTendencia">
              {(f) => (
                <Opciones
                  id="tarjeta-estilo-tendencia"
                  label="Estilo de la tendencia"
                  required
                  value={f.state.value}
                  onChange={f.handleChange}
                  options={opciones(ESTILO_TENDENCIA_LABELS)}
                  disabled={soloLectura}
                  descripcion="Área solo con una serie de conteos o acumulados."
                />
              )}
            </form.AppField>
          ) : null}
          {g === "CIFRA_LISTA" ? (
            <>
              <form.AppField name="textoFila">
                {(f) => (
                  <f.SelectField
                    label="Texto de la fila"
                    required
                    options={(listado?.columnasTexto ?? []).map((c) => ({ value: c.codigo, label: c.nombre }))}
                    description="Solo columnas sin datos personales."
                  />
                )}
              </form.AppField>
              <form.AppField name="detalleFila">
                {(f) => (
                  <f.SelectField
                    label="Detalle de la fila"
                    required
                    options={(listado?.columnasDetalle ?? []).map((c) => ({ value: c.codigo, label: c.nombre }))}
                    description="Lo que se lee a la derecha de cada fila."
                  />
                )}
              </form.AppField>
              <form.AppField name="ordenLista">
                {(f) => (
                  <f.SelectField
                    label="Orden de la lista"
                    required
                    options={opciones(ORDEN_LISTA_LABELS).filter((o) => o.value !== "PLAZO" || listado?.conPlazo)}
                    description="La tarjeta muestra las 5 primeras; Ampliar abre todas."
                  />
                )}
              </form.AppField>
            </>
          ) : null}
          {g === "CIFRA_MAPA" ? (
            <>
              <form.AppField name="agruparColumnasPor">
                {(f) => (
                  <f.SelectField
                    label="Agrupar columnas por"
                    required
                    options={categorias.filter((c) => c.codigo !== v.agruparPor).map((c) => ({ value: c.codigo, label: c.nombre }))}
                    description="Distinta de la de las filas."
                  />
                )}
              </form.AppField>
              <form.AppField name="escalaColor">
                {(f) => (
                  <Opciones
                    id="tarjeta-escala"
                    label="Escala del color"
                    required
                    value={f.state.value}
                    onChange={f.handleChange}
                    options={opciones(ESCALA_COLOR_LABELS).filter((o) => o.value === "RELATIVA" || (esIndicador && indicador?.porcentaje))}
                    disabled={soloLectura}
                    descripcion="El porcentaje fijo solo con un indicador que sea porcentaje."
                  />
                )}
              </form.AppField>
            </>
          ) : null}

          <FormSectionHeading className="md:col-span-2">Nivel y variación</FormSectionHeading>
          <form.AppField name="mostrarNivel">
            {(f) => (
              <SiNo
                id="tarjeta-nivel"
                label="Mostrar nivel"
                value={f.state.value}
                onChange={f.handleChange}
                disabled={soloLectura || !esIndicador}
                descripcion={
                  esIndicador
                    ? "Con Sí, la tarjeta lleva el engranaje para ajustar los umbrales."
                    : "Un conteo de un listado no tiene porcentaje: no lleva nivel."
                }
              />
            )}
          </form.AppField>
          <form.AppField name="mostrarVariacion">
            {(f) => (
              <SiNo
                id="tarjeta-variacion"
                label="Mostrar variación"
                value={f.state.value}
                onChange={f.handleChange}
                disabled={soloLectura || !variacionAplica}
                descripcion={
                  variacionAplica
                    ? "Compara con el período anterior."
                    : "Solo con Cifra con línea de cantidad o Cifra con barras."
                }
              />
            )}
          </form.AppField>
          {nivel || variacion ? (
            <form.AppField name="lectura">
              {(f) => (
                <f.SelectField
                  label="Lectura de la cifra"
                  required
                  options={opciones(LECTURA_LABELS)}
                  className="md:col-span-2"
                  description="Mayor es mejor: lo alto es favorable. Mayor es peor: al revés. Sin juicio: color neutro. Vale para el nivel y para la variación."
                />
              )}
            </form.AppField>
          ) : null}
          {nivel ? (
            <>
              <form.AppField name="rotuloNivel">
                {(f) => (
                  <f.TextField
                    label="Rótulo del nivel"
                    required
                    maxLength={LIMITES.rotulo.max}
                    showCounter
                    placeholder="Ej. Nivel de rendimiento"
                  />
                )}
              </form.AppField>
              <span className="hidden md:block" />
              <form.AppField name="nivelMedio">
                {(f) => (
                  <f.TextField
                    label="Nivel Medio desde (%)"
                    required
                    inputMode="decimal"
                    transform={(x) => x.replace(/[^\d.,]/g, "").slice(0, 5)}
                    description="Valor inicial; quien administra el rol lo ajusta en el engranaje."
                  />
                )}
              </form.AppField>
              <form.AppField name="nivelAlto">
                {(f) => (
                  <f.TextField
                    label="Nivel Alto desde (%)"
                    required
                    inputMode="decimal"
                    transform={(x) => x.replace(/[^\d.,]/g, "").slice(0, 5)}
                    description="Mayor que el Nivel Medio."
                  />
                )}
              </form.AppField>
            </>
          ) : null}
          {variacion ? (
            <>
              <form.AppField name="compararCon">
                {(f) => (
                  <f.SelectField
                    label="Comparar con"
                    required
                    options={opciones(COMPARAR_CON_LABELS)}
                    description="Valor inicial; quien administra la tarjeta lo cambia con el engranaje."
                  />
                )}
              </form.AppField>
              <form.AppField name="mostrarComo">
                {(f) => <f.SelectField label="Mostrar como" required options={opciones(MOSTRAR_COMO_LABELS)} />}
              </form.AppField>
            </>
          ) : null}
        </>
      ) : null}

      <FormSectionHeading className="md:col-span-2">Roles</FormSectionHeading>
      <form.AppField name="roles">
        {(f) => (
          <MarcoOpciones
            id="tarjeta-roles"
            label="Roles"
            className="md:col-span-2"
            contentClassName="grid grid-cols-1 gap-y-2 sm:grid-cols-2"
            descripcion="Los roles que reciben la tarjeta. Se necesita al menos uno para publicarla."
          >
            {catalogos.roles.map((r) => (
              <label key={r.pkRol} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={f.state.value.includes(r.pkRol)}
                  disabled={soloLectura}
                  onCheckedChange={(c) =>
                    f.handleChange(c === true ? [...f.state.value, r.pkRol] : f.state.value.filter((x) => x !== r.pkRol))
                  }
                />
                {r.nombre}
              </label>
            ))}
          </MarcoOpciones>
        )}
      </form.AppField>
      {tarjeta ? (
        <p className="text-sm text-muted-foreground md:col-span-2">
          Estado: <span className="font-medium text-foreground">{ESTADO_LABELS[tarjeta.estado]}</span>. Lo cambian
          Publicar, Archivar y Desarchivar.
        </p>
      ) : null}
    </div>
  )
}

/** Opción única dentro del recuadro de opciones (§13). */
function Opciones({
  id,
  label,
  required,
  value,
  onChange,
  options,
  disabled,
  error,
  descripcion,
}: {
  id: string
  label: string
  required?: boolean
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  disabled?: boolean
  error?: string
  descripcion?: ReactNode
}) {
  return (
    <MarcoOpciones id={id} label={label} required={required} error={error} descripcion={descripcion}>
      <RadioGroup
        aria-labelledby={`${id}-label`}
        value={value}
        onValueChange={(x) => onChange(x as string)}
        disabled={disabled}
      >
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-2 text-sm whitespace-nowrap">
            <RadioGroupItem value={o.value} />
            {o.label}
          </label>
        ))}
      </RadioGroup>
    </MarcoOpciones>
  )
}

/** Sí/No: interruptor dentro de su recuadro, con el texto al lado (§13). */
function SiNo({
  id,
  label,
  value,
  onChange,
  disabled,
  descripcion,
}: {
  id: string
  label: string
  value: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
  descripcion?: ReactNode
}) {
  return (
    <MarcoOpciones id={id} label={label} required descripcion={descripcion}>
      <label className="flex items-center gap-2 text-sm">
        <Switch size="sm" round aria-labelledby={`${id}-label`} checked={value} disabled={disabled} onCheckedChange={onChange} />
        <span className="text-muted-foreground">{value ? "Sí" : "No"}</span>
      </label>
    </MarcoOpciones>
  )
}

/** Ver detalle: la misma pantalla en solo lectura. */
export function TarjetaDetallePage() {
  return <TarjetaFormPage soloLectura />
}

/** Primer error del campo: zod entrega `{ message }`. */
function errorDe(errors: unknown[]): string | undefined {
  return (errors[0] as { message?: string } | undefined)?.message
}
