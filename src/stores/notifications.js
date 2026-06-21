import { reactive } from "vue";

/** Estado reativo das notificações (toasts) exibidas no topo da tela. */
const store = reactive({ id: 0, toasts: [] });

/** Lista reativa de toasts ativos. */
export const toasts = store.toasts;

/**
 * Cria um novo toast. Remove-se automaticamente após `timeout` ms.
 * @param {{ type?: string, title?: string, text?: string, timeout?: number }} options
 */
export const notify = (options) => {
  const { type, title, text, timeout } = options;

  const toast = {
    type: ["amarelo", "verde", "vermelho"].includes(type) ? type : "amarelo",
    title,
    text,
    timeout: (timeout ?? 5000) + 50,
    id: store.id++,
  };

  store.toasts.push(toast);
  setTimeout(() => {
    const i = store.toasts.indexOf(toast);
    if (i > -1) store.toasts.splice(i, 1);
  }, timeout ?? 5000);
};
