<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { onClickOutside } from "@vueuse/core";
import { useSettings } from "@stores/settings";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";

import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Select from "@components/Select.vue";
import AutoTextarea from "@components/AutoTextarea.vue";
import Ticket from "@icons/Ticket.vue";
import Search from "@icons/Search.vue";
import Selector from "@icons/Selector.vue";
import Plus from "@icons/Plus.vue";

const router = useRouter();
const settings = useSettings();

const loading = ref(true);
const categoryFilter = ref("Todas");
const categoryOpen = ref(false);
const statusFilter = ref("Aberto");
const statusOpen = ref(false);
const search = ref("");
const list = ref([]);
const targetCategory = ref(null);
const targetStatus = ref(null);

const toggleCategory = (v) => {
  categoryOpen.value = v;
};
const toggleStatus = (v) => {
  statusOpen.value = v;
};

onClickOutside(targetCategory, () => toggleCategory(false));
onClickOutside(targetStatus, () => toggleStatus(false));

const filtered = computed(() =>
  list.value.filter((t) => {
    const matchSearch =
      !search.value ||
      t.Id.toString().includes(search.value) ||
      t.Subject.toLowerCase().includes(search.value.toLowerCase());
    const matchCategory =
      categoryFilter.value === "Todas" || t.Category === categoryFilter.value;
    const matchStatus =
      statusFilter.value === "Todos" ||
      (statusFilter.value === "Aberto" && t.Status === true) ||
      (statusFilter.value === "Fechado" && t.Status === false);
    return matchSearch && matchCategory && matchStatus;
  }),
);

const setCategory = (c) => {
  categoryFilter.value = c === "Todas" ? "Todas" : c;
  toggleCategory(false);
};
const setStatus = (s) => {
  statusFilter.value = s;
  toggleStatus(false);
};

const categoryOptions = computed(() =>
  settings.categories.map((c) => ({ Label: c, Value: c })),
);
const sortedCategories = computed(() =>
  [...settings.categories].sort((a, b) => a.localeCompare(b)),
);
const newCategory = ref(categoryOptions.value[0]?.Value || "");
const newSubject = ref("");
const newMessage = ref("");
const createOpen = ref(false);
const creating = ref(false);

const toggleCreate = (v) => {
  if (v) {
    creating.value = false;
    newCategory.value = settings.categories[0] || "";
    newSubject.value = "";
    newMessage.value = "";
  }
  createOpen.value = v;
};

const createTicket = () => {
  if (
    !creating.value &&
    newCategory.value &&
    newSubject.value &&
    newMessage.value
  ) {
    creating.value = true;
    fetchNui("CreateTicket", {
      Category: newCategory.value,
      Subject: newSubject.value,
      Message: newMessage.value,
    })
      .then((id) => {
        if (id) router.push({ name: "UserTicket", params: { id } });
        else creating.value = false;
      })
      .catch(() => toggleCreate(false));
  }
};

onMounted(() => {
  loading.value = true;
  fetchNui("Tickets")
    .then((data) => {
      if (data) list.value = data;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageTitle :icon="Ticket" title="Atendimento">
      <template #append>
        <button
          :class="[
            'flex items-center gap-2 py-2 px-4 text-sm rounded-md transition-colors',
            theme.grayscale
              ? 'bg-white text-from hover:bg-neutral-300'
              : 'bg-main text-mainText hover:bg-mainHover',
          ]"
          @click="toggleCreate(true)"
        >
          <Plus class="size-4" />
          <p>Novo atendimento</p>
        </button>
      </template>
    </PageTitle>
    <div class="flex-1 overflow-hidden flex flex-col gap-2">
      <Loading v-if="loading" text="Buscando atendimentos..." />
      <template v-else>
        <div class="flex items-stretch gap-6">
          <div class="flex-1 relative">
            <Search
              class="absolute z-10 top-1/2 right-4 -translate-y-1/2 size-5 text-white/50 pointer-events-none"
            />
            <input
              v-model="search"
              type="text"
              placeholder="Pesquisar número do atendimento..."
              :class="[
                'w-full bg-white/[0.025] ring-1 ring-white/5 rounded-md py-3 pl-4 pr-12 transition',
                theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
              ]"
            />
          </div>
          <div class="flex items-center gap-2">
            <p>Filtrar categoria:</p>
            <div class="relative h-full">
              <div
                v-if="categoryOpen"
                class="absolute top-0 left-0 size-full"
              ></div>
              <div
                :class="[
                  'w-44 h-full flex items-center bg-white/[0.025] ring-1 rounded-md px-4 transition cursor-pointer',
                  categoryOpen ? 'ring-main' : 'ring-white/5',
                ]"
                @click="categoryOpen ? null : toggleCategory(!categoryOpen)"
              >
                <p class="flex-1 truncate">{{ categoryFilter || "Todas" }}</p>
                <Selector class="size-4 min-w-4 text-white/50" />
              </div>
              <Transition name="fade-down">
                <div
                  v-if="categoryOpen"
                  ref="targetCategory"
                  class="absolute top-full mt-1 w-44 max-h-64 bg-from/90 ring-1 ring-white/10 rounded-md p-2 overflow-hidden overflow-y-auto scrollbar-hide space-y-1"
                >
                  <button
                    :class="[
                      'w-full text-left py-1 px-3 rounded ring-1 ring-transparent transition',
                      categoryFilter === 'Todas'
                        ? theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText'
                        : 'text-white/50 ' +
                          (theme.grayscale
                            ? 'hover:bg-white/10 hover:ring-white/50 hover:text-white'
                            : 'hover:bg-main/10 hover:ring-main/50 hover:text-white'),
                    ]"
                    @click="setCategory('Todas')"
                  >
                    Todas
                  </button>
                  <button
                    v-for="(cat, index) in sortedCategories"
                    :key="index"
                    :class="[
                      'w-full text-left py-1 px-3 rounded ring-1 ring-transparent transition truncate',
                      categoryFilter === cat
                        ? theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText'
                        : 'text-white/50 ' +
                          (theme.grayscale
                            ? 'hover:bg-white/10 hover:ring-white/50 hover:text-white'
                            : 'hover:bg-main/10 hover:ring-main/50 hover:text-white'),
                    ]"
                    @click="setCategory(cat)"
                  >
                    {{ cat }}
                  </button>
                </div>
              </Transition>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <p>Filtrar status:</p>
            <div class="relative h-full">
              <div
                v-if="statusOpen"
                class="absolute top-0 left-0 size-full"
              ></div>
              <div
                :class="[
                  'w-44 h-full flex items-center bg-white/[0.025] ring-1 rounded-md px-4 transition cursor-pointer',
                  statusOpen ? 'ring-main' : 'ring-white/5',
                ]"
                @click="statusOpen ? null : toggleStatus(!statusOpen)"
              >
                <p class="flex-1 truncate">{{ statusFilter || "Todos" }}</p>
                <Selector class="size-4 min-w-4 text-white/50" />
              </div>
              <Transition name="fade-down">
                <div
                  v-if="statusOpen"
                  ref="targetStatus"
                  class="absolute top-full mt-1 w-44 max-h-64 bg-from/90 ring-1 ring-white/10 rounded-md p-2 overflow-hidden overflow-y-auto scrollbar-hide space-y-1"
                >
                  <button
                    :class="[
                      'w-full text-left py-1 px-3 rounded ring-1 ring-transparent transition',
                      statusFilter === 'Todos'
                        ? theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText'
                        : 'text-white/50 ' +
                          (theme.grayscale
                            ? 'hover:bg-white/10 hover:ring-white/50 hover:text-white'
                            : 'hover:bg-main/10 hover:ring-main/50 hover:text-white'),
                    ]"
                    @click="setStatus('Todos')"
                  >
                    Todos
                  </button>
                  <button
                    :class="[
                      'w-full text-left py-1 px-3 rounded ring-1 ring-transparent transition',
                      statusFilter === 'Aberto'
                        ? theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText'
                        : 'text-white/50 ' +
                          (theme.grayscale
                            ? 'hover:bg-white/10 hover:ring-white/50 hover:text-white'
                            : 'hover:bg-main/10 hover:ring-main/50 hover:text-white'),
                    ]"
                    @click="setStatus('Aberto')"
                  >
                    Aberto
                  </button>
                  <button
                    :class="[
                      'w-full text-left py-1 px-3 rounded ring-1 ring-transparent transition',
                      statusFilter === 'Fechado'
                        ? theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText'
                        : 'text-white/50 ' +
                          (theme.grayscale
                            ? 'hover:bg-white/10 hover:ring-white/50 hover:text-white'
                            : 'hover:bg-main/10 hover:ring-main/50 hover:text-white'),
                    ]"
                    @click="setStatus('Fechado')"
                  >
                    Fechado
                  </button>
                </div>
              </Transition>
            </div>
          </div>
        </div>
        <Container class="flex items-center text-white/50">
          <div class="py-2 px-3 w-[8%] min-w-[8%] text-center">#</div>
          <div class="py-2 px-3 flex-1">Assunto</div>
          <div class="py-2 px-3 w-[20%] min-w-[20%]">Categoria</div>
          <div class="py-2 px-3 w-[20%] min-w-[20%]">Assumido por</div>
          <div class="py-2 px-3 w-[10%] min-w-[10%] text-center">Status</div>
        </Container>
        <Empty
          v-if="filtered.length <= 0"
          text="Nenhum atendimento encontrado."
        />
        <div
          v-else
          class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2"
        >
          <router-link
            v-for="ticket in filtered"
            :key="ticket.Id"
            :to="{ name: 'UserTicket', params: { id: ticket.Id } }"
            class="flex items-center rounded-md bg-white/[0.025] ring-1 ring-white/5 odd:bg-white/5 hover:bg-white/15 transition-colors"
          >
            <div class="py-2 px-3 w-[8%] min-w-[8%] text-center truncate">
              {{ ticket.Id }}
            </div>
            <div class="py-2 px-3 flex-1 truncate">{{ ticket.Subject }}</div>
            <div class="py-2 px-3 w-[20%] min-w-[20%] truncate">
              {{ ticket.Category }}
            </div>
            <div class="py-2 px-3 w-[20%] min-w-[20%] truncate">
              {{ ticket.Assumed || "-" }}
            </div>
            <div
              class="py-2 px-3 w-[10%] min-w-[10%] flex items-center justify-center gap-2"
            >
              <div
                :class="[
                  'size-2 min-w-2 rounded-full',
                  ticket.Status ? 'bg-green-500' : 'bg-red-500',
                ]"
              ></div>
              <p>{{ ticket.Status ? "Aberto" : "Fechado" }}</p>
            </div>
          </router-link>
        </div>
      </template>
    </div>

    <Dialog
      :show="createOpen"
      :icon="Plus"
      title="Novo atendimento"
      confirmText="Confirmar"
      :loading="creating"
      @close="toggleCreate(false)"
      @confirm="createTicket"
    >
      <div class="grid gap-2">
        <Select :options="categoryOptions" v-model="newCategory" />
        <input
          v-model="newSubject"
          type="text"
          :class="[
            'bg-white/[0.025] ring-1 ring-white/5 py-3 px-4 rounded-md placeholder:text-white/50 transition',
            theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
          ]"
          placeholder="Digite o assunto..."
        />
        <Container
          :class="[
            'overflow-hidden transition',
            theme.grayscale
              ? 'focus-within:ring-white'
              : 'focus-within:ring-main',
          ]"
        >
          <AutoTextarea
            class="auto-textarea"
            placeholder="Descreva o problema..."
            v-model="newMessage"
          />
        </Container>
      </div>
    </Dialog>
  </div>
</template>
