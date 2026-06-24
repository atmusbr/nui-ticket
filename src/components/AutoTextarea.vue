<script setup>
import { ref, computed, watch, onMounted } from "vue";

const props = defineProps({
  modelValue: { default: "" },
  placeholder: { default: "" },
  disabled: { type: Boolean, default: false },
  maxLength: { default: 200 },
});

const emit = defineEmits(["update:modelValue"]);

const editableRef = ref(null);
const focused = ref(false);

const isEmpty = computed(
  () => !props.modelValue || props.modelValue.trim() === "",
);
const length = computed(() => props.modelValue.length);
const nearMax = computed(() => length.value >= 0.9 * props.maxLength);

const onInput = () => {
  if (!editableRef.value) return;
  let text = editableRef.value.innerText || "";
  if (text.length > props.maxLength) {
    text = text.substring(0, props.maxLength);
    editableRef.value.innerText = text;
    const range = document.createRange();
    const selection = window.getSelection();
    range.selectNodeContents(editableRef.value);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
  emit("update:modelValue", text);
};

const onKeydown = (e) => {
  if (!editableRef.value) return;
  const atMax = (editableRef.value.innerText || "").length >= props.maxLength;
  if (e.ctrlKey || e.metaKey) return;
  if (
    atMax &&
    ![
      "Backspace",
      "Delete",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
      "Tab",
      "Enter",
      "Escape",
    ].includes(e.key)
  )
    e.preventDefault();
};

watch(
  () => props.modelValue,
  (v) => {
    if (!editableRef.value) return;
    if ((editableRef.value.innerText || "") !== v)
      editableRef.value.innerText = v;
  },
);

onMounted(() => {
  if (editableRef.value && props.modelValue)
    editableRef.value.innerText = props.modelValue;
});
</script>

<template>
  <div class="w-full relative">
    <div
      ref="editableRef"
      :contenteditable="!disabled"
      class="relative w-full min-h-12 max-h-36 overflow-hidden overflow-y-auto scrollbar-hide py-3 px-4 break-words whitespace-pre-wrap hyphens-auto [word-wrap:break-word] [word-break:break-word] disabled:cursor-not-allowed disabled:user-select-none"
      :class="{ 'is-empty': isEmpty }"
      :disabled="disabled"
      :data-placeholder="placeholder"
      @input="onInput"
      @focus="focused = true"
      @blur="focused = false"
      @keydown="onKeydown"
    ></div>
    <div
      v-if="nearMax"
      class="absolute bottom-1 right-1 flex justify-end text-2xs"
      :class="nearMax ? 'text-red-400' : 'text-white/50'"
    >
      {{ length }}/{{ maxLength }}
    </div>
  </div>
</template>

<style scoped>
.is-empty:not(:focus):before {
  content: attr(data-placeholder);
  color: #ffffff80;
  pointer-events: none;
}
</style>
