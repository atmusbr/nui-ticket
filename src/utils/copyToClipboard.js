/**
 * Copia `text` para a área de transferência usando um `<textarea>` temporário
 * (compatível com NUI). Marca `state.value[key] = true` por 1,5s para feedback.
 *
 * @param {string|number} key - Chave usada no objeto de estado de feedback.
 * @param {string|number} text - Conteúdo a ser copiado.
 * @param {import('vue').Ref<Record<string, boolean>>} state - Ref reativo de feedback.
 * @returns {Promise<boolean>}
 */
export default async function copyToClipboard(key, text, state) {
  try {
    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);
    textarea.style.position = "fixed";
    textarea.style.left = "-999999px";
    textarea.style.top = "-999999px";
    textarea.style.opacity = "0";
    textarea.value = text.toString();
    textarea.select();
    textarea.setSelectionRange(0, 99999);

    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);

    if (!ok) return false;

    state.value[key.toString()] = true;
    setTimeout(() => {
      delete state.value[key.toString()];
    }, 1500);

    return true;
  } catch (err) {
    return false;
  }
}
