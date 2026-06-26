<script setup>
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useSettings } from "@stores/settings";

const router = useRouter();
const settings = useSettings();

onMounted(() => {
  if (settings.display) {
    if (settings.admin) router.push({ name: "Home" });
    else router.push({ name: "UserTickets" });
  }
});
</script>

<template></template>
