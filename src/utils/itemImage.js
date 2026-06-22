import isBrowser from "./isBrowser";

export default function itemImage(index) {
  if (!index) return null;
  if (isBrowser()) return `https://atmusbr.github.io/inventory/${index}.png`;
  return `nui://vrp/config/inventory/${index}.png`;
}
