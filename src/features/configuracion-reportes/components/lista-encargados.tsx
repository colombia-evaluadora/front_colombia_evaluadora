import { AccionesFila } from "@/components/acciones-fila"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Badge } from "@/components/ui/badge"
import { PencilIcon, RemoveCircleOutlineIcon } from "@/components/ui/icons"

import type { Encargado } from "@/features/configuracion-reportes/api/types"
import { encargadoVigente, fechaCorta } from "@/features/configuracion-reportes/lib/firmas"

/** Los firmantes encargados registrados (R.1.FIR.3), para modificarlos o quitarlos antes de quitar el cargo que reemplazan. */
export function ListaEncargados({
  encargados,
  hoy,
  editable,
  onModificar,
  onQuitar,
}: {
  encargados: readonly Encargado[]
  hoy: string
  editable: boolean
  onModificar: (e: Encargado) => void
  onQuitar: (e: Encargado) => void
}) {
  const vigente = encargadoVigente(encargados, hoy)
  return (
    <section aria-label="Firmantes encargados" className="flex flex-col gap-2">
      <h3 className="text-sm font-bold">Firmantes encargados</h3>
      <ul className="flex flex-col divide-y divide-border rounded-sm border border-border">
        {encargados.map((e) => (
          <li key={`${e.cargo}-${e.desde}-${e.fkFuncionario}`} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="flex flex-wrap items-center gap-2">
              <span>
                <strong>{e.cargoNombre}</strong> · {e.funcionario}, «{e.cargoMostrado}», del {fechaCorta(e.desde)} al {fechaCorta(e.hasta)}
              </span>
              {e === vigente && (
                <Badge variant="soft" color="success">
                  Vigente
                </Badge>
              )}
            </span>
            {editable && (
              <span className={ACTIONS_BUTTON_HOVER_CLASS}>
                <AccionesFila
                  etiqueta={`Acciones del firmante encargado de ${e.cargoNombre}`}
                  acciones={[
                    {
                      id: "modificar",
                      label: "Modificar",
                      icon: <PencilIcon />,
                      onSelect: () => onModificar(e),
                    },
                    {
                      id: "quitar",
                      label: "Quitar",
                      icon: <RemoveCircleOutlineIcon />,
                      onSelect: () => onQuitar(e),
                    },
                  ]}
                />
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
