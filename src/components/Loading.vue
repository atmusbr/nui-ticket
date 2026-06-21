<script setup>
import Spinner from "@icons/Spinner.vue";

defineProps({
  text: { default: "Carregando" },
});
</script>

<template>
  <div
    class="size-full flex flex-col items-center justify-center gap-4 text-white/50"
  >
    <Spinner class="size-10" />
    <p>{{ text }}</p>
  </div>
</template>
