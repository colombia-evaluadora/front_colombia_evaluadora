import { useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { z } from "zod"

import { MarcoOpciones } from "@/components/marco-opciones"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileDownloadOutlinedIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { NoticeBanner, type NoticeVariant } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { BotonAccionBarra } from "@/components/layout/acciones-secundarias"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { range, required } from "@/lib/forms/messages"

import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { usePlanillasAuxiliaresGruposQuery } from "@/features/planeador/api/query/use-planillas-auxiliares-query"
import {
  useDescargarPlanillaAuxiliar,
  type TipoPlanillaAuxiliar,
} from "@/features/planeador/api/mutations/descargar-planilla-auxiliar"

const FORM_ID = "form-planillas-auxiliares"
/** Valor del selector de [Área] que significa «Todas» (una hoja por [Área]). */
const TODAS = -1
/**
 * Regla 96: Calificaciones y Rúbricas solo en grados de enfoque Evaluativo; en
 * los Formativos se muestran deshabilitadas con el motivo (A.2.PLA.7).
 */
const SOLO_EVALUATIVO: TipoPlanillaAuxiliar[] = ["CALIFICACIONES", "RUBRICAS"]
const MOTIVO_FORMATIVO = "Calificaciones y Rúbricas solo en grados de enfoque Evaluativo."
/** Tipos con [Área] y período (todos menos Listado). */
const conPeriodo = (tipo: string) => tipo !== "" && tipo !== "LISTADO"
/** Contenido «en blanco / con lo registrado»: Asistencia y Calificaciones. */
const conContenido = (tipo: string) => tipo === "ASISTENCIA" || tipo === "CALIFICACIONES"

const schema = z
  .object({
    tipo: z.string(),
    grupo: z.number(),
    area: z.number(),
    periodo: z.number(),
    contenido: z.string(),
    columnas: z.number(),
  })
  .superRefine((v, ctx) => {
    const falta = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
    if (!v.tipo) falta("tipo", required("El tipo de planilla"))
    if (!v.grupo) falta("grupo", required("El Grado/Grupo"))
    if (v.tipo === "LISTADO") {
      if (!Number.isInteger(v.columnas) || v.columnas < 1 || v.columnas > 10) {
        falta("columnas", range(1, 10, "El número de columnas en blanco"))
      }
    } else if (conPeriodo(v.tipo)) {
      if (!v.area) falta("area", required("El área"))
      if (!v.periodo) falta("periodo", required("El período de evaluación"))
      if (conContenido(v.tipo) && !v.contenido) falta("contenido", required("El contenido"))
    }
  })

/** `yyyy-MM-dd` → `dd/mm/aaaa`. */
const ddmmaaaa = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/")

/** Foco al primer campo con error, en el orden del formulario. */
function enfocarPrimerError(form: HTMLElement | null) {
  setTimeout(() => {
    const el = form?.querySelector<HTMLElement>("[aria-invalid='true']")
    el?.focus()
  }, 0)
}

interface DialogPlanillasAuxiliaresProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Planillas auxiliares del Planeador (Regla 96, Sección 5; A.2.PLA.3): PDF
 * para trabajar en papel con la lista de estudiantes de un Grado/Grupo. Los
 * grupos, [Áreas] y períodos vienen del alcance del usuario
 * (`GET /planeador/planillas-auxiliares/grupos`).
 */
export function DialogPlanillasAuxiliares({ open, onOpenChange }: DialogPlanillasAuxiliaresProps) {
  const { notify } = useNotify()
  const formRef = useRef<HTMLFormElement>(null)
  const noticeIdRef = useRef(0)
  const [notice, setNotice] = useState<{ id: number; message: string; variant: NoticeVariant } | null>(null)
  const { data: grupos = [], isPending: cargandoGrupos } = usePlanillasAuxiliaresGruposQuery(open)
  const { data: tipos = [] } = useQuery({ ...selectCategoryQueryOptions("TIPO_PLANILLA_AUXILIAR"), enabled: open })
  const { data: contenidos = [] } = useQuery({ ...selectCategoryQueryOptions("CONTENIDO_PLANILLA"), enabled: open })
  const descargar = useDescargarPlanillaAuxiliar()

  const contenidoInicial = contenidos.find((c) => c.predeterminado)?.valor ?? "EN_BLANCO"

  const form = useAppForm({
    defaultValues: { tipo: "", grupo: 0, area: TODAS, periodo: 0, contenido: "", columnas: 5 },
    validators: { onSubmit: schema },
    onSubmitInvalid: () => enfocarPrimerError(formRef.current),
    onSubmit: async ({ value }) => {
      const grupo = grupos.find((g) => g.pk_tgrupo === value.grupo)
      const area = grupo?.areas.find((a) => a.pk_tasignatura === value.area)
      const periodo = grupo?.periodos.find((p) => p.pk_tperiodo_evaluacion === value.periodo)
      const resultado = await descargar.mutateAsync({
        tipo: value.tipo as TipoPlanillaAuxiliar,
        grupo: value.grupo,
        asignatura: value.area === TODAS ? null : value.area,
        periodo: value.tipo === "LISTADO" ? null : value.periodo,
        contenido: (value.contenido || contenidoInicial) as "EN_BLANCO" | "CON_REGISTRADO",
        columnas: value.columnas,
        etiquetas: {
          grado_grupo: grupo?.grado_grupo ?? "",
          area: value.tipo === "LISTADO" ? "" : (area?.nombre ?? "Todas"),
          periodo: value.tipo === "LISTADO" ? "" : (periodo?.nombre ?? ""),
        },
      })
      if (resultado.status === "error") {
        noticeIdRef.current += 1
        setNotice({ id: noticeIdRef.current, message: resultado.message, variant: "error" })
        return
      }
      notify("Se generó la planilla auxiliar.")
      onOpenChange(false)
    },
  })

  const opcionesTipo = tipos.map((t) => ({
    value: t.valor,
    label: t.nombre,
    soloEvaluativo: SOLO_EVALUATIVO.includes(t.valor as TipoPlanillaAuxiliar),
  }))
  const opcionesGrupo = grupos.map((g) => ({
    value: g.pk_tgrupo,
    label: [g.grado_grupo, g.jornada].filter(Boolean).join(" · "),
  }))
  const opcionesContenido = contenidos.map((c) => ({ value: c.valor, label: c.nombre }))

  return (
    <Dialog open={open} onOpenChange={(next) => !descargar.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Planillas auxiliares</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Hojas en PDF para trabajar en papel con la lista de estudiantes. No son documentos oficiales.
        </p>

        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant={notice?.variant} autoCloseMs={12000} />

        <form
          id={FORM_ID}
          ref={formRef}
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
          className="grid gap-5"
        >
          <form.Subscribe selector={(s) => s.values.grupo}>
            {(grupoId) => {
              const formativo = grupos.find((g) => g.pk_tgrupo === grupoId)?.es_formativo ?? false
              return (
                <form.Field name="tipo">
                  {(field) => (
                    <MarcoOpciones
                      id="planilla-tipo"
                      label="Tipo de planilla"
                      required
                      error={
                        isFieldInvalid(field, form.state.submissionAttempts)
                          ? toFieldErrors(field.state.meta.errors)[0]?.message
                          : undefined
                      }
                    >
                      <RadioGroup
                        aria-labelledby="planilla-tipo-label"
                        value={field.state.value}
                        onValueChange={(v) => field.handleChange(String(v))}
                      >
                        {opcionesTipo.map((t) =>
                          !(formativo && t.soloEvaluativo) ? (
                            <label key={t.value} className="flex cursor-pointer items-center gap-2">
                              <RadioGroupItem value={t.value} />
                              {t.label}
                            </label>
                          ) : (
                            <Tooltip key={t.value}>
                              <TooltipTrigger
                                render={<label className="flex cursor-not-allowed items-center gap-2 text-muted-foreground" />}
                              >
                                <RadioGroupItem value={t.value} disabled />
                                {t.label}
                              </TooltipTrigger>
                              <TooltipContent>{MOTIVO_FORMATIVO}</TooltipContent>
                            </Tooltip>
                          ),
                        )}
                      </RadioGroup>
                    </MarcoOpciones>
                  )}
                </form.Field>
              )
            }}
          </form.Subscribe>

          <form.AppField
            name="grupo"
            listeners={{
              // Al cambiar de grupo, el período vuelve al en curso y el área a «Todas».
              onChange: ({ value }) => {
                const g = grupos.find((x) => x.pk_tgrupo === value)
                const enCurso = g?.periodos.find((p) => p.en_curso) ?? g?.periodos.at(-1)
                form.setFieldValue("periodo", enCurso?.pk_tperiodo_evaluacion ?? 0)
                form.setFieldValue("area", TODAS)
                if (!form.getFieldValue("contenido")) form.setFieldValue("contenido", contenidoInicial)
                // Un grado Formativo no admite Calificaciones ni Rúbricas: se quita la elección.
                const tipo = form.getFieldValue("tipo") as TipoPlanillaAuxiliar
                if (g?.es_formativo && SOLO_EVALUATIVO.includes(tipo)) form.setFieldValue("tipo", "")
              },
            }}
          >
            {(f) => (
              <f.SelectField
                label="Grado/Grupo"
                required
                options={opcionesGrupo}
                emptyValue={0}
                placeholder={cargandoGrupos ? "Cargando…" : "Seleccione"}
              />
            )}
          </form.AppField>

          <form.Subscribe selector={(s) => [s.values.tipo, s.values.grupo] as const}>
            {([tipo, grupoId]) => {
              if (!conPeriodo(tipo)) {
                return tipo === "LISTADO" ? (
                  <form.AppField name="columnas">
                    {(f) => (
                      <f.NumberField
                        label="Columnas en blanco"
                        required
                        valueAs="number"
                        maxDigits={2}
                        description="Entre 1 y 10"
                      />
                    )}
                  </form.AppField>
                ) : null
              }
              const grupo = grupos.find((g) => g.pk_tgrupo === grupoId)
              const rotulo = grupo?.rotulo_area ?? "Área"
              const opcionesArea = [
                { value: TODAS, label: "Todas" },
                ...(grupo?.areas ?? []).map((a) => ({ value: a.pk_tasignatura, label: a.nombre })),
              ]
              const opcionesPeriodo = (grupo?.periodos ?? []).map((p) => ({
                value: p.pk_tperiodo_evaluacion,
                label: `${p.nombre} (${ddmmaaaa(p.fecha_inicio)} – ${ddmmaaaa(p.fecha_fin)})`,
              }))
              return (
                <>
                  <form.AppField name="area">
                    {(f) => (
                      <f.SelectField
                        label={rotulo}
                        required
                        options={opcionesArea}
                        emptyValue={0}
                        description={
                          tipo === "ASISTENCIA" && grupo?.modo_asistencia === "DIARIA"
                            ? "El grupo registra asistencia diaria: sale una hoja con un día por columna."
                            : `«Todas» genera una hoja por ${rotulo.toLowerCase()}.`
                        }
                      />
                    )}
                  </form.AppField>
                  <form.AppField name="periodo">
                    {(f) => (
                      <f.SelectField label="Período de evaluación" required options={opcionesPeriodo} emptyValue={0} />
                    )}
                  </form.AppField>
                  {conContenido(tipo) && (
                  <form.Field name="contenido">
                    {(field) => (
                      <MarcoOpciones
                        id="planilla-contenido"
                        label="Contenido"
                        required
                        error={
                          isFieldInvalid(field, form.state.submissionAttempts)
                            ? toFieldErrors(field.state.meta.errors)[0]?.message
                            : undefined
                        }
                      >
                        <RadioGroup
                          aria-labelledby="planilla-contenido-label"
                          // Sin elección aún, se marca el predeterminado (el submit usa el mismo).
                          value={field.state.value || contenidoInicial}
                          onValueChange={(v) => field.handleChange(String(v))}
                        >
                          {opcionesContenido.map((c) => (
                            <label key={c.value} className="flex cursor-pointer items-center gap-2">
                              <RadioGroupItem value={c.value} />
                              {c.label}
                            </label>
                          ))}
                        </RadioGroup>
                      </MarcoOpciones>
                    )}
                  </form.Field>
                  )}
                </>
              )
            }}
          </form.Subscribe>
        </form>

        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button
            size="sm"
            variant="outline"
            color="neutral"
            disabled={descargar.isPending}
            onClick={() => onOpenChange(false)}
          >
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            size="sm"
            type="submit"
            color="primary"
            form={FORM_ID}
            disabled={descargar.isPending}
            aria-busy={descargar.isPending}
          >
            {descargar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <FileDownloadOutlinedIcon data-icon="inline-start" />
            )}
            Generar planillas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Botón «Planillas auxiliares» de la barra de acciones del Planeador (secundario; en celular, ítem del ⋮
 * «Más acciones»); abre el modal.
 * Mismo gate que el back (`fn_asistencia_assert_puede_ver`): VER en ASISTENCIAS.
 */
export function PlanillasAuxiliaresButton() {
  const [open, setOpen] = useState(false)
  const { puedeVer } = useMenuPermission("ASISTENCIAS")
  if (!puedeVer) return null
  return (
    <>
      <BotonAccionBarra onClick={() => setOpen(true)}>
        <FileDownloadOutlinedIcon data-icon="inline-start" />
        Planillas auxiliares
      </BotonAccionBarra>
      {open && <DialogPlanillasAuxiliares open={open} onOpenChange={setOpen} />}
    </>
  )
}
