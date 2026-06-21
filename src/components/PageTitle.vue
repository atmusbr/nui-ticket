<script setup>
import { theme } from "@stores/theme";
import Container from "@components/Container.vue";

defineProps({
  icon: {},
  title: {},
});
</script>

<template>
  <Container
    class="flex items-center justify-between gap-5 py-4 px-6 h-20 min-h-20"
  >
    <div class="flex items-center gap-3">
      <component
        :is="icon"
        class="w-5 h-5"
        :class="theme.grayscale ? 'text-white/50' : 'text-main'"
      />
      <p class="font-semibold">{{ title }}</p>
    </div>
    <slot name="append" />
  </Container>
</template>
