<script setup>
import { ref, computed, watch, onMounted, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSettings } from "@stores/settings";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import { useNuiEvent } from "@composables/useNuiEvent";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import formatTime from "@utils/formatTime";
import copyToClipboard from "@utils/copyToClipboard";
import { vMaska } from "maska/vue";
import vTooltip from "@directives/tooltip";

import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import AutoTextarea from "@components/AutoTextarea.vue";
import Dialog from "@components/Dialog.vue";
import Textarea from "@components/Textarea.vue";
import Select from "@components/Select.vue";
import Popup from "@components/Popup.vue";
import Character from "@components/Character.vue";

import TicketIcon from "@icons/Ticket.vue";
import Pencil from "@icons/Pencil.vue";
import Spinner from "@icons/Spinner.vue";
import Settings from "@icons/Settings.vue";
import Send from "@icons/Send.vue";
import Clock from "@icons/Clock.vue";
import Share from "@icons/Share.vue";
import Discord from "@icons/Discord.vue";
import Copy from "@icons/Copy.vue";
import CheckCircle from "@icons/CheckCircle.vue";
import Steam from "@icons/Steam.vue";
import Rockstar from "@icons/Rockstar.vue";
import Users from "@icons/Users.vue";
import Assume from "@icons/Assume.vue";
import Lock from "@icons/Lock.vue";
import LockOpen from "@icons/LockOpen.vue";
import UserAdd from "@icons/UserAdd.vue";
import UserRemove from "@icons/UserRemove.vue";
import Crown from "@icons/Crown.vue";

const userSvg = "./images/user.svg";

const route = useRoute();
const router = useRouter();
const settings = useSettings();

const loading = ref(true);
const busy = ref(false);
const copied = ref({});
const showCharacter = ref(false);
const message = ref("");
const loadingOlder = ref(false);
const hasMore = ref(true);
const ticket = ref({
  subject: "",
  status: false,
  category: "",
  createdAt: 0,
  closedAt: 0,
  assumed: null,
  author: { Passport: 0, Name: "", Discord: "", License: "" },
  members: [],
  messages: [],
});
const messagesRef = ref(null);
const ticketId = parseInt(
  (Array.isArray(route.params.id) ? route.params.id[0] : route.params.id) ||
    "0",
);

const cooldownEnd = ref(0);
const cooldownInterval = ref(null);
const cooldownRemaining = ref(0);

const updateCooldown = () => {
  if (cooldownEnd.value > Date.now())
    cooldownRemaining.value = Math.ceil(
      (cooldownEnd.value - Date.now()) / 1000,
    );
  else {
    cooldownRemaining.value = 0;
    if (cooldownInterval.value !== null) {
      clearInterval(cooldownInterval.value);
      cooldownInterval.value = null;
    }
  }
};

watch(cooldownEnd, (value) => {
  if (value > Date.now()) {
    if (cooldownInterval.value !== null) clearInterval(cooldownInterval.value);
    updateCooldown();
    cooldownInterval.value = setInterval(updateCooldown, 100);
  } else {
    cooldownRemaining.value = 0;
    if (cooldownInterval.value !== null) {
      clearInterval(cooldownInterval.value);
      cooldownInterval.value = null;
    }
  }
});

const participantsForRemoval = computed(() =>
  ticket.value.members
    .filter(
      (m) =>
        m.Participant && m.Passport !== ticket.value.author.Passport.toString(),
    )
    .map((m) => ({ Label: `#${m.Passport} - ${m.Name}`, Value: m.Passport })),
);

const categoryOptions = computed(() =>
  settings.categories.map((c) => ({ Label: c, Value: c })),
);

const sortedMessages = computed(() =>
  [...ticket.value.messages]
    .sort((a, b) => a.CreatedAt - b.CreatedAt)
    .map((msg) => {
      if (msg.Type === "User") {
        const member = ticket.value.members.find(
          (m) => m.Passport === msg.Author.Passport.toString(),
        );
        return {
          ...msg,
          Author: {
            ...msg.Author,
            Name: member ? member.Name : "Desconhecido",
          },
        };
      }
      return msg;
    }),
);

const scrollToBottom = async () => {
  await nextTick(() => {
    setTimeout(() => {
      if (messagesRef.value)
        messagesRef.value.scrollTop = messagesRef.value.scrollHeight;
    }, 100);
  });
  return true;
};

const onScroll = async () => {
  if (!messagesRef.value || loadingOlder.value || !hasMore.value) return;
  if (messagesRef.value.scrollTop <= 100) {
    loadingOlder.value = true;
    const first = sortedMessages.value[0];
    if (!first) {
      loadingOlder.value = false;
      return;
    }
    const prevHeight = messagesRef.value.scrollHeight;
    fetchNui("LoadMessages", { Id: ticketId, Before: first.CreatedAt })
      .then((data) => {
        if (!data || !Array.isArray(data) || data.length === 0) {
          hasMore.value = false;
          return;
        }
        const seen = new Set(ticket.value.messages.map((m) => m.Id));
        const fresh = data.filter((m) => !seen.has(m.Id));
        if (fresh.length > 0) {
          ticket.value.messages = [...fresh, ...ticket.value.messages];
          fresh.forEach((m) => {
            if (m.Type === "User") {
              if (
                !ticket.value.members.some(
                  (x) => x.Passport === m.Author.Passport.toString(),
                )
              )
                ticket.value.members.push({
                  Passport: m.Author.Passport.toString(),
                  Name: `Usuário #${m.Author.Passport}`,
                  Participant: false,
                });
            }
          });
          nextTick(() => {
            if (messagesRef.value) {
              const newHeight = messagesRef.value.scrollHeight;
              messagesRef.value.scrollTop = newHeight - prevHeight;
            }
          });
        }
      })
      .finally(() => (loadingOlder.value = false));
  }
};

const sending = ref(false);
const onKeydown = (e) => {
  if (!e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
};
const sendMessage = () => {
  if (
    !sending.value &&
    message.value.trim() &&
    !(cooldownEnd.value > Date.now())
  ) {
    sending.value = true;
    fetchNui("SendMessage", { Id: ticketId, Message: message.value.trim() })
      .then((ok) => {
        if (ok) {
          cooldownEnd.value = Date.now() + 1000 * settings.cooldownMessages;
          message.value = "";
        }
      })
      .finally(() => (sending.value = false));
  }
};

const copy = (key, text) => {
  if (ticket.value.author && !copied.value[key])
    copyToClipboard(key, text, copied);
};

// Alterar assunto
const subjectInput = ref("");
const subjectDialog = ref(false);
const toggleSubject = (v) => {
  if (v) {
    busy.value = false;
    subjectInput.value = ticket.value.subject;
  }
  subjectDialog.value = v;
};
const submitSubject = () => {
  if (!busy.value && subjectInput.value.trim()) {
    busy.value = true;
    fetchNui("ChangeSubject", {
      Id: ticketId,
      Subject: subjectInput.value.trim(),
    }).finally(() => toggleSubject(false));
  }
};

// Alterar categoria
const categoryInput = ref("");
const categoryDialog = ref(false);
const toggleCategory = (v) => {
  if (v) {
    busy.value = false;
    categoryInput.value = ticket.value.category;
  }
  categoryDialog.value = v;
};
const submitCategory = () => {
  if (!busy.value && categoryInput.value.trim()) {
    busy.value = true;
    fetchNui("ChangeCategory", {
      Id: ticketId,
      Category: categoryInput.value.trim(),
    }).finally(() => toggleCategory(false));
  }
};

// Participantes
const participantsDialog = ref(false);
const toggleParticipants = (v) => {
  busy.value = false;
  participantsDialog.value = v;
};

const assumeTicket = () => {
  if (!busy.value && !ticket.value.assumed && ticket.value.status) {
    busy.value = true;
    fetchNui("AssumeTicket", { Id: ticketId }).finally(
      () => (busy.value = false),
    );
  }
};

const reopening = ref(false);
const reopenTicket = () => {
  if (!reopening.value && !ticket.value.status) {
    reopening.value = true;
    fetchNui("ReopenTicket", { Id: ticketId }).finally(
      () => (reopening.value = false),
    );
  }
};

// Fechar atendimento
const closeMessage = ref("");
const closeDialog = ref(false);
const toggleClose = (v) => {
  if (v) {
    busy.value = false;
    closeMessage.value = "";
  }
  closeDialog.value = v;
};
const submitClose = () => {
  if (!busy.value && closeMessage.value.trim()) {
    busy.value = true;
    const text = `Atendimento finalizado por #${settings.player.Passport} - ${settings.player.Name}!\n\n${closeMessage.value.trim()}`;
    fetchNui("CloseTicket", { Id: ticketId, Message: text }).finally(() =>
      toggleClose(false),
    );
  }
};

// Adicionar participante
const addParticipantPassport = ref("");
const addParticipantDialog = ref(false);
const toggleAddParticipant = (v) => {
  if (v) {
    busy.value = false;
    addParticipantPassport.value = "";
  }
  addParticipantDialog.value = v;
};
const submitAddParticipant = () => {
  if (!busy.value && addParticipantPassport.value.trim()) {
    busy.value = true;
    fetchNui("AddParticipant", {
      Id: ticketId,
      Passport: parseInt(addParticipantPassport.value),
    }).finally(() => toggleAddParticipant(false));
  }
};

// Remover participante
const removeParticipantValue = ref("");
const removeParticipantDialog = ref(false);
const toggleRemoveParticipant = (v) => {
  if (
    v &&
    ((busy.value = false),
    (removeParticipantValue.value = ""),
    participantsForRemoval.value.length <= 0)
  )
    notify({
      type: "vermelho",
      title: "Erro",
      text: "Nenhum participante disponível para remoção.",
    });
  else removeParticipantDialog.value = v;
};
const submitRemoveParticipant = () => {
  if (!busy.value && removeParticipantValue.value) {
    busy.value = true;
    fetchNui("RemoveParticipant", {
      Id: ticketId,
      Passport: parseInt(removeParticipantValue.value),
    }).finally(() => toggleRemoveParticipant(false));
  }
};

useNuiEvent("UpdateTicket", (e) => {
  if (e.Id === ticketId) {
    if (e.Subject) ticket.value.subject = e.Subject;
    if (e.Category) ticket.value.category = e.Category;
    if (e.hasOwnProperty("Status") && typeof e.Status === "boolean")
      ticket.value.status = e.Status;
    if (e.hasOwnProperty("ClosedAt")) ticket.value.closedAt = e.ClosedAt || 0;
    if (e.hasOwnProperty("Assumed")) ticket.value.assumed = e.Assumed || null;
    if (e.Members) ticket.value.members = e.Members;
    if (e.Message) {
      const msg = e.Message;
      if (!ticket.value.messages.some((m) => m.Id === msg.Id))
        ticket.value.messages.push(msg);
      nextTick().then(() => {
        scrollToBottom();
      });
    }
  }
});

onMounted(() => {
  if (settings.admin) {
    if (!settings.permissions.Tickets) {
      router.push({ name: "Characters" });
      return;
    }
    loading.value = true;
    if (ticketId) {
      fetchNui("Ticket", { Id: ticketId })
        .then((data) => {
          if (data) {
            ticket.value.subject = data.Subject;
            ticket.value.status = data.Status;
            ticket.value.category = data.Category;
            ticket.value.createdAt = data.CreatedAt;
            ticket.value.closedAt = data.ClosedAt || 0;
            ticket.value.assumed = data.Assumed || null;
            ticket.value.author = data.Author;
            ticket.value.members = data.Members;
            ticket.value.messages = data.Messages;
            nextTick().then(() => {
              scrollToBottom();
            });
          } else {
            router.push({ name: "Tickets" });
          }
        })
        .finally(() => (loading.value = false))
        .catch(() => {
          router.push({ name: "Tickets" });
        });
    } else {
      router.push({ name: "Tickets" });
    }
  } else {
    router.push({ name: "Blank" });
  }
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageTitle :icon="TicketIcon" :title="`Atendimento #${route.params.id}`" />
    <div class="flex-1 overflow-hidden flex items-stretch gap-6">
      <Loading v-if="loading" text="Carregando dados do atendimento." />
      <template v-else>
        <div class="flex-1 flex flex-col gap-4 overflow-hidden">
          <Container
            class="py-3 px-4 text-white/50 text-sm flex items-center justify-between gap-4"
          >
            <p
              >Assunto: <span class="text-white">{{ ticket.subject }}</span></p
            >
            <Transition name="fade">
              <button
                v-if="ticket.status"
                v-tooltip="'Alterar assunto'"
                class="size-5 flex items-center justify-center transition-colors text-white/50 hover:text-white"
                @click="toggleSubject(true)"
              >
                <Pencil class="size-4" />
              </button>
            </Transition>
          </Container>
          <Container class="flex-1 overflow-hidden">
            <div
              ref="messagesRef"
              @scroll="onScroll"
              :class="[
                'h-full overflow-y-auto space-y-2 py-4',
                theme.grayscale
                  ? 'scrollbar-custom-grayscale'
                  : 'scrollbar-custom',
              ]"
            >
              <div
                v-if="loadingOlder"
                class="py-2 px-4 flex items-center justify-center"
              >
                <div class="flex items-center gap-2 text-sm text-white/50">
                  <Spinner class="size-5" />
                  <span>Carregando mensagens antigas...</span>
                </div>
              </div>
              <div
                v-else
                class="py-2 px-4 flex items-center justify-center text-sm text-white/50"
              >
                <span>Início da conversa</span>
              </div>
              <div
                v-for="msg in sortedMessages"
                :key="msg.Id"
                :class="[
                  'py-2 px-4',
                  msg.Type === 'System' ? 'bg-main/10' : '',
                ]"
              >
                <div
                  :class="[
                    'max-w-[90%] flex items-start gap-2',
                    {
                      'ml-auto flex-row-reverse':
                        msg.Type === 'User' &&
                        msg.Author.Passport === settings.player.Passport,
                    },
                  ]"
                >
                  <div
                    :class="[
                      'size-10 min-w-10 rounded-md overflow-hidden',
                      msg.Type === 'System'
                        ? 'flex items-center justify-center ' +
                          (theme.grayscale
                            ? 'bg-white text-from'
                            : 'bg-main text-mainText')
                        : '',
                    ]"
                  >
                    <img
                      v-if="msg.Type === 'User'"
                      :src="userSvg"
                      loading="lazy"
                      class="size-full object-cover object-center"
                    />
                    <Settings class="size-5" />
                  </div>
                  <div
                    :class="[
                      'flex flex-col gap-1 min-w-0 flex-1',
                      msg.Type === 'User' &&
                      msg.Author.Passport === settings.player.Passport
                        ? 'items-end'
                        : 'items-start',
                    ]"
                  >
                    <div
                      :class="[
                        'flex items-center gap-2 text-xs',
                        {
                          'ml-auto flex-row-reverse':
                            msg.Type === 'User' &&
                            msg.Author.Passport === settings.player.Passport,
                        },
                      ]"
                    >
                      <p class="font-semibold">
                        {{ msg.Type === "User" ? msg.Author.Name : "Sistema" }}
                      </p>
                      <p
                        v-if="msg.Type === 'User' && msg.Author.Staff"
                        :class="[
                          'font-semibold rounded px-1.5 text-2xs',
                          theme.grayscale
                            ? 'bg-white text-from'
                            : 'bg-main text-mainText',
                        ]"
                      >
                        STAFF
                      </p>
                      <div class="size-1 bg-white/50 rounded-full"></div>
                      <p class="text-white/50">{{
                        formatDate(msg.CreatedAt)
                      }}</p>
                    </div>
                    <div
                      :class="[
                        'ring-1 rounded-md py-1 px-3 break-words whitespace-pre-wrap hyphens-auto [word-wrap:break-word] [word-break:break-word]',
                        msg.Type === 'User' &&
                        msg.Author.Passport === settings.player.Passport
                          ? 'bg-main text-mainText ring-main'
                          : 'bg-white/[0.025] ring-white/5',
                      ]"
                    >
                      {{ msg.Message }}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Container>
          <div class="relative flex items-end gap-4">
            <Transition name="fade">
              <div
                v-if="cooldownRemaining > 0"
                class="!duration-200 absolute bottom-full left-0 flex items-center gap-1 text-white/50"
              >
                <Clock class="size-2.5" />
                <p class="text-2xs">{{
                  formatTime(cooldownRemaining, true)
                }}</p>
              </div>
            </Transition>
            <Container
              :class="[
                'flex-1 overflow-hidden transition',
                ticket.status
                  ? theme.grayscale
                    ? 'focus-within:ring-white'
                    : 'focus-within:ring-main'
                  : 'opacity-50',
              ]"
            >
              <AutoTextarea
                class="auto-textarea"
                placeholder="Escreva uma mensagem..."
                v-model="message"
                :disabled="!ticket.status"
                @keydown.enter="onKeydown"
              />
            </Container>
            <button
              :class="[
                'size-12 aspect-square rounded-md flex items-center justify-center transition disabled:cursor-not-allowed disabled:opacity-50',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300 disabled:hover:bg-white'
                  : 'bg-main text-mainText hover:bg-mainHover disabled:hover:bg-main',
              ]"
              :disabled="!ticket.status"
              @click="sendMessage"
            >
              <Send class="size-5" />
            </button>
          </div>
        </div>
        <div class="w-96 flex flex-col gap-4">
          <Container class="p-4 space-y-2">
            <div class="overflow-hidden flex items-center gap-2 font-semibold">
              <div class="text-xs bg-white/10 rounded py-1 px-2 font-normal">
                #{{ ticket.author.Passport }}
              </div>
              <div class="flex-1 truncate">{{ ticket.author.Name }}</div>
              <button
                v-if="settings.permissions.Characters.View"
                v-tooltip="'Ver jogador'"
                class="p-1 transition-colors text-white/50 hover:text-white"
                @click="showCharacter = true"
              >
                <Share class="size-4 min-w-4" />
              </button>
            </div>
            <div class="flex items-center gap-2 text-sm">
              <Discord class="size-4 min-w-4" />
              <p class="text-white/50 truncate">
                Discord ID:
                <span class="font-semibold text-white">{{
                  ticket.author.Discord
                }}</span>
              </p>
              <button
                v-tooltip="copied[1] ? 'Copiado!' : 'Copiar'"
                :class="[
                  'size-5 flex items-center justify-center transition-colors',
                  copied[1]
                    ? 'text-green-500'
                    : 'text-white/50 hover:text-white',
                ]"
                @click="copy('1', ticket.author.Discord)"
              >
                <component
                  :is="copied[1] ? CheckCircle : Copy"
                  class="size-4"
                />
              </button>
            </div>
            <div class="flex items-center gap-2 text-sm">
              <component
                :is="settings.baseMode === 'steam' ? Steam : Rockstar"
                class="size-4 min-w-4"
              />
              <p class="text-white/50 truncate">
                {{
                  settings.baseMode === "steam"
                    ? "Steam ID"
                    : "Rockstar License"
                }}:
                <span class="font-semibold text-white">{{
                  ticket.author.License
                }}</span>
              </p>
              <button
                v-tooltip="copied[2] ? 'Copiado!' : 'Copiar'"
                :class="[
                  'size-5 flex items-center justify-center transition-colors',
                  copied[2]
                    ? 'text-green-500'
                    : 'text-white/50 hover:text-white',
                ]"
                @click="copy('2', ticket.author.License)"
              >
                <component
                  :is="copied[2] ? CheckCircle : Copy"
                  class="size-4"
                />
              </button>
            </div>
          </Container>
          <button
            :class="[
              'p-2 text-sm bg-white/[0.025] ring-1 ring-white/5 rounded-md flex items-center justify-center gap-2 transition',
              theme.grayscale
                ? 'hover:bg-white hover:text-from'
                : 'hover:bg-main hover:text-mainText',
            ]"
            @click="toggleParticipants(true)"
          >
            <Users class="size-5" />
            <p>Participantes do atendimento</p>
          </button>
          <Container class="p-4 space-y-2 text-sm text-white/50">
            <p>
              Status:
              <span
                :class="[
                  'font-semibold text-white rounded px-1.5 text-xs ring-1',
                  ticket.status
                    ? 'bg-green-500/20 ring-green-500/50'
                    : 'bg-red-500/20 ring-red-500/50',
                ]"
                >{{ ticket.status ? "Aberto" : "Fechado" }}</span
              >
            </p>
            <div class="flex items-center gap-2 text-sm">
              <p class="truncate">
                Categoria:
                <span class="font-semibold text-white">{{
                  ticket.category
                }}</span>
              </p>
              <Transition name="fade">
                <button
                  v-if="ticket.status"
                  v-tooltip="'Alterar categoria'"
                  :class="[
                    'size-5 flex items-center justify-center transition-colors',
                    copied[1]
                      ? 'text-green-500'
                      : 'text-white/50 hover:text-white',
                  ]"
                  @click="toggleCategory(true)"
                >
                  <Pencil class="size-4" />
                </button>
              </Transition>
            </div>
            <p>
              Data de abertura:
              <span class="font-semibold text-white">{{
                formatDate(ticket.createdAt)
              }}</span>
            </p>
            <p v-if="ticket.closedAt">
              Data de fechamento:
              <span class="font-semibold text-white">{{
                formatDate(ticket.closedAt)
              }}</span>
            </p>
          </Container>
          <div class="flex-1 grid grid-cols-2 gap-4 auto-rows-fr">
            <div
              v-if="ticket.assumed"
              class="size-full px-4 text-center text-sm bg-white/[0.025] ring-1 ring-white/5 rounded-md flex flex-col items-center justify-center gap-2 opacity-50"
            >
              <Assume class="size-5" />
              <div class="w-full">
                <p class="text-xs text-white/75">Assumido por:</p>
                <p class="truncate font-semibold">{{ ticket.assumed }}</p>
              </div>
            </div>
            <button
              v-else
              :class="[
                'size-full px-4 text-center text-sm bg-white/[0.025] ring-1 ring-white/5 rounded-md flex flex-col items-center justify-center gap-2 transition disabled:cursor-not-allowed disabled:hover:bg-white/[0.025] disabled:opacity-50',
                theme.grayscale
                  ? 'hover:bg-white hover:text-from'
                  : 'hover:bg-main hover:text-mainText',
              ]"
              :disabled="!ticket.status"
              @click="assumeTicket"
            >
              <Assume class="size-5" />
              <p>Assumir atendimento</p>
            </button>
            <button
              v-if="ticket.status"
              :class="[
                'size-full px-4 text-center text-sm bg-white/[0.025] ring-1 ring-white/5 rounded-md flex flex-col items-center justify-center gap-2 transition',
                theme.grayscale
                  ? 'hover:bg-white hover:text-from'
                  : 'hover:bg-main hover:text-mainText',
              ]"
              @click="toggleClose(true)"
            >
              <Lock class="size-5" />
              <p>Fechar atendimento</p>
            </button>
            <button
              v-else
              :class="[
                'size-full px-4 text-center text-sm bg-white/[0.025] ring-1 ring-white/5 rounded-md flex flex-col items-center justify-center gap-2 transition',
                theme.grayscale
                  ? 'hover:bg-white hover:text-from'
                  : 'hover:bg-main hover:text-mainText',
              ]"
              @click="reopenTicket"
            >
              <LockOpen class="size-5" />
              <p>Reabrir atendimento</p>
            </button>
            <button
              :class="[
                'size-full px-4 text-center text-sm bg-white/[0.025] ring-1 ring-white/5 rounded-md flex flex-col items-center justify-center gap-2 transition disabled:cursor-not-allowed disabled:hover:bg-white/[0.025] disabled:opacity-50',
                theme.grayscale
                  ? 'hover:bg-white hover:text-from'
                  : 'hover:bg-main hover:text-mainText',
              ]"
              :disabled="!ticket.status"
              @click="toggleAddParticipant(true)"
            >
              <UserAdd class="size-5" />
              <p>Adicionar participante</p>
            </button>
            <button
              :class="[
                'size-full px-4 text-center text-sm bg-white/[0.025] ring-1 ring-white/5 rounded-md flex flex-col items-center justify-center gap-2 transition disabled:cursor-not-allowed disabled:hover:bg-white/[0.025] disabled:opacity-50',
                theme.grayscale
                  ? 'hover:bg-white hover:text-from'
                  : 'hover:bg-main hover:text-mainText',
              ]"
              :disabled="!ticket.status"
              @click="toggleRemoveParticipant(true)"
            >
              <UserRemove class="size-5" />
              <p>Remover participante</p>
            </button>
          </div>
        </div>
      </template>
    </div>

    <Popup :show="showCharacter" @close="showCharacter = false">
      <Character :passport="ticket.author.Passport" />
    </Popup>

    <Dialog
      :show="subjectDialog"
      :icon="Pencil"
      title="Alterar assunto"
      confirmText="Confirmar"
      :loading="busy"
      @close="toggleSubject(false)"
      @confirm="submitSubject"
    >
      <input
        v-model="subjectInput"
        type="text"
        :class="[
          'bg-white/[0.025] ring-1 ring-white/5 py-3 px-4 rounded-md placeholder:text-white/50 transition',
          theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
        ]"
        placeholder="Digite o novo assunto"
      />
    </Dialog>

    <Dialog
      :show="participantsDialog"
      :icon="Users"
      title="Participantes do atendimento"
      confirmText="Fechar"
      :loading="busy"
      @close="toggleParticipants(false)"
      @confirm="toggleParticipants(false)"
    >
      <div
        class="space-y-2 max-h-96 overflow-hidden overflow-y-auto scrollbar-hide"
      >
        <Container
          v-for="(member, index) in ticket.members
            .filter((m) => m.Participant)
            .sort((a, b) => parseInt(a.Passport) - parseInt(b.Passport))"
          :key="index"
          class="flex items-center gap-2 py-3 px-4"
        >
          <div class="text-xs bg-white/10 rounded py-1 px-2 font-normal">
            #{{ member.Passport }}
          </div>
          <div class="flex-1 truncate">{{ member.Name }}</div>
          <Crown
            v-if="member.Passport === ticket.author.Passport.toString()"
            v-tooltip="'Autor do atendimento'"
            class="size-4 min-w-4 text-white/50"
          />
        </Container>
      </div>
    </Dialog>

    <Dialog
      :show="closeDialog"
      :icon="Lock"
      title="Fechar atendimento"
      confirmText="Confirmar"
      :loading="busy"
      @close="toggleClose(false)"
      @confirm="submitClose"
    >
      <Textarea
        v-model="closeMessage"
        placeholder="Digite uma mensagem para o fechamento do atendimento"
      />
    </Dialog>

    <Dialog
      :show="addParticipantDialog"
      :icon="UserAdd"
      title="Adicionar participante"
      confirmText="Confirmar"
      :loading="busy"
      @close="toggleAddParticipant(false)"
      @confirm="submitAddParticipant"
    >
      <input
        v-maska
        v-model="addParticipantPassport"
        data-maska-tokens="0:\d:multiple"
        type="text"
        :class="[
          'bg-white/[0.025] ring-1 ring-white/5 py-3 px-4 rounded-md placeholder:text-white/50 transition',
          theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
        ]"
        placeholder="Digite o passaporte"
      />
    </Dialog>

    <Dialog
      :show="removeParticipantDialog"
      :icon="UserRemove"
      title="Remover participante"
      confirmText="Confirmar"
      :loading="busy"
      @close="toggleRemoveParticipant(false)"
      @confirm="submitRemoveParticipant"
    >
      <Select
        :options="participantsForRemoval"
        v-model="removeParticipantValue"
      />
    </Dialog>

    <Dialog
      :show="categoryDialog"
      :icon="TicketIcon"
      title="Alterar categoria"
      confirmText="Confirmar"
      :loading="busy"
      @close="toggleCategory(false)"
      @confirm="submitCategory"
    >
      <Select :options="categoryOptions" v-model="categoryInput" />
    </Dialog>
  </div>
</template>
