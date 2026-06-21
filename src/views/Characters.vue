<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useSettings } from "@stores/settings";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";

import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Character from "@components/Character.vue";
import User from "@icons/User.vue";
import Search from "@icons/Search.vue";

const router = useRouter();
const settings = useSettings();

const search = ref("");
const loading = ref(true);
const list = ref([]);
const selected = ref(0);

const filtered = computed(() =>
  list.value
    .filter(
      (c) =>
        !search.value ||
        c.Name.toLowerCase().includes(search.value.toLowerCase()) ||
        c.Passport.toString().includes(search.value),
    )
    .sort((a, b) => a.Passport - b.Passport),
);

const selectChar = (passport) => {
  if (selected.value !== passport) selected.value = passport;
};

onMounted(() => {
  if (settings.admin) {
    loading.value = true;
    if (settings.permissions.Characters.View)
      fetchNui("Characters")
        .then((data) => {
          if (data) list.value = data;
        })
        .finally(() => (loading.value = false));
    else router.push({ name: "Tickets" });
  } else {
    router.push({ name: "Blank" });
  }
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageTitle :icon="User" title="Jogadores" />
    <div class="flex-1 overflow-hidden flex items-stretch gap-6">
      <div class="flex flex-col gap-2 w-96 min-w-96 overflow-hidden">
        <div class="relative">
          <Search
            class="absolute top-1/2 right-3 -translate-y-1/2 z-10 pointer-events-none size-5 text-white/50"
          />
          <input
            v-model="search"
            type="text"
            :class="[
              'relative z-0 w-full bg-white/[0.025] rounded-md ring-1 ring-white/5 py-2 px-4 transition',
              theme.grayscale ? 'focus:ring-wihte' : 'focus:ring-main',
            ]"
            placeholder="Pesquisar..."
          />
        </div>
        <Container
          class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2 p-2"
        >
          <Loading v-if="loading" text="Buscando jogadores..." />
          <Empty
            v-else-if="filtered.length <= 0"
            text="Nenhum personagem encontrado."
          />
          <div
            v-else
            v-for="(char, index) in filtered"
            :key="index"
            :class="[
              'flex items-center gap-2 p-2 rounded-md transition-colors',
              selected === char.Passport
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'hover:bg-white/15 cursor-pointer',
            ]"
            @click="selectChar(char.Passport)"
          >
            <div
              :class="[
                'text-xs rounded py-1 px-2 transition-colors',
                selected === char.Passport
                  ? theme.grayscale
                    ? 'bg-from/10'
                    : 'bg-white/20'
                  : 'bg-white/10',
              ]"
            >
              #{{ char.Passport }}
            </div>
            <div class="truncate">{{ char.Name }}</div>
          </div>
        </Container>
      </div>
      <div class="flex-1 overflow-hidden">
        <Character :passport="selected" />
      </div>
    </div>
  </div>
</template>
