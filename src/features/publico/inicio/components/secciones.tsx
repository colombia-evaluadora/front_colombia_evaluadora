import { Link } from "@tanstack/react-router"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import {
  EnvelopeIcon,
  GlobeIcon,
  HeadsetIcon,
  CheckCircleFillIcon,
  CloudCheckIcon,
  EyeSlashIcon,
  LockIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  ShieldLockIcon,
  SignInIcon,
} from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { cn } from "@/lib/utils"
import {
  CERTIFICACIONES,
  CIFRAS,
  CONTACTO,
  FOTOS,
  MODULOS,
  PREGUNTAS,
  SERVICIOS,
} from "@/features/publico/inicio/contenido"
import { CreditoFoto } from "@/features/publico/inicio/components/credito-foto"
import { MaquetaApp } from "@/features/publico/inicio/components/maqueta-app"

const PANTALLA = "flex min-h-[calc(100dvh-4rem)] items-center scroll-mt-16"
const CONTENEDOR = "mx-auto w-full max-w-6xl px-6 py-20 sm:px-8"
const GRIS = "bg-muted/60 dark:bg-muted/30"

export function Nosotros() {
  return (
    <section id="nosotros" className={PANTALLA}>
      <div className={cn(CONTENEDOR, "grid gap-14 lg:grid-cols-2 lg:items-center")}>
        <div>
          <Encabezado titulo="Hechos para la educación colombiana." />
          <p className="text-muted-foreground mt-6 text-lg leading-relaxed">
            Colombia Evaluadora es la plataforma de gestión escolar de Solinces, empresa de
            Barranquilla dedicada a la tecnología para la educación. Desde 2014 acompaña a
            establecimientos educativos y entidades territoriales en la matrícula, la evaluación y
            el seguimiento de sus estudiantes, siguiendo el Decreto 1290 y los lineamientos del
            Ministerio de Educación Nacional.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-12">
          {CIFRAS.map((c) => (
            <div key={c.texto} className="border-primary border-l-2 pl-5">
              <dt className="text-foreground text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
                {c.valor}
              </dt>
              <dd className="text-muted-foreground mt-2 leading-snug">{c.texto}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export function Plataforma() {
  return (
    <section id="plataforma" className={PANTALLA}>
      <div className={CONTENEDOR}>
        <Encabezado
          titulo="Todo lo que su establecimiento necesita."
          texto="Módulos conectados entre sí: lo que se registra una vez sirve para todo lo demás."
          centrado
        />
        <div className="from-primary/15 via-muted/60 to-green/15 mt-14 rounded-[2rem] bg-gradient-to-br px-4 pt-10 pb-14 sm:px-12 lg:px-24">
          <MaquetaApp />
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULOS.map((m) => (
            <li
              key={m.titulo}
              className="bg-background hover:border-primary group flex gap-4 rounded-2xl border p-5 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-lg"
            >
              <span className="bg-primary-22 text-primary group-hover:bg-primary group-hover:text-primary-foreground grid size-12 shrink-0 place-items-center rounded-xl transition-colors">
                <m.icono className="size-6" aria-hidden />
              </span>
              <span>
                <span className="text-foreground block font-semibold">{m.titulo}</span>
                <span className="text-muted-foreground mt-0.5 block text-sm leading-snug">{m.texto}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const ICONOS_ISO = [ShieldLockIcon, CloudCheckIcon, LockIcon, EyeSlashIcon]

export function Confianza() {
  return (
    <section id="confianza" className={cn(PANTALLA, "relative overflow-hidden bg-[#062b4f] text-white")}>
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -right-40 size-[36rem] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.25),transparent_65%)]"
      />
      <div className={cn(CONTENEDOR, "relative grid gap-14 lg:grid-cols-2 lg:items-center")}>
        <div>
          <span className="flex size-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
            <ShieldCheckIcon className="size-8 text-white" aria-hidden />
          </span>
          <h2 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Los datos de sus estudiantes, protegidos.
          </h2>
          <p className="mt-4 text-xl leading-relaxed text-white/85">
            Certificados con cuatro normas internacionales de seguridad y privacidad.
          </p>
          <div className="mt-10 flex items-center gap-5 rounded-3xl bg-white p-5 text-[#062b4f] shadow-2xl sm:max-w-md">
            <span className="flex size-20 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-[#062b4f]/30">
              <QrCodeIcon className="size-14" aria-hidden />
            </span>
            <div>
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircleFillIcon className="text-green size-5" aria-hidden />
                Documento auténtico
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Cada boletín, certificado y carné lleva un QR que cualquiera puede comprobar.
              </p>
            </div>
          </div>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {CERTIFICACIONES.map((c, i) => {
            const Icono = ICONOS_ISO[i]
            const [familia, numero] = c.norma.split(" ")
            return (
              <li
                key={c.norma}
                className="group rounded-3xl border border-white/15 bg-white/[0.06] p-6 backdrop-blur transition-colors hover:border-white/40 hover:bg-white/10"
              >
                <Icono className="size-7 text-sky-300" aria-hidden />
                <p className="mt-6 text-sm font-medium text-white/85">{familia}</p>
                <p className="text-4xl font-semibold tracking-tight tabular-nums">{numero}</p>
                <p className="mt-3 text-white/85">{c.texto}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export function Preguntas() {
  return (
    <section id="preguntas" className={PANTALLA}>
      <div className={cn(CONTENEDOR, "grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16")}>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Encabezado
            titulo="Preguntas frecuentes."
            texto="Lo que más nos preguntan familias, aspirantes y establecimientos educativos."
          />
          <div className="bg-muted/60 mt-10 rounded-3xl border p-6">
            <span className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-full">
              <HeadsetIcon className="size-6" aria-hidden />
            </span>
            <p className="text-foreground mt-4 text-lg font-semibold">¿No encontró su respuesta?</p>
            <p className="text-muted-foreground mt-1">{CONTACTO.soporte.horario}.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                variant="outline"
                color="neutral"
                className="bg-background rounded-full"
                nativeButton={false}
                render={<a href={`mailto:${CONTACTO.correo}`} />}
              >
                <EnvelopeIcon data-icon="inline-start" />
                Escribirnos
              </Button>
              <Button
                color="primary"
                className="rounded-full"
                nativeButton={false}
                render={<a href={CONTACTO.soporte.href} />}
              >
                <HeadsetIcon data-icon="inline-start" />
                {CONTACTO.soporte.telefono}
              </Button>
            </div>
          </div>
        </div>
        <Accordion className="flex flex-col gap-3">
          {PREGUNTAS.map((p, i) => (
            <AccordionItem
              key={p.q}
              value={p.q}
              className="bg-background data-[open]:border-primary rounded-2xl border px-5 transition-[border-color,box-shadow] hover:shadow-sm data-[open]:shadow-md"
            >
              <AccordionTrigger className="gap-4 py-5 text-left text-base font-semibold hover:no-underline sm:text-lg">
                <span className="flex items-center gap-4">
                  <span className="bg-primary-22 text-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums">
                    {i + 1}
                  </span>
                  {p.q}
                </span>
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground pb-5 pl-13 leading-relaxed">
                {p.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

export function Contacto() {
  const foto = FOTOS.cierre
  return (
    <section id="contacto" className={cn(PANTALLA, GRIS)}>
      <div className={cn(CONTENEDOR, "grid gap-12 lg:grid-cols-2 lg:items-center")}>
        <div>
          <Encabezado
            titulo="Llevemos Colombia Evaluadora a su establecimiento educativo."
            texto="Le mostramos la plataforma y lo acompañamos en la puesta en marcha."
          />
          <ul className="mt-8 space-y-5">
            {SERVICIOS.map((s) => (
              <li key={s.titulo} className="flex gap-3">
                <s.icono className="text-primary mt-0.5 size-6 shrink-0" aria-hidden />
                <span>
                  <span className="text-foreground block font-semibold">{s.titulo}</span>
                  <span className="text-muted-foreground">{s.texto}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button
              variant="outline"
              color="neutral"
              size="lg"
              className="rounded-full px-6"
              nativeButton={false}
              render={<Link to={paths.auth.login.getHref()} />}
            >
              <SignInIcon data-icon="inline-start" />
              Iniciar sesión
            </Button>
            <Button
              color="primary"
              size="lg"
              className="rounded-full px-6"
              nativeButton={false}
              render={<a href={CONTACTO.comercial.href} />}
            >
              <HeadsetIcon data-icon="inline-start" />
              Llamar a un asesor
            </Button>
          </div>
        </div>
        <div className="bg-background overflow-hidden rounded-3xl shadow-xl">
          <figure className="bg-muted relative aspect-[16/9]">
            {foto.src && (
              <img
                src={foto.src}
                alt={foto.alt}
                loading="lazy"
                className="size-full object-cover"
              />
            )}
            <CreditoFoto
              foto={foto}
              className="absolute right-3 bottom-2 rounded bg-black/50 px-1.5 text-white"
            />
          </figure>
          <dl className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
            <DatoContacto icono={HeadsetIcon} titulo="Asesoría comercial">
              <a href={CONTACTO.comercial.href} className="hover:underline">
                {CONTACTO.comercial.telefono}
              </a>
            </DatoContacto>
            <DatoContacto icono={HeadsetIcon} titulo="Soporte técnico">
              <a href={CONTACTO.soporte.href} className="hover:underline">
                {CONTACTO.soporte.telefono}
              </a>
              <span className="text-muted-foreground block text-sm">
                {CONTACTO.soporte.horario}
              </span>
            </DatoContacto>
            <DatoContacto icono={EnvelopeIcon} titulo="Correo">
              <a href={`mailto:${CONTACTO.correo}`} className="break-all hover:underline">
                {CONTACTO.correo}
              </a>
            </DatoContacto>
            <DatoContacto icono={GlobeIcon} titulo="Centro de ayuda">
              <a
                href={CONTACTO.portal}
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                Manuales y videos
              </a>
            </DatoContacto>
          </dl>
        </div>
      </div>
    </section>
  )
}

function DatoContacto({
  icono: Icono,
  titulo,
  children,
}: {
  icono: typeof HeadsetIcon
  titulo: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-3">
      <Icono className="text-muted-foreground mt-0.5 size-5 shrink-0" aria-hidden />
      <div>
        <dt className="text-muted-foreground text-sm">{titulo}</dt>
        <dd className="text-foreground font-medium">{children}</dd>
      </div>
    </div>
  )
}

function Encabezado({
  titulo,
  texto,
  centrado,
}: {
  titulo: string
  texto?: string
  centrado?: boolean
}) {
  return (
    <div className={cn("max-w-3xl", centrado && "mx-auto text-center")}>
      <h2 className="text-foreground text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        {titulo}
      </h2>
      {texto && <p className="text-muted-foreground mt-4 text-xl leading-relaxed">{texto}</p>}
    </div>
  )
}
