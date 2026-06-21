import { defineStore } from "pinia";
import { ref } from "vue";
import fetchNui from "@utils/fetchNui";

/**
 * Estado global do painel: dados do jogador, permissões e configurações
 * gerais recebidas do server.
 */
export const useSettings = defineStore("settings", () => {
  const display = ref(false);
  const baseMode = ref("steam");
  const cooldownMessages = ref(0);
  const admin = ref(false);
  const categories = ref([]);
  const player = ref({ Name: "", Passport: 0, Avatar: "" });
  const permissions = ref({
    Characters: {
      View: false,
      Spectate: false,
      Revive: false,
      Kill: false,
      Freeze: false,
      Goto: false,
      Bring: false,
      Waypoint: false,
      SendPrivateMessage: false,
      AddGroup: false,
      RemoveGroup: false,
      Screenshot: false,
      ClearInventory: false,
      SetPed: false,
      Bank: { View: false, Add: false, Remove: false },
      Gemstone: { View: false, Add: false, Remove: false },
    },
    Tickets: false,
    Server: false,
  });

  const close = () => {
    fetchNui("Close");
    display.value = false;
  };

  return {
    display,
    baseMode,
    cooldownMessages,
    admin,
    categories,
    player,
    permissions,
    close,
  };
});
