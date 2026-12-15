import { useQuery } from "@tanstack/react-query"

import { PublicBand } from "@/components/public/public-page"
import { ShieldCheckIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"

import { htmlSeguro } from "@/features/comunicaciones/chat/lib/html-seguro"
import { CLASES_TEXTO_PUBLICO } from "@/features/administration/textos-publicos/lib/clases"
import { fechaCorta } from "@/features/administration/textos-publicos/lib/texto"
import { publicService } from "@/features/publico/consultar/api/consulta-publica"

interface TextoVigente {
  version: number
  contenido: string
  vigenteDesde: string | null
}

const politicaKeys = { vigente: ["publico", "politica-datos", "vigente"] as const }

/** U.8.POL.1: versión vigente de la Política de tratamiento de datos, sin sesión. */
export function PoliticaDatosPage() {
  const { data, isPending, isError } = useQuery({
    queryKey: politicaKeys.vigente,
    queryFn: () => publicService<TextoVigente>("eval-col-texto-publico-vigente-v1", { "BODY.TEXTO": "politica" }),
  })

  return (
    <PublicBand
      icon={ShieldCheckIcon}
      title="Política de tratamiento de datos"
      subtitle={data ? `Versión ${data.version} · vigente desde el ${fechaCorta(data.vigenteDesde)}` : undefined}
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
      ) : !data ? (
        <p className="text-muted-foreground text-sm">La política se publicará pronto.</p>
      ) : (
        <div className={CLASES_TEXTO_PUBLICO} dangerouslySetInnerHTML={{ __html: htmlSeguro(data.contenido) }} />
      )}
    </PublicBand>
  )
}
