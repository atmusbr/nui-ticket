<script setup>
import { ref, computed, watch } from "vue";
import { useSettings } from "@stores/settings";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import formatTime from "@utils/formatTime";
import { formatNumber as format } from "@utils/formatNumber";
import copyToClipboard from "@utils/copyToClipboard";
import { notify } from "@stores/notifications";
import { vMaska } from "maska/vue";
import vTooltip from "@directives/tooltip";

import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Select from "@components/Select.vue";
import Textarea from "@components/Textarea.vue";

import Discord from "@icons/Discord.vue";
import Copy from "@icons/Copy.vue";
import CheckCircle from "@icons/CheckCircle.vue";
import Steam from "@icons/Steam.vue";
import Rockstar from "@icons/Rockstar.vue";
import Calendar from "@icons/Calendar.vue";
import Clock from "@icons/Clock.vue";
import Users from "@icons/Users.vue";
import Bank from "@icons/Bank.vue";
import Gem from "@icons/Gem.vue";
import Eye from "@icons/Eye.vue";
import Revive from "@icons/Revive.vue";
import Kill from "@icons/Kill.vue";
import Freeze from "@icons/Freeze.vue";
import Goto from "@icons/Goto.vue";
import Bring from "@icons/Bring.vue";
import Waypoint from "@icons/Waypoint.vue";
import PrivateMessage from "@icons/PrivateMessage.vue";
import Shield from "@icons/Shield.vue";
import ShieldOff from "@icons/ShieldOff.vue";
import Camera from "@icons/Camera.vue";
import Trash from "@icons/Trash.vue";
import Ped from "@icons/Ped.vue";
import Warning from "@icons/Warning.vue";
import Settings from "@icons/Settings.vue";

const userSvg = "./images/user.svg";

const settings = useSettings();
const props = defineProps({ passport: {} });

const loading = ref(false);
const groupsDialog = ref(false);
const busy = ref(false);
const copied = ref({});
const character = ref(null);
const tab = ref("actions");
const bankInput = ref("");
const gemInput = ref("");

const copy = (key, text) => {
  if (character.value && !copied.value[key]) copyToClipboard(key, text, copied);
};
const setTab = (t) => {
  tab.value = t;
};

// Mensagem privada
const pmText = ref("");
const pmDialog = ref(false);
const togglePM = (v) => {
  if (v) pmText.value = "";
  busy.value = false;
  pmDialog.value = v;
};
const sendPM = () => {
  if (!busy.value && pmText.value.trim() && character.value) {
    busy.value = true;
    fetchNui("SendPrivateMessage", {
      Passport: character.value.Passport,
      Message: pmText.value.trim(),
    }).finally(() => togglePM(false));
  }
};

// Adicionar grupo
const addGroupValue = ref("");
const addHierarchy = ref(null);
const availableGroups = computed(() =>
  Object.entries(theme.value.groups)
    ?.map(([key, group]) => {
      if (!group.Block && !character.value?.Groups.find((g) => g.Name === key))
        return { Label: group.Name || key, Value: key };
    })
    .filter((e) => !!e),
);
const hierarchies = computed(() =>
  addGroupValue.value && theme.value.groups?.[addGroupValue.value]?.Hierarchy
    ? theme.value.groups[addGroupValue.value].Hierarchy.map((h, i) => ({
        Label: h,
        Value: i + 1,
      }))
    : [],
);
const addGroupDialog = ref(false);
const toggleAddGroup = (v) => {
  if (v) {
    addGroupValue.value = "";
    addHierarchy.value = null;
  }
  busy.value = false;
  addGroupDialog.value = v;
};
const addGroup = () => {
  if (
    !busy.value &&
    character.value &&
    addGroupValue.value &&
    addHierarchy.value
  ) {
    busy.value = true;
    fetchNui("AddGroup", {
      Passport: character.value.Passport,
      Group: addGroupValue.value,
      Hierarchy: addHierarchy.value,
    })
      .then((ok) => {
        if (ok && character.value && addHierarchy.value)
          character.value.Groups.push({
            Name: addGroupValue.value,
            Hierarchy: addHierarchy.value,
          });
      })
      .finally(() => toggleAddGroup(false));
  }
};
watch(addGroupValue, () => {
  addHierarchy.value = null;
});

// Remover grupo
const removeGroupValue = ref("");
const removableGroups = computed(() =>
  character.value
    ? character.value.Groups.map((g) => ({
        Label: theme.value.groups?.[g.Name]?.Name,
        Value: g.Name,
      }))
    : [],
);
const removeGroupDialog = ref(false);
const toggleRemoveGroup = (v) => {
  if (v) removeGroupValue.value = "";
  busy.value = false;
  removeGroupDialog.value = v;
};
const removeGroup = () => {
  if (!busy.value && character.value && removeGroupValue.value) {
    busy.value = true;
    fetchNui("RemoveGroup", {
      Passport: character.value.Passport,
      Group: removeGroupValue.value,
    })
      .then((ok) => {
        if (ok && character.value)
          character.value.Groups = character.value.Groups.filter(
            (g) => g.Name !== removeGroupValue.value,
          );
      })
      .finally(() => toggleRemoveGroup(false));
  }
};

// Limpar inventário
const clearDialog = ref(false);
const toggleClear = (v) => {
  busy.value = false;
  clearDialog.value = v;
};
const clearInventory = () => {
  if (!busy.value && character.value) {
    busy.value = true;
    fetchNui("ClearInventory", { Passport: character.value.Passport }).finally(
      () => toggleClear(false),
    );
  }
};

// Definir Ped
const pedModel = ref("");
const pedDialog = ref(false);
const togglePed = (v) => {
  if (v) pedModel.value = "";
  busy.value = false;
  pedDialog.value = v;
};
const setPed = () => {
  if (!busy.value && character.value && pedModel.value.trim()) {
    busy.value = true;
    fetchNui("SetPed", {
      Passport: character.value.Passport,
      Model: pedModel.value.trim(),
    }).finally(() => togglePed(false));
  }
};

const actions = [
  {
    icon: Eye,
    name: "Espectar",
    allowed: settings.permissions.Characters.Spectate,
    action: () => {
      if (character.value)
        fetchNui("Spectate", { Passport: character.value.Passport }).finally(
          () => (busy.value = false),
        );
    },
  },
  {
    icon: Revive,
    name: "Reviver",
    allowed: settings.permissions.Characters.Revive,
    action: () => {
      if (character.value)
        fetchNui("Revive", { Passport: character.value.Passport }).finally(
          () => (busy.value = false),
        );
    },
  },
  {
    icon: Kill,
    name: "Matar",
    allowed: settings.permissions.Characters.Kill,
    action: () => {
      if (character.value)
        fetchNui("Kill", { Passport: character.value.Passport }).finally(
          () => (busy.value = false),
        );
    },
  },
  {
    icon: Freeze,
    name: "Congelar / Descongelar",
    allowed: settings.permissions.Characters.Freeze,
    action: () => {
      if (character.value)
        fetchNui("Freeze", { Passport: character.value.Passport }).finally(
          () => (busy.value = false),
        );
    },
  },
  {
    icon: Goto,
    name: "Ir até",
    allowed: settings.permissions.Characters.Goto,
    action: () => {
      if (character.value)
        fetchNui("Goto", { Passport: character.value.Passport }).finally(
          () => (busy.value = false),
        );
    },
  },
  {
    icon: Bring,
    name: "Puxar",
    allowed: settings.permissions.Characters.Bring,
    action: () => {
      if (character.value)
        fetchNui("Bring", { Passport: character.value.Passport }).finally(
          () => (busy.value = false),
        );
    },
  },
  {
    icon: Waypoint,
    name: "Marcar no mapa",
    allowed: settings.permissions.Characters.Waypoint,
    action: () => {
      if (character.value)
        fetchNui("Waypoint", { Passport: character.value.Passport }).finally(
          () => (busy.value = false),
        );
    },
  },
  {
    icon: PrivateMessage,
    name: "Enviar uma mensagem privada",
    allowed: settings.permissions.Characters.SendPrivateMessage,
    action: () => {
      togglePM(true);
    },
  },
  {
    icon: Shield,
    name: "Adicionar um grupo",
    allowed: settings.permissions.Characters.AddGroup,
    action: () => {
      toggleAddGroup(true);
    },
  },
  {
    icon: ShieldOff,
    name: "Remover um grupo",
    allowed: settings.permissions.Characters.RemoveGroup,
    action: () => {
      if (!character.value || character.value.Groups.length <= 0) {
        busy.value = false;
        notify({
          type: "vermelho",
          title: "Erro",
          text: "Esse jogador não faz parte de nenhum grupo.",
        });
        return;
      }
      toggleRemoveGroup(true);
    },
  },
  {
    icon: Camera,
    name: "Tirar print",
    allowed: settings.permissions.Characters.Screenshot,
    action: () => {
      if (character.value)
        fetchNui("Screenshot", { Passport: character.value.Passport }).finally(
          () => (busy.value = false),
        );
    },
  },
  {
    icon: Trash,
    name: "Limpar o inventário",
    allowed: settings.permissions.Characters.ClearInventory,
    action: () => {
      toggleClear(true);
    },
  },
  {
    icon: Ped,
    name: "Definir um Ped",
    allowed: settings.permissions.Characters.SetPed,
    action: () => {
      togglePed(true);
    },
  },
];

const triggerAction = (index) => {
  const act = actions[index];
  if (act && act.allowed && character.value && !busy.value) {
    busy.value = true;
    act.action();
  }
};

const bankAction = (type) => {
  if (!character.value || !bankInput.value || busy.value) return;
  const amount = parseInt(bankInput.value.replace(/\D/g, ""));
  if (isNaN(amount) || amount <= 0) return;
  if (type === "Remove" && amount > character.value.Bank) {
    notify({
      type: "vermelho",
      title: "Erro",
      text: "O jogador não possui saldo suficiente no banco.",
    });
  } else {
    busy.value = true;
    fetchNui("Bank", {
      Passport: character.value.Passport,
      Amount: amount,
      Type: type,
    })
      .then((ok) => {
        if (ok && character.value) {
          if (type === "Add") character.value.Bank += amount;
          else character.value.Bank -= amount;
          bankInput.value = "";
        }
      })
      .finally(() => (busy.value = false));
  }
};

const gemAction = (type) => {
  if (!character.value || !gemInput.value || busy.value) return;
  const amount = parseInt(gemInput.value.replace(/\D/g, ""));
  if (isNaN(amount) || amount <= 0) return;
  if (type === "Remove" && amount > character.value.Gemstone) {
    notify({
      type: "vermelho",
      title: "Erro",
      text: "O jogador não possui diamantes suficientes.",
    });
  } else {
    busy.value = true;
    fetchNui("Gemstone", {
      Passport: character.value.Passport,
      Amount: amount,
      Type: type,
    })
      .then((ok) => {
        if (ok && character.value) {
          if (type === "Add") character.value.Gemstone += amount;
          else character.value.Gemstone -= amount;
          gemInput.value = "";
        }
      })
      .finally(() => (busy.value = false));
  }
};

watch(
  () => props.passport,
  (value) => {
    if (value) {
      loading.value = true;
      fetchNui("Character", { Passport: value })
        .then((data) => {
          if (data) character.value = data;
        })
        .finally(() => (loading.value = false));
    } else {
      character.value = null;
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="size-full flex flex-col gap-6">
    <Loading v-if="loading" text="Carregando personagem..." />
    <template v-else-if="character">
      <Container class="w-full flex items-center gap-4 p-4">
        <div class="size-28 min-w-28 rounded-lg overflow-hidden">
          <img :src="userSvg" class="size-full" />
        </div>
        <div class="flex-1 overflow-hidden space-y-2">
          <div class="flex items-center gap-2 text-xl font-semibold">
            <div class="text-xs bg-white/10 rounded py-1 px-2 font-normal">
              #{{ character.Passport }}
            </div>
            <div class="truncate">{{ character.Name }}</div>
            <div
              v-if="character.Online"
              class="bg-green-500/20 ring-1 ring-green-500/50 rounded-md px-2 font-normal text-sm"
            >
              Online
            </div>
          </div>
          <div class="flex items-center gap-2 text-sm">
            <Discord class="size-4 min-w-4" />
            <p class="text-white/50">
              Discord ID:
              <span class="font-semibold text-white">{{ character.Discord }}</span>
            </p>
            <button
              v-tooltip="copied[1] ? 'Copiado!' : 'Copiar'"
              :class="[
                'size-5 flex items-center justify-center transition-colors',
                copied[1] ? 'text-green-500' : 'text-white/50 hover:text-white',
              ]"
              @click="copy('1', character.Discord)"
            >
              <component :is="copied[1] ? CheckCircle : Copy" class="size-4" />
            </button>
          </div>
          <div class="flex items-center gap-2 text-sm">
            <component
              :is="settings.baseMode === 'steam' ? Steam : Rockstar"
              class="size-4 min-w-4"
            />
            <p class="text-white/50">
              {{ settings.baseMode === "steam" ? "Steam ID" : "Rockstar license" }}:
              <span class="font-semibold text-white">{{ character.License }}</span>
            </p>
            <button
              v-tooltip="copied[2] ? 'Copiado!' : 'Copiar'"
              :class="[
                'size-5 flex items-center justify-center transition-colors',
                copied[2] ? 'text-green-500' : 'text-white/50 hover:text-white',
              ]"
              @click="copy('2', character.License)"
            >
              <component :is="copied[2] ? CheckCircle : Copy" class="size-4" />
            </button>
          </div>
        </div>
        <div class="flex flex-col items-stretch gap-2">
          <Container
            v-tooltip="'Último login'"
            class="flex items-center gap-2 text-sm py-2 px-4"
          >
            <Calendar class="size-4 min-w-4 text-white/50" />
            <p class="font-semibold whitespace-nowrap">
              {{ formatDate(character.LastLogin) }}
            </p>
          </Container>
          <Container
            v-tooltip="'Tempo jogado'"
            class="flex items-center gap-2 text-sm py-2 px-4"
          >
            <Clock class="size-4 min-w-4 text-white/50" />
            <p class="font-semibold whitespace-nowrap">
              {{ formatTime(character.Playing) }}
            </p>
          </Container>
          <button
            :class="[
              'flex items-center gap-2 text-sm rounded-md p-2 px-4 transition-colors',
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main text-mainText hover:bg-mainHover',
            ]"
            @click="groupsDialog = true"
          >
            <Users class="size-4 min-w-4" />
            <p class="whitespace-nowrap">Ver grupos</p>
          </button>
        </div>
      </Container>

      <div class="flex items-center gap-6">
        <button
          :class="[
            'flex-1 ring-1 rounded-md p-2 transition',
            tab === 'actions'
              ? theme.grayscale
                ? 'bg-white text-from ring-white'
                : 'bg-main text-mainText ring-main'
              : 'bg-white/[0.025] ring-white/5 hover:bg-white/15',
          ]"
          @click="setTab('actions')"
        >
          Ações
        </button>
        <button
          v-tooltip="'Em breve'"
          class="flex-1 bg-white/[0.025] ring-1 ring-white/5 rounded-md p-2 disabled:cursor-not-allowed disabled:opacity-50"
          disabled
        >
          Inventário
        </button>
        <button
          v-tooltip="'Em breve'"
          class="flex-1 bg-white/[0.025] ring-1 ring-white/5 rounded-md p-2 disabled:cursor-not-allowed disabled:opacity-50"
          disabled
        >
          Veículos
        </button>
        <button
          :class="[
            'flex-1 ring-1 rounded-md p-2 transition',
            tab === 'money'
              ? theme.grayscale
                ? 'bg-white text-from ring-white'
                : 'bg-main text-mainText ring-main'
              : 'bg-white/[0.025] ring-white/5 hover:bg-white/15',
          ]"
          @click="setTab('money')"
        >
          Dinheiro
        </button>
      </div>

      <Transition name="fade" mode="out-in">
        <div
          v-if="tab === 'actions'"
          class="!duration-300 flex-1 overflow-hidden overflow-y-auto scrollbar-hide grid grid-cols-5 gap-4"
        >
          <Empty
            v-if="actions.filter((e) => e.allowed).length <= 0"
            text="Nenhuma ação disponível."
            class="col-span-5"
          />
          <template v-else>
            <button
              v-for="(act, index) in actions.filter((e) => e.allowed)"
              :key="index"
              class="bg-white/[0.025] ring-1 ring-white/5 rounded-md flex flex-col items-center justify-center gap-2 text-center p-5 hover:bg-white/15 transition-colors"
              @click="triggerAction(index)"
            >
              <component
                :is="act.icon"
                class="size-6"
                :class="theme.grayscale ? 'text-white/50' : 'text-main'"
              />
              <p>{{ act.name }}</p>
            </button>
          </template>
        </div>
        <div
          v-else-if="tab === 'money'"
          class="!duration-300 flex-1 grid grid-cols-2 gap-4"
        >
          <Empty
            v-if="
              !settings.permissions.Characters.Bank.View &&
              !settings.permissions.Characters.Gemstone.View
            "
            text="Nada para ser exibido aqui."
            class="col-span-2"
          />
          <Container
            v-if="settings.permissions.Characters.Bank.View"
            :class="[
              'flex flex-col items-center justify-center gap-2 text-center p-5',
              settings.permissions.Characters.Gemstone.View ? '' : 'col-span-2',
            ]"
          >
            <Bank
              class="size-10"
              :class="theme.grayscale ? 'text-white/50' : 'text-main'"
            />
            <div>
              <p class="text-xs text-white/50">Dinheiro no banco</p>
              <p class="text-lg font-semibold">
                {{ theme.currency
                }}{{ format(character.Bank) }}
              </p>
            </div>
            <input
              v-maska
              v-model="bankInput"
              data-maska-tokens="0:\d:multiple"
              type="text"
              :class="[
                'w-full bg-white/[0.025] rounded-md ring-1 ring-white/5 py-2 px-4 text-center transition',
                theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
              ]"
              placeholder="Valor..."
            />
            <div class="w-full flex items-center gap-2">
              <button
                class="flex-1 bg-red-500/20 ring-1 ring-red-500/50 p-2 rounded-md text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                @click="bankAction('Remove')"
              >
                Remover
              </button>
              <button
                class="flex-1 bg-green-500/20 ring-1 ring-green-600/50 p-2 rounded-md text-green-500 hover:bg-green-600 hover:text-white transition-colors"
                @click="bankAction('Add')"
              >
                Adicionar
              </button>
            </div>
          </Container>
          <Container
            v-if="settings.permissions.Characters.Gemstone.View"
            :class="[
              'flex flex-col items-center justify-center gap-2 text-center p-5',
              settings.permissions.Characters.Bank.View ? '' : 'col-span-2',
            ]"
          >
            <Gem
              class="size-10"
              :class="theme.grayscale ? 'text-white/50' : 'text-main'"
            />
            <div>
              <p class="text-xs text-white/50">Diamantes</p>
              <p class="text-lg font-semibold">
                {{ format(character.Gemstone) }}
              </p>
            </div>
            <input
              v-maska
              v-model="gemInput"
              data-maska-tokens="0:\d:multiple"
              type="text"
              :class="[
                'w-full bg-white/[0.025] rounded-md ring-1 ring-white/5 py-2 px-4 text-center transition',
                theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
              ]"
              placeholder="Valor..."
            />
            <div class="w-full flex items-center gap-2">
              <button
                class="flex-1 bg-red-500/20 ring-1 ring-red-500/50 p-2 rounded-md text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                @click="gemAction('Remove')"
              >
                Remover
              </button>
              <button
                class="flex-1 bg-green-500/20 ring-1 ring-green-600/50 p-2 rounded-md text-green-500 hover:bg-green-600 hover:text-white transition-colors"
                @click="gemAction('Add')"
              >
                Adicionar
              </button>
            </div>
          </Container>
        </div>
      </Transition>
    </template>
    <Empty v-else text="Nenhum personagem selecionado." />

    <Dialog
      :show="groupsDialog"
      :icon="Users"
      title="Grupos"
      confirmText="Ok"
      @close="groupsDialog = false"
      @confirm="groupsDialog = false"
    >
      <div v-if="!character?.Groups || character?.Groups.length <= 0" class="w-full h-52">
        <Empty text="Esse jogador não faz parte de nenhum grupo." />
      </div>
      <div
        v-else
        class="space-y-2 max-h-96 overflow-hidden overflow-y-auto scrollbar-hide"
      >
        <Container
          v-for="(group, index) in character?.Groups"
          :key="index"
          class="flex items-center gap-2 py-3 px-4"
        >
          <Settings class="size-4 min-w-4 text-white/50" />
          <p class="text-white/50">
            <span class="text-white font-semibold"
              >{{ theme.groups?.[group.Name]?.Name || group.Name }}:</span
            >
            {{
              theme.groups?.[group.Name]?.Hierarchy?.[group.Hierarchy - 1] ||
              group.Hierarchy
            }}
          </p>
        </Container>
      </div>
    </Dialog>

    <Dialog
      :show="pmDialog"
      :icon="PrivateMessage"
      title="Enviar uma mensagem privada"
      confirmText="Confirmar"
      :loading="busy"
      @close="togglePM(false)"
      @confirm="sendPM"
    >
      <Textarea v-model="pmText" placeholder="Digite sua mensagem..." />
    </Dialog>

    <Dialog
      :show="addGroupDialog"
      :icon="Shield"
      title="Adicionar grupo"
      confirmText="Confirmar"
      :loading="busy"
      @close="toggleAddGroup(false)"
      @confirm="addGroup"
    >
      <div class="space-y-4">
        <Select
          v-model="addGroupValue"
          :options="availableGroups"
          placeholder="Selecione um grupo"
        />
        <Select
          v-if="addGroupValue"
          v-model="addHierarchy"
          :options="hierarchies"
          placeholder="Selecione uma hierarquia"
          :sort="() => 1"
          hide-search
        />
      </div>
    </Dialog>

    <Dialog
      :show="removeGroupDialog"
      :icon="ShieldOff"
      title="Remover grupo"
      confirmText="Confirmar"
      :loading="busy"
      @close="toggleRemoveGroup(false)"
      @confirm="removeGroup"
    >
      <Select
        v-model="removeGroupValue"
        :options="removableGroups"
        placeholder="Selecione um grupo"
      />
    </Dialog>

    <Dialog
      :show="clearDialog"
      :icon="Trash"
      title="Limpar o inventário"
      confirmText="Confirmar"
      :loading="busy"
      @close="toggleClear(false)"
      @confirm="clearInventory"
    >
      <p class="text-center text-white/50">
        Deseja realmente limpar o inventário?
      </p>
      <div
        :class="[
          'mt-2 mx-auto py-2 px-4 flex items-center justify-center gap-2 text-white/75 text-center ring-1 rounded-md text-sm',
          theme.grayscale ? 'ring-white/50 bg-white/10' : 'ring-main/50 bg-main/20',
        ]"
      >
        <Warning class="size-4" />
        <p>Essa ação não pode ser revertida.</p>
      </div>
    </Dialog>

    <Dialog
      :show="pedDialog"
      :icon="Ped"
      title="Definir um Ped"
      confirmText="Confirmar"
      :loading="busy"
      @close="togglePed(false)"
      @confirm="setPed"
    >
      <input
        v-model="pedModel"
        type="text"
        :class="[
          'bg-white/[0.025] ring-1 ring-white/5 py-3 px-4 rounded-md placeholder:text-white/50 transition',
          theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
        ]"
        placeholder="Digite o modelo do Ped"
      />
    </Dialog>
  </div>
</template>
