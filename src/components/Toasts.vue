<script setup>
import { toasts } from "@stores/notifications";
import Warning from "@icons/Warning.vue";
import Check from "@icons/Check.vue";
import Close from "@icons/Close.vue";

const color = (type) =>
  type === "verde" ? "#6BC53D" : type === "vermelho" ? "#D84040" : "#F6B91C";
</script>

<template>
  <TransitionGroup
    name="top-center"
    tag="ul"
    class="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 z-[9999] pointer-events-none"
  >
    <li
      v-for="toast in toasts"
      :key="toast.id"
      class="flex items-center gap-4 bg-from/50 px-4 pt-4 pb-5 rounded w-96 min-w-96 max-w-96 relative overflow-hidden"
    >
      <div
        class="size-9 min-w-9 min-h-9 bg-from/50 rounded-sm flex items-center justify-center"
        :style="{ color: color(toast.type) }"
      >
        <Warning v-if="toast.type == 'amarelo'" class="size-6 min-w-max" />
        <Check v-if="toast.type == 'verde'" class="size-6 min-w-max" />
        <Close v-if="toast.type == 'vermelho'" class="size-6 min-w-max" />
      </div>
      <div>
        <h1 class="font-bold">{{ toast.title }}</h1>
        <p
          class="text-sm text-white/50 description"
          :style="{ '--highlight': color(toast.type) }"
          v-html="toast.text"
        ></p>
      </div>
      <div class="absolute bottom-0 left-0 w-full h-1 bg-from/20">
        <div
          class="w-0 h-full animate-progress"
          :style="{
            backgroundColor: color(toast.type),
            '--timeout': `${toast.timeout}ms`,
          }"
        ></div>
      </div>
    </li>
  </TransitionGroup>
</template>
