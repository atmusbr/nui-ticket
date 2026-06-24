<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  onUnmounted,
  nextTick,
  inject,
} from "vue";
import { useWindowSize, useElementBounding } from "@vueuse/core";
import { theme } from "@stores/theme";
import Selector from "@icons/Selector.vue";
import Spinner from "@icons/Spinner.vue";

const props = defineProps({
  disabled: { type: Boolean, default: false },
  options: { default: () => [] },
  placeholder: { default: "Selecione uma opção" },
  searchPlaceholder: {},
  params: { default: () => [] },
  hideSearch: { type: Boolean },
  modelValue: {},
  sort: {
    type: Function,
    default: (a, b) => a.Label.localeCompare(b.Label),
  },
  required: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);

const inputSearch = ref(null);
const loading = ref(false);
const localOptions = ref(props.options || []);
const search = ref("");
const selected = ref(null);
const open = ref(false);
const selectRef = ref(null);
const dropdownRef = ref(null);
const dialogIgnore = inject("dialogIgnore", []);
const popupIgnore = inject("popupIgnore", []);

const selectByValue = (value) => {
  if (value == null) {
    selected.value = null;
    return;
  }
  const found = localOptions.value.find((o) => o.Value === value);
  selected.value = found || null;
};

watch(
  () => props.modelValue,
  (v) => {
    if (v !== undefined) selectByValue(v);
  },
  { immediate: true },
);
watch(
  () => props.options,
  (v) => {
    localOptions.value = [...v];
  },
);

const isSelected = (option) =>
  selected.value && selected.value.Value == option.Value;

const filtered = computed(() =>
  localOptions.value.filter((o) =>
    o.Label.toLowerCase().includes(search.value),
  ),
);

const sortedOptions = computed(() =>
  [...(props.options ? filtered.value : localOptions.value)].sort(props.sort),
);

const { width: winW, height: winH } = useWindowSize();
const { top, bottom, left, width } = useElementBounding(selectRef);
const dropdownStyle = ref({});

const updatePosition = () => {
  if (!selectRef.value) return;
  const rect = selectRef.value.getBoundingClientRect();
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const spaceBelow = vh - rect.bottom;
  const spaceAbove = rect.top;
  const count = filtered.value.length;
  const itemHeight = 32;
  const padding = 16;
  const maxVisible = 6;
  const estimated =
    ((!props.hideSearch && count > 7) || search.value ? 40 : 0) +
    Math.min(count, maxVisible) * itemHeight +
    padding;
  const height = Math.min(estimated, 256);
  const openUpward = spaceBelow < height + 16 && spaceAbove >= height + 16;

  let topPos;
  let leftPos = rect.left;
  if (openUpward) {
    topPos = rect.top - height - 8;
    if (topPos < 0) topPos = 8;
  } else {
    topPos = rect.bottom + 8;
    if (topPos + height > vh) topPos = vh - height - 8;
  }
  if (leftPos + rect.width > vw) leftPos = vw - rect.width - 8;
  if (leftPos < 0) leftPos = 8;

  dropdownStyle.value = {
    position: "fixed",
    top: `${Math.max(0, topPos)}px`,
    left: `${Math.max(0, leftPos)}px`,
    width: `${rect.width}px`,
    zIndex: "9999",
  };
};

const toggle = async (e) => {
  if (
    !props.disabled &&
    e.currentTarget instanceof HTMLElement &&
    e.currentTarget.id != "remove-item"
  ) {
    open.value = !open.value;
    if (open.value) {
      await nextTick();
      updatePosition();
    }
  }
};

const select = (option) => {
  selected.value = option;
  open.value = false;
  emit("update:modelValue", option.Value);
};

const onMousedown = (e) => {
  if (
    e.target instanceof Node &&
    selectRef.value &&
    dropdownRef.value &&
    !selectRef.value.contains(e.target) &&
    !dropdownRef.value.contains(e.target)
  ) {
    open.value = false;
    document.body.style.overflowX = "";
  }
};

onMounted(() => {
  if (props.modelValue !== undefined) selectByValue(props.modelValue);
  document.addEventListener("mousedown", onMousedown);
});

onUnmounted(() => {
  document.removeEventListener("mousedown", onMousedown);
  document.body.style.overflowX = "";
  const el = dropdownRef.value;
  if (el) {
    const a = dialogIgnore.indexOf(el);
    if (a !== -1) dialogIgnore.splice(a, 1);
    const b = popupIgnore.indexOf(el);
    if (b !== -1) popupIgnore.splice(b, 1);
  }
});

watch([winW, winH, top, bottom, left, width], () => {
  if (open.value) updatePosition();
});

watch(open, async (value) => {
  await nextTick();
  const el = dropdownRef.value;
  if (el) {
    if (value) {
      document.body.style.overflowX = "hidden";
      dialogIgnore.push(el);
      popupIgnore.push(el);
      updatePosition();
      if (!props.hideSearch && inputSearch.value) inputSearch.value.focus();
    } else {
      document.body.style.overflowX = "";
      const a = dialogIgnore.indexOf(el);
      if (a !== -1) dialogIgnore.splice(a, 1);
      const b = popupIgnore.indexOf(el);
      if (b !== -1) popupIgnore.splice(b, 1);
    }
    search.value = "";
  }
});
</script>

<template>
  <div ref="selectRef" class="w-full relative">
    <div
      class="relative z-0 w-full ring-1 bg-white/[0.025] rounded-md pl-3 h-12 transition flex items-center"
      :class="[
        open ? (theme.grayscale ? 'ring-white' : 'ring-main') : 'ring-white/5',
        disabled ? '' : 'cursor-pointer',
      ]"
      @click="toggle"
    >
      <div
        class="w-full pr-10 truncate"
        :class="{
          'text-white/50':
            !selected || Array.isArray(selected) || !selected.Label,
        }"
      >
        {{
          selected && !Array.isArray(selected) && selected.Label
            ? selected.Label
            : placeholder
        }}
      </div>
      <div class="absolute inset-y-0 right-0 flex items-center pl-2 pr-4">
        <Selector class="size-4 text-white/50" aria-hidden="true" />
      </div>
    </div>
    <Transition name="fade-down" mode="out-in">
      <Teleport v-if="open" to="body">
        <div
          ref="dropdownRef"
          :style="dropdownStyle"
          class="bg-from ring-1 p-2 ring-white/5 after:absolute after:top-0 after:left-0 after:w-full after:h-full after:bg-white/[0.025] after:z-0 space-y-1 animate-fade-in rounded-lg flex flex-col items-stretch max-h-64"
        >
          <div v-if="(!hideSearch && filtered.length > 7) || search">
            <input
              ref="inputSearch"
              v-model="search"
              type="text"
              class="relative z-10 w-full bg-white/[0.025] ring-1 ring-white/5 rounded-md py-1.5 px-3 placeholder:text-white/50"
              :placeholder="searchPlaceholder"
            />
          </div>
          <div
            v-if="loading"
            class="w-full h-24 flex items-center justify-center text-center gap-4 text-white/50"
          >
            <Spinner class="w-6 h-6 min-w-6" />
            <p>Buscando</p>
          </div>
          <div
            v-else-if="
              search && (options ? filtered : localOptions).length <= 0
            "
            class="w-full h-24 flex items-center justify-center text-center text-white/50"
          >
            Nada encontrado
          </div>
          <div
            v-else
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-0.5"
          >
            <div
              v-for="(option, index) in sortedOptions"
              :key="index"
              @click="select(option)"
              :class="[
                'relative z-10 rounded-md py-1.5 px-3 cursor-pointer ring-1 transition truncate',
                isSelected(option)
                  ? theme.grayscale
                    ? 'bg-white text-from ring-white'
                    : 'bg-main ring-main text-mainText'
                  : theme.grayscale
                    ? 'text-white/50 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                    : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white',
              ]"
            >
              {{ option.Label }}
            </div>
          </div>
        </div>
      </Teleport>
    </Transition>
  </div>
</template>
