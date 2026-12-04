import type { SeedBrand } from "../data/seed";

export type Brand = SeedBrand & {
  claim: string;
  telefonoHref: string;
  direccionCorta: string;
  whatsappMensaje: string;
  anio: string;
};

/** Normaliza la marca que llega de la base de datos (puede venir parcial). */
export function normalizeBrand(raw: Partial<Brand> | null | undefined): Brand {
  return {
    nombre: raw?.nombre ?? "Básico",
    nombreCorto: raw?.nombreCorto ?? raw?.nombre ?? "Básico",
    claim: raw?.claim ?? "Todo lo que tu marca necesita, impreso con precisión de taller.",
    telefono: raw?.telefono ?? "",
    telefonoHref: raw?.telefonoHref ?? "",
    whatsapp: raw?.whatsapp ?? "",
    whatsappTexto: raw?.whatsappTexto ?? "",
    email: raw?.email ?? "",
    direccion: raw?.direccion ?? "",
    direccionCorta: raw?.direccionCorta ?? "",
    horario: raw?.horario ?? "",
    instagram: raw?.instagram ?? "",
    facebook: raw?.facebook ?? "",
    whatsappMensaje: raw?.whatsappMensaje ?? "",
    anio: raw?.anio ?? String(new Date().getFullYear()),
  };
}
