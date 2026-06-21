/**
 * Formatadores numéricos cacheados. Construir `Intl.NumberFormat` é caro; reusar
 * a mesma instância evita recriá-la a cada render de célula em grids/listas. A
 * string formatada é idêntica à de `new Intl.NumberFormat("pt-BR")`.
 */
const numberFormatter = new Intl.NumberFormat("pt-BR");

/**
 * @param {number} value
 * @returns {string}
 */
export const formatNumber = (value) => numberFormatter.format(value);
