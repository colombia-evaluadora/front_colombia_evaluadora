import type { ReactNode } from "react"

import { TableScreen, TableScreenBody } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { InfoIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import type { PlazosInclusion } from "@/features/gestion-estudiantil/configuracion/api/inclusion-types"
import { useGuardarInclusion, useGuardarInclusionTerritorial } from "@/features/gestion-estudiantil/configuracion/api/mutations/inclusion"
import { useInclusionQuery, useInclusionTerritorialQuery } from "@/features/gestion-estudiantil/configuracion/api/query/use-inclusion-query"
import { CampoNumerico, REJILLA_CAMPOS } from "@/features/gestion-estudiantil/configuracion/components/campo-numerico"
import { AccionesFormulario, EncabezadoConfiguracion } from "@/features/gestion-estudiantil/configuracion/components/encabezado-configuracion"
import { useInclusionForm } from "@/features/gestion-estudiantil/configuracion/hooks/use-inclusion-form"
import { CAMPOS_INCLUSION } from "@/features/gestion-estudiantil/configuracion/utils/inclusion"

const TITULO_TERRITORIAL = "Parámetros de inclusión"

interface FormProps {
  tabs?: ReactNode
  titulo?: string
  plazos: PlazosInclusion
  puedeEditar: boolean
  aviso: string
  /** Solo el establecimiento: ajustado o heredado, y el valor de la entidad bajo cada campo. */
  estado?: { ajustado: boolean; predeterminados: PlazosInclusion }
  guardar: Parameters<typeof useInclusionForm>[0]["guardar"]
  pendiente: boolean
  mensajeExito: string
  prefijo: string
}

/** Formulario de los cuatro plazos; se monta con los valores ya cargados y se vuelve a montar al guardar. */
function FormInclusion({ tabs, titulo, plazos, puedeEditar, aviso, estado, guardar, pendiente, mensajeExito, prefijo }: FormProps) {
  const f = useInclusionForm({ plazos, guardar, pendiente, mensajeExito })
  const deshabilitado = !puedeEditar
  return (
    <>
      <EncabezadoConfiguracion
        tabs={tabs}
        titulo={titulo}
        action={<AccionesFormulario guardando={f.pendiente} cambios={f.cambios} deshabilitado={deshabilitado} onCancelar={f.cancelar} onGuardar={f.guardar} />}
      />
      <TableScreenBody>
        <div className="flex flex-col gap-4 pt-2 pb-6">
          <ErrorNoticeBanner error={f.error} />
          <Alert>
            <InfoIcon />
            <AlertDescription className="flex flex-wrap items-center gap-2">
              {aviso}
              {estado && (
                <Badge variant="soft" color={estado.ajustado ? "info" : "neutral"}>
                  {estado.ajustado ? "Ajustado por el establecimiento" : "Heredado de la entidad territorial"}
                </Badge>
              )}
            </AlertDescription>
          </Alert>
          <div className={REJILLA_CAMPOS}>
            {CAMPOS_INCLUSION.map(({ campo, label, min, max, ayuda }) => (
              <CampoNumerico
                key={campo}
                id={`${prefijo}-${campo}`}
                label={label}
                inputMode="numeric"
                disabled={deshabilitado}
                value={f.valores[campo]}
                error={f.errores[campo]}
                ayuda={`${ayuda} Entre ${min} y ${max}.${estado ? ` Entidad territorial: ${estado.predeterminados[campo]}.` : ""}`}
                onChange={(v) => f.cambiar(campo, v)}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
        </div>
      </TableScreenBody>
    </>
  )
}

function Cargando({ tabs, titulo, error }: { tabs?: ReactNode; titulo?: string; error: unknown }) {
  return (
    <>
      <EncabezadoConfiguracion tabs={tabs} titulo={titulo} />
      <TableScreenBody>{error ? <ErrorNoticeBanner error={error} /> : <Skeleton className="h-32 w-full" />}</TableScreenBody>
    </>
  )
}

function InclusionEstablecimiento({ tabs, establecimiento }: { tabs: ReactNode; establecimiento: number | null }) {
  const { data, error } = useInclusionQuery(establecimiento)
  const mutacion = useGuardarInclusion()
  if (!data || establecimiento == null) return <Cargando tabs={tabs} error={error} />
  return (
    <FormInclusion
      key={JSON.stringify(data)}
      tabs={tabs}
      plazos={data}
      puedeEditar={data.puedeEditar}
      aviso="Estos valores rigen las alertas de inclusión de todas las Sedes y Jornadas del establecimiento."
      estado={{ ajustado: data.ajustado, predeterminados: data.predeterminados }}
      guardar={(p, cb) => mutacion.mutate({ establecimiento, ...p }, cb)}
      pendiente={mutacion.isPending}
      mensajeExito="Parámetros de inclusión guardados."
      prefijo="inclusion"
    />
  )
}

function InclusionTerritorialForm() {
  const { data, error } = useInclusionTerritorialQuery()
  const mutacion = useGuardarInclusionTerritorial()
  if (!data) return <Cargando titulo={TITULO_TERRITORIAL} error={error} />
  return (
    <FormInclusion
      key={JSON.stringify(data)}
      titulo={TITULO_TERRITORIAL}
      plazos={data}
      puedeEditar={data.puedeEditar}
      aviso="Valores predeterminados de su entidad territorial: rigen para los establecimientos que no los han cambiado, desde el momento en que los guarda."
      guardar={(p, cb) => mutacion.mutate(p, cb)}
      pendiente={mutacion.isPending}
      mensajeExito="Valores predeterminados de inclusión guardados."
      prefijo="inclusion-terr"
    />
  )
}

/** G.10.INC.2: predeterminados de la entidad territorial (menú PARAM_INCLUSION_TERR, /administracion/parametros-inclusion). */
export function ParametrosInclusionTerritorialPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <InclusionTerritorialForm />
      </TableScreen>
    </NoticeProvider>
  )
}

/** Pestaña de Configuración GE (G.10.INC.1): menú PARAM_INCLUSION; editar lo dice el `puedeEditar` del back, no el rol. */
export function InclusionTab({ tabs, establecimiento }: { tabs: ReactNode; establecimiento: number | null }) {
  const estab = useMenuPermission("PARAM_INCLUSION")
  if (estab.puedeVer) return <InclusionEstablecimiento tabs={tabs} establecimiento={establecimiento} />
  return (
    <>
      <EncabezadoConfiguracion tabs={tabs} />
      <TableScreenBody>
        {estab.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <Alert className="m-4 w-auto">
            <AlertDescription>No tiene permiso para ver los parámetros de inclusión.</AlertDescription>
          </Alert>
        )}
      </TableScreenBody>
    </>
  )
}
