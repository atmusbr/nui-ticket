<script setup>
import { ref, watch } from "vue";
import Container from "@components/Container.vue";

const props = defineProps({
  modelValue: {},
  placeholder: {},
  type: {},
  disabled: { type: Boolean },
});

const emit = defineEmits(["update:modelValue"]);

const value = ref(props.modelValue);
watch(
  () => props.modelValue,
  (v) => {
    value.value = v;
  },
);

const onInput = (e) => {
  const target = e.target;
  if (target.value.length > 1000) target.value = target.value.slice(0, 1000);
  emit("update:modelValue", target.value);
};
</script>

<template>
  <Container class="relative pt-2 pb-5 px-4">
    <textarea
      class="w-full h-40 scrollbar-hide bg-transparent resize-none placeholder:text-white/50"
      :placeholder="placeholder"
      :value="value"
      :disabled="disabled"
      @input="onInput"
    ></textarea>
    <p
      class="absolute bottom-3 right-5 text-white/50 text-xs pointer-events-none"
    >
      {{ value.length }}/1000
    </p>
  </Container>
</template>
