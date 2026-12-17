import { MarcoOpciones } from "@/components/marco-opciones"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { CATALOGS } from "@/lib/catalogs"
import { toSelectItemsMap } from "@/lib/catalog-options"
import { useCatalogQuery } from "@/features/establishment/employees/api/query/use-catalogs"
import { useMunicipalitiesQuery } from "@/features/establishment/institution/api/query/use-municipalities"
import { toDireccionInput, toTextoInput } from "@/features/establishment/shared/text-field-rules"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import type { EstablishmentDetails } from "@/features/establishment/institution/api/types/establishment"

interface DomicilioDataFormSectionProps {
    value: EstablishmentDetails["address"]
    onChange: (value: EstablishmentDetails["address"]) => void
    invalidFields?: string[]
    /** Mensaje de error por ruta de campo. */
    errors?: Record<string, string>
    showValidation?: boolean
}

/**
 * Barrio, comuna y localidad no son catálogos: son texto libre con la forma de
 * `CatalogItem` para reusar el tipo de `address`. El `id` no se lee en ningún
 * otro lado, así que un 0 fijo alcanza.
 */
const textoLibre = (texto: string): CatalogItem => ({ id: 0, code: texto, name: texto })

export function DomicilioDataFormSection({ value, onChange, invalidFields = [], errors = {}, showValidation = false }: DomicilioDataFormSectionProps) {
    const isInvalid = (field: string) => showValidation && invalidFields.includes(field)
    // Mensaje debajo del campo: solo tras el primer submit, igual que el borde rojo.
    const errorFor = (field: string) => (showValidation ? errors[field] : undefined)
    const { data: municipalities = [] } = useMunicipalitiesQuery()
    const { data: zones = [] } = useCatalogQuery<CatalogItem>(CATALOGS.ZONES)
    // Sin departamento aparte (E.1.EST.2): la lista lo muestra junto al nombre para distinguir homónimos.
    const municipalityItems = municipalities.map((municipality) => ({ value: municipality.id, label: municipality.name }))

    return (
        <div className="grid grid-cols-1 gap-x-4 gap-y-3 md:grid-cols-12">
            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-6" data-invalid={isInvalid("address.municipality") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-municipio">Municipio*</FieldLabel>
                <ComboboxField
                    value={value.municipality?.id ?? null}
                    aria-invalid={isInvalid("address.municipality")}
                    onValueChange={(selectedValue) => {
                        const municipality = municipalities.find((item) => item.id === selectedValue)
                        if (municipality) onChange({ ...value, municipality })
                    }}
                    items={toSelectItemsMap(municipalityItems)}
                >
                    <ComboboxFieldTrigger id="establishment-municipio" aria-invalid={isInvalid("address.municipality")}>
                        <ComboboxFieldValue placeholder="Seleccione" />
                    </ComboboxFieldTrigger>
                    <ComboboxFieldContent>
                        {municipalities.map((municipality) => (
                            <ComboboxFieldItem key={municipality.id} value={municipality.id}>
                                {municipality.name}
                                <span className="text-muted-foreground">({municipality.department.name})</span>
                            </ComboboxFieldItem>
                        ))}
                    </ComboboxFieldContent>
                </ComboboxField>
                <FieldError>{errorFor("address.municipality")}</FieldError>
            </Field>

            {/* La zona va con radios: son pocas opciones y se leen todas de un vistazo. */}
            <MarcoOpciones
                id="establishment-zone"
                label="Zona"
                required
                className="w-full md:col-span-6"
                invalido={isInvalid("address.zone")}
                error={errorFor("address.zone") || undefined}
            >
                <RadioGroup
                    aria-labelledby="establishment-zone-label"
                    value={value.zone?.id != null ? String(value.zone.id) : ""}
                    onValueChange={(selectedValue) => {
                        const option = zones.find((item) => String(item.id) === selectedValue)
                        onChange({ ...value, zone: option ?? null })
                    }}
                >
                    {zones.map((zone) => (
                        <label key={zone.id} className="flex items-center gap-2 text-sm">
                            <RadioGroupItem value={String(zone.id)} aria-invalid={isInvalid("address.zone")} />
                            {zone.name}
                        </label>
                    ))}
                </RadioGroup>
            </MarcoOpciones>

            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-3" data-invalid={isInvalid("address.district") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-barrio">Barrio</FieldLabel>
                <Input
                    id="establishment-barrio"
                    placeholder="Agregar"
                    maxLength={100}
                    value={value.district?.name ?? ""}
                    aria-invalid={isInvalid("address.district")}
                    onChange={(event) => onChange({ ...value, district: textoLibre(toTextoInput(event.target.value, 100)) })}
                />
                <FieldError>{errorFor("address.district")}</FieldError>
            </Field>

            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-3" data-invalid={isInvalid("address.commune") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-comuna">Comuna</FieldLabel>
                <Input
                    id="establishment-comuna"
                    placeholder="Agregar"
                    maxLength={50}
                    value={value.commune?.name ?? ""}
                    aria-invalid={isInvalid("address.commune")}
                    onChange={(event) => onChange({ ...value, commune: textoLibre(toTextoInput(event.target.value, 50)) })}
                />
                <FieldError>{errorFor("address.commune")}</FieldError>
            </Field>

            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-3" data-invalid={isInvalid("address.locality") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-localidad">Localidad</FieldLabel>
                <Input
                    id="establishment-localidad"
                    placeholder="Agregar"
                    maxLength={50}
                    value={value.locality?.name ?? ""}
                    aria-invalid={isInvalid("address.locality")}
                    onChange={(event) => onChange({ ...value, locality: textoLibre(toTextoInput(event.target.value, 50)) })}
                />
                <FieldError>{errorFor("address.locality")}</FieldError>
            </Field>

            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-3" data-invalid={isInvalid("address.address") ? "true" : undefined}>
                <FieldLabel htmlFor="establishment-address">Dirección</FieldLabel>
                <Input kind="direccion"
                    id="establishment-address"
                    placeholder="Agregar"
                    // TESTABLECIMIENTO.DIRECCION es VARCHAR(150).
                    maxLength={150}
                    value={value.address}
                    aria-invalid={isInvalid("address.address")}
                    onChange={(event) => onChange({ ...value, address: toDireccionInput(event.target.value, 150) })}
                />
                <FieldError>{errorFor("address.address")}</FieldError>
            </Field>
        </div>
    )
}
