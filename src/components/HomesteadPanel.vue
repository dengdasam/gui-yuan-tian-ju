<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import { homesteadItems } from '../data/homestead'
import { showToast } from '../composables/useSettings'

const store = useGameStore()
const filter = ref<'全部' | '观赏' | '产出' | '实用'>('全部')

const list = computed(() => {
  if (filter.value === '全部') return homesteadItems
  return homesteadItems.filter(i => i.category === filter.value)
})

const ownedCount = computed(() => store.homesteadOwned.length)

function canBuild(id: string): boolean {
  return store.isHomesteadUnlocked(id) && store.player.gold >= (homesteadItems.find(h => h.id === id)?.cost ?? 0)
}

function build(id: string) {
  const def = homesteadItems.find(h => h.id === id)
  if (!def) return
  if (!store.isHomesteadUnlocked(id)) {
    showToast('尚未满足建造条件', 'warn')
    return
  }
  if (store.player.gold < def.cost) {
    showToast('铜钱不足', 'warn')
    return
  }
  if (store.buildHomestead(id)) {
    showToast(`院中添了【${def.name}】`, 'success')
  }
}

function collect() {
  if (!store.homesteadCanCollect) {
    showToast('今日院中产出已收，明日再来', 'info')
    return
  }
  const before = store.homesteadLastReport
  if (store.collectHomestead()) {
    const r = store.homesteadLastReport
    if (r && r !== before) {
      const parts: string[] = []
      if (r.gold > 0) parts.push(`${r.gold} 文`)
      if (r.fame > 0) parts.push(`声望 +${r.fame}`)
      r.items.forEach(i => parts.push(`${i.name}×${i.quantity}`))
      showToast(parts.length ? `院中收获：${parts.join('、')}` : '院中暂无可收产出', parts.length ? 'success' : 'info')
    }
  }
}

function effectShort(id: string): string {
  const def = homesteadItems.find(h => h.id === id)
  return def?.effect.label ?? ''
}

function conditionText(id: string): string {
  const def = homesteadItems.find(h => h.id === id)
  return def?.unlockCondition ?? ''
}
</script>

<template>
  <div class="homestead-panel panel">
    <div class="panel-header">
      <h3 class="panel-title"><Icon name="village" /> 家宅庭院</h3>
      <span class="charm-badge"><Icon name="heart" /> 雅致 {{ store.homesteadCharm }}</span>
    </div>

    <!-- 今日收成 -->
    <div class="collect-card" :class="{ ready: store.homesteadCanCollect }">
      <div class="collect-info">
        <div class="collect-title">
          <Icon name="sparkle" /> 今日院中收成
          <span v-if="store.homesteadCanCollect" class="collect-ready">可收取</span>
        </div>
        <div class="collect-desc">
          <template v-if="store.homesteadOwned.length === 0">院中还是空地，先添置些物什吧。</template>
          <template v-else-if="store.homesteadCanCollect">鸡舍、粮仓、茶棚都已备好，去收取今日所得。</template>
          <template v-else>今日已收，明日再来看看。</template>
        </div>
      </div>
      <button class="btn btn-small btn-gold" :disabled="!store.homesteadCanCollect" @click="collect">
        收取
      </button>
    </div>

    <!-- 分类 -->
    <div class="tabs">
      <button
        v-for="c in (['全部', '观赏', '产出', '实用'] as const)"
        :key="c"
        class="tab-btn"
        :class="{ active: filter === c }"
        @click="filter = c"
      >{{ c }}</button>
    </div>

    <!-- 建筑列表 -->
    <div class="build-list">
      <div
        v-for="item in list"
        :key="item.id"
        class="build-card"
        :class="{
          owned: store.homesteadOwned.includes(item.id),
          locked: !store.isHomesteadUnlocked(item.id) && !store.homesteadOwned.includes(item.id)
        }"
      >
        <div class="build-icon"><Icon :name="item.icon" /></div>
        <div class="build-body">
          <div class="build-head">
            <span class="build-name">{{ item.name }}</span>
            <span class="build-cat" :class="'cat-' + item.category">{{ item.category }}</span>
          </div>
          <div class="build-desc">{{ item.description }}</div>
          <div class="build-effect"><Icon name="sparkle" /> {{ effectShort(item.id) }}</div>
          <div v-if="!store.homesteadOwned.includes(item.id)" class="build-foot">
            <span class="build-cost">{{ item.cost }} 文</span>
            <span v-if="!store.isHomesteadUnlocked(item.id)" class="build-req">
              <Icon name="lock" /> {{ conditionText(item.id) }}
            </span>
            <span v-else class="build-gain">条件已满足</span>
          </div>
          <div v-else class="build-owned"><Icon name="check-circle" /> 已建成</div>
        </div>
        <button
          v-if="!store.homesteadOwned.includes(item.id)"
          class="btn btn-small btn-gold build-btn"
          :disabled="!canBuild(item.id)"
          @click="build(item.id)"
        >建造</button>
      </div>
    </div>

    <div class="homestead-note">
      <Icon name="info" /> 已建成 {{ ownedCount }}/{{ homesteadItems.length }} 处。观赏建筑提升雅致与声望，产出建筑每日可收取物品或铜钱。
    </div>
  </div>
</template>

<style scoped>
.homestead-panel { display: flex; flex-direction: column; }
.panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.panel-title { font-family: var(--font-game); font-size: 12px; font-weight: 600; color: var(--gold); display: flex; align-items: center; gap: 6px; }
.charm-badge {
  font-size: 11px; color: var(--gold); background: var(--bg-primary);
  padding: 2px 10px; border-radius: 2px; display: inline-flex; align-items: center; gap: 4px;
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  font-family: var(--font-game);
}

.collect-card {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 12px; margin-bottom: 10px;
  background: var(--bg-paper); border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent); border-radius: 2px;
}
.collect-card.ready { border-color: var(--gold); background: var(--bg-elevated); }
.collect-info { flex: 1; min-width: 0; }
.collect-title { font-size: 12px; font-weight: 600; color: var(--ink); display: flex; align-items: center; gap: 4px; font-family: var(--font-game); }
.collect-ready { font-size: 10px; color: var(--red); border: 1px solid var(--red); border-radius: 2px; padding: 0 4px; margin-left: 4px; }
.collect-desc { font-size: 11px; color: var(--text-muted); margin-top: 2px; }

.tabs { display: flex; gap: 4px; margin-bottom: 10px; border-bottom: 1px solid var(--border-light); padding-bottom: 6px; }
.tab-btn {
  font-family: var(--font-game); font-size: 12px; padding: 4px 12px; border: 1px solid transparent;
  background: transparent; color: var(--text-muted); cursor: pointer; border-radius: 2px;
}
.tab-btn:hover { color: var(--gold); }
.tab-btn.active { background: var(--gold); color: #1a1917; border-color: var(--gold); }

.build-list { display: flex; flex-direction: column; gap: 8px; }
.build-card {
  display: flex; align-items: flex-start; gap: 10px; padding: 10px;
  background: var(--bg-paper); border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent); border-radius: 2px;
  transition: none;
}
.build-card:hover { border-color: color-mix(in srgb, var(--gold) 60%, transparent); background: var(--bg-elevated); }
.build-card.owned { border-color: var(--gold); background: var(--bg-elevated); }
.build-card.locked { opacity: 0.62; }
.build-icon { font-size: 22px; width: 30px; text-align: center; flex-shrink: 0; color: var(--ink); }
.build-body { flex: 1; min-width: 0; }
.build-head { display: flex; align-items: center; gap: 6px; }
.build-name { font-size: 12px; font-weight: 600; color: var(--text-primary); font-family: var(--font-game); }
.build-cat { font-size: 10px; padding: 0 5px; border-radius: 2px; border: 1px solid var(--border-light); color: var(--text-muted); }
.build-cat.cat-产出 { color: var(--gold); border-color: var(--gold); }
.build-cat.cat-实用 { color: var(--green); border-color: var(--green); }
.build-desc { font-size: 11px; color: var(--text-secondary); margin-top: 3px; line-height: 1.5; }
.build-effect { font-size: 11px; color: var(--gold); margin-top: 3px; display: flex; align-items: center; gap: 3px; }
.build-foot { display: flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 11px; }
.build-cost { color: var(--gold); font-weight: 600; font-family: var(--font-game); }
.build-req { color: var(--text-muted); display: inline-flex; align-items: center; gap: 2px; }
.build-gain { color: var(--green); }
.build-owned { font-size: 11px; color: var(--gold); margin-top: 4px; display: inline-flex; align-items: center; gap: 3px; }
.build-btn { flex-shrink: 0; align-self: center; }
.homestead-note { margin-top: 10px; font-size: 11px; color: var(--text-muted); display: flex; align-items: flex-start; gap: 4px; line-height: 1.6; }
</style>
