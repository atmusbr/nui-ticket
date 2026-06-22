import { createRouter, createWebHashHistory } from "vue-router";
import Blank from "@views/Blank.vue";
import Home from "@views/Home.vue";
import Characters from "@views/Characters.vue";
import Tickets from "@views/Tickets.vue";
import Ticket from "@views/Ticket.vue";
import Server from "@views/Server.vue";
import UserTickets from "@views/UserTickets.vue";
import UserTicket from "@views/UserTicket.vue";

const routes = [
  { path: "/", name: "Blank", component: Blank },
  { path: "/Home", name: "Home", component: Home },
  { path: "/Characters", name: "Characters", component: Characters },
  { path: "/Tickets", name: "Tickets", component: Tickets },
  { path: "/Ticket/:id", name: "Ticket", component: Ticket },
  { path: "/Server", name: "Server", component: Server },
  { path: "/UserTickets", name: "UserTickets", component: UserTickets },
  { path: "/UserTicket/:id", name: "UserTicket", component: UserTicket },
];

export default createRouter({
  history: createWebHashHistory(),
  routes,
});
