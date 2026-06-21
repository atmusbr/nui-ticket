import { nextTick } from "vue";

/** Cria o elemento flutuante do tooltip. */
function createTooltip(text) {
  const el = document.createElement("div");
  el.className =
    "fixed z-[9999] px-3 py-1 text-sm text-white bg-from/90 ring-1 ring-white/10 rounded-md whitespace-nowrap pointer-events-none opacity-0 transition-all duration-200";
  el.textContent = text;
  document.body.appendChild(el);
  return el;
}

/** Posiciona o tooltip acima do alvo (cai para baixo se não couber). */
function position(target, tooltip) {
  const t = target.getBoundingClientRect();
  const r = tooltip.getBoundingClientRect();

  let left = t.left + t.width / 2 - r.width / 2;
  let top = t.top - r.height - 2;

  if (left < 2) left = 2;
  if (left + r.width > window.innerWidth - 2)
    left = window.innerWidth - r.width - 2;
  if (top < 2) top = t.bottom + 2;

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

async function show(el) {
  if (!el._tooltipInstance) return;
  const { tooltip } = el._tooltipInstance;
  tooltip.style.opacity = "1";
  await nextTick();
  position(el, tooltip);
}

function hide(el) {
  if (!el._tooltipInstance) return;
  const { tooltip, timeoutId } = el._tooltipInstance;
  if (timeoutId) {
    clearTimeout(timeoutId);
    el._tooltipInstance.timeoutId = null;
  }
  tooltip.style.opacity = "0";
}

/**
 * Diretiva `v-tooltip`. Aceita uma string (texto) ou `{ text, delay }`.
 */
export default {
  mounted(el, binding) {
    const options =
      typeof binding.value === "string"
        ? { text: binding.value, delay: 50 }
        : { delay: 50, ...binding.value };

    if (!options.text) return;

    const tooltip = createTooltip(options.text);

    const onEnter = () => {
      if (el._tooltipInstance?.timeoutId)
        clearTimeout(el._tooltipInstance.timeoutId);
      el._tooltipInstance.timeoutId = window.setTimeout(() => {
        show(el);
      }, options.delay);
    };
    const onLeave = () => hide(el);

    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);

    el._tooltipInstance = {
      tooltip,
      timeoutId: null,
      cleanup: () => {
        el.removeEventListener("mouseenter", onEnter);
        el.removeEventListener("mouseleave", onLeave);
        if (tooltip.parentNode) document.body.removeChild(tooltip);
        if (el._tooltipInstance?.timeoutId)
          clearTimeout(el._tooltipInstance.timeoutId);
      },
    };
  },

  updated(el, binding) {
    if (!el._tooltipInstance) return;
    const options =
      typeof binding.value === "string"
        ? { text: binding.value }
        : { ...binding.value };
    el._tooltipInstance.tooltip.textContent = options.text;
  },

  unmounted(el) {
    if (el._tooltipInstance) {
      el._tooltipInstance.cleanup();
      delete el._tooltipInstance;
    }
  },
};
