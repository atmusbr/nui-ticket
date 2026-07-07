<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useSettings } from "@stores/settings";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import { vMaska } from "maska/vue";

import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import ServerIcon from "@icons/Server.vue";
import Left from "@icons/Left.vue";
import Right from "@icons/Right.vue";

const router = useRouter();
const settings = useSettings();

const loading = ref(true);
const currentWeather = ref("CLEAR");
const clock = ref([0, 0]);
const selectedWeather = ref("CLEAR");
const hourInput = ref("");
const minuteInput = ref("");

const isNight = computed(() => clock.value[0] < 6 || clock.value[0] > 18);

const weathers = [
  "CLEAR",
  "EXTRASUNNY",
  "CLOUDS",
  "OVERCAST",
  "RAIN",
  "CLEARING",
  "THUNDER",
  "SMOG",
  "FOGGY",
  "XMAS",
  "SNOW",
  "SNOWLIGHT",
  "BLIZZARD",
  "HALLOWEEN",
  "NEUTRAL",
  "RAIN_HALLOWEEN",
  "SNOW_HALLOWEEN",
];

const changeWeather = (direction) => {
  const index = weathers.indexOf(selectedWeather.value);
  if (direction === "left") {
    if (index === 0) {
      const w = weathers[weathers.length - 1];
      if (w) selectedWeather.value = w;
    } else {
      const w = weathers[index - 1];
      if (w) selectedWeather.value = w;
    }
  } else if (index === weathers.length - 1) {
    const w = weathers[0];
    selectedWeather.value = w;
  } else {
    const w = weathers[index + 1];
    if (w) selectedWeather.value = w;
  }
};

const applyWeather = () => {
  if (selectedWeather.value !== currentWeather.value)
    fetchNui("SetWeather", { Weather: selectedWeather.value }).then((ok) => {
      if (ok) currentWeather.value = selectedWeather.value;
    });
};

const applyTime = () => {
  const hour = parseInt(hourInput.value.replace(/\D/g, ""));
  const minute = parseInt(minuteInput.value.replace(/\D/g, ""));
  if (
    !isNaN(hour) &&
    !isNaN(minute) &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59 &&
    !(hour === clock.value[0] && minute === clock.value[1])
  )
    fetchNui("SetTime", { Hour: hour, Minute: minute }).then((ok) => {
      if (ok) clock.value = [hour, minute];
    });
};

watch(
  [hourInput, minuteInput],
  () => {
    if (parseInt(hourInput.value.replace(/\D/g, "")) > 23)
      hourInput.value = "23";
    if (parseInt(minuteInput.value.replace(/\D/g, "")) > 59)
      minuteInput.value = "59";
  },
  { immediate: true },
);

onMounted(() => {
  if (settings.admin) {
    loading.value = true;
    fetchNui("Server")
      .then((data) => {
        if (data) {
          selectedWeather.value = data.Weather;
          currentWeather.value = data.Weather;
          clock.value = data.Clock;
          hourInput.value = data.Clock[0].toString().padStart(2, "0");
          minuteInput.value = data.Clock[1].toString().padStart(2, "0");
        }
      })
      .finally(() => (loading.value = false));
  } else {
    router.push({ name: "Blank" });
  }
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <PageTitle :icon="ServerIcon" title="Servidor" />
    <div class="flex-1 overflow-hidden flex items-center">
      <Loading v-if="loading" text="Carregando..." />
      <Container v-else class="relative w-96 h-full rounded-md overflow-hidden">
        <img
          :src="`./images/weather-${isNight ? 'night' : 'day'}.webp`"
          class="masked-image"
        />
        <div class="absolute top-4 left-4 text-gray-900">
          <p class="text-sm font-semibold">Clima e horário</p>
          <p class="text-xs">
            {{ clock[0].toString().padStart(2, "0") }}:{{
              clock[1].toString().padStart(2, "0")
            }}
          </p>
        </div>
        <p class="absolute top-4 right-4 text-xs font-semibold text-gray-900">
          {{ currentWeather }}
        </p>
        <div class="mt-2 p-4 space-y-4">
          <Container class="flex items-center gap-4 py-3.5 px-4">
            <button
              class="p-0.5 text-white/50 transition-colors hover:text-white"
              @click="changeWeather('left')"
            >
              <Left class="size-5 min-w-5" />
            </button>
            <p class="flex-1 text-center truncate">{{ selectedWeather }}</p>
            <button
              class="p-0.5 text-white/50 transition-colors hover:text-white"
              @click="changeWeather('right')"
            >
              <Right class="size-5 min-w-5" />
            </button>
          </Container>
          <button
            :class="[
              'w-full rounded-md p-2 transition-colors',
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main text-mainText hover:bg-mainHover',
            ]"
            @click="applyWeather"
          >
            Definir clima
          </button>
          <Container class="flex items-center">
            <input
              v-maska="'##'"
              v-model="hourInput"
              type="text"
              class="bg-transparent flex-1 py-3.5 px-4 min-w-0 text-center"
            />
            <p>:</p>
            <input
              v-maska="'##'"
              v-model="minuteInput"
              type="text"
              class="bg-transparent flex-1 py-3.5 px-4 min-w-0 text-center"
            />
          </Container>
          <button
            :class="[
              'w-full rounded-md p-2 transition-colors',
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main text-mainText hover:bg-mainHover',
            ]"
            @click="applyTime"
          >
            Definir horário
          </button>
        </div>
      </Container>
    </div>
  </div>
</template>

<style scoped>
.masked-image {
  mask-image: linear-gradient(to bottom, #000 60%, #0000);
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 1) 60%,
    rgba(0, 0, 0, 0)
  );
}
</style>
