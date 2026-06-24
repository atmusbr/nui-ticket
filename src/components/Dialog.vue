<script setup>
import { ref, inject, provide, watch, nextTick } from "vue";
import { onClickOutside } from "@vueuse/core";
import { theme } from "@stores/theme";
import Close from "@icons/Close.vue";
import Spinner from "@icons/Spinner.vue";

const props = defineProps({
  show: { type: Boolean },
  confirmText: { default: "Ok" },
  title: {},
  icon: {},
  loading: { type: Boolean },
});

const emit = defineEmits(["close", "confirm"]);

const dialogRef = ref(null);
const target = ref(null);
const ignore = [];
const popupIgnore = inject("popupIgnore", []);
provide("dialogIgnore", ignore);

const confirm = () => {
  if (!props.loading) emit("confirm");
};
const close = () => {
  if (!props.loading) emit("close");
};

onClickOutside(target, () => close(), { ignore });

watch(
  () => props.show,
  async (value) => {
    await nextTick();
    if (
      value &&
      dialogRef.value &&
      popupIgnore &&
      !popupIgnore.includes(dialogRef.value)
    )
      popupIgnore.push(dialogRef.value);
  },
);
</script>

<template>
  <Teleport to="body">
    <Transition name="fade" appear>
      <div
        v-if="show"
        class="fixed top-0 left-0 w-full h-full flex items-center justify-center z-[9994] bg-default bg-opacity-80"
      ></div>
    </Transition>
    <Transition name="zoom" appear>
      <div
        v-if="show"
        ref="dialogRef"
        class="fixed top-0 left-0 w-full h-full flex items-center justify-center p-8 z-[9995]"
      >
        <div
          ref="target"
          class="bg-from/80 p-7 rounded-2xl shadow-sm flex flex-col w-[35rem] backdrop-blur-sm"
        >
          <div
            class="overflow-hidden rounded-lg bg-white/[0.025] ring-1 ring-white/5 p-5 px-7 flex items-center justify-between mb-8"
          >
            <div class="flex items-center gap-4">
              <component
                :is="icon"
                class="w-5 h-5 min-w-max"
                :class="[theme.grayscale ? 'text-white/50' : 'text-main']"
              />
              <p class="font-extrabold text-lg">{{ title }}</p>
            </div>
            <Close
              class="w-4 h-4 text-white/20 min-w-max transition-colors hover:text-white/50 cursor-pointer"
              @click="close"
            />
          </div>
          <slot />
          <div class="w-full flex flex-col items-center text-center mt-8">
            <button
              class="rounded-lg py-3 px-16 flex items-center gap-2 transition-colors"
              :class="[
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300 disabled:bg-white/50 disabled:hover:bg-white/50'
                  : 'bg-main hover:bg-mainHover text-mainText disabled:bg-main/50 disabled:hover:bg-main/50 disabled:text-mainText/50',
              ]"
              :disabled="loading"
              @click="confirm"
            >
              <Spinner v-if="loading" class="size-5 min-w-5" />
              <p>{{ confirmText }}</p>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
