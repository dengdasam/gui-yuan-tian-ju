<script setup lang="ts">
defineProps<{ lowStamina: boolean }>()
const emit = defineEmits<{ map: []; settings: []; save: []; rest: [] }>()
</script>

<template>
  <div class="mobile-dock">
    <button class="dock-btn" title="村居导览" @click="emit('map')">▦</button>
    <button class="dock-btn" title="外观与设置" @click="emit('settings')"><Icon name="settings" /></button>
    <button class="dock-btn" title="存档管理" @click="emit('save')"><Icon name="save" /></button>
    <button
      class="dock-btn dock-rest"
      :class="{ warn: lowStamina }"
      title="歇息·过一天"
      @click="emit('rest')"
    ><Icon name="moon" /></button>
  </div>
</template>

<style scoped>
.mobile-dock { display: none; }
@media (max-width: 900px) {
  .mobile-dock {
    display: flex;
    flex-direction: column;
    gap: 8px;
    position: fixed;
    right: 12px;
    bottom: calc(14px + env(safe-area-inset-bottom, 0px));
    z-index: 900;
  }
  .dock-btn {
    width: 40px;
    height: 40px;
    border-radius: 2px;
    font-size: 15px;
    font-family: var(--font-game);
    color: var(--ink);
    background: var(--bg-panel);
    border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
    cursor: pointer;
    transition: none;
  }
  .dock-btn:hover, .dock-btn:active {
    background: var(--gold);
    color: #1a1917;
  }
  .dock-rest {
    background: var(--gold);
    color: #1a1917;
  }
  .dock-rest.warn {
    border-color: var(--red);
  }
}
</style>
