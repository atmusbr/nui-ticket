<script setup>
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useSettings } from "@stores/settings";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import registerTheme from "@utils/registerTheme";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";

import Container from "@components/Container.vue";
import Toasts from "@components/Toasts.vue";
import MenuLink from "@components/MenuLink.vue";
import Scribble from "@icons/Scribble.vue";
import HomeIcon from "@icons/Home.vue";
import User from "@icons/User.vue";
import TicketIcon from "@icons/Ticket.vue";
import ServerIcon from "@icons/Server.vue";

const router = useRouter();
const settings = useSettings();

const onAvatarError = (e) => {
  e.target.src = "./images/user.svg";
};

useNuiEvent("OpenTickets", (e) => {
  settings.admin = false;
  router.push({ name: "UserTickets" });
  settings.player.Name = e.Player.Name;
  settings.player.Passport = e.Player.Passport;
  settings.display = true;
  fetchNui("Avatar", undefined, "mugshot").then((avatar) => {
    if (avatar) settings.player.Avatar = avatar;
  });
});

useNuiEvent("OpenAdmin", (e) => {
  settings.admin = true;
  if (e.Permissions.Characters.View || e.Permissions.Tickets) {
    router.push({ name: "Home" });
    settings.player.Name = e.Player.Name;
    settings.player.Passport = e.Player.Passport;
    settings.permissions = e.Permissions;
    settings.display = true;
    fetchNui("Avatar", undefined, "mugshot").then((avatar) => {
      if (avatar) settings.player.Avatar = avatar;
    });
  } else {
    settings.close();
  }
});

useNuiEvent("Notify", (e) => {
  const { Title, Message, Type } = e;
  notify({ type: Type, title: Title, text: Message });
});

useNuiEvent("Close", () => {
  settings.display = false;
});

useKeyboard("Escape", () => {
  if (settings.display) settings.close();
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    currency: { variable: "currency", default: "$" },
    groups: { variable: "groups", default: {} },
    items: { variable: "items", default: {} },
  });
  fetchNui("Config").then((config) => {
    if (config) {
      settings.categories = config.Categories;
      settings.baseMode = config.BaseMode;
      settings.cooldownMessages = config.Cooldown;
    }
  });
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <Toasts />
    <Transition name="fade">
      <div
        v-if="settings.display"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Scribble
            class="absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5"
            :class="theme.grayscale ? 'text-white' : 'text-main'"
          />
          <div
            class="absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40"
            :class="
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle'
            "
          ></div>
          <Scribble
            class="absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]"
            :class="theme.grayscale ? 'text-white opacity-50' : 'text-main'"
          />
          <div
            class="absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20"
            :class="
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle'
            "
          ></div>
          <Scribble
            class="absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5"
            :class="theme.grayscale ? 'text-white' : 'text-main'"
          />
          <div
            class="absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40"
            :class="
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle'
            "
          ></div>
          <Scribble
            class="absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]"
            :class="theme.grayscale ? 'text-white opacity-50' : 'text-main'"
          />
          <div
            class="absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20"
            :class="
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle'
            "
          ></div>
        </div>
      </div>
    </Transition>
    <Transition name="zoom">
      <div
        v-if="settings.display"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex flex-col gap-4 bg-from/90 ring-1 ring-white/10"
      >
        <div class="relative flex-1">
          <router-view v-slot="{ Component }">
            <Transition name="fade">
              <component
                :is="Component"
                class="absolute top-0 left-0 size-full"
              />
            </Transition>
          </router-view>
        </div>
        <Container class="flex items-center justify-between p-4">
          <div class="flex items-center gap-4 overflow-hidden">
            <div class="w-12 h-12">
              <img
                :src="settings.player.Avatar ?? './images/user.svg'"
                class="size-full rounded-full object-contain object-center"
                @error="onAvatarError"
              />
            </div>
            <div class="flex flex-col overflow-hidden">
              <p class="text-sm text-white/50">Olá, seja bem-vindo(a)</p>
              <p class="font-semibold truncate">{{ settings.player.Name }}</p>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <template v-if="settings.admin">
              <MenuLink :icon="HomeIcon" title="Dashboard" name="Home" />
              <MenuLink
                v-if="settings.permissions.Characters.View"
                :icon="User"
                title="Jogadores"
                name="Characters"
              />
              <MenuLink
                v-if="settings.permissions.Tickets"
                :icon="TicketIcon"
                title="Atendimento"
                name="Tickets"
              />
              <MenuLink
                v-if="settings.permissions.Server"
                :icon="ServerIcon"
                title="Servidor"
                name="Server"
              />
            </template>
            <MenuLink
              v-else
              :icon="TicketIcon"
              title="Meus atendimentos"
              name="UserTickets"
            />
          </div>
        </Container>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.stripes {
  background-image: repeating-linear-gradient(
    -45deg,
    rgb(var(--main) / 0.2),
    rgb(var(--main) / 0.2) 0.375rem,
    transparent 0.375rem,
    transparent 0.75rem
  );
}
</style>
