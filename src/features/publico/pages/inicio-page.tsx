import { ParaQuien } from "@/features/publico/inicio/components/para-quien"
import { Pasos } from "@/features/publico/inicio/components/pasos"
import { Portada } from "@/features/publico/inicio/components/portada"
import {
  Confianza,
  Contacto,
  Nosotros,
  Plataforma,
  Preguntas,
} from "@/features/publico/inicio/components/secciones"

/**
 * U.1.INI.1 Página de inicio pública: trámites a la mano en la portada, luego quiénes somos, para quién,
 * qué hace la plataforma, por qué confiar, cómo inscribirse, dudas y contacto. Sin datos de personas (Regla 31).
 */
export function InicioPage() {
  return (
    <>
      <Portada />
      <Nosotros />
      <Pasos />
      <ParaQuien />
      <Plataforma />
      <Confianza />
      <Preguntas />
      <Contacto />
    </>
  )
}
