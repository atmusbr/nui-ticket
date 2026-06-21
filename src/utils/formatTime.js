/**
 * Converte segundos em `HH:MM:SS` (ou `MM:SS` quando `short` é verdadeiro).
 * @param {number} totalSeconds
 * @param {boolean} [short=false]
 * @returns {string}
 */
export default function formatTime(totalSeconds, short) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (short) {
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
