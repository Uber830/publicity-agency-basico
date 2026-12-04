import { seedBrand, seedProducts, seedServices } from "../../src/data/seed";
import type { Brand, Product, Service } from "../../src/types";

/**
 * Datos de prueba tomados del contenido semilla: son los mismos que ve el
 * sitio cuando la base de datos no está disponible.
 */
export const marca: Brand = seedBrand;
export const productos: Product[] = seedProducts;
export const servicios: Service[] = seedServices;
export const producto: Product = seedProducts[0];
export const servicio: Service = seedServices[0];
export const categorias: string[] = [...new Set(seedProducts.map((item) => item.category))];
