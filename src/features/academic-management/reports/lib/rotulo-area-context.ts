import { createContext, useContext } from "react"

/** Rótulo del área según el referente del grupo que se está viendo (Reglas 14 y 95). */
export const RotuloAreaContext = createContext("Asignatura")

export const useRotuloArea = () => useContext(RotuloAreaContext)
