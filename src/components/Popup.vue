<script setup>
import { ref, provide } from "vue";
import { onClickOutside } from "@vueuse/core";
import { theme } from "@stores/theme";
import Close from "@icons/Close.vue";

defineProps({
  show: { type: Boolean },
});

const emit = defineEmits(["close"]);

const target = ref(null);
const ignore = [];
provide("popupIgnore", ignore);

const close = () => emit("close");

onClickOutside(target, () => close(), { ignore });
</script>

<template>
  <Teleport to="body">
    <Transition name="fade" appear>
      <div
        v-if="show"
        class="fixed top-0 left-0 size-full flex items-center justify-center z-[9990] bg-default bg-opacity-80"
      ></div>
    </Transition>
    <Transition name="zoom" appear>
      <div
        v-if="show"
        class="fixed top-0 left-0 size-full flex items-center justify-center p-8 z-[9991]"
      >
        <div
          ref="target"
          class="relative bg-from/80 p-7 rounded-2xl shadow-sm flex flex-col w-[60rem] h-[37rem] backdrop-blur-sm"
        >
          <button
            class="absolute top-0 right-0 translate-x-1/2 -translate-y-1/2 flex items-center justify-center p-1 rounded-md transition-colors"
            :class="
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main text-mainText hover:bg-mainHover'
            "
            @click="close"
          >
            <Close class="w-4 h-4 min-w-max" />
          </button>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
