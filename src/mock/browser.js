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
  const THEME_URL = "https://atmusbr.github.io/theme.json";
  const BACKGROUND_URL = "https://atmusbr.github.io/background-blur.jpg";
  const FAVICON_URL = "https://atmusbr.github.io/favicon.png";

  const now = () => Math.floor(Date.now() / 1000);

  // 1) Stub do resource name (usado por fetchNui/registerTheme).
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  // ---- Dados falsos -------------------------------------------------------
  const CATEGORIES = ["Bug / Erro", "Dúvida", "Denúncia", "Suporte VIP", "Outros"];

  const PERMISSIONS = {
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
    const author = { Passport: 12, Name: "João Silva", Discord: "271811001234567890", License: "110000112345678" };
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

  const callbacks = {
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
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input?.url ?? "";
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
  const send = (Action, Payload) => window.postMessage({ Action, Payload }, "*");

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
}
