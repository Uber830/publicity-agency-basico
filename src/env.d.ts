/// <reference types="astro/client" />

/**
 * TypeScript no conoce los archivos `.astro`. Esta declaración permite que
 * el type-check de Vite+ (tsrs) y el editor resuelvan los componentes que
 * importan las pruebas de vistas.
 */
declare module "*.astro" {
  const componente: import("astro/runtime/server/index.js").AstroComponentFactory;
  export default componente;
}
