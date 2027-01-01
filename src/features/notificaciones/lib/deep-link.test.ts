import { describe, expect, it } from "vitest"

import { tituloNotificacion, DEEP_LINK_FALLBACK, safeDeepLink, traducirDeepLinkPortal, esAvisoNoDisponible } from "@/features/notificaciones/lib/deep-link"

describe("safeDeepLink › alias", () => {
  it("lleva /app/cuenta (AUTORIZACION_PENDIENTE) a Mi cuenta conservando la sección", () => {
    expect(safeDeepLink("/app/cuenta?seccion=autorizaciones")).toBe("/app/mi-cuenta?seccion=autorizaciones")
    expect(safeDeepLink("/app/cuenta/")).toBe("/app/mi-cuenta")
  })

  it("corrige los enlaces de Gestión estudiantil de los avisos ya entregados", () => {
    const ge = "/app/gestion-estudiantil"
    expect(safeDeepLink(`${ge}/convivencia/proceso/7`)).toBe(`${ge}/convivencia/procesos/7`)
    expect(safeDeepLink(`${ge}/orientacion/remisiones/9`)).toBe(`${ge}/inclusion-orientacion?tab=orientacion`)
    expect(safeDeepLink(`${ge}/orientacion`)).toBe(`${ge}/inclusion-orientacion?tab=orientacion`)
    expect(safeDeepLink(`${ge}/inclusion/piar`)).toBe(`${ge}/inclusion-orientacion`)
  })

  it("no toca las rutas de Gestión estudiantil que ya son buenas", () => {
    const ge = "/app/gestion-estudiantil"
    for (const ruta of [
      `${ge}/convivencia/procesos/7`,
      `${ge}/convivencia/procesos/nuevo`,
      `${ge}/inclusion/piar/5`,
      `${ge}/inclusion/orientacion/atencion/3`,
    ])
      expect(safeDeepLink(ruta)).toBe(ruta)
  })

  it("no toca otras rutas que empiezan igual", () => {
    expect(safeDeepLink("/app/cuentas-x?a=1")).toBe("/app/cuentas-x?a=1")
    expect(safeDeepLink("https://x.com/app/cuenta")).toBe(DEEP_LINK_FALLBACK)
  })
})

describe("esAvisoNoDisponible", () => {
  it("reconoce el aviso de un comunicado anulado", () => {
    expect(esAvisoNoDisponible({ titulo: "Comunicado no disponible" })).toBe(true)
    expect(esAvisoNoDisponible({ titulo: "Reunión de padres" })).toBe(false)
  })
})

describe("traducirDeepLinkPortal", () => {
  it("decide comunicado o mensaje por el tipo, no por la URL", () => {
    const link = "/app/comunicaciones/chat?canal=7&mensaje=3"
    expect(traducirDeepLinkPortal(link, true, "CHAT_COMUNICADO")).toBe("/app/portal/comunicados?comunicado=7")
    expect(traducirDeepLinkPortal(link, true, "CHAT_MENSAJE")).toBe("/app/portal/mensajes?conversacion=7&mensaje=3")
    expect(traducirDeepLinkPortal("/app/comunicaciones/chat", true, "CHAT_SUSPENSION")).toBe("/app/portal/mensajes")
  })

  it("lleva procesos, complementaria e inscripción admitida al portal", () => {
    expect(traducirDeepLinkPortal("/app/comunicaciones/procesos/detalle/5", true, "PROCESO_ELECCION")).toBe("/app/portal/mis-procesos?proceso=5")
    expect(traducirDeepLinkPortal("/app/cuenta", true, "COMPLEMENTARIA_ABIERTA")).toBe("/app/portal/postulacion")
    expect(traducirDeepLinkPortal("/app/cuenta?matricula=7", true, "COMPLEMENTARIA_RESULTADO")).toBe("/app/portal/postulacion?matricula=7")
    expect(traducirDeepLinkPortal(DEEP_LINK_FALLBACK, true, "INSCRIPCION_ADMITIDA_LISTA_ESPERA")).toBe("/consultar-inscripcion")
    expect(traducirDeepLinkPortal("/app/mi-cuenta?seccion=autorizaciones", true, "AUTORIZACION_PENDIENTE")).toBe("/consultar-inscripcion")
    expect(traducirDeepLinkPortal("/app/mi-cuenta?seccion=autorizaciones&proceso=traslado", true, "AUTORIZACION_PENDIENTE")).toBe(
      "/app/mi-cuenta?seccion=autorizaciones&proceso=traslado",
    )
  })

  it("lleva los avisos de Gestión estudiantil del acudiente a su portal", () => {
    const citaciones = "/app/gestion-estudiantil/citaciones-compromisos"
    const proceso = "/app/gestion-estudiantil/convivencia/procesos/7"
    expect(traducirDeepLinkPortal(citaciones, true, "CITACION_PROGRAMADA")).toBe("/app/portal/citaciones")
    expect(traducirDeepLinkPortal(citaciones, true, "COMPROMISO_NUEVO")).toBe("/app/portal/compromisos")
    expect(traducirDeepLinkPortal(proceso, true, "PROCESO_DISCIPLINARIO_CARGOS")).toBe("/app/portal/procesos-disciplinarios")
    expect(traducirDeepLinkPortal(proceso, false, "PROCESO_DISCIPLINARIO_CARGOS")).toBe(proceso)
  })

  it("no mueve los avisos del funcionario que también es acudiente", () => {
    const citaciones = "/app/gestion-estudiantil/citaciones-compromisos"
    expect(traducirDeepLinkPortal(citaciones, true, "CITACION_POR_PROGRAMAR")).toBe(citaciones)
    expect(traducirDeepLinkPortal(citaciones, true, "COMPROMISO_REVISION")).toBe(citaciones)
  })

  it("no cambia nada sin el menú del portal ni en rutas ajenas", () => {
    expect(traducirDeepLinkPortal("/app/comunicaciones/chat?canal=1", false, "CHAT_COMUNICADO")).toBe("/app/comunicaciones/chat?canal=1")
    expect(traducirDeepLinkPortal("/app/mi-cuenta?seccion=autorizaciones", false, "AUTORIZACION_PENDIENTE")).toBe("/app/mi-cuenta?seccion=autorizaciones")
    expect(traducirDeepLinkPortal("/app/mi-cuenta", true, "AUTORIZACION_PENDIENTE")).toBe("/consultar-inscripcion")
  })
})

describe("tituloNotificacion", () => {
  const aviso = { tipo: "SOLICITUD_RETIRO_AVISO", titulo: "Solicitud de retiro", conteo: 1 }
  it("antepone el nombre, pero no el id de la cuenta ni el nombre de un proceso", () => {
    expect(tituloNotificacion({ ...aviso, actores: ["Ana Pérez"] })).toBe("Ana Pérez: Solicitud de retiro")
    expect(tituloNotificacion({ ...aviso, actores: ["197867"] })).toBe("Solicitud de retiro")
    expect(tituloNotificacion({ ...aviso, actores: ["reintegracion"] })).toBe("Solicitud de retiro")
  })
})
