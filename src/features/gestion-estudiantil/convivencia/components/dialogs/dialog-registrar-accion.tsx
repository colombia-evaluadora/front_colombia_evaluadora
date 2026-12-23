import { Field, FieldError, FieldLabel, FieldDescription } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { DatePicker } from "@/components/date-picker"
import { ClipboardAddIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { formatDateValue, parseDateValue } from "@/lib/date-value"
import { useAuth } from "@/features/auth/hooks/use-auth"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import type { CasoResumen } from "@/features/gestion-estudiantil/convivencia/api/types"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { AvisoDatosPendientes } from "@/features/gestion-estudiantil/convivencia/components/detalle/aviso-datos-pendientes"
import { CampoCodigosSiuce } from "@/features/gestion-estudiantil/convivencia/components/dialogs/campo-codigos-siuce"
import { DialogCasoShell } from "@/features/gestion-estudiantil/convivencia/components/dialogs/dialog-caso-shell"
import { SoportesUpload } from "@/features/gestion-estudiantil/commons/components/soportes-upload"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useRegistrarAccion } from "@/features/gestion-estudiantil/convivencia/hooks/use-registrar-accion"
import { MarcoOpciones } from "@/components/marco-opciones"

/** «A», «A y B», «A, B y C». */
const listaY = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}` : n.join(""))

interface Props {
  caso: CasoResumen | null
  onClose: () => void
}

/** Registrar acción del protocolo (3.2): campos condicionales por código de la acción. */
export function DialogRegistrarAccion({ caso, onClose }: Props) {
  const { user } = useAuth()
  const entidades = useCatalogo("ENTIDAD_CONCERNIDA_CONVIVENCIA")
  const resultados = useCatalogo("RESULTADO_SEGUIMIENTO")
  const f = useRegistrarAccion(caso, onClose)
  const { ver, fechaHora, setFechaHora } = f

  return (
    <DialogCasoShell
      caso={caso}
      resumenExtra={f.esSiuce && f.afectadosCaso.length > 0 ? `Afectados: ${listaY(f.afectadosCaso.map((a) => a.nombre))}` : undefined}
      titulo={f.unica === "REPORTE_SIUCE" ? "Registrar código del SIUCE" : "Registrar acción"}
      className="sm:max-w-2xl"
      onClose={f.cerrar}
      error={f.error}
      pending={f.pending}
      confirmar={{ label: "Registrar", icon: <ClipboardAddIcon data-icon="inline-start" />, disabled: f.pendientes.length > 0, onClick: f.registrar }}
    >
      <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto pr-1">
        <AvisoDatosPendientes pendientes={f.pendientes} />
        <ComboOpciones
          id="accion-accion"
          label="Acción"
          required
          disabled={f.unica != null}
          size="default"
          todos={false}
          value={f.accion}
          options={f.acciones}
          error={ver.accion}
          onChange={f.elegirAccion}
        />
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
            <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(ver.fecha) || undefined}>
              <FieldLabel htmlFor="accion-fecha">Fecha*</FieldLabel>
              <DatePicker
                id="accion-fecha"
                maxDate={new Date()}
                value={parseDateValue(fechaHora.fecha)}
                onChange={(date) => setFechaHora({ ...fechaHora, fecha: date ? formatDateValue(date) : "" })}
              />
              {ver.fecha && <FieldError>{ver.fecha}</FieldError>}
            </Field>
            <Field orientation="vertical" variant="outlined" className="gap-2">
              <FieldLabel htmlFor="accion-hora">Hora*</FieldLabel>
              <DatePicker
                id="accion-hora"
                mode="time"
                value={fechaHora.hora}
                onChange={(hora) => setFechaHora({ ...fechaHora, hora })}
              />
            </Field>
            <Field orientation="vertical" variant="outlined" className="gap-2">
              <FieldLabel htmlFor="accion-responsable">Responsable*</FieldLabel>
              <Input placeholder="Agregar" id="accion-responsable" value={user?.name ?? ""} readOnly disabled />
            </Field>
          </div>
          <FieldDescription>
            El responsable es quien registra la acción.
            {f.fechaHechosDesconocida && " La fecha de los hechos es desconocida: no se puede contrastar con la ocurrencia."}
          </FieldDescription>
        </div>

        {f.conEntidad && (
          <ComboOpciones
            id="accion-entidad"
            label="Entidad"
            required
            size="default"
            todos={false}
            value={f.entidad}
            options={entidades}
            error={ver.entidad}
            onChange={f.setEntidad}
          />
        )}
        {f.esSeguimiento && (
          <ComboOpciones
            id="accion-resultado"
            label="Resultado del seguimiento"
            required
            size="default"
            todos={false}
            value={f.resultado}
            options={resultados}
            error={ver.resultado}
            onChange={f.setResultado}
          />
        )}
        {f.condicional && (
          <MarcoOpciones id="accion-no-aplica">
            <label className="flex items-center gap-3">
              <Switch round checked={f.noAplica} onCheckedChange={f.setNoAplica} aria-label="No aplica" />
              No aplica
              <span className="text-xs text-muted-foreground">· justifíquelo en la descripción</span>
            </label>
          </MarcoOpciones>
        )}

        <TextoLargo
          id="accion-descripcion"
          label="Descripción"
          required
          max={2000}
          value={f.descripcion}
          onChange={f.setDescripcion}
          error={ver.descripcion}
        />

        {f.esSiuce && (
          <CampoCodigosSiuce
            codigos={f.codigos}
            onChange={f.setCodigos}
            afectados={f.afectados}
            reportados={f.reportados}
            todosReportados={f.todosReportados}
            error={ver.codigos}
          />
        )}

        <SoportesUpload label="Soportes de la acción" archivos={f.soportes} onChange={f.setSoportes} max={5} />
      </div>
    </DialogCasoShell>
  )
}
