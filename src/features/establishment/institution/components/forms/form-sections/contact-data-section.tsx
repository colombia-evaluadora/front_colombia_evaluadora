import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toEmailInput } from "@/lib/text-input"
import { toTelefonoInput } from "@/features/establishment/shared/person-field-rules"
import type { EstablishmentDetails } from "@/features/establishment/institution/api/types/establishment"

interface ContactDataFormSectionProps {
    value: EstablishmentDetails["contact"]
    onChange: (value: EstablishmentDetails["contact"]) => void
    invalidFields?: string[]
    /** Mensaje de error por ruta de campo. */
    errors?: Record<string, string>
    showValidation?: boolean
}

export function ContactDataFormSection({ value, onChange, invalidFields = [], errors = {}, showValidation = false }: ContactDataFormSectionProps) {
    const isInvalid = (field: string) => showValidation && invalidFields.includes(field)
    const errorFor = (field: string) => (showValidation ? errors[field] : undefined)

    return (
        <div className="grid grid-cols-1 gap-x-4 gap-y-3 md:grid-cols-4">
            <Field orientation="vertical" variant="outlined" className="w-full" data-invalid={isInvalid("contact.phone") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-phone">Teléfono</FieldLabel>
                <Input kind="telefono"
                    id="establishment-phone"
                    placeholder="Ej.: 6076543210"
                    // De 7 a 15 dígitos, con + opcional para el indicativo.
                    inputMode="tel"
                    maxLength={16}
                    value={value.phone}
                    aria-invalid={isInvalid("contact.phone")}
                    onChange={(event) => onChange({ ...value, phone: toTelefonoInput(event.target.value) })}
                />
                <FieldError>{errorFor("contact.phone")}</FieldError>
            </Field>

            <Field orientation="vertical" variant="outlined" className="w-full" data-invalid={isInvalid("contact.fax") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-fax">Fax</FieldLabel>
                <Input
                    id="establishment-fax"
                    placeholder="Agregar"
                    // Mismo formato que el teléfono.
                    inputMode="tel"
                    maxLength={16}
                    value={value.fax ?? ""}
                    aria-invalid={isInvalid("contact.fax")}
                    onChange={(event) => onChange({ ...value, fax: toTelefonoInput(event.target.value) })}
                />
                <FieldError>{errorFor("contact.fax")}</FieldError>
            </Field>

            <Field orientation="vertical" variant="outlined" className="w-full" data-invalid={isInvalid("contact.email") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-email">Correo electrónico</FieldLabel>
                <Input kind="correo"
                    id="establishment-email"
                    placeholder="Ej.: contacto@iecentral.edu.co"
                    type="email"
                    // TESTABLECIMIENTO.CORREO_ELECTRONICO es VARCHAR(130).
                    maxLength={130}
                    value={value.email}
                    aria-invalid={isInvalid("contact.email")}
                    onChange={(event) => onChange({ ...value, email: toEmailInput(event.target.value) })}
                />
                <FieldError>{errorFor("contact.email")}</FieldError>
            </Field>

            <Field orientation="vertical" variant="outlined" className="w-full" data-invalid={isInvalid("contact.website") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-website">Página web</FieldLabel>
                <Input
                    id="establishment-website"
                    placeholder="Ej.: https://www.iecentral.edu.co"
                    // TESTABLECIMIENTO.PAGINA_WEB es VARCHAR(130).
                    maxLength={130}
                    value={value.website}
                    aria-invalid={isInvalid("contact.website")}
                    onChange={(event) => onChange({ ...value, website: event.target.value.trim() })}
                />
                <FieldError>{errorFor("contact.website")}</FieldError>
            </Field>
        </div>
    )
}
