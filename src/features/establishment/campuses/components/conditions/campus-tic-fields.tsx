import { useEffect } from "react"
import { useQueries, useQuery } from "@tanstack/react-query"
import { useStore } from "@tanstack/react-form"

import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { useFormDisabled, withForm } from "@/lib/forms"
import { required } from "@/lib/forms/messages"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { CampusFormValues } from "@/features/establishment/campuses/api/types/campus"
import { ReadOnlyValue } from "@/features/establishment/campuses/components/campus-read-only"
import {
  RemoveRowButton,
  SubTitle,
} from "@/features/establishment/campuses/components/conditions/tic-row-parts"
import {
  ListChecksField,
  YesNoUnknownField,
} from "@/features/establishment/campuses/components/conditions/condition-fields"
import { EMPTY_CONDITIONS } from "@/features/establishment/campuses/lib/conditions"
import {
  EMPTY_FREQUENCY,
  EMPTY_GOOD,
  EMPTY_TIC,
  goodTotal,
  normalizeTic,
  sameTic,
  TIC_COUNT_MAX_DIGITS,
  TIC_GOOD_MAX_DIGITS,
  TIC_GOODS_MAX,
  TIC_LISTS,
  TIC_TEXT_MAX,
  ticOptionAllowed,
  ticVisibility,
  type TicContext,
  type TicYesNoKey,
} from "@/features/establishment/campuses/lib/tic"

/** Forma del formulario de la sede, solo para tipar `withForm`: los valores reales los da la página. */
const CAMPUS_FORM_SHAPE: CampusFormValues = {
  establishmentId: null,
  consecutive: "",
  name: "",
  dane: "",
  zoneId: null,
  neighborhood: "",
  commune: "",
  address: "",
  phone: "",
  workScheduleIds: [],
  location: "",
  influenceArea: null,
  conditions: EMPTY_CONDITIONS,
  tic: EMPTY_TIC,
}

/** Rótulos de los Sí / No de las TIC, con el texto del formulario C600 (prototipo E.2.AGR.3b). */
const YES_NO_LABELS: Record<TicYesNoKey, string> = {
  electricity: "Electricidad o planta eléctrica",
  educationalTv: "Señal de televisión con fines educativos",
  phoneLine: "Línea telefónica",
  educationalRadio: "Señal y receptor de radio",
  lan: "Red de Área Local (LAN)",
  internet: "Conexión y acceso a internet",
  ticGoods: "Bienes TIC al servicio de la enseñanza",
  computerRooms: "Aulas de informática",
  outsideAccess: "Acceso a bienes y servicios TIC fuera de la sede",
  teacherUse: "Uso de los bienes y servicios TIC por los docentes",
  practiceCommunity: "Comunidad de práctica con TIC",
  managementPlan: "Plan de gestión TIC",
}

/** `pk_lista_valor` → código interno de todas las listas de TIC (para los pases del formulario). */
function useTicCodes() {
  const results = useQueries({
    queries: Object.values(TIC_LISTS).map((c) => selectCategoryQueryOptions(c)),
  })
  const codes = new Map<number, string>()
  for (const r of results) for (const row of r.data ?? []) codes.set(row.pk_lista_valor, row.valor)
  return { codes, loaded: results.every((r) => r.isSuccess) }
}

function useListOptions(categoria: string) {
  const { data = [] } = useQuery({
    ...selectCategoryQueryOptions(categoria),
    select: (rows) => rows.map((r) => ({ value: r.pk_lista_valor, label: r.nombre })),
  })
  return data
}

/**
 * TIC de la sede (informe 3.1; E.2.AGR.3b): los datos del módulo VIII del formulario C600 (preguntas 55 a 78),
 * con los constructores de Bienes TIC y de Frecuencia de uso por nivel. Todo opcional y se actualiza cada año.
 * Lo que depende de otra respuesta solo se muestra con ella y, si deja de aplicar, se vacía (pases del C600).
 */
export const CampusTicFields = withForm({
  defaultValues: CAMPUS_FORM_SHAPE,
  props: {
    websiteRegistered: false,
    nonOfficial: false,
    offeredLevelIds: [] as number[],
  },
  render: function Render({ form, websiteRegistered, nonOfficial, offeredLevelIds }) {
    const disabled = useFormDisabled()
    const tic = useStore(form.store, (s) => s.values.tic)
    const { codes, loaded } = useTicCodes()
    const ctx: TicContext = {
      codeOf: (id) => codes.get(id),
      websiteRegistered,
      nonOfficial,
      offeredLevelIds,
    }
    const v = ticVisibility(tic, ctx)
    const allowed = (code: string) => ticOptionAllowed(code, tic, ctx)

    // Lo que deja de aplicar se vacía (p. ej. sin electricidad, sus tipos de energía). Idempotente.
    const ctxKey = `${loaded}|${websiteRegistered}|${nonOfficial}|${offeredLevelIds.join(",")}`
    useEffect(() => {
      if (disabled || !loaded) return
      const normalized = normalizeTic(tic, ctx)
      if (!sameTic(normalized, tic)) form.setFieldValue("tic", normalized)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tic, ctxKey, disabled])

    const goodTypes = useListOptions(TIC_LISTS.goodTypes)
    const levels = useListOptions(TIC_LISTS.levels).filter((o) => offeredLevelIds.includes(o.value))
    const frequencies = useListOptions(TIC_LISTS.frequencies)

    const siNo = (key: TicYesNoKey) => (
      <form.AppField name={`tic.${key}`}>
        {() => <YesNoUnknownField label={YES_NO_LABELS[key]} />}
      </form.AppField>
    )
    const checks = (
      name: `tic.${string}`,
      label: string,
      categoria: string,
      opts: { description?: string; span?: string } = {},
    ) => (
      <div className={opts.span ?? "md:col-span-3"}>
        <form.AppField name={name as "tic.energyTypeIds"}>
          {() => (
            <ListChecksField
              label={label}
              categoria={categoria}
              description={opts.description}
              allowed={allowed}
            />
          )}
        </form.AppField>
      </div>
    )
    const count = (
      name: "tic.phoneLines" | "tic.socialNetworks" | "tic.blogs" | "tic.computerRoomsCount",
      label: string,
    ) => (
      <form.AppField name={name}>
        {(f) => <f.NumberField label={label} maxDigits={TIC_COUNT_MAX_DIGITS} />}
      </form.AppField>
    )
    const texto = (name: "tic.virtualPlatforms" | "tic.communicationApps", label: string) => (
      <div className="md:col-span-3">
        <form.AppField name={name}>
          {(f) => <f.TextField label={label} maxLength={TIC_TEXT_MAX} showCounter />}
        </form.AppField>
      </div>
    )

    const usedTypes = (i: number) => tic.goods.filter((_, j) => j !== i).map((g) => g.typeId)
    const usedLevels = (i: number) =>
      tic.frequencies.filter((_, j) => j !== i).map((f) => f.levelId)

    return (
      <div className="grid grid-cols-1 gap-x-4 gap-y-5 py-4 md:grid-cols-3">
        <p className="text-sm text-muted-foreground md:col-span-3">
          Módulo VIII del formulario C600 del DANE (preguntas 55 a 78). Se actualizan cada año y
          alimentan la hoja de apoyo C600 (Cobertura educativa, sección 3.9).
        </p>

        {siNo("electricity")}
        {v.energyTypes ? (
          checks("tic.energyTypeIds", "Tipos de energía", TIC_LISTS.energyTypes, {
            span: "md:col-span-2",
            description: "Pregunta 55a.",
          })
        ) : (
          <div className="hidden md:col-span-2 md:block" />
        )}

        {siNo("educationalTv")}
        {siNo("phoneLine")}
        {v.phoneLines ? (
          count("tic.phoneLines", "Cantidad de líneas telefónicas")
        ) : (
          <div className="hidden md:block" />
        )}

        {siNo("educationalRadio")}
        {siNo("lan")}
        {siNo("internet")}

        {v.noInternetReasons
          ? checks(
              "tic.noInternetReasonIds",
              "Motivo de no tener internet",
              TIC_LISTS.noInternetReasons,
              { description: "Pregunta 61." },
            )
          : null}

        {checks("tic.webPresenceIds", "Presencia de la sede en la web", TIC_LISTS.webPresence, {
          span: "md:col-span-2",
          description: websiteRegistered
            ? "La sede educativa no tiene presencia web no se combina con otra."
            : "Página web solo si el establecimiento registró su página web.",
        })}
        <div className="flex flex-col gap-5">
          {v.socialNetworks ? count("tic.socialNetworks", "Cantidad de redes sociales") : null}
          {v.blogs ? count("tic.blogs", "Cantidad de blogs") : null}
        </div>

        {siNo("ticGoods")}
        {siNo("computerRooms")}
        {v.computerRoomsCount ? (
          count("tic.computerRoomsCount", "Cantidad de aulas de informática o laboratorios")
        ) : (
          <div className="hidden md:block" />
        )}

        {v.goods ? (
          <>
            <SubTitle
              action={
                disabled ? null : (
                  <Button
                    type="button"
                    variant="fill"
                    color="primary"
                    size="sm"
                    disabled={
                      tic.goods.length >= Math.min(TIC_GOODS_MAX, goodTypes.length || TIC_GOODS_MAX)
                    }
                    onClick={() => form.insertFieldValue("tic.goods", 0, EMPTY_GOOD)}
                  >
                    <ControlPointIcon data-icon="inline-start" />
                    Agregar bien TIC
                  </Button>
                )
              }
            >
              Bienes TIC (preguntas 63 y 63a)
            </SubTitle>
            {tic.goods.length === 0 ? (
              <p className="text-sm text-muted-foreground md:col-span-3">
                Sin bienes TIC registrados.
              </p>
            ) : (
              tic.goods.map((good, i) => {
                const total = goodTotal(good)
                return (
                  <div key={i} className="flex items-start gap-2 md:col-span-3">
                    <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-7">
                      <div className="col-span-2">
                        <form.AppField name={`tic.goods[${i}].typeId`}>
                          {(f) => (
                            <f.SelectField
                              label="Tipo de bien TIC"
                              required
                              options={goodTypes.filter((o) => !usedTypes(i).includes(o.value))}
                              emptyValue={null}
                            />
                          )}
                        </form.AppField>
                      </div>
                      <form.AppField name={`tic.goods[${i}].inUse`}>
                        {(f) => (
                          <f.NumberField
                            label="Total en uso"
                            required
                            maxDigits={TIC_GOOD_MAX_DIGITS}
                          />
                        )}
                      </form.AppField>
                      <form.AppField name={`tic.goods[${i}].notInUse`}>
                        {(f) => (
                          <f.NumberField
                            label="Total sin uso"
                            required
                            maxDigits={TIC_GOOD_MAX_DIGITS}
                          />
                        )}
                      </form.AppField>
                      <form.AppField name={`tic.goods[${i}].onLoan`}>
                        {(f) => (
                          <f.NumberField label="En préstamo" maxDigits={TIC_GOOD_MAX_DIGITS} />
                        )}
                      </form.AppField>
                      <form.AppField name={`tic.goods[${i}].atCampus`}>
                        {(f) => (
                          <f.NumberField label="En la sede" maxDigits={TIC_GOOD_MAX_DIGITS} />
                        )}
                      </form.AppField>
                      <div className="col-span-2 md:col-span-1">
                        {/* Total en uso más Total sin uso: lo calcula el formulario. */}
                        <ReadOnlyValue
                          id={`campus-tic-good-${i}-total`}
                          label="Total"
                          value={total == null ? "" : String(total)}
                        />
                      </div>
                    </div>
                    {disabled ? null : (
                      <RemoveRowButton
                        label="Quitar bien TIC"
                        onClick={() => form.removeFieldValue("tic.goods", i)}
                      />
                    )}
                  </div>
                )
              })
            )}
          </>
        ) : null}

        {checks(
          "tic.changeCauseIds",
          "Causas del cambio de los bienes TIC en uso",
          TIC_LISTS.changeCauses,
          {
            description:
              "Pregunta 63: por qué cambió la cantidad de bienes TIC en uso frente al año anterior.",
          },
        )}
        {v.otherChangeCause ? (
          <div className="md:col-span-3">
            <form.AppField
              name="tic.otherChangeCause"
              validators={{
                onSubmit: ({ value }) =>
                  value.trim()
                    ? undefined
                    : required("La otra causa del cambio", { femenino: true }),
              }}
            >
              {(f) => (
                <f.TextField
                  label="Otra causa del cambio"
                  required
                  maxLength={TIC_TEXT_MAX}
                  showCounter
                />
              )}
            </form.AppField>
          </div>
        ) : null}
        {v.additionalOrigins
          ? checks(
              "tic.additionalOriginIds",
              "Origen de los bienes TIC adicionales",
              TIC_LISTS.additionalOrigins,
              {
                description: "Pregunta 63a. Solo en el sector Oficial.",
              },
            )
          : null}

        {/* Dos columnas anchas: sus rótulos del C600 no caben en una de tres. */}
        <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:col-span-3 md:grid-cols-2">
          {siNo("outsideAccess")}
          {siNo("teacherUse")}
        </div>

        {v.useActivities
          ? checks(
              "tic.useActivityIds",
              "Actividades en que se usan los bienes y servicios TIC",
              TIC_LISTS.useActivities,
              {
                description:
                  "Pregunta 66. La enseñanza en red necesita LAN; las demás, internet o acceso fuera de la sede.",
              },
            )
          : null}

        {v.frequencies ? (
          <>
            <SubTitle
              action={
                disabled || levels.length === 0 ? null : (
                  <Button
                    type="button"
                    variant="fill"
                    color="primary"
                    size="sm"
                    disabled={tic.frequencies.length >= levels.length}
                    onClick={() => form.insertFieldValue("tic.frequencies", 0, EMPTY_FREQUENCY)}
                  >
                    <ControlPointIcon data-icon="inline-start" />
                    Agregar nivel
                  </Button>
                )
              }
            >
              Frecuencia de uso por nivel de enseñanza (pregunta 67)
            </SubTitle>
            {levels.length === 0 ? (
              <p className="text-sm text-muted-foreground md:col-span-3">
                La sede todavía no tiene grados: la frecuencia se registra para los niveles de
                enseñanza que ofrece.
              </p>
            ) : tic.frequencies.length === 0 ? (
              <p className="text-sm text-muted-foreground md:col-span-3">
                Sin frecuencias registradas.
              </p>
            ) : (
              tic.frequencies.map((_, i) => (
                <div key={i} className="flex items-start gap-2 md:col-span-3">
                  <div className="grid min-w-0 flex-1 grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
                    <form.AppField name={`tic.frequencies[${i}].levelId`}>
                      {(f) => (
                        <f.SelectField
                          label="Nivel de enseñanza"
                          required
                          options={levels.filter((o) => !usedLevels(i).includes(o.value))}
                          emptyValue={null}
                        />
                      )}
                    </form.AppField>
                    <form.AppField name={`tic.frequencies[${i}].frequencyId`}>
                      {(f) => (
                        <f.SelectField
                          label="Frecuencia de uso"
                          required
                          options={frequencies}
                          emptyValue={null}
                        />
                      )}
                    </form.AppField>
                  </div>
                  {disabled ? null : (
                    <RemoveRowButton
                      label="Quitar nivel"
                      onClick={() => form.removeFieldValue("tic.frequencies", i)}
                    />
                  )}
                </div>
              ))
            )}
          </>
        ) : null}

        {v.teacherActivities
          ? checks(
              "tic.teacherActivityIds",
              "Actividades de los docentes con TIC",
              TIC_LISTS.teacherActivities,
            )
          : null}
        {checks(
          "tic.entityIds",
          "Entidades con las que participó en actividades TIC",
          TIC_LISTS.entities,
          {
            description: "En el presente año. No ha participado no se combina con otra.",
          },
        )}
        {v.followUpActions
          ? checks(
              "tic.followUpActionIds",
              "Acciones de seguimiento y evaluación con TIC",
              TIC_LISTS.followUpActions,
              {
                description: "El envío de reportes a los padres necesita internet.",
              },
            )
          : null}
        {checks(
          "tic.projectIds",
          "Proyectos, programas o estrategias de uso de TIC",
          TIC_LISTS.projects,
          {
            description: "En el presente año. No ha participado no se combina con otra.",
          },
        )}
        {v.resources
          ? checks("tic.resourceIds", "Recursos educativos que se usan", TIC_LISTS.resources)
          : null}
        {checks(
          "tic.colombiaAprendeIds",
          "Servicios del Portal Colombia Aprende",
          TIC_LISTS.colombiaAprende,
        )}

        {siNo("practiceCommunity")}
        {v.communityChannels ? (
          checks(
            "tic.communityChannelIds",
            "Canales de la comunidad de práctica",
            TIC_LISTS.communityChannels,
            { span: "md:col-span-2" },
          )
        ) : (
          <div className="hidden md:col-span-2 md:block" />
        )}

        {v.repositories
          ? checks(
              "tic.repositoryIds",
              "Repositorios a los que tiene acceso",
              TIC_LISTS.repositories,
            )
          : null}

        {siNo("managementPlan")}
        {v.planComponents ? (
          checks(
            "tic.planComponentIds",
            "Componentes del plan de gestión TIC",
            TIC_LISTS.planComponents,
            { span: "md:col-span-2" },
          )
        ) : (
          <div className="hidden md:col-span-2 md:block" />
        )}

        {checks(
          "tic.flexibleStrategyIds",
          "Estrategias flexibles pedagógicas",
          TIC_LISTS.flexibleStrategies,
          {
            description: "Pregunta 78. No se aplica ninguna estrategia no se combina con otra.",
          },
        )}
        {v.virtualPlatforms ? texto("tic.virtualPlatforms", "Plataformas virtuales que usa") : null}
        {v.communicationApps
          ? texto("tic.communicationApps", "Aplicaciones de comunicación que usa")
          : null}
      </div>
    )
  },
})
