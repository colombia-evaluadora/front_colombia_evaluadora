import { Fragment, useEffect, useState, type ReactNode } from "react"
import { Link, useNavigate } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { CaretDownIcon, CaretRightIcon, FloppyDiskIcon, InfoIcon, LockIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet, useNotify } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { useIsMobile } from "@/hooks/use-mobile"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { employeeRolePermissionsRoute } from "@/router"

import { useGuardarPermisosRol } from "@/features/establishment/employees/api/mutations/roles-funcionario"
import { useFuncionarioFichaQuery } from "@/features/establishment/employees/api/query/use-funcionario-ficha"
import { usePermisosRolQuery, useRolesFuncionarioQuery } from "@/features/establishment/employees/api/query/use-roles-funcionario"
import type { PermisoVista } from "@/features/establishment/employees/api/types/rol-asignado"
import { useEstablecimientoFuncionarios } from "@/features/establishment/employees/hooks/use-establecimiento-funcionarios"
import {
  agruparPorModulo,
  cambiarPermiso,
  etiquetaPermiso,
  hayCambios,
  rolLoDa,
  toPermisosInput,
  type CampoPermiso,
  type EtiquetaPermiso,
} from "@/features/establishment/employees/utils/permisos-rol"
import { getNavIcon } from "@/features/navigation/api/ui-mappings"

const CAMPOS: { campo: CampoPermiso; label: string }[] = [
  { campo: "access", label: "Acceso" },
  { campo: "save", label: "Guardar" },
  { campo: "delete", label: "Eliminar" },
]

const ETIQUETA_COLOR: Record<EtiquetaPermiso, "warning" | "info" | "muted"> = {
  Parcial: "warning",
  "Solo lectura": "info",
  "Sin acceso": "muted",
}

/**
 * Permisos de un rol asignado (Sección 4.2, Reglas 25 y 82): Acceso, Guardar y Eliminar por
 * módulo y submódulo. Solo se restringe lo que da el rol, y solo para este funcionario en este
 * rol, Sede y Jornada.
 */
export function EmployeeRolePermissionsPage() {
  const { employeeId, asignacionId } = employeeRolePermissionsRoute.useParams()
  const search = employeeRolePermissionsRoute.useSearch()
  const establecimiento = useEstablecimientoFuncionarios(search.establecimiento)
  const funcionarioId = Number(employeeId)
  const asignacion = Number(asignacionId)
  const navigate = useNavigate()
  const { notify } = useNotify()
  const movil = useIsMobile()

  const ficha = useFuncionarioFichaQuery(funcionarioId, establecimiento.id)
  const roles = useRolesFuncionarioQuery(funcionarioId, establecimiento.id)
  const permisos = usePermisosRolQuery(funcionarioId, asignacion)
  const guardar = useGuardarPermisosRol()

  const [vistas, setVistas] = useState<PermisoVista[]>([])
  // Módulos plegados: sus submódulos no se muestran.
  const [plegados, setPlegados] = useState<Set<number>>(new Set())
  const alternarModulo = (id: number) =>
    setPlegados((actual) => {
      const next = new Set(actual)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const original = permisos.data
  useEffect(() => {
    if (original) setVistas(original)
  }, [original])

  const rol = roles.data?.find((r) => r.id === asignacion) ?? null
  const nombre = ficha.data ? [ficha.data.firstName, ficha.data.lastName].filter(Boolean).join(" ") : ""
  const rolesHref = paths.app.establishments.officialRoles.getHref(funcionarioId)
  const rolesSearch = { establecimiento: establecimiento.id ?? undefined }
  const cambios = original != null && hayCambios(original, vistas)

  function volver() {
    void navigate({ to: rolesHref, search: rolesSearch })
  }

  async function onGuardar() {
    try {
      await guardar.mutateAsync({ asignacionId: asignacion, permisos: toPermisosInput(vistas) })
      // El NoticeProvider es el del layout de Establecimiento: sigue montado al volver.
      notify(`Se guardaron los permisos del rol ${rol?.roleName ?? ""}.`)
      volver()
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  const titulo = [nombre, rol?.roleName, rol?.campusName, rol?.workScheduleName].filter(Boolean).join(" · ")
  const bloqueado = `Bloqueado: el rol ${rol?.roleName ?? ""} no tiene este permiso`

  function nombreVista(vista: PermisoVista, modulo: PermisoVista, tieneSubmodulos: boolean, plegado: boolean) {
    const esModulo = vista === modulo
    const Icono = getNavIcon(modulo.icon)
    return (
      <span className="flex min-w-0 flex-wrap items-center gap-2">
        {esModulo && tieneSubmodulos ? (
          <Button
            type="button"
            variant="ghost"
            color="neutral"
            size="icon-xs"
            aria-expanded={!plegado}
            aria-label={`${plegado ? "Desplegar" : "Plegar"} ${vista.name}`}
            onClick={() => alternarModulo(modulo.menuId)}
          >
            {plegado ? <CaretRightIcon /> : <CaretDownIcon />}
          </Button>
        ) : null}
        {esModulo ? <Icono className="size-4 shrink-0 text-muted-foreground" aria-hidden /> : null}
        <span className={cn("min-w-0", esModulo && "font-medium")}>{vista.name}</span>
      </span>
    )
  }

  function controlPermiso(vista: PermisoVista, campo: CampoPermiso, label: string, padreSinAcceso: boolean) {
    if (rolLoDa(vista, campo))
      return (
        <span className="inline-flex items-center gap-2">
          <Switch
            checked={vista[campo]}
            disabled={guardar.isPending || (padreSinAcceso && !vista[campo])}
            aria-label={`${label} en ${vista.name}`}
            onCheckedChange={(valor) => setVistas((actual) => cambiarPermiso(actual, vista.menuId, campo, valor))}
          />
          <span className={cn("w-14 text-left", !vista[campo] && "text-muted-foreground")} aria-hidden>
            {vista[campo] ? "Activo" : "Inactivo"}
          </span>
          <span className="size-3.5" aria-hidden />
        </span>
      )
    return (
      <Tooltip>
        <TooltipTrigger
          render={<span className="inline-flex items-center gap-2" tabIndex={0} aria-label={`${label}: ${bloqueado}`} />}
        >
          <Switch checked={false} disabled aria-hidden tabIndex={-1} />
          <span className="w-14 text-left text-muted-foreground" aria-hidden>
            Inactivo
          </span>
          <LockIcon className="size-3.5 text-muted-foreground" aria-hidden />
        </TooltipTrigger>
        <TooltipContent>{bloqueado}</TooltipContent>
      </Tooltip>
    )
  }

  function tarjetaPermisos(vista: PermisoVista, modulo: PermisoVista, submodulos: PermisoVista[], plegado: boolean) {
    const esModulo = vista === modulo
    const etiqueta = etiquetaPermiso(vista, esModulo ? submodulos : [])
    return (
      <article key={vista.menuId} className={cn("rounded-lg border border-border p-3 text-sm", esModulo ? "bg-muted/20" : "bg-card")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {nombreVista(vista, modulo, submodulos.length > 0, plegado)}
          {etiqueta ? (
            <Badge variant="soft" color={ETIQUETA_COLOR[etiqueta]}>
              {etiqueta}
            </Badge>
          ) : null}
        </div>
        <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5">
          {CAMPOS.map(({ campo, label }) => (
            <Fragment key={campo}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0">{controlPermiso(vista, campo, label, !esModulo && !modulo.access)}</dd>
            </Fragment>
          ))}
        </dl>
      </article>
    )
  }

  let cuerpo: ReactNode
  if (permisos.isPending || roles.isPending) {
    cuerpo = (
      <p className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <SpinnerIcon className="animate-spin" /> Cargando permisos…
      </p>
    )
  } else if (permisos.isError) {
    cuerpo = <p className="py-12 text-sm text-red">{getErrorMessage(permisos.error)}</p>
  } else if (movil) {
    // Celular: una tarjeta por módulo/submódulo, cada permiso como etiqueta → interruptor, sin scroll lateral.
    cuerpo = (
      <div className="flex flex-col gap-3">
        {agruparPorModulo(vistas).map(({ modulo, submodulos }) => {
          const plegado = plegados.has(modulo.menuId)
          return (
            <div key={modulo.menuId} className="flex flex-col gap-2">
              {tarjetaPermisos(modulo, modulo, submodulos, plegado)}
              {!plegado && submodulos.length > 0 ? (
                // Rama del árbol: la línea vertical sale del módulo y cada submódulo se engancha con un tramo horizontal.
                <div role="group" aria-label={`Submódulos de ${modulo.name}`} className="-mt-2 ml-4 flex flex-col gap-2 border-l-2 border-muted-foreground/30 pl-3">
                  {submodulos.map((vista) => (
                    <div key={vista.menuId} className="relative pt-2 before:absolute before:top-8 before:-left-3 before:h-0.5 before:w-3 before:bg-muted-foreground/30">
                      {tarjetaPermisos(vista, modulo, submodulos, plegado)}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    )
  } else {
    cuerpo = (
      // `relative`: el `sr-only` (absolute) del encabezado no escapa del scroll y ensancha la página.
      <div className="relative overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-xl text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-bold">Módulo / submódulo</th>
              {CAMPOS.map((c) => (
                <th key={c.campo} className="w-32 px-4 py-2.5 text-center font-bold">
                  {c.label}
                </th>
              ))}
              <th className="px-4 py-2.5">
                <span className="sr-only">Alcance</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {agruparPorModulo(vistas).map(({ modulo, submodulos }) => {
              const plegado = plegados.has(modulo.menuId)
              return [modulo, ...(plegado ? [] : submodulos)].map((vista) => {
                const esModulo = vista === modulo
                const etiqueta = etiquetaPermiso(vista, esModulo ? submodulos : [])
                return (
                  <tr key={vista.menuId} className={cn("border-t border-border", esModulo && "bg-muted/20")}>
                    <td className={cn("px-4 py-2.5", !esModulo && "pl-11")}>
                      {nombreVista(vista, modulo, submodulos.length > 0, plegado)}
                    </td>
                    {CAMPOS.map(({ campo, label }) => (
                      <td key={campo} className="px-4 py-2.5 text-center">
                        {controlPermiso(vista, campo, label, !esModulo && !modulo.access)}
                      </td>
                    ))}
                    {/* Solo lectura / Sin acceso, en su propia columna al final (E.3.PER.2). */}
                    <td className="px-4 py-2.5">
                      {etiqueta ? (
                        <Badge variant="soft" color={ETIQUETA_COLOR[etiqueta]}>
                          {etiqueta}
                        </Badge>
                      ) : null}
                    </td>
                  </tr>
                )
              })
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta={
            <Link to={rolesHref} search={rolesSearch} className="hover:text-foreground">
              Roles y permisos
            </Link>
          }
          action={
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                color="neutral"
                size="sm"
                disabled={guardar.isPending}
                // Con cambios, Cancelar vuelve a los permisos guardados; sin cambios, Cerrar sale.
                onClick={() => (cambios && original ? setVistas(original) : volver())}
              >
                <XIcon data-icon="inline-start" />
                {cambios ? "Cancelar" : "Cerrar"}
              </Button>
              <Button
                type="button"
                color="primary"
                size="sm"
                disabled={!cambios || guardar.isPending || rol?.canRestrict === false}
                aria-busy={guardar.isPending}
                onClick={() => void onGuardar()}
              >
                {guardar.isPending ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <FloppyDiskIcon data-icon="inline-start" />
                )}
                Guardar
              </Button>
            </div>
          }
        >
          Permisos{titulo ? ` — ${titulo}` : ""}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      <TableScreenBody>
        <div className="flex flex-col gap-4">
          {cuerpo}
          <p className="flex items-start gap-2 rounded-lg border border-blue-stroke bg-blue-22 p-3 text-sm">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
            <span>
              Solo se restringe: lo que el rol no tiene aparece inactivo y bloqueado{" "}
              <LockIcon className="inline size-3.5 align-text-bottom text-muted-foreground" aria-label="(candado)" />. Desactivar un permiso en un módulo lo
              desactiva en todos sus submódulos. Los cambios aplican solo a este funcionario, en este rol, sede y jornada.
            </span>
          </p>
        </div>
      </TableScreenBody>
    </TableScreen>
  )
}
