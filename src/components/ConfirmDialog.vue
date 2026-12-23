<script setup lang="ts">
defineProps<{
  show: boolean
  title: string
  message: string
  consequences?: string[]
  confirmText?: string
  cancelText?: string
  danger?: boolean
}>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="ui-modal-overlay" @click.self="emit('cancel')">
      <div class="ui-modal confirm-modal">
        <div class="ui-modal-title">
          <span>{{ title }}</span>
          <button class="ui-modal-close" @click="emit('cancel')"><Icon name="close" /></button>
        </div>
        <p class="confirm-message">{{ message }}</p>
        <ul v-if="consequences && consequences.length" class="confirm-consequences">
          <li v-for="(c, i) in consequences" :key="i">{{ c }}</li>
        </ul>
        <div class="ui-modal-actions">
          <button class="btn" @click="emit('cancel')">{{ cancelText || '再想想' }}</button>
          <button
            class="btn"
            :class="danger ? 'btn-danger' : 'btn-primary'"
            @click="emit('confirm')"
          >{{ confirmText || '确认' }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.confirm-modal { max-width: 400px; }
.confirm-message {
  font-size: 13px;
  line-height: 1.8;
  color: var(--text-primary);
}
.confirm-consequences {
  margin: 12px 0 0;
  padding: 10px 12px 10px 28px;
  font-size: 11px;
  line-height: 1.9;
  color: var(--text-secondary);
  background: var(--bg-primary);
  border-left: 2px solid var(--gold);
  border-radius: 2px;
  font-family: var(--font-game);
}
.btn-danger {
  background: var(--red);
  color: var(--text-inverse);
  border-color: var(--red);
}
.btn-danger:hover { background: #8f2f28; color: var(--text-inverse); }
</style>
