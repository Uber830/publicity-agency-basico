/**
 * Contenido semilla — idéntico al diseño entregado.
 *
 * La fuente de verdad es seed.json: la consume esta aplicación y también
 * scripts/generate-seed-sql.mjs, que genera la migración 0002. Así el
 * catálogo nunca se desincroniza entre el código y la base de datos.
 */
import seed from "./seed.json";
import type { Brand, Product, Service } from "../types";

export const seedProducts = seed.products as Product[];
export const seedServices = seed.services as Service[];
export const seedBrand = seed.brand as Brand;
export const categoryLabels = seed.categoryLabels as Record<string, string>;
export const marqueeItems = seed.marqueeItems as string[];
