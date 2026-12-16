import { useQuery } from "@tanstack/react-query"

import { PublicBand } from "@/components/public/public-page"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { InfoIcon, LifebuoyIcon } from "@/components/ui/icons"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { fechaCorta } from "@/features/administration/textos-publicos/lib/texto"
import { publicService } from "@/features/publico/consultar/api/consulta-publica"
import { TEMAS_AYUDA } from "@/features/publico/ayuda/contenido"

interface TextoVigente {
  version: number
  vigenteDesde: string | null
}

const ayudaKeys = { vigente: ["publico", "ayuda", "vigente"] as const }

/** U.8.AYU.1: las preguntas son fijas; del texto 'ayuda' publicado solo se muestra la versión. */
export function AyudaPage() {
  const { data } = useQuery({
    queryKey: ayudaKeys.vigente,
    queryFn: () => publicService<TextoVigente>("eval-col-texto-publico-vigente-v1", { "BODY.TEXTO": "ayuda" }),
    retry: false,
  })

  return (
    <PublicBand
      icon={LifebuoyIcon}
      title="Ayuda"
      subtitle="Respuestas a las dudas más comunes sobre el sitio."
      breadcrumb={["Ayuda"]}
      width="lg"
      backToHome
    >
      <div className="flex flex-col gap-4">
        <Tabs defaultValue={TEMAS_AYUDA[0].id}>
          <TabsList>
            {TEMAS_AYUDA.map((tema) => (
              <TabsTrigger key={tema.id} value={tema.id}>
                {tema.titulo}
              </TabsTrigger>
            ))}
          </TabsList>
          {TEMAS_AYUDA.map((tema) => (
            <TabsContent key={tema.id} value={tema.id} className="pt-2">
              <Accordion multiple defaultValue={tema.preguntas.map((p) => p.pregunta)} className="border">
                {tema.preguntas.map((p) => (
                  <AccordionItem key={p.pregunta} value={p.pregunta}>
                    <AccordionTrigger>{p.pregunta}</AccordionTrigger>
                    <AccordionContent className="pt-3">{p.respuesta}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </TabsContent>
          ))}
        </Tabs>
        <Alert>
          <InfoIcon aria-hidden />
          <AlertTitle>¿No encontró su respuesta?</AlertTitle>
          <AlertDescription>
            Comuníquese con el establecimiento educativo donde está registrado o con la Secretaría de Educación de su
            entidad territorial.
          </AlertDescription>
        </Alert>
        {data && (
          <p className="text-muted-foreground text-sm">
            Versión {data.version} · vigente desde el {fechaCorta(data.vigenteDesde)}
          </p>
        )}
      </div>
    </PublicBand>
  )
}
