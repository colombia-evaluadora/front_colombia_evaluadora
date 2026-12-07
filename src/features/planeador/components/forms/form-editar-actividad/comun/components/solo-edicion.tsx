import type { ReactNode } from "react"
import { useSoloLecturaActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/solo-lectura-context"

export function SoloEdicion({ children }: { children: ReactNode }) {
  return useSoloLecturaActividad() ? null : <>{children}</>
}
