<script setup>
import { ref, computed, watch, nextTick, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useSettings } from "@stores/settings";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import formatTime from "@utils/formatTime";
import { notify } from "@stores/notifications";
import { useNuiEvent } from "@composables/useNuiEvent";

import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Select from "@components/Select.vue";

import HomeIcon from "@icons/Home.vue";
import Ticket from "@icons/Ticket.vue";
import Users from "@icons/Users.vue";
import Megaphone from "@icons/Megaphone.vue";
import Revive from "@icons/Revive.vue";
import Send from "@icons/Send.vue";
import Crown from "@icons/Crown.vue";
import Car from "@icons/Car.vue";
import NoSymbol from "@icons/NoSymbol.vue";
import Shield from "@icons/Shield.vue";
import Left from "@icons/Left.vue";
import Right from "@icons/Right.vue";

const router = useRouter();
const settings = useSettings();

const loading = ref(true);
const data = ref(null);
const actionBusy = ref(false);

const announceDialog = ref(false);
const announceText = ref("");
const announceBusy = ref(false);
const healAllDialog = ref(false);
const reviveAllDialog = ref(false);
const clearVehiclesDialog = ref(false);
const kickAllDialog = ref(false);
const kickAllReason = ref("");
const spawnVehDialog = ref(false);
const spawnVehModel = ref("");
const addGroupDialog = ref(false);
const addGroupPassport = ref("");
const addGroupValue = ref("");
const addGroupHierarchy = ref(null);

const availableGroups = computed(() =>
  Object.entries(theme.value.groups ?? {})
    .filter(([, g]) => !g.Block)
    .map(([key, g]) => ({ Label: g.Name || key, Value: key })),
);
const addGroupHierarchies = computed(() =>
  addGroupValue.value && theme.value.groups?.[addGroupValue.value]?.Hierarchy
    ? theme.value.groups[addGroupValue.value].Hierarchy.map((h, i) => ({
        Label: h,
        Value: i + 1,
      }))
    : [],
);

watch(addGroupValue, () => {
  addGroupHierarchy.value = null;
});

const staffMessages = ref([]);
const chatInput = ref("");
const chatBusy = ref(false);
const messagesEl = ref(null);

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesEl.value)
      messagesEl.value.scrollTop = messagesEl.value.scrollHeight;
  });
};

useNuiEvent("StaffMessage", (msg) => {
  staffMessages.value.push(msg);
  scrollToBottom();
});

const fmt = (n) => Number(n).toLocaleString("pt-BR");
const playersOnline = computed(() => data.value?.PlayersOnline ?? 0);
const playersTotal = computed(() => data.value?.PlayersTotal ?? null);
const ticketsOpen = computed(() => data.value?.TicketsOpen ?? 0);
const ticketsTotal = computed(() => data.value?.TicketsTotal ?? null);
const staffOnline = computed(() => data.value?.StaffOnline ?? 0);
const staffTotal = computed(() => data.value?.StaffTotal ?? null);
const recentTickets = computed(() => data.value?.RecentTickets ?? []);
const ticketIndex = ref(0);
const ticketDir = ref(1);
const currentTicket = computed(
  () => recentTickets.value[ticketIndex.value] ?? null,
);
const ticketPrev = () => {
  ticketDir.value = -1;
  ticketIndex.value =
    (ticketIndex.value - 1 + recentTickets.value.length) %
    recentTickets.value.length;
};
const ticketNext = () => {
  ticketDir.value = 1;
  ticketIndex.value = (ticketIndex.value + 1) % recentTickets.value.length;
};

const groupList = computed(() =>
  Object.entries(theme.value.groups ?? {})
    .filter(([, g]) => !g.Block)
    .map(([key, g]) => {
      const raw = data.value?.PlayersByGroup?.[key];
      const online = typeof raw === "object" ? (raw?.online ?? 0) : (raw ?? 0);
      const total = typeof raw === "object" ? (raw?.total ?? 0) : 0;
      return { key, name: g.Name || key, online, total };
    })
    .sort((a, b) => b.online - a.online),
);

const quickActions = computed(() => [
  {
    icon: Megaphone,
    label: "Anunciar",
    allowed: settings.permissions.Home?.Announce,
    action: () => {
      announceDialog.value = true;
    },
  },
  {
    icon: Users,
    label: "Curar todos",
    allowed: settings.permissions.Home?.HealAll,
    action: () => {
      healAllDialog.value = true;
    },
  },
  {
    icon: Revive,
    label: "Reviver todos",
    allowed: settings.permissions.Home?.ReviveAll,
    action: () => {
      reviveAllDialog.value = true;
    },
  },
  {
    icon: Car,
    label: "Limpar veículos",
    allowed: settings.permissions.Home?.ClearVehicles,
    action: () => {
      clearVehiclesDialog.value = true;
    },
  },
  {
    icon: NoSymbol,
    label: "Expulsar todos",
    allowed: settings.permissions.Home?.KickAll,
    action: () => {
      kickAllDialog.value = true;
      kickAllReason.value = "";
    },
  },
  {
    icon: Car,
    label: "Spawn veículo",
    allowed: settings.permissions.Home?.SpawnVehicle,
    action: () => {
      spawnVehDialog.value = true;
      spawnVehModel.value = "";
    },
  },
  {
    icon: Shield,
    label: "Adicionar grupo",
    allowed: settings.permissions.Home?.AddGroup,
    action: () => {
      addGroupDialog.value = true;
      addGroupPassport.value = "";
      addGroupValue.value = "";
      addGroupHierarchy.value = null;
    },
  },
]);

const visibleActions = computed(() =>
  quickActions.value.filter((a) => a.allowed),
);

const sendAnnounce = () => {
  if (!announceText.value.trim() || announceBusy.value) return;
  announceBusy.value = true;
  fetchNui("Announce", { Message: announceText.value.trim() })
    .then((ok) => {
      if (ok) {
        notify({
          type: "verde",
          title: "Anúncio",
          text: "Mensagem enviada a todos.",
        });
        announceDialog.value = false;
        announceText.value = "";
      }
    })
    .finally(() => (announceBusy.value = false));
};

const doHealAll = () => {
  if (actionBusy.value) return;
  actionBusy.value = true;
  fetchNui("HealAll")
    .then((ok) => {
      if (ok)
        notify({
          type: "verde",
          title: "Curar todos",
          text: "Todos os jogadores foram curados.",
        });
      healAllDialog.value = false;
    })
    .finally(() => (actionBusy.value = false));
};

const doReviveAll = () => {
  if (actionBusy.value) return;
  actionBusy.value = true;
  fetchNui("ReviveAll")
    .then((ok) => {
      if (ok)
        notify({
          type: "verde",
          title: "Reviver todos",
          text: "Todos os jogadores foram revividos.",
        });
      reviveAllDialog.value = false;
    })
    .finally(() => (actionBusy.value = false));
};

const doClearVehicles = () => {
  if (actionBusy.value) return;
  actionBusy.value = true;
  fetchNui("ClearVehicles")
    .then((ok) => {
      if (ok)
        notify({
          type: "verde",
          title: "Veículos removidos",
          text: "Todos os veículos foram despawnados.",
        });
      clearVehiclesDialog.value = false;
    })
    .finally(() => (actionBusy.value = false));
};

const doKickAll = () => {
  if (actionBusy.value) return;
  actionBusy.value = true;
  fetchNui("KickAll", {
    Reason: kickAllReason.value.trim() || "Expulso pelo staff.",
  })
    .then((ok) => {
      if (ok)
        notify({
          type: "amarelo",
          title: "Expulsar todos",
          text: "Todos os jogadores foram expulsos.",
        });
      kickAllDialog.value = false;
    })
    .finally(() => (actionBusy.value = false));
};

const doSpawnVeh = () => {
  if (actionBusy.value || !spawnVehModel.value.trim()) return;
  actionBusy.value = true;
  fetchNui("SpawnVehicle", { Model: spawnVehModel.value.trim() })
    .then((ok) => {
      if (ok)
        notify({
          type: "verde",
          title: "Veículo spawnado",
          text: `"${spawnVehModel.value.trim()}" foi spawnado.`,
        });
      spawnVehDialog.value = false;
    })
    .finally(() => (actionBusy.value = false));
};

const doAddGroup = () => {
  if (
    actionBusy.value ||
    !addGroupPassport.value.trim() ||
    !addGroupValue.value ||
    !addGroupHierarchy.value
  )
    return;
  actionBusy.value = true;
  fetchNui("AddGroup", {
    Passport: Number(addGroupPassport.value.trim()),
    Group: addGroupValue.value,
    Hierarchy: addGroupHierarchy.value,
  })
    .then((ok) => {
      if (ok)
        notify({
          type: "verde",
          title: "Grupo adicionado",
          text: `Grupo "${addGroupValue.value}" adicionado.`,
        });
      addGroupDialog.value = false;
    })
    .finally(() => (actionBusy.value = false));
};

const actionLabelRefs = {};
const actionHover = ref(null);
let actionResetTimer = null;

function animateMarquee(el) {
  if (!el) return;
  el.style.transition = "none";
  el.style.transform = "translateX(0)";
  const overflow = el.scrollWidth - el.clientWidth;
  if (overflow <= 0) return;
  setTimeout(() => {
    if (!el) return;
    el.style.transition = `transform ${overflow / 40}s linear`;
    el.style.transform = `translateX(-${overflow}px)`;
  }, 150);
}

function resetMarquee(el) {
  if (!el) return;
  el.style.transition = "transform 0.3s ease";
  el.style.transform = "translateX(0)";
}

const onActionEnter = (label) => {
  if (actionResetTimer !== null) {
    clearTimeout(actionResetTimer);
    actionResetTimer = null;
  }
  actionHover.value = label;
  animateMarquee(actionLabelRefs[label]);
};

const onActionLeave = (label) => {
  resetMarquee(actionLabelRefs[label]);
  actionResetTimer = setTimeout(() => {
    actionHover.value = null;
    actionResetTimer = null;
  }, 300);
};

const sendChatMessage = () => {
  const text = chatInput.value.trim();
  if (!text || chatBusy.value) return;
  chatBusy.value = true;
  fetchNui("SendStaffMessage", { Message: text })
    .then((ok) => {
      if (ok) {
        staffMessages.value.push({
          Passport: settings.player.Passport,
          Name: settings.player.Name,
          Message: text,
          CreatedAt: Math.floor(Date.now() / 1000),
        });
        chatInput.value = "";
        scrollToBottom();
      }
    })
    .finally(() => (chatBusy.value = false));
};

const onChatKeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendChatMessage();
  }
};

onMounted(() => {
  if (!settings.admin) {
    router.push({ name: "Blank" });
    return;
  }
  fetchNui("Home")
    .then((res) => {
      if (res) {
        data.value = res;
        staffMessages.value = res.StaffMessages ?? [];
        scrollToBottom();
      }
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <PageTitle :icon="HomeIcon" title="Dashboard" />

    <Loading v-if="loading" text="Carregando..." class="flex-1" />

    <div v-else class="flex-1 overflow-hidden flex gap-4">
      <!-- Coluna esquerda -->
      <div class="flex-1 flex flex-col gap-4 overflow-hidden min-w-0">
        <!-- Stats -->
        <div class="grid grid-cols-3 gap-4 shrink-0">
          <Container class="flex items-center gap-4 px-5 py-4">
            <div
              :class="[
                'p-2.5 rounded-xl shrink-0',
                theme.grayscale ? 'bg-white/10' : 'bg-main/10',
              ]"
            >
              <Users
                :class="[
                  'size-4',
                  theme.grayscale ? 'text-white/60' : 'text-main',
                ]"
              />
            </div>
            <div class="min-w-0">
              <p class="text-2xl font-bold">{{ fmt(playersOnline) }}</p>
              <p class="text-xs text-white/40 truncate">Jogadores online</p>
            </div>
          </Container>
          <Container class="flex items-center gap-4 px-5 py-4">
            <div
              :class="[
                'p-2.5 rounded-xl shrink-0',
                theme.grayscale ? 'bg-white/10' : 'bg-main/10',
              ]"
            >
              <Crown
                :class="[
                  'size-4',
                  theme.grayscale ? 'text-white/60' : 'text-main',
                ]"
              />
            </div>
            <div class="min-w-0">
              <p class="text-2xl font-bold">{{ fmt(staffOnline) }}</p>
              <p class="text-xs text-white/40 truncate">Staff online</p>
            </div>
          </Container>
          <Container class="flex items-center gap-4 px-5 py-4">
            <div
              :class="[
                'p-2.5 rounded-xl shrink-0',
                theme.grayscale ? 'bg-white/10' : 'bg-main/10',
              ]"
            >
              <Ticket
                :class="[
                  'size-4',
                  theme.grayscale ? 'text-white/60' : 'text-main',
                ]"
              />
            </div>
            <div class="min-w-0">
              <p class="text-2xl font-bold">{{ fmt(ticketsOpen) }}</p>
              <p class="text-xs text-white/40 truncate">Tickets abertos</p>
            </div>
          </Container>
        </div>

        <!-- Grupos -->
        <Container
          class="flex-1 overflow-hidden flex flex-col gap-3 p-4 min-h-0"
        >
          <p
            class="text-xs font-semibold text-white/40 uppercase tracking-widest px-1"
            >Jogadores por grupo</p
          >
          <Empty
            v-if="groupList.length === 0"
            text="Nenhum grupo configurado."
            class="flex-1"
          />
          <div
            v-else
            class="flex-1 overflow-y-auto scrollbar-hide grid grid-cols-4 gap-2.5 content-start"
          >
            <Container
              v-for="g in groupList"
              :key="g.key"
              :class="[
                'flex flex-col gap-2 p-4 transition-colors',
                g.online > 0 ? 'ring-main/20' : '',
              ]"
            >
              <div class="flex items-center justify-between gap-1.5">
                <p class="text-xs text-white/40 truncate leading-none">{{
                  g.name
                }}</p>
                <div
                  v-if="g.online > 0"
                  :class="[
                    'size-1.5 rounded-full shrink-0 relative',
                    theme.grayscale ? 'bg-white' : 'bg-main',
                  ]"
                >
                  <div
                    :class="[
                      'absolute top-0 left-0 size-full scale-150 rounded-full animate-ping',
                      theme.grayscale ? 'bg-white/70' : 'bg-main/70',
                    ]"
                  />
                </div>
              </div>
              <p
                :class="[
                  'text-2xl font-bold leading-none',
                  g.online > 0
                    ? theme.grayscale
                      ? 'text-white'
                      : 'text-main'
                    : 'text-white/15',
                ]"
                >{{ g.online }}</p
              >
              <p class="text-xs text-white/25 leading-none">
                {{ g.total > 0 ? `/ ${g.total} total` : "nenhum cadastrado" }}
              </p>
            </Container>
          </div>
        </Container>

        <!-- Ações rápidas (inferior esquerdo) -->
        <div
          v-if="visibleActions.length > 0"
          class="grid grid-cols-7 gap-2 shrink-0"
        >
          <button
            v-for="a in visibleActions"
            :key="a.label"
            class="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-lg bg-white/[0.025] ring-1 ring-white/5 hover:bg-white/[0.06] transition-colors overflow-hidden"
            @mouseenter="onActionEnter(a.label)"
            @mouseleave="onActionLeave(a.label)"
            @click="a.action()"
          >
            <component
              :is="a.icon"
              :class="[
                'size-6 shrink-0',
                theme.grayscale ? 'text-white/50' : 'text-main',
              ]"
            />
            <span
              :ref="
                (el) => {
                  if (el) actionLabelRefs[a.label] = el;
                }
              "
              :class="[
                'text-[11px] text-white/70 leading-tight',
                actionHover === a.label
                  ? 'whitespace-nowrap'
                  : 'truncate w-full text-center',
              ]"
              >{{ a.label }}</span
            >
          </button>
        </div>
      </div>

      <!-- Coluna direita -->
      <div class="w-80 flex flex-col gap-4 overflow-hidden">
        <!-- Tickets recentes (superior direito) -->
        <Container
          v-if="settings.permissions.Tickets && recentTickets.length > 0"
          class="shrink-0 flex flex-col gap-3 p-4"
        >
          <div class="flex items-center justify-between px-1">
            <p
              class="text-xs font-semibold text-white/40 uppercase tracking-widest"
              >Tickets recentes</p
            >
            <div class="flex items-center gap-2">
              <span class="text-xs text-white/30"
                >{{ ticketIndex + 1 }}/{{ recentTickets.length }}</span
              >
              <button
                @click="ticketPrev"
                class="size-5 flex items-center justify-center rounded text-white/30 hover:text-white/70 hover:bg-white/5 transition-colors"
              >
                <Left class="size-3" />
              </button>
              <button
                @click="ticketNext"
                class="size-5 flex items-center justify-center rounded text-white/30 hover:text-white/70 hover:bg-white/5 transition-colors"
              >
                <Right class="size-3" />
              </button>
            </div>
          </div>
          <div class="overflow-hidden">
            <Transition
              :name="ticketDir === 1 ? 'ticket-next' : 'ticket-prev'"
              mode="out-in"
            >
              <button
                v-if="currentTicket"
                :key="ticketIndex"
                class="flex flex-col gap-1 w-full text-left px-3 py-2.5 rounded-lg bg-white/[0.025] ring-1 ring-white/5 hover:bg-white/[0.06] transition-colors"
                @click="
                  router.push({
                    name: 'Ticket',
                    params: { id: currentTicket.Id },
                  })
                "
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold truncate">{{
                    currentTicket.Subject
                  }}</span>
                  <span
                    v-if="currentTicket.NewMessage"
                    :class="[
                      'shrink-0 size-1.5 rounded-full',
                      theme.grayscale ? 'bg-white' : 'bg-main',
                    ]"
                  />
                </div>
                <div class="flex items-center gap-2 text-xs text-white/40">
                  <span class="truncate">{{ currentTicket.Category }}</span>
                  <span
                    :class="[
                      'shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium',
                      currentTicket.Status
                        ? 'bg-green-500/15 text-green-400'
                        : 'bg-white/10 text-white/40',
                    ]"
                    >{{ currentTicket.Status ? "Aberto" : "Fechado" }}</span
                  >
                </div>
              </button>
            </Transition>
          </div>
        </Container>

        <!-- Staff chat (abaixo dos tickets) -->
        <Container
          class="flex-1 overflow-hidden flex flex-col gap-3 p-4 min-h-0"
        >
          <p
            class="text-xs font-semibold text-white/40 uppercase tracking-widest px-1"
            >Staff chat</p
          >
          <div
            ref="messagesEl"
            class="flex-1 overflow-y-auto scrollbar-hide flex flex-col gap-2 min-h-0"
          >
            <Empty
              v-if="staffMessages.length === 0"
              text="Nenhuma mensagem ainda."
            />
            <TransitionGroup
              v-else
              name="chat-msg"
              tag="div"
              class="flex flex-col gap-2"
            >
              <div
                v-for="(msg, i) in staffMessages"
                :key="i"
                :class="[
                  'flex flex-col gap-0.5 max-w-[85%]',
                  msg.Passport === settings.player.Passport
                    ? 'self-end items-end'
                    : 'self-start items-start',
                ]"
              >
                <div class="flex items-center gap-1.5 px-1">
                  <span
                    v-if="msg.Passport !== settings.player.Passport"
                    class="text-[10px] font-semibold text-white/50 truncate max-w-[8rem]"
                    >{{ msg.Name }}</span
                  >
                  <span class="text-[10px] text-white/25 shrink-0">{{
                    formatTime(msg.CreatedAt)
                  }}</span>
                </div>
                <div
                  :class="[
                    'px-3 py-2 rounded-xl text-xs leading-relaxed break-words',
                    msg.Passport === settings.player.Passport
                      ? theme.grayscale
                        ? 'bg-white/20 text-white'
                        : 'bg-main/30 text-white'
                      : 'bg-white/[0.06] text-white/80',
                  ]"
                  >{{ msg.Message }}</div
                >
              </div>
            </TransitionGroup>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <input
              v-model="chatInput"
              type="text"
              placeholder="Mensagem..."
              class="flex-1 min-w-0 h-9 bg-white/[0.04] ring-1 ring-white/10 rounded-lg px-3 text-sm placeholder:text-white/20 focus:outline-none focus:ring-white/20 transition"
              @keydown="onChatKeydown"
            />
            <button
              :class="[
                'size-9 shrink-0 flex items-center justify-center rounded-lg transition-colors',
                chatInput.trim()
                  ? theme.grayscale
                    ? 'bg-white text-from hover:bg-neutral-300'
                    : 'bg-main text-mainText hover:bg-mainHover'
                  : 'bg-white/[0.04] text-white/20 cursor-default',
              ]"
              @click="sendChatMessage"
            >
              <Send class="size-4" />
            </button>
          </div>
        </Container>
      </div>
    </div>

    <!-- Dialog: Anunciar -->
    <Dialog
      :show="announceDialog"
      :icon="Megaphone"
      title="Anunciar"
      confirmText="Enviar"
      :loading="announceBusy"
      @close="
        announceDialog = false;
        announceText = '';
      "
      @confirm="sendAnnounce"
    >
      <textarea
        v-model="announceText"
        placeholder="Digite o anúncio para todos os jogadores..."
        rows="4"
        class="w-full bg-white/[0.03] ring-1 ring-white/10 rounded-lg px-4 py-3 text-sm resize-none focus:outline-none focus:ring-white/20 placeholder:text-white/20"
      />
    </Dialog>

    <Dialog
      :show="healAllDialog"
      :icon="Users"
      title="Curar todos"
      confirmText="Confirmar"
      :loading="actionBusy"
      @close="healAllDialog = false"
      @confirm="doHealAll"
    >
      <p class="text-sm text-white/60 text-center"
        >Todos os jogadores online serão curados. Deseja continuar?</p
      >
    </Dialog>

    <Dialog
      :show="reviveAllDialog"
      :icon="Revive"
      title="Reviver todos"
      confirmText="Confirmar"
      :loading="actionBusy"
      @close="reviveAllDialog = false"
      @confirm="doReviveAll"
    >
      <p class="text-sm text-white/60 text-center"
        >Todos os jogadores mortos serão revividos. Deseja continuar?</p
      >
    </Dialog>

    <Dialog
      :show="clearVehiclesDialog"
      :icon="Car"
      title="Limpar veículos"
      confirmText="Confirmar"
      :loading="actionBusy"
      @close="clearVehiclesDialog = false"
      @confirm="doClearVehicles"
    >
      <p class="text-sm text-white/60 text-center"
        >Todos os veículos spawnados serão removidos. Deseja continuar?</p
      >
    </Dialog>

    <Dialog
      :show="kickAllDialog"
      :icon="NoSymbol"
      title="Expulsar todos"
      confirmText="Expulsar"
      :loading="actionBusy"
      @close="kickAllDialog = false"
      @confirm="doKickAll"
    >
      <div class="flex flex-col gap-3">
        <p class="text-sm text-white/60 text-center"
          >Todos os jogadores serão expulsos do servidor.</p
        >
        <input
          v-model="kickAllReason"
          type="text"
          placeholder="Motivo (opcional)..."
          class="w-full h-10 bg-white/[0.03] ring-1 ring-white/10 rounded-lg px-4 text-sm focus:outline-none focus:ring-white/20 placeholder:text-white/20"
        />
      </div>
    </Dialog>

    <Dialog
      :show="spawnVehDialog"
      :icon="Car"
      title="Spawn veículo"
      confirmText="Spawnar"
      :loading="actionBusy"
      @close="spawnVehDialog = false"
      @confirm="doSpawnVeh"
    >
      <input
        v-model="spawnVehModel"
        type="text"
        placeholder="Nome do modelo (ex: adder)..."
        class="w-full h-10 bg-white/[0.03] ring-1 ring-white/10 rounded-lg px-4 text-sm focus:outline-none focus:ring-white/20 placeholder:text-white/20"
      />
    </Dialog>

    <Dialog
      :show="addGroupDialog"
      :icon="Shield"
      title="Adicionar grupo"
      confirmText="Confirmar"
      :loading="actionBusy"
      @close="addGroupDialog = false"
      @confirm="doAddGroup"
    >
      <div class="space-y-4">
        <input
          v-model="addGroupPassport"
          type="number"
          placeholder="Passaporte do jogador..."
          class="w-full h-10 bg-white/[0.03] ring-1 ring-white/10 rounded-lg px-4 text-sm focus:outline-none focus:ring-white/20 placeholder:text-white/20"
        />
        <Select
          v-model="addGroupValue"
          :options="availableGroups"
          placeholder="Selecione um grupo"
        />
        <Select
          v-if="addGroupValue"
          v-model="addGroupHierarchy"
          :options="addGroupHierarchies"
          placeholder="Selecione uma hierarquia"
          :sort="() => 1"
          hide-search
        />
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.ticket-next-enter-active,
.ticket-next-leave-active,
.ticket-prev-enter-active,
.ticket-prev-leave-active {
  transition: all 0.2s ease;
}
.chat-msg-enter-active {
  transition: all 0.25s ease;
}
.chat-msg-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.ticket-next-enter-from {
  opacity: 0;
  transform: translateX(20px);
}
.ticket-next-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}
.ticket-prev-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}
.ticket-prev-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
</style>
