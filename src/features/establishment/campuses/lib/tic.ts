import type { YesNoUnknown } from "@/features/establishment/campuses/api/types/campus"

/**
 * TIC de la sede (C600 módulo VIII, preguntas 55 a 78; informe 3.1), sso V445.1-V449
 * (`/establecimientos/sedes/:ID/tic`). Todo opcional e informativo. En el formulario las cantidades son texto
 * (como los `NumberField`) y se convierten al guardar.
 */

/** Listas del Anexo A de las TIC, sso V445.1. */
export const TIC_LISTS = {
  energyTypes: "TIPO_ENERGIA_SEDE",
  noInternetReasons: "MOTIVO_SIN_INTERNET",
  webPresence: "PRESENCIA_WEB_SEDE",
  goodTypes: "TIPO_BIEN_TIC",
  changeCauses: "CAUSA_CAMBIO_BIEN_TIC",
  additionalOrigins: "ORIGEN_BIEN_TIC",
  useActivities: "ACTIVIDAD_USO_TIC",
  levels: "NIVEL_USO_TIC",
  frequencies: "FRECUENCIA_USO_TIC",
  teacherActivities: "ACTIVIDAD_DOCENTE_TIC",
  entities: "ENTIDAD_ACTIVIDAD_TIC",
  followUpActions: "ACCION_SEGUIMIENTO_TIC",
  projects: "PROYECTO_USO_TIC",
  resources: "RECURSO_EDUCATIVO_TIC",
  colombiaAprende: "SERVICIO_COLOMBIA_APRENDE",
  communityChannels: "CANAL_COMUNIDAD_TIC",
  repositories: "REPOSITORIO_EDUCATIVO",
  planComponents: "COMPONENTE_PLAN_TIC",
  flexibleStrategies: "ESTRATEGIA_FLEXIBLE",
} as const

/** Valores de las listas que habilitan otra pregunta (códigos internos de TLISTA_VALOR, sso V445.1). */
export const TIC_CODES = {
  website: "PAGINA_WEB",
  socialNetworks: "REDES_SOCIALES",
  blogs: "BLOGS",
  otherCause: "OTRO",
  intranet: "INTRANET",
  searchEngines: "BUSCADORES",
  virtualPlatform: "PLATAFORMA_VIRTUAL",
  parentReports: "REPORTES_PADRES",
  virtualPlatforms: "PLATAFORMAS_VIRTUALES",
  communicationApps: "APPS_COMUNICACION",
} as const

export const TIC_YES_NO_KEYS = [
  "electricity",
  "educationalTv",
  "phoneLine",
  "educationalRadio",
  "lan",
  "internet",
  "ticGoods",
  "computerRooms",
  "outsideAccess",
  "teacherUse",
  "practiceCommunity",
  "managementPlan",
] as const
export type TicYesNoKey = (typeof TIC_YES_NO_KEYS)[number]

/** Rótulos de los Sí / No de las TIC: los largos de la mayoría de pantallas del prototipo (E.2.AGR.1, AGR.3, AGR.4). */
export const TIC_YES_NO_LABELS: Record<TicYesNoKey, string> = {
  electricity: "Electricidad o planta eléctrica",
  educationalTv: "Señal de televisión con fines educativos",
  phoneLine: "Línea telefónica",
  educationalRadio: "Señal y receptor de radio con fines educativos",
  lan: "Red de Área Local (LAN)",
  internet: "Conexión y acceso a internet",
  ticGoods: "Bienes TIC al servicio de la enseñanza",
  computerRooms: "Aulas de informática o laboratorios de computación",
  outsideAccess: "Acceso a bienes y servicios TIC fuera de la sede",
  teacherUse: "Uso de los bienes y servicios TIC por los docentes",
  practiceCommunity: "Comunidad de práctica o red de colaboración con TIC",
  managementPlan: "Plan de gestión TIC",
}

export const TIC_LIST_KEYS = [
  "energyTypeIds",
  "noInternetReasonIds",
  "webPresenceIds",
  "changeCauseIds",
  "additionalOriginIds",
  "useActivityIds",
  "teacherActivityIds",
  "entityIds",
  "followUpActionIds",
  "projectIds",
  "resourceIds",
  "colombiaAprendeIds",
  "communityChannelIds",
  "repositoryIds",
  "planComponentIds",
  "flexibleStrategyIds",
] as const
export type TicListKey = (typeof TIC_LIST_KEYS)[number]

export const TIC_COUNT_KEYS = [
  "phoneLines",
  "socialNetworks",
  "blogs",
  "computerRoomsCount",
] as const
export type TicCountKey = (typeof TIC_COUNT_KEYS)[number]

export const TIC_TEXT_KEYS = ["otherChangeCause", "virtualPlatforms", "communicationApps"] as const
export type TicTextKey = (typeof TIC_TEXT_KEYS)[number]

/** Un bien TIC (preguntas 63 y 63a): una fila por tipo. Total = en uso + sin uso. */
export interface TicGood {
  typeId: number | null
  inUse: string
  notInUse: string
  onLoan: string
  atCampus: string
}

/** Frecuencia de uso de un nivel de enseñanza que ofrece la sede (pregunta 67). */
export interface TicFrequency {
  levelId: number | null
  frequencyId: number | null
}

export type CampusTic = Record<TicYesNoKey, YesNoUnknown> &
  Record<TicListKey, number[]> &
  Record<TicCountKey, string> &
  Record<TicTextKey, string> & {
    goods: TicGood[]
    frequencies: TicFrequency[]
  }

/** Lo que devuelve el GET de TIC además de los valores: lo que habilita algunas preguntas. */
export interface CampusTicDetail {
  tic: CampusTic
  /** `pk_lista_valor` de NIVEL_USO_TIC que ofrece la sede (sus grados). */
  offeredLevelIds: number[]
  /** El establecimiento registró su página web: solo entonces se ofrece «Página web». */
  websiteRegistered: boolean
  /** Sector No oficial: el origen de los bienes TIC adicionales es solo del Oficial. */
  nonOfficial: boolean
}

export const TIC_GOODS_MAX = 3
export const TIC_COUNT_MAX_DIGITS = 2
export const TIC_GOOD_MAX_DIGITS = 5
export const TIC_TEXT_MIN = 3
export const TIC_TEXT_MAX = 150

const fill = <K extends string, V>(keys: readonly K[], value: () => V) =>
  Object.fromEntries(keys.map((k) => [k, value()])) as Record<K, V>

/** Una sede sin TIC registradas: todo Sin información, nada marcado y sin filas. */
export const EMPTY_TIC: CampusTic = {
  ...fill(TIC_YES_NO_KEYS, () => null as YesNoUnknown),
  ...fill(TIC_LIST_KEYS, () => [] as number[]),
  ...fill(TIC_COUNT_KEYS, () => ""),
  ...fill(TIC_TEXT_KEYS, () => ""),
  goods: [],
  frequencies: [],
}

export const EMPTY_GOOD: TicGood = {
  typeId: null,
  inUse: "",
  notInUse: "",
  onLoan: "",
  atCampus: "",
}
export const EMPTY_FREQUENCY: TicFrequency = { levelId: null, frequencyId: null }

/** Clave del JSON del SSO de cada campo del formulario. */
const JSON_KEYS: Record<TicYesNoKey | TicListKey | TicCountKey | TicTextKey, string> = {
  electricity: "electricidad",
  educationalTv: "tv_educativa",
  phoneLine: "linea_telefonica",
  educationalRadio: "radio_educativa",
  lan: "lan",
  internet: "internet",
  ticGoods: "bienes_tic",
  computerRooms: "aulas_informatica",
  outsideAccess: "acceso_fuera",
  teacherUse: "uso_docentes",
  practiceCommunity: "comunidad_practica",
  managementPlan: "plan_gestion",
  energyTypeIds: "tipos_energia",
  noInternetReasonIds: "motivos_sin_internet",
  webPresenceIds: "presencia_web",
  changeCauseIds: "causas_cambio",
  additionalOriginIds: "origenes_adicionales",
  useActivityIds: "actividades_uso",
  teacherActivityIds: "actividades_docentes",
  entityIds: "entidades",
  followUpActionIds: "acciones_seguimiento",
  projectIds: "proyectos",
  resourceIds: "recursos",
  colombiaAprendeIds: "servicios_colombia_aprende",
  communityChannelIds: "canales_comunidad",
  repositoryIds: "repositorios",
  planComponentIds: "componentes_plan",
  flexibleStrategyIds: "estrategias_flexibles",
  phoneLines: "cantidad_lineas",
  socialNetworks: "cantidad_redes",
  blogs: "cantidad_blogs",
  computerRoomsCount: "cantidad_aulas",
  otherChangeCause: "otra_causa",
  virtualPlatforms: "plataformas_virtuales",
  communicationApps: "apps_comunicacion",
}

type TicJson = Record<string, unknown>

const text = (v: unknown) => (v == null ? "" : String(v))
const bool = (v: unknown): YesNoUnknown => (v === true || v === false ? v : null)
const ids = (v: unknown) => (Array.isArray(v) ? v.map(Number) : [])
const num = (v: string) => (v.trim() === "" ? null : Number(v))

/** El JSON del GET (claves en español del SSO) a los valores del formulario. */
export function toCampusTic(json: TicJson | null | undefined): CampusTic {
  if (!json) return EMPTY_TIC
  const tic = { ...EMPTY_TIC }
  for (const k of TIC_YES_NO_KEYS) tic[k] = bool(json[JSON_KEYS[k]])
  for (const k of TIC_LIST_KEYS) tic[k] = ids(json[JSON_KEYS[k]])
  for (const k of TIC_COUNT_KEYS) tic[k] = text(json[JSON_KEYS[k]])
  for (const k of TIC_TEXT_KEYS) tic[k] = text(json[JSON_KEYS[k]])
  tic.goods = (Array.isArray(json.bienes) ? (json.bienes as TicJson[]) : []).map((b) => ({
    typeId: b.tipo != null ? Number(b.tipo) : null,
    inUse: text(b.en_uso),
    notInUse: text(b.sin_uso),
    onLoan: text(b.en_prestamo),
    atCampus: text(b.en_sede),
  }))
  tic.frequencies = (Array.isArray(json.frecuencias) ? (json.frecuencias as TicJson[]) : []).map(
    (f) => ({
      levelId: f.nivel != null ? Number(f.nivel) : null,
      frequencyId: f.frecuencia != null ? Number(f.frecuencia) : null,
    }),
  )
  return tic
}

/** Body del PUT: el JSON con las claves del SSO (V447), con las cantidades como número y los textos limpios. */
export function toTicJson(tic: CampusTic): TicJson {
  const json: TicJson = {}
  // Un Sí/No sin tocar se manda No (regla de UI de Sí/No).
  for (const k of TIC_YES_NO_KEYS) json[JSON_KEYS[k]] = tic[k] ?? false
  for (const k of TIC_LIST_KEYS) json[JSON_KEYS[k]] = tic[k]
  for (const k of TIC_COUNT_KEYS) json[JSON_KEYS[k]] = num(tic[k])
  for (const k of TIC_TEXT_KEYS) json[JSON_KEYS[k]] = tic[k].trim() || null
  json.bienes = tic.goods.map((g) => ({
    tipo: g.typeId,
    en_uso: num(g.inUse),
    sin_uso: num(g.notInUse),
    en_prestamo: num(g.onLoan),
    en_sede: num(g.atCampus),
  }))
  json.frecuencias = tic.frequencies.map((f) => ({ nivel: f.levelId, frecuencia: f.frequencyId }))
  return json
}

export const sameTic = (a: CampusTic, b: CampusTic) =>
  JSON.stringify(toTicJson(a)) === JSON.stringify(toTicJson(b))

export const isEmptyTic = (tic: CampusTic) => sameTic(tic, EMPTY_TIC)

/** Lo que habilita algunas preguntas además de las respuestas del propio bloque. */
export interface TicContext {
  /** Código interno (`valor`) de un `pk_lista_valor`; `undefined` mientras la lista no carga. */
  codeOf: (id: number) => string | undefined
  websiteRegistered: boolean
  nonOfficial: boolean
  offeredLevelIds: number[]
}

/** Qué preguntas aplican según las respuestas (pases del formulario C600, informe 3.1). */
export function ticVisibility(tic: CampusTic, ctx: Pick<TicContext, "codeOf" | "nonOfficial">) {
  const has = (list: number[], code: string) => list.some((id) => ctx.codeOf(id) === code)
  const usesTic = tic.ticGoods === true || tic.outsideAccess === true
  return {
    energyTypes: tic.electricity === true,
    phoneLines: tic.phoneLine === true,
    noInternetReasons: tic.internet !== true,
    socialNetworks: has(tic.webPresenceIds, TIC_CODES.socialNetworks),
    blogs: has(tic.webPresenceIds, TIC_CODES.blogs),
    goods: tic.ticGoods === true,
    otherChangeCause: has(tic.changeCauseIds, TIC_CODES.otherCause),
    additionalOrigins: !ctx.nonOfficial,
    computerRoomsCount: tic.computerRooms === true,
    useActivities: usesTic,
    frequencies: usesTic,
    resources: usesTic,
    teacherActivities: tic.teacherUse === true,
    followUpActions: tic.lan === true || tic.internet === true,
    communityChannels: tic.practiceCommunity === true,
    repositories: tic.lan === true || tic.internet === true,
    planComponents: tic.managementPlan === true,
    virtualPlatforms: has(tic.flexibleStrategyIds, TIC_CODES.virtualPlatforms),
    communicationApps: has(tic.flexibleStrategyIds, TIC_CODES.communicationApps),
  }
}

/** Opciones de una casilla que aplican hoy (p. ej. «Página web» solo si el establecimiento la registró). */
export function ticOptionAllowed(
  code: string | undefined,
  tic: CampusTic,
  ctx: Pick<TicContext, "websiteRegistered">,
) {
  switch (code) {
    case TIC_CODES.website:
      return ctx.websiteRegistered
    case TIC_CODES.intranet:
      return tic.lan === true
    case TIC_CODES.searchEngines:
    case TIC_CODES.virtualPlatform:
      return tic.internet === true || tic.outsideAccess === true
    case TIC_CODES.parentReports:
      return tic.internet === true
    default:
      return true
  }
}

/**
 * Deja las TIC coherentes con los pases del formulario: lo que ya no aplica se vacía (p. ej. si la sede dice
 * que no tiene electricidad, sus tipos de energía). Idempotente: con datos coherentes no cambia nada. Mientras
 * las listas cargan (`codeOf` sin respuesta) no toca lo que depende de un código.
 */
export function normalizeTic(tic: CampusTic, ctx: TicContext): CampusTic {
  const v = ticVisibility(tic, ctx)
  const loaded = (ids: number[]) => ids.every((id) => ctx.codeOf(id) !== undefined)
  const allowed = (ids: number[]) =>
    loaded(ids) ? ids.filter((id) => ticOptionAllowed(ctx.codeOf(id), tic, ctx)) : ids
  const keepIf = (show: boolean, ids: number[]) => (show ? allowed(ids) : [])
  const textIf = (show: boolean, value: string, ids: number[]) =>
    show || !loaded(ids) ? value : ""
  return {
    ...tic,
    energyTypeIds: keepIf(v.energyTypes, tic.energyTypeIds),
    phoneLines: v.phoneLines ? tic.phoneLines : "",
    noInternetReasonIds: keepIf(v.noInternetReasons, tic.noInternetReasonIds),
    webPresenceIds: allowed(tic.webPresenceIds),
    socialNetworks: textIf(v.socialNetworks, tic.socialNetworks, tic.webPresenceIds),
    blogs: textIf(v.blogs, tic.blogs, tic.webPresenceIds),
    goods: v.goods ? tic.goods : [],
    otherChangeCause: textIf(v.otherChangeCause, tic.otherChangeCause, tic.changeCauseIds),
    additionalOriginIds: keepIf(v.additionalOrigins, tic.additionalOriginIds),
    computerRoomsCount: v.computerRoomsCount ? tic.computerRoomsCount : "",
    useActivityIds: keepIf(v.useActivities, tic.useActivityIds),
    frequencies: v.frequencies
      ? tic.frequencies.filter((f) => f.levelId == null || ctx.offeredLevelIds.includes(f.levelId))
      : [],
    resourceIds: keepIf(v.resources, tic.resourceIds),
    teacherActivityIds: keepIf(v.teacherActivities, tic.teacherActivityIds),
    followUpActionIds: keepIf(v.followUpActions, tic.followUpActionIds),
    communityChannelIds: keepIf(v.communityChannels, tic.communityChannelIds),
    repositoryIds: keepIf(v.repositories, tic.repositoryIds),
    planComponentIds: keepIf(v.planComponents, tic.planComponentIds),
    virtualPlatforms: textIf(v.virtualPlatforms, tic.virtualPlatforms, tic.flexibleStrategyIds),
    communicationApps: textIf(v.communicationApps, tic.communicationApps, tic.flexibleStrategyIds),
  }
}

/** Errores de las TIC que no dependen de las listas (los del formulario los pone cada campo). */
export function ticIssues(tic: CampusTic): { path: (string | number)[]; message: string }[] {
  const issues: { path: (string | number)[]; message: string }[] = []
  for (const k of TIC_COUNT_KEYS) {
    const value = tic[k].trim()
    if (value && (!/^\d{1,2}$/.test(value) || Number(value) < 1))
      issues.push({ path: [k], message: "Escriba un número de 1 a 99." })
  }
  for (const k of TIC_TEXT_KEYS) {
    const value = tic[k].trim()
    if (value && value.length < TIC_TEXT_MIN)
      issues.push({ path: [k], message: `Escriba al menos ${TIC_TEXT_MIN} caracteres.` })
  }
  tic.goods.forEach((g, i) => {
    if (g.typeId == null)
      issues.push({ path: ["goods", i, "typeId"], message: "Elija el tipo de bien TIC." })
    if (!g.inUse.trim())
      issues.push({ path: ["goods", i, "inUse"], message: "Escriba el total en uso." })
    if (!g.notInUse.trim())
      issues.push({ path: ["goods", i, "notInUse"], message: "Escriba el total sin uso." })
    const inUse = Number(g.inUse || 0)
    if (Number(g.onLoan || 0) + Number(g.atCampus || 0) > inUse) {
      issues.push({
        path: ["goods", i, "atCampus"],
        message: "En préstamo más En la sede no puede superar el total en uso.",
      })
    }
  })
  tic.frequencies.forEach((f, i) => {
    if (f.levelId == null)
      issues.push({ path: ["frequencies", i, "levelId"], message: "Elija el nivel de enseñanza." })
    if (f.frequencyId == null)
      issues.push({
        path: ["frequencies", i, "frequencyId"],
        message: "Elija la frecuencia de uso.",
      })
  })
  return issues
}

/** Total de un bien TIC (solo lectura): en uso más sin uso. */
export const goodTotal = (g: TicGood) =>
  g.inUse.trim() || g.notInUse.trim() ? Number(g.inUse || 0) + Number(g.notInUse || 0) : null
