import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon, PaperPlaneTiltIcon } from "@/components/ui/icons"

import { codigoDe, useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { enfocarPrimerError, errorLargo } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useReportarConsumo } from "@/features/gestion-estudiantil/prevencion/api/mutations/acompanamientos"
import { useOpcionesEstudiantesReporteConsumoQuery } from "@/features/gestion-estudiantil/prevencion/api/query/use-acompanamientos-query"
import { CampoFecha } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-fecha"
import { CampoTexto } from "@/features/gestion-estudiantil/prevencion/components/estrategias/form/campo-texto"
import { useEstablecimientoElegible } from "@/features/gestion-estudiantil/prevencion/hooks/use-establecimiento-elegible"
import { fechaParaBackend } from "@/features/gestion-estudiantil/prevencion/utils/formularios"
import {
  FUENTE_MAX,
  LUGAR_OTRO,
  OTRA_SUSTANCIA_MAX,
  OTRO_LUGAR_MAX,
  SUSTANCIA_OTRA,
  TEXTO_ACOMP_MAX,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-acompanamiento"

const soloDigitos = (t: string) => t.replace(/\D/g, "").slice(0, 3)

interface Props {
  /** Desde la fila del Observador el estudiante ya se sabe (el gate del backend lo vuelve a validar); sin él se elige. */
  matricula?: number
  estudiante?: string
  /** El que ya se eligió en la pantalla que abre el diálogo. */
  establecimiento?: number | null
  onClose: () => void
}

/**
 * Reportar posible consumo de sustancias (G.1.REP.4, 4a, 4b; G.8.CON.7a): estudiante (elegido dentro del alcance de
 * quien reporta, o el de la fila), fecha de conocimiento, fuente de texto libre y lo observado, sin diagnósticos, más
 * el bloque plegable «Si lo conoce (opcional)» con sustancia, lugar y semanas. Queda Pendiente de revisión y avisa a
 * orientación.
 */
export function DialogReportarConsumo({ matricula, estudiante, establecimiento: inicial, onClose }: Props) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const prefijado = matricula != null
  const [elegida, setElegida] = useState("")
  const [busqueda, setBusqueda] = useState("")
  const [fecha, setFecha] = useState<Date | undefined>(() => new Date())
  const [fuente, setFuente] = useState("")
  const [descripcion, setDescripcion] = useState("")
  // Bloque «Si lo conoce (opcional)»: quien reporta no está obligado a identificar sustancia, lugar ni tiempo.
  const [conoceAbierto, setConoceAbierto] = useState(false)
  const [sustancia, setSustancia] = useState("")
  const [otraSustancia, setOtraSustancia] = useState("")
  const [lugar, setLugar] = useState("")
  const [otroLugar, setOtroLugar] = useState("")
  const [semanas, setSemanas] = useState("")
  const sustancias = useCatalogo("SUSTANCIA_CONSUMO")
  const lugares = useCatalogo("LUGAR_CONSUMO")
  const esOtraSustancia = codigoDe(sustancias, sustancia) === SUSTANCIA_OTRA
  const esOtroLugar = codigoDe(lugares, lugar) === LUGAR_OTRO

  const { establecimiento, establecimientos, elegirEstablecimiento } = useEstablecimientoElegible(inicial)
  // Selector con el mismo gate del POST: carga o grupo, sede y jornada del Supervisor, establecimiento del
  // Administrador y del Gestor administrativo.
  const estudiantes = useOpcionesEstudiantesReporteConsumoQuery(
    { search: busqueda, establecimiento: establecimiento ?? undefined },
    !prefijado && establecimiento != null,
  )
  const opcionesEstudiante = (estudiantes.data ?? []).map((e) => ({
    value: String(e.fk_tmatricula),
    label: [e.estudiante_nombre, e.grado_grupo, e.sede_nombre, e.jornada_nombre].filter(Boolean).join(" · "),
  }))
  const matriculaElegida = prefijado ? matricula : elegida ? Number(elegida) : undefined

  const hoy = fechaParaBackend(new Date())
  const errores = {
    estudiante: matriculaElegida == null ? "Elija el estudiante." : undefined,
    fecha: !fecha
      ? "La fecha de conocimiento es obligatoria."
      : fechaParaBackend(fecha) > hoy
        ? "La fecha de conocimiento no puede ser posterior a hoy."
        : undefined,
    fuente: errorLargo(fuente, 1, FUENTE_MAX, "La fuente"),
    descripcion: errorLargo(descripcion, 10, TEXTO_ACOMP_MAX, "La descripción de lo observado"),
    otraSustancia: esOtraSustancia ? errorLargo(otraSustancia, 1, OTRA_SUSTANCIA_MAX, "La otra sustancia informada") : undefined,
    otroLugar: esOtroLugar ? errorLargo(otroLugar, 1, OTRO_LUGAR_MAX, "El otro lugar") : undefined,
  }
  const error = (k: keyof typeof errores) => (s.intento ? errores[k] : undefined)

  const mut = useReportarConsumo({
    mutationConfig: {
      onSuccess: () => {
        notify("Reporte enviado: queda Pendiente de revisión por orientación.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })

  return (
    <DialogoOperacionShell
      titulo="Reportar posible consumo de sustancias"
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      confirmar={{
        label: "Enviar reporte",
        icon: <PaperPlaneTiltIcon data-icon="inline-start" />,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          // Un error dentro del bloque plegado lo abre (forzarAbierta) antes de enfocarlo.
          if (Object.values(errores).some(Boolean) || !fecha) return enfocarPrimerError()
          mut.mutate({
            MATRICULA: matriculaElegida as number,
            FECHA_CONOCIMIENTO: fechaParaBackend(fecha),
            FUENTE: fuente,
            DESCRIPCION: descripcion,
            ...(sustancia ? { FK_SUSTANCIA: Number(sustancia) } : {}),
            ...(esOtraSustancia && otraSustancia.trim() ? { OTRA_SUSTANCIA: otraSustancia.trim() } : {}),
            ...(lugar ? { FK_LUGAR: Number(lugar) } : {}),
            ...(esOtroLugar && otroLugar.trim() ? { OTRO_LUGAR: otroLugar.trim() } : {}),
            ...(semanas ? { SEMANAS_CONSUMO: Number(semanas) } : {}),
          })
        },
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {!prefijado && establecimientos.length > 1 && (
          <ComboOpciones
            id="reporte-consumo-establecimiento"
            label="Establecimiento"
            required
            size="default"
            todos={false}
            value={String(establecimiento ?? "")}
            options={establecimientos}
            onChange={(v) => {
              elegirEstablecimiento(v)
              setElegida("")
            }}
          />
        )}
        {prefijado ? (
          <ComboOpciones
            id="reporte-consumo-estudiante"
            label="Estudiante"
            required
            size="default"
            todos={false}
            disabled
            value={String(matricula)}
            options={[{ value: String(matricula), label: estudiante ?? "" }]}
            onChange={() => {}}
          />
        ) : (
          <ComboOpciones
            id="reporte-consumo-estudiante"
            label="Estudiante"
            required
            size="default"
            todos={false}
            placeholder="Busque por nombre o documento"
            value={elegida}
            options={opcionesEstudiante}
            error={error("estudiante")}
            description="Solo estudiantes de su alcance."
            onChange={setElegida}
            onInputChange={setBusqueda}
          />
        )}
        <CampoFecha
          id="reporte-consumo-fecha"
          label="Fecha de conocimiento"
          required
          value={fecha}
          error={error("fecha")}
          onChange={setFecha}
        />
      </div>
      <CampoTexto
        id="reporte-consumo-fuente"
        label="Fuente"
        required
        max={FUENTE_MAX}
        value={fuente}
        ayuda="Cómo lo supo. Si el aviso viene de un docente que no tiene al estudiante, escriba «Informado por el docente» y su nombre."
        error={error("fuente")}
        onChange={setFuente}
      />
      <TextoLargo
        id="reporte-consumo-descripcion"
        label="Descripción de lo observado"
        required
        max={TEXTO_ACOMP_MAX}
        rows={5}
        placeholder="Describa solo lo que vio u oyó, sin diagnósticos."
        value={descripcion}
        error={error("descripcion")}
        onChange={setDescripcion}
      />
      <SeccionPlegable
        titulo="Si lo conoce (opcional)"
        encuadrada
        abierta={conoceAbierto}
        onAbiertaChange={setConoceAbierto}
        forzarAbierta={s.intento && Boolean(errores.otraSustancia || errores.otroLugar)}
        contentClassName="flex flex-col gap-4 p-4"
      >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ComboOpciones
              id="reporte-consumo-sustancia"
              label="Sustancia presunta"
              size="default"
              todos={false}
              placeholder="Sin información"
              value={sustancia}
              options={sustancias.map((o) => ({ value: o.value, label: o.label }))}
              onChange={(v) => {
                setSustancia(v)
                if (codigoDe(sustancias, v) !== SUSTANCIA_OTRA) setOtraSustancia("")
              }}
            />
            <ComboOpciones
              id="reporte-consumo-lugar"
              label="Lugar informado"
              size="default"
              todos={false}
              placeholder="Sin información"
              value={lugar}
              options={lugares.map((o) => ({ value: o.value, label: o.label }))}
              onChange={(v) => {
                setLugar(v)
                if (codigoDe(lugares, v) !== LUGAR_OTRO) setOtroLugar("")
              }}
            />
          </div>
          {(esOtraSustancia || esOtroLugar) && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {esOtraSustancia && (
                <CampoTexto
                  id="reporte-consumo-otra-sustancia"
                  label="Otra sustancia informada"
                  required
                  max={OTRA_SUSTANCIA_MAX}
                  value={otraSustancia}
                  error={error("otraSustancia")}
                  onChange={setOtraSustancia}
                />
              )}
              {esOtroLugar && (
                <CampoTexto
                  // Bajo Lugar aunque no haya «Otra sustancia» a su izquierda.
                  className={esOtraSustancia ? undefined : "sm:col-start-2"}
                  id="reporte-consumo-otro-lugar"
                  label="Otro lugar"
                  required
                  max={OTRO_LUGAR_MAX}
                  value={otroLugar}
                  error={error("otroLugar")}
                  onChange={setOtroLugar}
                />
              )}
            </div>
          )}
          {/* Fila completa: en media columna la etiqueta larga partía en dos líneas sobre el borde. */}
          <div>
            <CampoTexto
              id="reporte-consumo-semanas"
              label="Tiempo de consumo informado (semanas)"
              inputMode="numeric"
              value={semanas}
              ayuda="Déjelo vacío si no lo sabe."
              onChange={(t) => setSemanas(soloDigitos(t))}
            />
          </div>
      </SeccionPlegable>
      <Alert variant="info">
        <InfoIcon />
        <AlertDescription>
          Este reporte no sale en el Observador, en el boletín ni en el portal del acudiente. Lo verá el Profesional de
          orientación y usted solo verá su estado.
        </AlertDescription>
      </Alert>
    </DialogoOperacionShell>
  )
}
