import { useState } from "react"

import { useFuncionariosOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-funcionarios-opciones-query"
import type { CargoFirmante, DocumentoRef, FuncionarioOpcion } from "@/features/configuracion-reportes/api/types"
import { useValorDemorado } from "@/features/configuracion-reportes/hooks/use-valor-demorado"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"

export interface FuncionarioElegido {
  id: number
  nombre: string
}

/**
 * Funcionarios activos del establecimiento (R.1.FIR.2 y 3), con búsqueda en el servidor. Con `cargo` el back acota
 * la lista: Rector(a) y Secretario(a) devuelven el de Establecimiento (protegido) y Responsable de grupo ninguno.
 */
export function CampoFuncionario({
  id,
  label,
  documento,
  cargo,
  value,
  actual,
  onChange,
  required,
  error,
  disabled,
  placeholder,
}: {
  id: string
  label: string
  documento: DocumentoRef
  cargo: CargoFirmante | ""
  value: string
  /** El funcionario ya elegido: su nombre se sigue viendo aunque la búsqueda lo saque de la lista. */
  actual: FuncionarioElegido | null
  onChange: (valor: string, opcion: FuncionarioOpcion | null) => void
  required?: boolean
  error?: string
  disabled?: boolean
  placeholder?: string
}) {
  const [buscar, setBuscar] = useState("")
  const buscarDemorado = useValorDemorado(buscar)
  const consulta = useFuncionariosOpcionesQuery({ ...documento, cargo, buscar: buscarDemorado }, !disabled)
  const funcionarios = consulta.data ?? []
  const opciones = funcionarios.map((f) => ({ value: String(f.id), label: f.nombre }))
  if (actual && !opciones.some((o) => o.value === String(actual.id))) opciones.unshift({ value: String(actual.id), label: actual.nombre })

  return (
    <ComboOpciones
      id={id}
      label={label}
      required={required}
      size="default"
      todos={false}
      value={value}
      options={opciones}
      disabled={disabled}
      placeholder={placeholder ?? (consulta.isPending && !disabled ? "Cargando funcionarios" : "Seleccione")}
      error={error}
      onChange={(v) => onChange(v, funcionarios.find((f) => String(f.id) === v) ?? null)}
      onInputChange={setBuscar}
    />
  )
}
