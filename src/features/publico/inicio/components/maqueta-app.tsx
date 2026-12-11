import {
  CalendarDotsIcon,
  ChartBarIcon,
  ClipboardCheckIcon,
  NotebookIcon,
  UsersIcon,
} from "@/components/ui/icons"
import { cn } from "@/lib/utils"

// Ilustración de la plataforma con datos inventados; no es una captura real.
const FILAS = [
  { nombre: "Ana Sofía", notas: [4.6, 4.2, 4.8], asistencia: "Presente" },
  { nombre: "Juan David", notas: [3.8, 4.0, 3.5], asistencia: "Presente" },
  { nombre: "Valentina", notas: [4.9, 4.7, 5.0], asistencia: "Excusa" },
  { nombre: "Samuel", notas: [2.9, 3.4, 3.1], asistencia: "Ausente" },
]

const MENU = [NotebookIcon, ClipboardCheckIcon, CalendarDotsIcon, UsersIcon, ChartBarIcon]

export function MaquetaApp() {
  return (
    <div aria-hidden className="bg-background relative rounded-2xl border shadow-2xl select-none">
      <div className="flex items-center gap-1.5 border-b px-4 py-3">
        <span className="size-3 rounded-full bg-[#ff5f57]" />
        <span className="size-3 rounded-full bg-[#febc2e]" />
        <span className="size-3 rounded-full bg-[#28c840]" />
        <span className="bg-muted text-muted-foreground ml-4 rounded-full px-3 py-0.5 text-xs">
          Planilla · 7.° A · Matemáticas
        </span>
      </div>
      <div className="flex">
        <div className="flex flex-col gap-3 border-r p-3">
          {MENU.map((Icono, i) => (
            <span
              key={i}
              className={cn(
                "grid size-8 place-items-center rounded-lg",
                i === 1 ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              <Icono className="size-4" />
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 p-4">
          <div className="grid grid-cols-3 gap-3">
            <Indicador valor="4,1" texto="Promedio del grupo" />
            <Indicador valor="94 %" texto="Asistencia" />
            <Indicador valor="3" texto="Actividades" />
          </div>
          <table className="mt-4 w-full text-xs">
            <thead>
              <tr className="text-muted-foreground text-left">
                <th className="pb-2 font-bold">Estudiante</th>
                <th className="pb-2 text-center font-bold">A1</th>
                <th className="pb-2 text-center font-bold">A2</th>
                <th className="pb-2 text-center font-bold">A3</th>
                <th className="hidden pb-2 font-bold sm:table-cell">Hoy</th>
              </tr>
            </thead>
            <tbody>
              {FILAS.map((f) => (
                <tr key={f.nombre} className="border-t">
                  <td className="text-foreground py-2">{f.nombre}</td>
                  {f.notas.map((n, i) => (
                    <td
                      key={i}
                      className={cn(
                        "py-2 text-center tabular-nums",
                        n < 3 ? "text-red font-semibold" : "text-foreground",
                      )}
                    >
                      {n.toFixed(1).replace(".", ",")}
                    </td>
                  ))}
                  <td className="hidden py-2 sm:table-cell">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5",
                        f.asistencia === "Presente" && "bg-green-22 text-foreground",
                        f.asistencia === "Ausente" && "bg-red-22 text-foreground",
                        f.asistencia === "Excusa" && "bg-yellow-22 text-foreground",
                      )}
                    >
                      {f.asistencia}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="bg-background absolute -right-4 -bottom-6 hidden w-56 rounded-2xl border p-4 shadow-xl sm:block">
        <p className="text-muted-foreground text-xs">Boletín del periodo 2</p>
        <p className="text-foreground mt-1 text-sm font-semibold">Listo para descargar</p>
        <div className="bg-muted mt-3 h-1.5 overflow-hidden rounded-full">
          <div className="bg-green h-full w-full" />
        </div>
      </div>
    </div>
  )
}

function Indicador({ valor, texto }: { valor: string; texto: string }) {
  return (
    <div className="bg-muted/60 rounded-xl p-3">
      <p className="text-foreground text-lg font-semibold tabular-nums">{valor}</p>
      <p className="text-muted-foreground text-[11px] leading-tight">{texto}</p>
    </div>
  )
}
