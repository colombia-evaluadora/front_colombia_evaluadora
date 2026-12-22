import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { MarcaPendientes } from "@/components/marca-pendientes"
import { IdentificationDataFormSection } from "@/features/establishment/institution/components/forms/form-sections/identification-data-section"
import { DomicilioDataFormSection } from "@/features/establishment/institution/components/forms/form-sections/domicilio-data-section"
import { ContactDataFormSection } from "@/features/establishment/institution/components/forms/form-sections/contact-data-section"
import { ComplementaryDataFormSection } from "@/features/establishment/institution/components/forms/form-sections/complementary-data-section"
import { OrganizationFormSection } from "@/features/establishment/institution/components/forms/form-sections/organization-section"
import {
    createEmptyOrganization,
    type EstablishmentDetails,
} from "@/features/establishment/institution/api/types/establishment"
import { useOwnershipTypesQuery } from "@/features/establishment/institution/api/query/use-ownership-types"

interface EstablishmentDetailsFormProps {
    value: EstablishmentDetails
    onChange: (next: EstablishmentDetails) => void
    invalidFields?: string[]
    /** Mensaje de error por ruta de campo (`basicInfo.name`, …). */
    errors?: Record<string, string>
    showValidation?: boolean
    /** Escudo elegido y todavía sin subir; lo manda la página al guardar. */
    shield: File | null
    onShieldChange: (file: File | null) => void
    /** Si puede cambiar el Oferente de cupo contratado (Superadministrador o rol territorial, Regla 110). */
    oferenteEditable?: boolean
    /**
     * Obligatorios vacíos por sección (`contarPendientesEstablecimiento`): cada sección muestra su marca
     * «N pendientes» (CLAUDE.md §13), también al modificar si se borra un obligatorio.
     */
    pendientes?: Partial<Record<string, number>>
    /** Al crear, cada sección lleva número («1.1 Datos de identificación»). */
    numerar?: boolean
}

// Organización y articulación arranca plegado (informe, E.1.EST.1; desplegado es la variante E.1.EST.1a).
// Contacto y Organización empiezan plegadas (E.1.EST.2).
const SECCIONES = ["identificacion", "domicilio", "complementaria"]

/** Caret a la izquierda del título, como el acordeón de afuera. */
const triggerClassName =
  "flex-row-reverse justify-end items-center gap-2 py-3 text-base **:data-[slot=accordion-trigger-icon]:ml-0 **:data-[slot=accordion-trigger-icon]:size-4"

/**
 * Los bloques del establecimiento, cada uno en su acordeón: los cuatro de datos
 * abiertos al entrar y Organización y articulación plegado. `keepMounted`: cerrar uno no desmonta sus campos, así que
 * no pierden lo escrito ni el foco de validación.
 */
export function EstablishmentDetailsForm({ value, onChange, invalidFields = [], errors = {}, showValidation = false, shield, onShieldChange, oferenteEditable = false, pendientes, numerar = false }: EstablishmentDetailsFormProps) {
    const comunes = { invalidFields, errors, showValidation }
    // El detalle trae la naturaleza solo con su id: el sector sale del catálogo.
    const { data: legalTypes = [] } = useOwnershipTypesQuery()
    const sector = legalTypes.find((item) => item.id === value.basicInfo.ownershipType?.id)?.sector ?? ""
    const secciones = [
        {
            key: "identificacion",
            titulo: "Datos de identificación",
            contenido: (
                <IdentificationDataFormSection
                    {...comunes}
                    value={value.basicInfo}
                    onChange={(basicInfo) => onChange({ ...value, basicInfo })}
                    shield={shield}
                    onShieldChange={onShieldChange}
                    oferenteEditable={oferenteEditable}
                />
            ),
        },
        {
            key: "domicilio",
            titulo: "Domicilio",
            contenido: (
                <DomicilioDataFormSection {...comunes} value={value.address} onChange={(address) => onChange({ ...value, address })} />
            ),
        },
        {
            key: "contacto",
            titulo: "Datos de contacto",
            contenido: (
                <ContactDataFormSection {...comunes} value={value.contact} onChange={(contact) => onChange({ ...value, contact })} />
            ),
        },
        {
            key: "complementaria",
            titulo: "Información complementaria",
            contenido: (
                <ComplementaryDataFormSection
                    {...comunes}
                    value={value.additionalInfo}
                    sector={sector}
                    onChange={(additionalInfo) => onChange({ ...value, additionalInfo })}
                />
            ),
        },
        {
            key: "organizacion",
            titulo: "Organización y articulación",
            contenido: (
                <OrganizationFormSection
                    value={value.organization ?? createEmptyOrganization()}
                    onChange={(organization) => onChange({ ...value, organization })}
                />
            ),
        },
    ]

    return (
        <Accordion multiple defaultValue={SECCIONES} keepMounted className="gap-4">
            {secciones.map((seccion, i) => (
                <AccordionItem key={seccion.key} value={seccion.key} className="overflow-hidden rounded-lg border border-border bg-card not-last:border-b">
                    <AccordionTrigger className={triggerClassName}>
                        {pendientes ? (
                            <span className="flex flex-wrap items-center gap-2">
                                {numerar ? `1.${i + 1} ` : null}{seccion.titulo}
                                <MarcaPendientes pendientes={pendientes[seccion.key] ?? 0} />
                            </span>
                        ) : (
                            seccion.titulo
                        )}
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="-mx-4 px-4 pt-4">{seccion.contenido}</div>
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
    )
}
