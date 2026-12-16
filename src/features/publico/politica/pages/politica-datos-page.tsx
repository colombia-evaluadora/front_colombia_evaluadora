import { useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"

import { PublicBand } from "@/components/public/public-page"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { FileDownloadOutlinedIcon, ShieldCheckIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"

import { htmlSeguro } from "@/features/comunicaciones/chat/lib/html-seguro"
import { CLASES_TEXTO_PUBLICO } from "@/features/administration/textos-publicos/lib/clases"
import { fechaCorta } from "@/features/administration/textos-publicos/lib/texto"
import { publicService } from "@/features/publico/consultar/api/consulta-publica"
import { partirPorTitulos, SECCIONES_INDICATIVAS } from "@/features/publico/politica/lib/secciones"
import type { PoliticaPartida } from "@/features/publico/politica/lib/secciones"

interface TextoVigente {
  version: number
  contenido: string
  vigenteDesde: string | null
}

const politicaKeys = { vigente: ["publico", "politica-datos", "vigente"] as const }

const LEY = "Conforme a la Ley 1581 de 2012 y sus decretos reglamentarios"

function cargarPolitica() {
  return publicService<TextoVigente>("eval-col-texto-publico-vigente-v1", { "BODY.TEXTO": "politica" }).catch((error) => {
    if (isAxiosError(error) && error.response?.status === 404) return null
    throw error
  })
}

/** U.8.POL.1: versión vigente de la Política de tratamiento de datos, sin sesión. */
export function PoliticaDatosPage() {
  const { data, isPending, isError } = useQuery({ queryKey: politicaKeys.vigente, queryFn: cargarPolitica })

  const politica: PoliticaPartida = data
    ? partirPorTitulos(htmlSeguro(data.contenido))
    : { introduccion: "", secciones: SECCIONES_INDICATIVAS }
  const vigencia = data ? `Versión ${data.version}, vigente desde el ${fechaCorta(data.vigenteDesde)}` : "Texto indicativo"

  return (
    <PublicBand
      icon={ShieldCheckIcon}
      title="Política de tratamiento de datos"
      subtitle="Cómo se recogen, usan y protegen sus datos personales."
      breadcrumb={["Política de tratamiento de datos"]}
      width="lg"
      backToHome
    >
      {isPending ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : isError ? (
        <p role="alert" className="text-red text-sm">
          No se pudo cargar la política. Intente de nuevo en unos minutos.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-muted-foreground text-sm">
            {LEY} · {vigencia}
          </p>
          {politica.introduccion && (
            <div className={CLASES_TEXTO_PUBLICO} dangerouslySetInnerHTML={{ __html: politica.introduccion }} />
          )}
          <Accordion multiple defaultValue={politica.secciones.map((s) => s.titulo)} className="border print:hidden">
            {politica.secciones.map((seccion) => (
              <AccordionItem key={seccion.titulo} value={seccion.titulo}>
                <AccordionTrigger>{seccion.titulo}</AccordionTrigger>
                <AccordionContent className="pt-3">
                  <div className={CLASES_TEXTO_PUBLICO} dangerouslySetInnerHTML={{ __html: seccion.html }} />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className="hidden print:block">
            {politica.secciones.map((seccion) => (
              <section key={seccion.titulo} className="mb-4">
                <h2 className="text-base font-semibold">{seccion.titulo}</h2>
                <div className={CLASES_TEXTO_PUBLICO} dangerouslySetInnerHTML={{ __html: seccion.html }} />
              </section>
            ))}
          </div>
          <div className="print:hidden">
            <Button type="button" variant="outline" onClick={() => window.print()}>
              <FileDownloadOutlinedIcon />
              Descargar la política en PDF
            </Button>
          </div>
        </div>
      )}
    </PublicBand>
  )
}
