import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ArrowRightIcon, ClipboardCheckIcon, XIcon } from "@/components/ui/icons"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap } from "@/lib/catalog-options"
import { paths } from "@/config/paths"

import { useAsistenciaCalendarioMesesQuery } from "@/features/academic-management/asistencia/api/query/use-asistencia-calendario-query"
import {
  usePeriodosGrupoQuery,
  useRotuloAsignaturaGrupo,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-por-grupo-query"
import { formatGrado, hoyDateOnly } from "@/features/academic-management/asistencia/api/ui-mappings"
import { mesesDesde } from "@/features/academic-management/asistencia/lib/fechas"

interface DialogRegistrarSesionProps {
  sede: number
  /** Filtros de Asistencia por grupo: precargan la cascada (Sección 7). */
  grupoInicial?: number
  asignaturaInicial?: number
}

/** Meses que mira el selector antes de elegir el grupo: el actual y los dos anteriores. */
function mesesHastaHoy(): { anio: number; mes: number }[] {
  const hoy = new Date()
  return [2, 1, 0].map((atras) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - atras, 1)
    return { anio: d.getFullYear(), mes: d.getMonth() + 1 }
  })
}

const fechaLarga = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

/**
 * Sección 7, "Registrar sesión" (solo el Responsable de enseñanza): abre la planilla
 * de una clase eligiendo en cascada Grado/Grupo → [Área] → Fecha, sin aplicar filtros.
 * Las fechas son las mismas que el calendario: días con clase de esa [Área] en el
 * horario del grupo, hábiles y desde el inicio del período en curso hasta hoy (el back
 * ya no proyecta los inhábiles, V457). Incluye las sesiones formativas (Preescolar).
 */
export function DialogRegistrarSesion({ sede, grupoInicial, asignaturaInicial }: DialogRegistrarSesionProps) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [grupo, setGrupo] = useState("")
  const [asignatura, setAsignatura] = useState("")
  const [fecha, setFecha] = useState("")
  const hoy = hoyDateOnly()
  const grupoId = grupo ? Number(grupo) : undefined

  const rotulo = useRotuloAsignaturaGrupo(grupoId)
  const { data: periodos = [] } = usePeriodosGrupoQuery(open ? grupoId : undefined)
  const inicioPeriodo = periodos.find((p) => p.enCurso)?.fechaInicio

  const recientes = useAsistenciaCalendarioMesesQuery({ SEDE: sede, MIAS: true }, open ? mesesHastaHoy() : [])
  // Con el grupo elegido se piden todos los meses del período en curso, solo de ese grupo y esa [Área].
  const delPeriodo = useAsistenciaCalendarioMesesQuery(
    { SEDE: sede, MIAS: true, GRUPO: grupoId, ASIGNATURA: asignatura ? Number(asignatura) : undefined },
    open && grupoId != null && inicioPeriodo ? mesesDesde(inicioPeriodo, new Date()) : [],
  )
  const dictadas = [...recientes, ...delPeriodo].filter((s) => s.fecha <= hoy)

  const grupos = new Map<string, string>()
  const gruposCortos = new Map<string, string>()
  for (const s of dictadas) {
    grupos.set(String(s.fk_grupo), `${formatGrado(s.grado)}${s.grupo} (${s.jornada})`)
    gruposCortos.set(String(s.fk_grupo), `${formatGrado(s.grado)}${s.grupo}`)
  }
  const asignaturas = new Map<string, string>()
  for (const s of dictadas) {
    if (String(s.fk_grupo) === grupo) asignaturas.set(String(s.fk_asignatura), s.asignatura)
  }
  const fechas = [
    ...new Set(
      dictadas
        .filter((s) => String(s.fk_grupo) === grupo && String(s.fk_asignatura) === asignatura)
        .map((s) => s.fecha),
    ),
  ].sort((a, b) => b.localeCompare(a))

  const opcionesGrupo = [...grupos].map(([value, label]) => ({ value, label }))
  const opcionesAsignatura = [...asignaturas].map(([value, label]) => ({ value, label }))
  const opcionesFecha = fechas.map((f) => ({ value: f, label: fechaLarga(f) }))

  const nombreGrupo = gruposCortos.get(grupo)
  const nombreAsignatura = asignaturas.get(asignatura)
  const ayudaFecha =
    nombreGrupo && nombreAsignatura
      ? `Solo días con clase de ${nombreAsignatura} en el horario de ${nombreGrupo}, hasta hoy.`
      : "Solo días con clase en el horario del grupo, hasta hoy."

  function elegirAsignatura(valor: string | null) {
    const next = valor ?? ""
    setAsignatura(next)
    const delDia = dictadas.some(
      (s) => String(s.fk_grupo) === grupo && String(s.fk_asignatura) === next && s.fecha === hoy,
    )
    // Por defecto hoy, si ese día tiene clase.
    setFecha(delDia ? hoy : "")
  }

  function abrir() {
    navigate({
      to: paths.app.asistenciaManual.getHref(),
      search: { fecha, sede, grupo: Number(grupo), asignatura: Number(asignatura) },
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setGrupo(grupoInicial != null ? String(grupoInicial) : "")
          setAsignatura(grupoInicial != null && asignaturaInicial != null ? String(asignaturaInicial) : "")
        } else {
          setGrupo("")
          setAsignatura("")
          setFecha("")
        }
      }}
    >
      <DialogTrigger render={<Button color="primary" size="sm" />}>
        <ClipboardCheckIcon data-icon="inline-start" />
        Registrar sesión
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar sesión</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <Field variant="outlined">
          <FieldLabel htmlFor="registrar-sesion-grupo">Grado/Grupo*</FieldLabel>
          <Select
            items={toSelectItemsMap(opcionesGrupo)}
            value={grupo}
            onValueChange={(next) => {
              setGrupo(next ?? "")
              setAsignatura("")
              setFecha("")
            }}
          >
            <SelectTrigger id="registrar-sesion-grupo" variant="outlined">
              <SelectValue placeholder="Seleccione" />
            </SelectTrigger>
            <SelectContent>
              {opcionesGrupo.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          </Field>
          <Field variant="outlined">
          <FieldLabel htmlFor="registrar-sesion-area">{rotulo}*</FieldLabel>
          <Select
            items={toSelectItemsMap(opcionesAsignatura)}
            value={asignatura}
            disabled={!grupo}
            onValueChange={elegirAsignatura}
          >
            <SelectTrigger id="registrar-sesion-area" variant="outlined">
              <SelectValue placeholder="Seleccione" />
            </SelectTrigger>
            <SelectContent>
              {opcionesAsignatura.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          </Field>
          <Field variant="outlined">
          <FieldLabel htmlFor="registrar-sesion-fecha">Fecha*</FieldLabel>
          <Select items={toSelectItemsMap(opcionesFecha)} value={fecha} disabled={!asignatura} onValueChange={(next) => setFecha(next ?? "")}>
            <SelectTrigger id="registrar-sesion-fecha" variant="outlined">
              <SelectValue placeholder="Seleccione" />
            </SelectTrigger>
            <SelectContent>
              {opcionesFecha.map((o) => (
                <SelectItem key={o.value} value={o.value} className="capitalize">
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          </Field>
          <p className="-mt-2 text-sm text-muted-foreground">{ayudaFecha}</p>
        </div>
        <DialogFooter>
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" size="sm" onClick={() => setOpen(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button size="sm" color="primary" disabled={!grupo || !asignatura || !fecha} onClick={abrir}>
            <ArrowRightIcon data-icon="inline-start" />
            Abrir planilla
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
