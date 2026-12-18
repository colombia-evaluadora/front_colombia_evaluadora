import { useState } from "react"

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
import { useDepartmentsQuery, useMunicipalitiesQuery } from "@/features/establishment/institution/api/query/use-municipalities"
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
    const { data: departments = [] } = useDepartmentsQuery()
    const { data: municipalities = [] } = useMunicipalitiesQuery()
    const { data: zones = [] } = useCatalogQuery<CatalogItem>(CATALOGS.ZONES)
    // Cascada Departamento → Municipio (lista valor MUNICIPIO cuelga de
    // DEPARTAMENTO). El departamento no se guarda: sale del municipio elegido,
    // y solo hace falta en estado mientras todavía no hay municipio.
    const [pickedDepartmentId, setPickedDepartmentId] = useState<number | null>(null)
    // El municipio que llega del detalle del establecimiento no trae su departamento:
    // se toma del catálogo, donde cada municipio lleva su valor padre.
    const savedDepartmentId =
        value.municipality?.department?.id ||
        municipalities.find((municipality) => municipality.id === value.municipality?.id)?.department.id
    const departmentId = savedDepartmentId || pickedDepartmentId
    const departmentItems = departments.map((department) => ({ value: department.id, label: department.name }))
    const municipalityItems = municipalities
        .filter((municipality) => !departmentId || municipality.department.id === departmentId)
        .map((municipality) => ({ value: municipality.id, label: municipality.name }))

    // Doce columnas: Departamento, Municipio y Zona arriba; la segunda fila deja la comuna angosta.
    return (
        <div className="grid grid-cols-1 gap-x-4 gap-y-3 md:grid-cols-12">
            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-4">
                <FieldLabel htmlFor="establishment-departamento">Departamento*</FieldLabel>
                <ComboboxField
                    value={departmentId}
                    onValueChange={(selectedValue) => {
                        const next = typeof selectedValue === "number" ? selectedValue : null
                        setPickedDepartmentId(next)
                        // Cambiar de departamento descarta el municipio de otro.
                        if (value.municipality && value.municipality.department?.id !== next) {
                            onChange({ ...value, municipality: null })
                        }
                    }}
                    items={toSelectItemsMap(departmentItems)}
                >
                    <ComboboxFieldTrigger id="establishment-departamento">
                        <ComboboxFieldValue placeholder="Seleccione" />
                    </ComboboxFieldTrigger>
                    <ComboboxFieldContent>
                        {departmentItems.map((item) => (
                            <ComboboxFieldItem key={item.value} value={item.value}>
                                {item.label}
                            </ComboboxFieldItem>
                        ))}
                    </ComboboxFieldContent>
                </ComboboxField>
            </Field>

            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-4" data-invalid={isInvalid("address.municipality") ? "true" : undefined}>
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
                    <ComboboxFieldTrigger id="establishment-municipio" aria-invalid={isInvalid("address.municipality")} disabled={!departmentId}>
                        <ComboboxFieldValue placeholder="Seleccione" />
                    </ComboboxFieldTrigger>
                    <ComboboxFieldContent>
                        {municipalityItems.map((item) => (
                            <ComboboxFieldItem key={item.value} value={item.value}>
                                {item.label}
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
                className="w-full md:col-span-4"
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

            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-2" data-invalid={isInvalid("address.commune") ? "true" : undefined}>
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

            <Field orientation="vertical" variant="outlined" className="w-full md:col-span-4" data-invalid={isInvalid("address.address") ? "true" : undefined}>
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
