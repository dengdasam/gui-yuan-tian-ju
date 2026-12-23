<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import { showToast } from '../composables/useSettings'
import ConfirmDialog from './ConfirmDialog.vue'

const store = useGameStore()

const activeTab = ref<'all' | 'seed' | 'crop' | 'processed' | 'gift' | 'special' | 'tool'>('all')
const selectedItem = ref<string | null>(null)

// ---- 出售确认（防止误触一键全卖） ----
const pendingSell = ref<{ itemId: string; name: string; quantity: number } | null>(null)
const sellConsequences = ref<string[]>([])

const filteredItems = computed(() => {
  if (activeTab.value === 'all') return store.player.inventory
  return store.player.inventory.filter(i => i.type === activeTab.value)
})

const itemCount = computed(() => store.player.inventory.reduce((sum, i) => sum + i.quantity, 0))

function getTypeLabel(type: string): string {
  const map: Record<string, string> = { seed: '种子', crop: '作物', processed: '成品', gift: '礼物', special: '特殊', tool: '工具' }
  return map[type] || type
}

function getTypeColor(type: string): string {
  const map: Record<string, string> = { seed: '#5a9e6f', crop: '#c8a45c', processed: '#b45309', gift: '#c34043', special: '#7c3aed', tool: '#6366f1' }
  return map[type] || '#999'
}

function sellUnit(itemId: string): number {
  return store.getSellUnitPrice(itemId)
}

function askSell(item: { itemId: string; name: string; quantity: number }) {
  pendingSell.value = { itemId: item.itemId, name: item.name, quantity: item.quantity }
  const unit = sellUnit(item.itemId)
  const lines = [
    `出售【${item.name}】×${item.quantity}，单价 ${unit} 文，共得 ${unit * item.quantity} 文`,
    '出售后不可撤回'
  ]
  if (store.goldBonusPercent > 0) {
    lines.unshift(`已含议价/称号加成 +${store.goldBonusPercent}%`)
  }
  sellConsequences.value = lines
}

function doSell() {
  const p = pendingSell.value
  pendingSell.value = null
  if (!p) return
  const unit = sellUnit(p.itemId)
  const ok = store.sellItem(p.itemId, p.quantity)
  if (ok) {
    showToast(`已出售【${p.name}】×${p.quantity}，得 ${unit * p.quantity} 文`, 'success')
  } else {
    showToast('出售失败，物品不足或不存在', 'warn')
  }
}

function useItem(itemId: string) {
  const item = store.player.inventory.find(i => i.itemId === itemId)
  if (!item) return

  if (item.type === 'seed') {
    // 种子使用：跳转到种田
    selectedItem.value = itemId
    store.addLog(`选中了【${item.name}】，前往田地进行种植。`, 'action')
    showToast(`已选中【${item.name}】，请到「田地」面板种植`, 'info')
  } else if (item.type === 'crop' || item.type === 'processed') {
    // 作物/成品：确认后出售
    askSell(item)
  } else if (item.type === 'gift') {
    selectedItem.value = itemId
    store.addLog(`选中了【${item.name}】，可前往村中送给NPC。`, 'action')
    showToast(`已选中【${item.name}】，请到「村中」面板送给 NPC`, 'info')
  } else if (item.type === 'tool') {
    // 工具：直接尝试使用（可对目标田地生效的会自动选择）
    const ok = store.useShopItem(item.itemId)
    if (ok) {
      showToast(`已使用【${item.name}】`, 'success')
    } else {
      showToast(`【${item.name}】需要在「田地」面板中选择目标田地使用`, 'info')
    }
  }
}

const tabItems: { key: typeof activeTab.value; label: string; icon: string }[] = [
  { key: 'all', label: '全部', icon: 'bag' },
  { key: 'seed', label: '种子', icon: 'nut' },
  { key: 'crop', label: '作物', icon: 'grain' },
  { key: 'processed', label: '成品', icon: 'canned' },
  { key: 'tool', label: '工具', icon: 'wrench' },
  { key: 'gift', label: '礼物', icon: 'gift' },
  { key: 'special', label: '特殊', icon: 'gem' }
]
</script>

<template>
  <div class="inventory-panel panel">
    <div class="panel-header">
      <h3 class="panel-title"><Icon name="bag" /> 背包</h3>
      <span class="item-count">{{ itemCount }}件物品</span>
    </div>

    <!-- 分类Tab -->
    <div class="tabs">
      <button
        v-for="tab in tabItems"
        :key="tab.key"
        class="tab-btn"
        :class="{ active: activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        <Icon :name="tab.icon" /> {{ tab.label }}
      </button>
    </div>

    <!-- 物品列表 -->
    <div class="item-list">
      <div v-if="filteredItems.length === 0" class="empty-state">
        {{ activeTab === 'all' ? '背包空空如也' : '该分类没有物品' }}
      </div>
      <div
        v-for="item in filteredItems"
        :key="item.itemId"
        class="item-card"
        :class="{ selected: selectedItem === item.itemId }"
        @click="useItem(item.itemId)"
      >
        <div class="item-icon"><Icon :name="item.icon" /></div>
        <div class="item-body">
          <div class="item-name">{{ item.name }}</div>
          <div class="item-desc">{{ item.description }}</div>
        </div>
        <div class="item-right">
          <span class="item-qty">×{{ item.quantity }}</span>
          <span class="item-type-tag" :style="{ color: getTypeColor(item.type), borderColor: getTypeColor(item.type) }">
            {{ getTypeLabel(item.type) }}
          </span>
          <span v-if="item.type === 'crop' || item.type === 'processed'" class="item-sell-hint">
            可卖 {{ sellUnit(item.itemId) }} 文/件
          </span>
        </div>
      </div>
    </div>

    <ConfirmDialog
      :show="!!pendingSell"
      title="确认出售"
      message="出售后物品将从背包移除，是否继续？"
      :consequences="sellConsequences"
      confirm-text="确认出售"
      danger
      @confirm="doSell"
      @cancel="pendingSell = null"
    />

    <!-- 选中物品操作 -->
    <div v-if="selectedItem" class="item-actions">
      <span class="selected-label">已选中：{{ store.player.inventory.find(i => i.itemId === selectedItem)?.name }}</span>
      <button class="btn btn-small" @click="selectedItem = null">取消选择</button>
    </div>
  </div>
</template>

<style scoped>
.inventory-panel {
  display: flex;
  flex-direction: column;
  max-height: 420px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.panel-title {
  font-family: var(--font-game);
  font-size: 12px;
  font-weight: 600;
  color: var(--gold);
  display: flex; align-items: center; gap: 6px;
}

.item-count {
  font-size: 11px;
  font-family: var(--font-game);
  color: var(--text-muted);
  background: var(--bg-primary);
  padding: 2px 10px;
  border-radius: 2px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
}

.tabs {
  display: flex;
  gap: 2px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--border-light);
  padding-bottom: 6px;
  overflow-x: auto;
}

.tab-btn {
  font-family: var(--font-game);
  font-size: 12px;
  padding: 4px 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 2px;
  transition: none;
  white-space: nowrap;
}
.tab-btn:hover { color: var(--gold); }
.tab-btn.active { background: var(--gold); color: #1a1917; border-color: var(--gold); }

.item-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
}

.empty-state {
  padding: 30px 20px;
  text-align: center;
  color: var(--text-muted);
  font-size: 12px;
}

.item-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  cursor: pointer;
  transition: none;
}

.item-card:hover {
  border-color: color-mix(in srgb, var(--gold) 60%, transparent);
  background: var(--bg-elevated);
}

.item-card.selected {
  border-color: var(--gold);
  background: var(--bg-elevated);
}

.item-icon {
  font-size: 28px;
  width: 36px;
  text-align: center;
  flex-shrink: 0;
}

.item-body {
  flex: 1;
  min-width: 0;
}

.item-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  font-family: var(--font-game);
}

.item-desc {
  font-size: 11px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

.item-qty {
  font-size: 14px;
  font-weight: 700;
  color: var(--gold);
  font-family: var(--font-game);
}

.item-type-tag {
  font-size: 10px;
  padding: 1px 6px;
  border: 1px solid;
  border-radius: 2px;
  font-family: var(--font-game);
}

.item-sell-hint {
  font-size: 10px;
  color: var(--gold);
  white-space: nowrap;
}

.item-actions {
  margin-top: 10px;
  padding: 8px 12px;
  background: var(--bg-primary);
  border-radius: 2px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-family: var(--font-game);
}

.selected-label {
  color: var(--ink);
  font-weight: 500;
}
</style>
