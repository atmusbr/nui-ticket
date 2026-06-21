import { ref } from "vue";

/**
 * Estado reativo de tema. Preenchido por `registerTheme`:
 * - `grayscale` quando a cor principal é dessaturada;
 * - `currency`, `groups` (variáveis textuais vindas do server).
 */
export const theme = ref({});
