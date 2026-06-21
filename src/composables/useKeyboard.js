import { onMounted, onBeforeUnmount } from "vue";

const keydownHandlers = new Map();
const keyupHandlers = new Map();
let keydownCount = 0;
let keyupCount = 0;

function dispatchKeydown(event) {
  const arr = keydownHandlers.get(event.key.toLowerCase());
  if (arr) arr.forEach((fn) => fn(event));
}

function dispatchKeyup(event) {
  const arr = keyupHandlers.get(event.key.toLowerCase());
  if (arr) arr.forEach((fn) => fn(event));
}

/**
 * Registra um handler global de teclado. Auto-remove no unmount.
 * @param {string} key - Nome da tecla (ex.: "Escape").
 * @param {(event: KeyboardEvent) => void} callback
 * @param {boolean} [keyup=false] - Escutar `keyup` em vez de `keydown`.
 */
export function useKeyboard(key, callback, keyup = false) {
  const handlers = keyup ? keyupHandlers : keydownHandlers;
  const eventName = keyup ? "keyup" : "keydown";
  const dispatcher = keyup ? dispatchKeyup : dispatchKeydown;
  let registered = false;

  onMounted(() => {
    const k = key.toLowerCase();
    if (!handlers.has(k)) handlers.set(k, []);
    handlers.get(k).push(callback);
    registered = true;
    if (keyup) {
      keyupCount++;
      if (keyupCount === 1) window.addEventListener(eventName, dispatcher);
    } else {
      keydownCount++;
      if (keydownCount === 1) window.addEventListener(eventName, dispatcher);
    }
  });

  onBeforeUnmount(() => {
    if (!registered) return;
    const k = key.toLowerCase();
    const arr = handlers.get(k);
    if (!arr) return;
    const i = arr.indexOf(callback);
    if (i !== -1) arr.splice(i, 1);
    if (arr.length === 0) handlers.delete(k);
    if (keyup) {
      keyupCount--;
      if (keyupCount <= 0) {
        window.removeEventListener(eventName, dispatcher);
        keyupCount = 0;
      }
    } else {
      keydownCount--;
      if (keydownCount <= 0) {
        window.removeEventListener(eventName, dispatcher);
        keydownCount = 0;
      }
    }
    registered = false;
  });
}
