import { FichaDatos } from "@/components/ficha-datos"
import { LockIcon } from "@/components/ui/icons"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { CampoFecha } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-fecha"
import { CampoLista } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-lista"
import { CampoTexto } from "@/features/gestion-estudiantil/prevencion/components/estrategias/form/campo-texto"
import {
  codigoDeOpcion,
  CODIGO,
  MAX,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import type { DatosFamilia } from "@/features/portal/seguimiento/familia/api/types"
import type { FormularioFamilia } from "@/features/portal/seguimiento/familia/hooks/use-familia-form"

const digitos = (t: string, largo: number) => t.replace(/\D/g, "").slice(0, largo)
const siNo = (v: boolean | null) => (v == null ? null : v ? "Sí" : "No")

/** Datos de la matrícula (solo lectura): los administra el establecimiento. */
export function SeccionMatriculaFamilia({ datos }: { datos: DatosFamilia }) {
  const m = datos.matricula
  const acudiente = m.acudiente
    ? m.acudiente_parentesco
      ? `${m.acudiente} (${m.acudiente_parentesco.nombre.toLowerCase()})`
      : m.acudiente
    : null
  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Datos de la matrícula"
      subtitulo={
        <span className="inline-flex items-center gap-1">
          <LockIcon aria-hidden="true" className="size-3.5" />
          Solo lectura
        </span>
      }
      contentClassName="px-4 py-4"
    >
      <FichaDatos
        datos={[
          { etiqueta: "Domicilio", valor: m.direccion },
          { etiqueta: "Estrato", valor: m.estrato?.nombre },
          { etiqueta: "Sisbén", valor: m.sisben?.nombre },
          { etiqueta: "Población víctima del conflicto", valor: m.victima_conflicto?.nombre },
          { etiqueta: "Subsidiado", valor: siNo(m.subsidiado) },
          { etiqueta: "Acudiente", valor: acudiente },
        ]}
      />
    </SeccionPlegable>
  )
}

/** Hábitos académicos que declara el acudiente; la tipología y los temas van en el núcleo familiar. */
export function SeccionHabitosFamilia({ f }: { f: FormularioFamilia }) {
  const { v, set, listas } = f
  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Hábitos académicos"
      contentClassName="grid grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-2 xl:grid-cols-3"
    >
      <CampoLista
        id="familiar-desempeno"
        label="Desempeño académico percibido"
        opciones={listas.DESEMPENO_PERCIBIDO}
        value={v.desempeno}
        disabled={f.lectura}
        onChange={(desempeno) => set({ desempeno })}
      />
      <CampoLista
        id="familiar-lugar-estudio"
        label="Lugar adecuado para estudiar en casa"
        opciones={listas.RESPUESTA_DISPONIBILIDAD}
        value={v.lugarEstudio}
        disabled={f.lectura}
        onChange={(lugarEstudio) => set({ lugarEstudio })}
      />
      <CampoLista
        id="familiar-horas-estudio"
        label="Horas diarias de estudio fuera del establecimiento educativo"
        opciones={listas.HORAS_ESTUDIO}
        value={v.horasEstudio}
        disabled={f.lectura}
        onChange={(horasEstudio) => set({ horasEstudio })}
      />
    </SeccionPlegable>
  )
}

/** Trayectoria escolar: solo lo que la plataforma no tiene. */
export function SeccionTrayectoriaFamilia({ f }: { f: FormularioFamilia }) {
  const { v, set, listas } = f
  const calculada = f.detalle.trayectoria.calculada
  const cursoSi = codigoDeOpcion(listas.RESPUESTA_ACOMPANAMIENTO, v.cursoPreescolar) === CODIGO.si
  const dificultadesSi = codigoDeOpcion(listas.RESPUESTA_ACOMPANAMIENTO, v.dificultades) === CODIGO.si
  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Trayectoria escolar"
      forzarAbierta={f.seccionConError("trayectoria")}
      contentClassName="flex flex-col gap-4 px-4 py-4"
    >
      <p className="text-sm text-muted-foreground">
        Solo lo que la plataforma no tiene: la repitencia, la asistencia, las asignaturas reprobadas y los antecedentes
        disciplinarios salen de Cobertura educativa, Gestión académica y Convivencia.
      </p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoLista
          id="trayectoria-curso-preescolar"
          label="Cursó preescolar"
          required
          opciones={listas.RESPUESTA_ACOMPANAMIENTO}
          value={v.cursoPreescolar}
          disabled={f.lectura}
          error={f.error("trayectoria-curso-preescolar")}
          onChange={(cursoPreescolar) => set({ cursoPreescolar, aniosPreescolar: "" })}
        />
        <CampoTexto
          id="trayectoria-anios-preescolar"
          label="Años de preescolar"
          inputMode="numeric"
          value={v.aniosPreescolar}
          disabled={f.lectura || !cursoSi}
          error={f.error("trayectoria-anios-preescolar")}
          onChange={(t) => set({ aniosPreescolar: digitos(t, 1) })}
        />
        <CampoTexto
          id="trayectoria-retiros"
          label="Retiros sin terminar el año"
          inputMode="numeric"
          value={v.retiros}
          disabled={f.lectura}
          ayuda="Antes de llegar a la plataforma."
          error={f.error("trayectoria-retiros")}
          onChange={(t) => set({ retiros: digitos(t, 2) })}
        />
        <CampoTexto
          id="trayectoria-interrupciones"
          label="Abandonos temporales"
          inputMode="numeric"
          value={v.interrupciones}
          disabled={f.lectura}
          ayuda="Antes de llegar a la plataforma."
          error={f.error("trayectoria-interrupciones")}
          onChange={(t) => set({ interrupciones: digitos(t, 2) })}
        />
        <CampoTexto
          id="trayectoria-meses"
          label="Meses fuera del sistema"
          inputMode="numeric"
          value={v.meses}
          disabled={f.lectura}
          error={f.error("trayectoria-meses")}
          onChange={(t) => set({ meses: digitos(t, 3) })}
        />
        <CampoTexto
          id="trayectoria-fuente"
          label="Fuente de estos conteos"
          max={MAX.fuente}
          value={v.trayectoriaFuente}
          disabled={f.lectura}
          onChange={(trayectoriaFuente) => set({ trayectoriaFuente })}
        />
        <CampoFecha
          id="trayectoria-fecha-referencia"
          label="Fecha de referencia de estos conteos"
          value={v.trayectoriaFecha}
          disabled={f.lectura}
          onChange={(trayectoriaFecha) => set({ trayectoriaFecha })}
        />
      </div>
      {!calculada.matricula_anio_anterior && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CampoTexto
            id="trayectoria-asistencia-pct"
            label="Asistencia del año anterior (%)"
            inputMode="numeric"
            value={v.asistenciaPct}
            disabled={f.lectura}
            ayuda={`Solo si en ${f.detalle.anio - 1} no estuvo matriculado en la plataforma.`}
            error={f.error("trayectoria-asistencia-pct")}
            onChange={(t) => set({ asistenciaPct: digitos(t, 3) })}
          />
          <CampoTexto
            id="trayectoria-asistencia-periodo"
            label="Año o período de esa asistencia"
            max={MAX.periodoAsistencia}
            value={v.asistenciaPeriodo}
            disabled={f.lectura}
            error={f.error("trayectoria-asistencia-periodo")}
            onChange={(asistenciaPeriodo) => set({ asistenciaPeriodo })}
          />
          <CampoTexto
            id="trayectoria-asistencia-institucion"
            label="Institución"
            max={MAX.institucionAsistencia}
            value={v.asistenciaInstitucion}
            disabled={f.lectura}
            error={f.error("trayectoria-asistencia-institucion")}
            onChange={(asistenciaInstitucion) => set({ asistenciaInstitucion })}
          />
          <CampoTexto
            id="trayectoria-asistencia-fuente"
            label="Fuente"
            max={MAX.fuente}
            value={v.asistenciaFuente}
            disabled={f.lectura}
            error={f.error("trayectoria-asistencia-fuente")}
            onChange={(asistenciaFuente) => set({ asistenciaFuente })}
          />
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoLista
          id="trayectoria-dificultades"
          label="Dificultades de aprendizaje diagnosticadas"
          required
          opciones={listas.RESPUESTA_ACOMPANAMIENTO}
          value={v.dificultades}
          disabled={f.lectura}
          error={f.error("trayectoria-dificultades")}
          onChange={(dificultades) => set({ dificultades })}
        />
        <div className="lg:col-span-2">
          <CampoTexto
            id="trayectoria-dificultades-cuales"
            label="Cuáles"
            required={dificultadesSi}
            max={MAX.dificultadesCuales}
            value={v.dificultadesCuales}
            disabled={f.lectura}
            error={f.error("trayectoria-dificultades-cuales")}
            onChange={(dificultadesCuales) => set({ dificultadesCuales })}
          />
        </div>
        <CampoTexto
          id="trayectoria-dificultades-fuente"
          label="Fuente del diagnóstico"
          max={MAX.fuente}
          value={v.dificultadesFuente}
          disabled={f.lectura}
          onChange={(dificultadesFuente) => set({ dificultadesFuente })}
        />
        <CampoFecha
          id="trayectoria-dificultades-fecha"
          label="Fecha del diagnóstico"
          value={v.dificultadesFecha}
          disabled={f.lectura}
          onChange={(dificultadesFecha) => set({ dificultadesFecha })}
        />
      </div>
      <TextoLargo
        id="trayectoria-causas-repitencia"
        label="Causas de la repitencia"
        required={calculada.repitente === true}
        max={MAX.causasRepitencia}
        rows={2}
        value={v.causasRepitencia}
        disabled={f.lectura}
        error={f.error("trayectoria-causas-repitencia")}
        onChange={(causasRepitencia) => set({ causasRepitencia })}
      />
    </SeccionPlegable>
  )
}
