import { useState } from "react";

type Errors<T> = {
    [K in keyof T]?: boolean;
};

const REQUIRED_FIELDS = [
    "tiempoDeEntrega",
    "tipoDeServicio",
    "proyecto_id",
    "analisis",
    "totalSinIgv",
    "igv",
    "totalConIgv",
] as const;

const isEmpty = (value: any): boolean => {
    // null o undefined → vacío
    if (value === null || value === undefined) return true;

    // string vacío o solo espacios
    if (typeof value === "string") {
        return value.trim() === "";
    }

    // array vacío
    if (Array.isArray(value)) {
        return value.length === 0;
    }

    // objeto vacío
    if (typeof value === "object") {
        return Object.keys(value).length === 0;
    }

    // number y boolean → válidos (0 y false NO son error)
    return false;
};

const FIELD_LABELS: Record<string, string> = {
    tiempoDeEntrega: "detalles del servicio",
    tipoDeServicio: "servicio",
    proyecto_id: "proyecto seleccionado",
    analisis: "al menos un análisis",
    totalSinIgv: "total sin IGV",
    igv: "IGV",
    totalConIgv: "total con IGV",
};

export const missingQuotationFields = (form: Record<string, any>): string[] => {
    const missing = REQUIRED_FIELDS.filter((field) => isEmpty(form[field])).map((field) => FIELD_LABELS[field]);
    if (Array.isArray(form.analisis) && form.analisis.length && form.analisis.some((row: any) =>
        !(row.parametro_id?._id || row.parametro_id) || !Number.isFinite(Number(row.cantidad)) || Number(row.cantidad) <= 0 ||
        row.precio === "" || row.precio == null || !Number.isFinite(Number(row.precio)) || Number(row.precio) < 0
    )) missing.push("parámetro, precio y cantidad válida en cada análisis");
    return missing;
};

export const useValidation = <T extends Record<string, any>>() => {
    const [errors, setErrors] = useState<Errors<T>>({});

    const validateForm = (form: T): boolean => {
        const newErrors: Errors<T> = {};

        REQUIRED_FIELDS.forEach((field) => {
            if (isEmpty(form[field])) {
                newErrors[field as keyof T] = true;
            }
        });

        setErrors(newErrors);

        return missingQuotationFields(form).length === 0;
    };

    return {
        errors,
        validateForm,
    };
};
