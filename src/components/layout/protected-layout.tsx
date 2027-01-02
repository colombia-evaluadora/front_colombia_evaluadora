import { VaultGate } from "@/components/offline/vault-gate"
import { UpdateRequiredBanner } from "@/components/offline/update-required-banner"
import { NewVersionBanner } from "@/components/offline/new-version-banner"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { StorageWarningBanner } from "@/components/offline/storage-warning-banner"
import { Outlet } from "@tanstack/react-router"

import { AppSidebar } from "@/features/navigation/components/app-sidebar"
import { NavUser } from "@/features/navigation/components/nav-user"
import { AssistantSheet } from "@/features/assistant/components/assistant-sheet"
import { AyudaPantallaSheet } from "@/features/ayuda/components/ayuda-pantalla-sheet"
import { getInitialSidebarOpen } from "@/features/navigation/lib/sidebar-cookie"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { CampanaNotificaciones } from "@/features/notificaciones/components/campana-notificaciones"
import { DetectorInactividad } from "@/features/comunicaciones/chat/components/detector-inactividad"
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb"
import { OfflineBanner } from "@/components/layout/offline-banner"
import { FranjaEntornoPrueba } from "@/components/layout/franja-entorno-prueba"
import { HeaderSyncIndicator } from "@/features/offline/components/header-sync-indicator"
import { AutoPrepareRunner } from "@/features/offline/components/auto-prepare-runner"
import { FirstPrepareBanner } from "@/features/offline/components/first-prepare-banner"
import { OfflineDataStatus } from "@/features/offline/components/offline-data-status"
import { OnlineOnlyRouteGate } from "@/components/offline/online-only-route-gate"
import { AvisoInactividad } from "@/components/layout/aviso-inactividad"
import { AvisoReporteNoConfigurado } from "@/components/aviso-reporte-no-configurado"
import { SelectorEstudiantePortal } from "@/features/portal/components/selector-estudiante-portal"

export function ProtectedLayout() {
  return (
    <SidebarProvider defaultOpen={getInitialSidebarOpen()}>
      <AppSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 bg-sidebar px-4">
          {/*
            En escritorio el trigger vive junto al logo, dentro del sidebar. En
            móvil no puede: ahí el sidebar es un `Sheet` cerrado, así que el
            botón que lo abre tiene que quedar fuera de él.
          */}
          <div className="flex items-center gap-2 md:hidden">
            <SidebarTrigger />
            <Separator orientation="vertical" className="my-auto h-4" />
          </div>

          {/* Portal del acudiente: el estudiante de sus pantallas (W.5). No se muestra en los demás perfiles. */}
          <SelectorEstudiantePortal />

          <div className="flex min-w-0 flex-1 justify-[safe_center]">
            <AppBreadcrumb />
          </div>

          {/*
            A 360 px los íconos no entraban (la página quedaba 100 px más ancha
            y se desplazaba a la derecha al abrir un menú o un diálogo). En
            móvil se ocultan los selectores de tema y se aprietan los espacios.
          */}
          {/* Tema y paleta viven en el menú de la cuenta; aquí solo íconos sin borde, juntos. */}
          <div className="flex shrink-0 items-center gap-0.5">
            <AyudaPantallaSheet />
            <AssistantSheet />
            <Separator orientation="vertical" className="mx-1.5 my-auto h-4" />
            <OfflineDataStatus />
            <HeaderSyncIndicator />
            <CampanaNotificaciones />
            <NavUser />
          </div>
        </header>
        <FranjaEntornoPrueba />
        {/*
          Avisos de toda la app sobre el mismo gris del contenido (`bg-sidebar`), no sobre el blanco
          del encabezado. `flex-col` evita que el margen de cada aviso se salga del contenedor, y
          el `pt-3` solo aparece cuando hay alguno a la vista (el de conexión queda montado vacío).
        */}
        <div data-slot="app-banners" className="flex flex-col bg-sidebar has-[>*:not(:empty)]:pt-3">
          <AvisoInactividad />
          <AvisoReporteNoConfigurado />
          <OfflineBanner />
          <FirstPrepareBanner />
          <UpdateRequiredBanner />
          <NewVersionBanner />
          <StorageWarningBanner />
        </div>
        {/* Aviso de las pantallas sin barra propia: pegajoso, para verlo también con la página desplazada. */}
        <div
          data-slot="app-aviso"
          className="sticky top-14 z-30 flex flex-col bg-sidebar has-[>*:not(:empty)]:pt-3"
        >
          <NoticeOutlet className="mr-4 mb-3 max-md:ml-4" />
        </div>
        <AutoPrepareRunner />
        <DetectorInactividad />
        {/*
          `flex flex-col` para que la card de contenido de cada página pueda
          estirarse (`grow`) hasta el borde inferior cuando la tabla es corta.
          Sin esto quedaba una franja de `bg-sidebar` bajo la card.
        */}
        {/*
          El aire de la izquierda lo pone el sidebar mientras ocupa lugar. Bajo
          `md` se convierte en overlay y desaparece del flujo, así que ahí el
          contenedor tiene que poner su propio `pl-4` —si no, las cards quedan
          pegadas al borde de la pantalla—. El breakpoint es el mismo que usa
          `useIsMobile` (768px) para decidir el modo drawer.
        */}
        <div data-slot="app-content" className="flex min-w-0 flex-1 flex-col pr-4 pb-4 max-md:pl-4 bg-sidebar">
          <VaultGate>
            <OnlineOnlyRouteGate>
              <Outlet />
            </OnlineOnlyRouteGate>
          </VaultGate>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
