import { useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  CaretRightIcon,
  HeadsetIcon,
  MagnifyingGlassIcon,
  PersonAddIcon,
  ShieldCheckIcon,
  SquaresFourIcon,
} from "@/components/ui/icons"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { paths } from "@/config/paths"
import { cn } from "@/lib/utils"
import { FOTOS, type Icono } from "@/features/publico/inicio/contenido"
import { CreditoFoto } from "@/features/publico/inicio/components/credito-foto"

export function Portada() {
  const foto = FOTOS.portada
  return (
    <section className="relative isolate flex min-h-[calc(100dvh-4rem)] items-center overflow-hidden bg-navy">
      {foto.src && (
        <img
          src={foto.src}
          alt={foto.alt}
          className="absolute inset-0 -z-20 size-full object-cover"
          fetchPriority="high"
        />
      )}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#062b4f]/95 via-[#062b4f]/80 to-[#062b4f]/30"
        aria-hidden
      />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 xl:gap-10 px-6 py-16 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 text-white motion-safe:duration-700">
          <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl xl:text-6xl">
            Software de gestión para{" "}
            <span className="bg-gradient-to-r from-white via-[#bfe3ff] to-[#7cc4ff] bg-clip-text text-transparent">
              establecimientos educativos
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85 sm:text-xl">
            Colombia Evaluadora reúne en un solo lugar la matrícula, la planeación, las
            calificaciones, la asistencia y la comunicación con las familias, para que cada
            establecimiento trabaje con datos al día y sin papeles.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              variant="outline"
              color="neutral"
              size="lg"
              className="bg-background rounded-full px-6"
              nativeButton={false}
              render={<a href="#plataforma" />}
            >
              <SquaresFourIcon data-icon="inline-start" />
              Conocer la plataforma
            </Button>
            <Button
              color="primary"
              size="lg"
              className="rounded-full px-6"
              nativeButton={false}
              render={<a href="#contacto" />}
            >
              <HeadsetIcon data-icon="inline-start" />
              Hablar con un asesor
            </Button>
          </div>
        </div>

        <PanelTramites />
      </div>
      <CreditoFoto foto={foto} className="absolute right-3 bottom-2 text-white/80" />
    </section>
  )
}

function PanelTramites() {
  return (
    <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 bg-background rounded-3xl p-3 shadow-2xl motion-safe:delay-200 motion-safe:duration-700">
      <p className="text-foreground px-4 pt-4 text-lg font-semibold">¿Qué necesita hacer hoy?</p>
      <p className="text-muted-foreground px-4 pb-3 text-sm">
        Trámites en línea para familias y aspirantes, sin crear una cuenta y desde el celular.
      </p>
      <FilaTramite
        icono={PersonAddIcon}
        tono="bg-primary/10 text-primary"
        titulo="Inscribir un aspirante"
        texto="Elija hasta 3 opciones de cupo y reciba el comprobante en su correo."
        to={paths.publico.inscribir.getHref()}
      />
      <FilaTramite
        icono={MagnifyingGlassIcon}
        tono="bg-green-22 text-green"
        titulo="Consultar mi inscripción"
        texto="Vea el estado de cada opción, su lugar en la lista y su número de sorteo."
        to={paths.publico.consultarInscripcion.getHref()}
      />
      <VerificarDocumento />
    </div>
  )
}

function FilaTramite({
  icono: Icono,
  tono,
  titulo,
  texto,
  to,
}: {
  icono: Icono
  tono: string
  titulo: string
  texto: string
  to: string
}) {
  return (
    <Link
      to={to}
      className="group hover:bg-muted focus-visible:ring-ring flex items-center gap-4 rounded-2xl p-4 outline-none focus-visible:ring-2"
    >
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tono)}>
        <Icono className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-foreground block font-semibold">{titulo}</span>
        <span className="text-muted-foreground block text-sm">{texto}</span>
      </span>
      <CaretRightIcon
        className="text-muted-foreground size-5 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  )
}

function VerificarDocumento() {
  const navigate = useNavigate()
  const [codigo, setCodigo] = useState("")
  const limpio = codigo.trim()
  return (
    <form
      className="flex items-start gap-4 rounded-2xl p-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (limpio) navigate({ to: paths.verificarBoletin.getHref(limpio) })
      }}
    >
      <span className="bg-purple-22 text-purple grid size-11 shrink-0 place-items-center rounded-xl">
        <ShieldCheckIcon className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <span className="text-foreground block font-semibold">Verificar un documento</span>
        <span className="text-muted-foreground block text-sm">
          Compruebe si un boletín, certificado o carné es auténtico con el código de su QR.
        </span>
        <div className="mt-4 flex items-end gap-2">
          <Field variant="outlined" className="min-w-0 flex-1">
            <FieldLabel htmlFor="verificar-codigo">Código del documento</FieldLabel>
            <Input
              id="verificar-codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="K7QM-4XPA-9TRB"
              autoComplete="off"
              spellCheck={false}
              className="font-mono tracking-wider"
            />
          </Field>
          <Button type="submit" color="primary" disabled={!limpio}>
            <ShieldCheckIcon data-icon="inline-start" />
            Verificar
          </Button>
        </div>
      </div>
    </form>
  )
}
