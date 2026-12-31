import { useEffect, useRef } from "react"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useUser } from "@/lib/auth"
import { miCuentaRoute } from "@/router"

import { usePortalActualizacionQuery } from "@/features/cuenta/api/actualizar-datos"
import type { SeccionCuenta } from "@/features/cuenta/api/schema"
import { ActualizarDatos } from "@/features/cuenta/components/actualizar-datos"
import { AutorizacionesDatos } from "@/features/cuenta/components/autorizaciones-datos"
import { AvisoAutorizacionFuncionario } from "@/features/cuenta/components/aviso-autorizacion-funcionario"
import { MisDatos } from "@/features/cuenta/components/mis-datos"
import { SeguridadContrasena } from "@/features/cuenta/components/cambiar-contrasena"
import { SeguridadSegundoFactor } from "@/features/cuenta/components/seguridad-segundo-factor"
import { SesionesActivas } from "@/features/cuenta/components/sesiones-activas"
import { perfilesDeRoles } from "@/features/navigation/lib/perfil"

/**
 * Mi cuenta (Administración del Sistema §13.5): pestañas Mis datos,
 * Seguridad (contraseña y, para el funcionario, la verificación en dos pasos),
 * Sesiones activas y Autorizaciones de tratamiento de datos (`?seccion=`). La tiene todo usuario, sin depender de los permisos.
 */
export function MiCuentaPage() {
  const { data: user } = useUser()
  const { seccion = "datos" } = miCuentaRoute.useSearch()
  const navigate = miCuentaRoute.useNavigate()
  const autorizacionesRef = useRef<HTMLDivElement>(null)

  // Deep link de la notificación AUTORIZACION_PENDIENTE: abre la pestaña y la lleva a la vista.
  useEffect(() => {
    if (seccion !== "autorizaciones") return
    const t = window.requestAnimationFrame(() =>
      autorizacionesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    )
    return () => window.cancelAnimationFrame(t)
  }, [seccion])
  const perfiles = perfilesDeRoles(user?.roles)
  // Autorizaciones (W.18.AUT.1) es del acudiente; la del funcionario va como aviso sobre las pestañas (S.8.CTA.1c).
  const conAutorizaciones = perfiles.includes("ACUDIENTE") || seccion === "autorizaciones"
  // Datos que puedo actualizar (W.18.DAT.2): solo para el acudiente y el estudiante (el back responde su perfil; a los
  // demás, error o nada, y la pestaña no aparece).
  const portal = usePortalActualizacionQuery()
  const conActualizar = Boolean(portal.data?.perfil)
  // Autorizaciones es solo del acudiente: al estudiante el back se la niega (Regla 81).
  const verAutorizaciones = conAutorizaciones || portal.data?.perfil === "ACUDIENTE"
  return (
    // Diseño de la plataforma (CLAUDE.md §13): encabezado con título y pestañas, cuerpo a todo el ancho.
    <NoticeProvider>
      <AvisoAutorizacionFuncionario />
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle>Mi cuenta</TableScreenTitle>
          <TableScreenTabs>
            <Tabs
              value={seccion}
              onValueChange={(v) => void navigate({ search: { seccion: v as SeccionCuenta }, replace: true })}
            >
              <TabsList className="border-b-0">
                {/* Orden del prototipo (W.18.DAT.2): Mis datos · Datos que puedo actualizar · Autorizaciones ·
                    Seguridad · Sesiones activas. */}
                <TabsTrigger value="datos">Mis datos</TabsTrigger>
                {conActualizar ? <TabsTrigger value="actualizar">Datos que puedo actualizar</TabsTrigger> : null}
                {verAutorizaciones ? <TabsTrigger value="autorizaciones">Autorizaciones</TabsTrigger> : null}
                <TabsTrigger value="seguridad">Seguridad</TabsTrigger>
                <TabsTrigger value="sesiones">Sesiones activas</TabsTrigger>
              </TabsList>
            </Tabs>
          </TableScreenTabs>
        </TableScreenHeader>
        <TableScreenBody>
          {/* Dentro del cuerpo: fuera de las cajas el aviso quedaba sobre el fondo gris. */}
          <NoticeOutlet className="mb-4" />
          {seccion === "datos" ? <MisDatos /> : null}
          {seccion === "actualizar" && conActualizar && portal.data ? <ActualizarDatos portal={portal.data} /> : null}
          {seccion === "seguridad" ? (
            <div className="flex flex-col gap-6">
              <SeguridadContrasena />
              <SeguridadSegundoFactor />
            </div>
          ) : null}
          {seccion === "sesiones" ? <SesionesActivas /> : null}
          {seccion === "autorizaciones" && verAutorizaciones ? (
            <div className="scroll-mt-20" ref={autorizacionesRef}>
              <AutorizacionesDatos />
            </div>
          ) : null}
        </TableScreenBody>
      </TableScreen>
    </NoticeProvider>
  )
}
