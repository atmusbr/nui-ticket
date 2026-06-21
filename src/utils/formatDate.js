/**
 * Formata um timestamp (segundos) ou `Date` em `DD/MM/YYYY HH:MM:SS`.
 * @param {number|Date} value
 * @returns {string}
 */
export default function formatDate(value) {
  if (!value) return "";

  let date;
  if (typeof value === "number") {
    date = new Date(value * 1000);
  } else if (value instanceof Date) {
    date = value;
  } else {
    throw new Error("O argumento deve ser um timestamp ou um objeto Date.");
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}
