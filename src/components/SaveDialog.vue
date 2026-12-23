<script setup lang="ts">
import { ref } from 'vue'
import { useGameStore } from '../stores/game'
import ConfirmDialog from './ConfirmDialog.vue'
import { showToast } from '../composables/useSettings'

const store = useGameStore()
defineProps<{ show: boolean }>()
const emit = defineEmits<{ close: [] }>()

const saves = ref(store.getAllSaves())
const savingSlot = ref<number | null>(null)
const pendingDeleteSlot = ref<number | null>(null)

function refreshSaves() {
  saves.value = store.getAllSaves()
}

function handleSave(slot: number) {
  savingSlot.value = slot
  const ok = store.saveGame(slot)
  refreshSaves()
  showToast(ok ? `已保存至槽位 ${slot}` : '保存失败', ok ? 'success' : 'error')
  setTimeout(() => { savingSlot.value = null }, 1500)
}

function handleLoad(slot: number) {
  const success = store.loadGame(slot)
  showToast(success ? `已读取槽位 ${slot}` : '读取失败', success ? 'success' : 'error')
  if (success) {
    emit('close')
  }
}

function handleDelete(slot: number) {
  pendingDeleteSlot.value = slot
}

function confirmDelete() {
  if (pendingDeleteSlot.value === null) return
  store.deleteSave(pendingDeleteSlot.value)
  const slot = pendingDeleteSlot.value
  pendingDeleteSlot.value = null
  refreshSaves()
  showToast(`已删除槽位 ${slot}`, 'info')
}

function getSaveInfo(slot: number) {
  return saves.value.find(s => s.slot === slot)
}

function formatTime(ts: number) {
  const d = new Date(ts)
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
}

refreshSaves()
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="save-overlay" @click.self="emit('close')">
      <div class="save-dialog">
        <div class="save-header">
          <h2><Icon name="scroll" /> 存档管理</h2>
          <button class="save-close" @click="emit('close')"><Icon name="close" /></button>
        </div>

        <div class="save-body">
          <div class="save-hint">游戏进度会自动保存到本地浏览器。你有 3 个存档槽位。</div>

          <div
            v-for="slot in 3"
            :key="slot"
            class="save-slot"
            :class="{ filled: !!getSaveInfo(slot), saving: savingSlot === slot }"
          >
            <div class="slot-header">
              <span class="slot-number">槽位 {{ slot }}</span>
              <span v-if="savingSlot === slot" class="slot-saving">保存中...</span>
            </div>

            <div v-if="getSaveInfo(slot)" class="slot-info">
              <div class="slot-name">{{ getSaveInfo(slot)!.name }}</div>
              <div class="slot-meta">
                第 {{ getSaveInfo(slot)!.day }} 天 · {{ formatTime(getSaveInfo(slot)!.timestamp) }}
              </div>
            </div>
            <div v-else class="slot-empty">
              —— 空 ——
            </div>

            <div class="slot-actions">
              <button class="btn btn-small btn-save" @click="handleSave(slot)">
                <Icon name="save" /> 保存
              </button>
              <button
                v-if="getSaveInfo(slot)"
                class="btn btn-small btn-load"
                @click="handleLoad(slot)"
              >
                <Icon name="folder" /> 读取
              </button>
              <button
                v-if="getSaveInfo(slot)"
                class="btn btn-small btn-delete"
                @click="handleDelete(slot)"
              >
                <Icon name="trash" /> 删除
              </button>
            </div>
          </div>
        </div>

        <div class="save-footer">
          <button class="btn btn-primary" @click="emit('close')">关闭</button>
        </div>
      </div>
    </div>
  </Teleport>

  <ConfirmDialog
    :show="pendingDeleteSlot !== null"
    title="删除存档"
    :message="`确定要删除槽位 ${pendingDeleteSlot} 的存档吗？`"
    :consequences="['此操作不可撤销，该槽位的进度将永久清除']"
    confirm-text="确认删除"
    danger
    @confirm="confirmDelete"
    @cancel="pendingDeleteSlot = null"
  />
</template>

<style scoped>
.save-overlay {
  position: fixed;
  inset: 0;
  background: var(--overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease;
}

.save-dialog {
  width: 480px;
  max-width: 90vw;
  max-height: 80vh;
  background: var(--bg-panel);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.save-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--bg-elevated);
  border-bottom: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  color: var(--gold);
}

.save-header h2 {
  margin: 0;
  font-size: 12px;
  font-family: var(--font-game);
  color: var(--gold);
  display: flex; align-items: center; gap: 6px;
}

.save-close {
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  color: var(--text-muted);
  width: 24px; height: 24px;
  border-radius: 2px;
  cursor: pointer;
  font-size: 14px;
  font-family: var(--font-game);
  display: flex;
  align-items: center;
  justify-content: center;
}
.save-close:hover { background: var(--gold); color: #1a1917; border-color: var(--gold); }

.save-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.save-hint {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 16px;
  padding: 8px 12px;
  background: var(--bg-paper);
  border-radius: 2px;
  border-left: 2px solid color-mix(in srgb, var(--gold) 30%, transparent);
}

.save-slot {
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  padding: 12px;
  margin-bottom: 10px;
  background: var(--bg-paper);
  transition: none;
}
.save-slot:hover { border-color: color-mix(in srgb, var(--gold) 60%, transparent); background: var(--bg-elevated); }
.save-slot.filled { border-color: color-mix(in srgb, var(--gold) 40%, transparent); }
.save-slot.saving { border-color: var(--green); background: var(--bg-elevated); }

.slot-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.slot-number {
  font-weight: 600;
  font-size: 12px;
  font-family: var(--font-game);
  color: var(--ink);
}

.slot-saving {
  font-size: 11px;
  color: var(--green);
  font-family: var(--font-game);
}

.slot-info {
  margin-bottom: 8px;
}

.slot-name {
  font-size: 12px;
  color: var(--text-primary);
  font-weight: 500;
  font-family: var(--font-game);
}

.slot-meta {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 2px;
  font-family: var(--font-game);
}

.slot-empty {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.slot-actions {
  display: flex;
  gap: 6px;
}

.btn-save { background: var(--green); color: var(--text-inverse); border-color: var(--green); }
.btn-save:hover { background: #3d6649; }
.btn-load { background: var(--gold); color: #1a1917; border-color: var(--gold); }
.btn-load:hover { background: var(--gold-dark); }
.btn-delete { background: transparent; color: var(--red); border-color: var(--red); }
.btn-delete:hover { background: var(--red); color: var(--text-inverse); }

.save-footer {
  padding: 10px 16px;
  border-top: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  display: flex;
  justify-content: flex-end;
}


</style>
