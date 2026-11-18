/**
 * Mock de ambiente NUI (FiveM) para rodar no navegador durante o dev.
 *
 * Fora do jogo não existe `GetParentResourceName`, o `fetch` para
 * `https://<resource>/<callback>` não resolve, e o client nunca dispara os
 * `SendNUIMessage`. Este módulo simula tudo isso. Todo o corpo fica atrás de
 * `import.meta.env.DEV && isBrowser()`, então em produção (`vite build`) vira
 * código morto e some do bundle, e dentro do CEF do FiveM não ativa.
 *
 * Resources usados pela UI: `ticket` (default), `vrp` (Theme), `mugshot`
 * (Avatar). Como nomes de resource não têm ponto, roteamos qualquer host sem
 * ponto pelo nome do callback; URLs externas (theme.json) passam direto.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const RESOURCE = "ticket";
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-blur.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  const now = () => Math.floor(Date.now() / 1000);

  // 1) Stub do resource name (usado por fetchNui/registerTheme).
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  // ---- Dados falsos -------------------------------------------------------
  const CATEGORIES = [
    "Bug / Erro",
    "Dúvida",
    "Denúncia",
    "Suporte VIP",
    "Outros",
  ];

  const PERMISSIONS = {
    Home: {
      Announce: true,
      HealAll: true,
      ReviveAll: true,
      ClearVehicles: true,
      KickAll: true,
      SpawnVehicle: true,
      AddGroup: true,
    },
    Characters: {
      View: true,
      Spectate: true,
      Revive: true,
      Kill: true,
      Freeze: true,
      Goto: true,
      Bring: true,
      Waypoint: true,
      SendPrivateMessage: true,
      AddGroup: true,
      RemoveGroup: true,
      Screenshot: true,
      ClearInventory: true,
      SetPed: true,
      Bank: { View: true, Add: true, Remove: true },
      Gemstone: { View: true, Add: true, Remove: true },
      Inventory: { View: true, Add: true, Remove: true },
      Vehicles: {
        View: true,
        Add: true,
        Delete: true,
        ReleaseImpound: true,
        Waypoint: true,
        Store: true,
      },
    },
    Tickets: true,
    Server: true,
  };

  const CHARACTERS = [
    { Passport: 12, Name: "João Silva" },
    { Passport: 34, Name: "Maria Souza" },
    { Passport: 56, Name: "Carlos Pereira" },
    { Passport: 78, Name: "Ana Lima" },
    { Passport: 99, Name: "Admin Teste" },
  ];

  const characterDetail = (passport) => {
    const base = CHARACTERS.find((c) => c.Passport === Number(passport)) ?? {
      Passport: Number(passport),
      Name: `Jogador #${passport}`,
    };
    return {
      Passport: base.Passport,
      Name: base.Name,
      Discord: "271811001234567890",
      License: "110000112345678",
      Online: base.Passport % 2 === 0,
      LastLogin: now() - 3600 * 5,
      Playing: 3600 * 137 + 60 * 24,
      Bank: 154200,
      Gemstone: 320,
      Groups: [],
    };
  };

  const TICKETS = [
    {
      Id: 1,
      Subject: "Perdi meu carro após um bug",
      Category: "Bug / Erro",
      Assumed: "Admin Teste",
      Status: true,
      NewMessage: true,
    },
    {
      Id: 2,
      Subject: "Como entro na facção?",
      Category: "Dúvida",
      Assumed: null,
      Status: true,
      NewMessage: false,
    },
    {
      Id: 3,
      Subject: "Denúncia de RDM no centro",
      Category: "Denúncia",
      Assumed: "Admin Teste",
      Status: false,
      NewMessage: false,
    },
  ];

  const ticketDetail = (id) => {
    const summary = TICKETS.find((t) => t.Id === Number(id)) ?? TICKETS[0];
    const author = {
      Passport: 12,
      Name: "João Silva",
      Discord: "271811001234567890",
      License: "110000112345678",
    };
    return {
      Id: summary.Id,
      Subject: summary.Subject,
      Status: summary.Status,
      Category: summary.Category,
      CreatedAt: now() - 3600 * 8,
      ClosedAt: summary.Status ? 0 : now() - 3600 * 2,
      Assumed: summary.Assumed,
      Author: author,
      Members: [
        { Passport: "12", Name: "João Silva", Participant: true },
        { Passport: "99", Name: "Admin Teste", Participant: true },
      ],
      Messages: [
        {
          Id: 1,
          Type: "System",
          Message: "Atendimento aberto.",
          CreatedAt: now() - 3600 * 8,
        },
        {
          Id: 2,
          Type: "User",
          Author: { Passport: 12, Staff: false },
          Message: "Olá, perdi meu veículo depois de um crash do servidor.",
          CreatedAt: now() - 3600 * 7,
        },
        {
          Id: 3,
          Type: "User",
          Author: { Passport: 99, Staff: true },
          Message: "Opa! Já estou verificando, qual o nome do veículo?",
          CreatedAt: now() - 3600 * 6,
        },
      ],
    };
  };

  // 2) Intercepta as chamadas NUI (roteia por nome do callback).
  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = {};
    }
    return themeCache;
  };

  const ok = (body) => {
    console.log("[mock] ação", body);
    return true;
  };

  const assets = new Map();
  function characterAssets(passport) {
    const id = Number(passport);
    if (!assets.has(id)) {
      const vehicles = [
      {
        Plate: "ABC1234",
        Model: "adder",
        Garage: "Garagem Central",
        Impound: false,
      },
      {
        Plate: "XYZ5678",
        Model: "zentorno",
        Garage: "Garagem do Porto",
        Impound: false,
      },
      { Plate: "IMP0001", Model: "sultan", Garage: null, Impound: true },
      {
        Plate: "BRZ9988",
        Model: "elegy2",
        Garage: "Garagem Central",
        Impound: false,
      },
      {
        Plate: "MOTO001",
        Model: "hakuchou",
        Garage: "Garagem do Aeroporto",
        Impound: false,
      },
      {
        Plate: "VAN4321",
        Model: "speedo",
        Garage: "Garagem Norte",
        Impound: false,
      },
      { Plate: "IMP0002", Model: "oracle2", Garage: null, Impound: true },
      {
        Plate: "SUV7777",
        Model: "granger",
        Garage: "Garagem Central",
        Impound: false,
      },
      {
        Plate: "OLD1990",
        Model: "peyote",
        Garage: "Garagem do Porto",
        Impound: false,
      },
      {
        Plate: "TRK0099",
        Model: "bison",
        Garage: "Garagem Norte",
        Impound: false,
      },
    ].map((vehicle, index) => ({ ...vehicle, Spawned: index === 0 }));
      const items = {
      0: { item: "WEAPON_PISTOL", amount: 1 },
      1: { item: "bandage", amount: 5 },
      2: { item: "alliance2", amount: 1 },
      3: { item: "a_c_husky", amount: 1 },
      4: { item: "ammobox", amount: 2 },
      6: { item: "backpackg", amount: 1 },
      7: { item: "analgesic", amount: 3 },
      8: { item: "blueberryjuice", amount: 4 },
      9: { item: "blue_essence", amount: 30 },
      };
      assets.set(id, { vehicles, items });
    }
    return assets.get(id);
  }

  const findVehicle = (passport, plate) =>
    characterAssets(passport).vehicles.find((vehicle) => vehicle.Plate === plate);

  function assetNotice(ok, message) {
    send("Notify", { Title: ok ? "Sucesso" : "Atenção", Message: message, Type: ok ? "verde" : "amarelo" });
    return ok;
  }

  const callbacks = {
    Home: () => ({
      PlayersOnline: 12,
      PlayersTotal: 4646,
      StaffOnline: 3,
      StaffTotal: 18,
      TicketsOpen: 2,
      TicketsTotal: 47,
      PlayersByGroup: {
        Admin: { Online: 3, Total: 8 },
        Bahamas: { Online: 1, Total: 5 },
        Barragem: { Online: 2, Total: 12 },
        Burgershot: { Online: 4, Total: 20 },
        Catavento: { Online: 0, Total: 3 },
        CayoPerico: { Online: 1, Total: 7 },
        Cemiterio: { Online: 0, Total: 2 },
        "Club 77": { Online: 2, Total: 9 },
        Egito: { Online: 1, Total: 4 },
        Fabrica: { Online: 3, Total: 15 },
        "Fazenda Cayo Perico": { Online: 0, Total: 6 },
      },
      RecentTickets: TICKETS.slice(0, 5),
      StaffMessages: [
        {
          Passport: 34,
          Name: "Maria Souza",
          Message: "Alguém online?",
          CreatedAt: now() - 600,
        },
        {
          Passport: 99,
          Name: "Admin Teste",
          Message: "Sim, pode falar.",
          CreatedAt: now() - 540,
        },
        {
          Passport: 34,
          Name: "Maria Souza",
          Message: "Tem um player com comportamento suspeito no servidor.",
          CreatedAt: now() - 480,
        },
        {
          Passport: 99,
          Name: "Admin Teste",
          Message: "Vou verificar agora.",
          CreatedAt: now() - 420,
        },
      ],
    }),
    Theme: () => getTheme(),
    Avatar: () => null,
    Config: () => ({ Categories: CATEGORIES, BaseMode: "steam", Cooldown: 5 }),

    Characters: () => CHARACTERS,
    Character: (body) => characterDetail(body.Passport),

    Tickets: () => TICKETS,
    Ticket: (body) => ticketDetail(body.Id),
    LoadMessages: () => [],
    CreateTicket: () => 4,
    SendMessage: () => true,

    Server: () => ({ Weather: "CLEAR", Clock: [12, 30] }),
    SetWeather: ok,
    SetTime: ok,

    Close: (body) => {
      console.log("[mock] Close", body);
      return {};
    },

    // Ações de ticket / admin → devolvem truthy.
    AssumeTicket: ok,
    ReopenTicket: ok,
    CloseTicket: ok,
    ChangeSubject: ok,
    ChangeCategory: ok,
    AddParticipant: ok,
    RemoveParticipant: ok,

    // Ações sobre personagem.
    Spectate: ok,
    Revive: ok,
    Kill: ok,
    Freeze: ok,
    Goto: ok,
    Bring: ok,
    Waypoint: ok,
    Screenshot: ok,
    ClearInventory: ok,
    SetPed: ok,
    SendPrivateMessage: ok,
    AddGroup: ok,
    RemoveGroup: ok,
    Bank: ok,
    Gemstone: ok,

    Announce: ok,
    HealAll: ok,
    ReviveAll: ok,
    FreezeTime: ok,
    ClearVehicles: ok,
    KickAll: ok,
    SpawnVehicle: ok,
    SendStaffMessage: ok,
    Inventory: ({ Passport }) => characterAssets(Passport).items,
    Vehicles: ({ Passport }) => characterAssets(Passport).vehicles,
    AddItem: ({ Passport, Item, Amount }) => {
      if (!characterDetail(Passport).Online) return assetNotice(false, "O jogador precisa estar online para receber itens.");
      if (!Item || !Number.isInteger(Amount) || Amount <= 0) return assetNotice(false, "Item ou quantidade inválida.");

      const { items } = characterAssets(Passport);
      const item = Item.startsWith("weapon_") ? Item.toUpperCase() : Item;
      const existing = Object.values(items).find((entry) => entry.item === item);
      if (existing) {
        existing.amount += Amount;
      } else {
        let slot = 5;
        while (items[slot]) slot += 1;
        items[slot] = { item, amount: Amount };
      }
      return assetNotice(true, "Item adicionado.");
    },
    RemoveItem: ({ Passport, Slot, Item, Amount }) => {
      if (!characterDetail(Passport).Online) return assetNotice(false, "O jogador precisa estar online para remover itens.");
      const { items } = characterAssets(Passport);
      if (items[Slot]?.item !== Item || items[Slot]?.amount !== Amount)
        return assetNotice(false, "O item mudou no inventário. Confira o slot e tente novamente.");

      delete items[Slot];
      return assetNotice(true, "Item removido.");
    },
    AddVehicle: ({ Passport, Plate, Model }) => {
      const { vehicles } = characterAssets(Passport);
      if (!/^[A-Z0-9]{1,8}$/.test(Plate) || !Model || vehicles.some((vehicle) => vehicle.Plate === Plate))
        return assetNotice(false, "Confira a placa e o modelo do veículo.");

      vehicles.push({ Plate, Model, Impound: false, Spawned: false });
      return assetNotice(true, "Veículo adicionado.");
    },
    DeleteVehicle: ({ Passport, Plate }) => {
      const { vehicles } = characterAssets(Passport);
      const index = vehicles.findIndex((vehicle) => vehicle.Plate === Plate);
      if (index === -1) return assetNotice(false, "Veículo não encontrado para esse passaporte.");
      vehicles.splice(index, 1);
      return assetNotice(true, "Veículo removido.");
    },
    ReleaseImpound: ({ Passport, Plate }) => {
      const vehicle = findVehicle(Passport, Plate);
      if (!vehicle?.Impound) return assetNotice(false, "O veículo não está apreendido ou não pôde ser liberado.");

      vehicle.Impound = false;
      return assetNotice(true, "Veículo liberado.");
    },
    VehicleWaypoint: ({ Passport, Plate }) => findVehicle(Passport, Plate)?.Spawned
      ? assetNotice(true, "Veículo marcado no mapa.")
      : assetNotice(false, "Veículo indisponível para localizar."),
    StoreVehicle: ({ Passport, Plate }) => {
      const vehicle = findVehicle(Passport, Plate);
      if (!vehicle?.Spawned) return assetNotice(false, "O veículo já está guardado ou indisponível.");

      vehicle.Spawned = false;
      return assetNotice(true, "Veículo guardado.");
    },
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    // Host sem ponto = resource do FiveM. Com ponto (theme.json) → fetch real.
    const match = /^https?:\/\/[^/.]+\/([^/?#]+)/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* corpo não-JSON, ignora */
    }
    const handler = callbacks[method];
    if (!handler) console.warn("[mock] callback sem handler:", method);
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? null), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // 3) Favicon + fundo (simula a cena do jogo atrás da NUI transparente).
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  // 4) Helpers para testar QUALQUER message pelo console (window.nui).
  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  const adminPayload = () => ({
    Player: { Name: "Admin Teste", Passport: 99 },
    Permissions: PERMISSIONS,
  });
  const userPayload = () => ({ Player: { Name: "João Silva", Passport: 12 } });

  window.nui = {
    send,
    admin: () => send("OpenAdmin", adminPayload()),
    user: () => send("OpenTickets", userPayload()),
    close: () => send("Close"),
    notify: (type, title, text) =>
      send("Notify", { Type: type, Title: title, Message: text }),
    updateTicket: (id, patch) => send("UpdateTicket", { Id: id, ...patch }),
  };

  const seed = () => {
    send("OpenAdmin", adminPayload());

    console.log(
      [
        "%c[mock] Helpers de teste (window.nui):",
        "  nui.admin()                                          // abre painel admin",
        "  nui.user()                                           // abre painel do jogador",
        "  nui.close()                                          // fecha a NUI",
        "  nui.notify('verde', 'Título', 'Mensagem')            // toast verde",
        "  nui.notify('vermelho', 'Erro', 'Algo deu errado')    // toast vermelho",
        "  nui.notify('amarelo', 'Aviso', 'Atenção')            // toast amarelo",
        "  nui.updateTicket(1, { Status: false })               // evento UpdateTicket",
        "  nui.send('MeuEvento', { chave: 'valor' })            // evento customizado",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  // Espera o mount/listeners (useNuiEvent registra no onMounted).
  setTimeout(seed, 50);

  // Simula mensagem de staff chegando após 5s.
  setTimeout(() => {
    send("StaffMessage", {
      Passport: 34,
      Name: "Maria Souza",
      Message: "Alguém pode tp até o bank da Central?",
      CreatedAt: Math.floor(Date.now() / 1000),
    });
  }, 5000);
}
