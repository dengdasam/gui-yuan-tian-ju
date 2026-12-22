<script setup lang="ts">
import { useSettings } from '../composables/useSettings'
const { toasts, dismissToast } = useSettings()
</script>

<template>
  <Teleport to="body">
    <div class="ui-toast-stack" aria-live="polite">
      <div v-for="t in toasts" :key="t.id" class="ui-toast" :class="`kind-${t.kind}`">
        <span>{{ t.message }}</span>
        <button class="ui-toast-close" title="关闭" @click="dismissToast(t.id)"><Icon name="close" /></button>
      </div>
    </div>
  </Teleport>
</template>
