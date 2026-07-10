import isBrowser from "./isBrowser";

export default function itemImage(index) {
  if (!index) return null;
  if (isBrowser()) return `https://cdn.atmus.dev.br/inventory/${index}.webp`;
  return `nui://vrp/config/inventory/${index}.webp`;
}
