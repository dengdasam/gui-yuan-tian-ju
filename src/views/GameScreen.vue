<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import { PANEL_GROUPS, type PanelKey } from '../data/navigation'
import { showToast } from '../composables/useSettings'
import StoryPanel from '../components/StoryPanel.vue'
import SceneCanvas from '../components/SceneCanvas.vue'
import FarmPanel from '../components/FarmPanel.vue'
import MarketPanel from '../components/MarketPanel.vue'
import NPCPanel from '../components/NPCPanel.vue'
import InventoryPanel from '../components/InventoryPanel.vue'
import StatusBar from '../components/StatusBar.vue'
import SeasonalEventDialog from '../components/SeasonalEventDialog.vue'
import SaveDialog from '../components/SaveDialog.vue'
import MiniGameHub from '../components/MiniGameHub.vue'
import ProcessingPanel from '../components/ProcessingPanel.vue'
import HomesteadPanel from '../components/HomesteadPanel.vue'
import QuestJournal from '../components/QuestJournal.vue'
import AchievementPanel from '../components/AchievementPanel.vue'
import CharacterPanel from '../components/CharacterPanel.vue'
import SettingsDialog from '../components/SettingsDialog.vue'
import MapMenu from '../components/MapMenu.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import ToastStack from '../components/ToastStack.vue'
import MobileDock from '../components/MobileDock.vue'

const store = useGameStore()
const showSaveDialog = ref(false)
const showSettings = ref(false)
const showMapMenu = ref(false)
const activeRightTab = ref<PanelKey>('farm')

const activeGroup = computed(() =>
  PANEL_GROUPS.find(g => g.panels.some(p => p.key === activeRightTab.value)) ?? PANEL_GROUPS[0]
)
const groupPanels = computed(() => activeGroup.value.panels)
const panelIndex = computed(() => Math.max(0, groupPanels.value.findIndex(p => p.key === activeRightTab.value)))
const prevPanel = computed(() => groupPanels.value[panelIndex.value - 1] ?? null)
const nextPanel = computed(() => groupPanels.value[panelIndex.value + 1] ?? null)

function selectGroup(key: (typeof PANEL_GROUPS)[number]['key']) {
  const group = PANEL_GROUPS.find(g => g.key === key)
  if (!group) return
  if (!group.panels.some(p => p.key === activeRightTab.value)) {
    activeRightTab.value = group.panels[0].key
  }
}

function selectPanel(key: PanelKey) {
  activeRightTab.value = key
}

function flipPanel(dir: -1 | 1) {
  const target = groupPanels.value[panelIndex.value + dir]
  if (target) activeRightTab.value = target.key
}

function groupBadge(key: (typeof PANEL_GROUPS)[number]['key']): number {
  const group = PANEL_GROUPS.find(g => g.key === key)
  if (!group) return 0
  return group.panels.reduce((sum, p) => sum + badgeFor(p.key), 0)
}

function badgeFor(key: PanelKey): number {
  if (key === 'quest') return store.questNotifications.length
  if (key === 'achievement') return store.achievementState.notificationQueue.filter(n => !n.read).length
  if (key === 'character') return store.player.skillPoints + store.player.attributePoints
  if (key === 'homestead') return store.homesteadCanCollect ? 1 : 0
  return 0
}

// ---- 歇息确认（体力偏低或深夜时写清后果） ----
const confirmRest = ref(false)
const restConsequences = ref<string[]>([])

function requestRest() {
  const lowStamina = store.player.stamina <= 20
  const lateNight = store.date.timeOfDay === '深夜'
  if (!lowStamina && !lateNight) {
    doRest()
    return
  }
  const timeOrder = ['清晨', '上午', '午后', '傍晚', '深夜']
  const nextTime = timeOrder[(timeOrder.indexOf(store.date.timeOfDay) + 1) % timeOrder.length]
  const lines = [
    `推进一天，进入「${nextTime}」，天气将重新变化`,
    `体力恢复 10 点（当前 ${store.player.stamina}/${store.effectiveMaxStamina}）`,
    '作物生长一天，作坊加工推进一天，每日事务刷新'
  ]
  if (lowStamina) lines.unshift('当前体力偏低，歇息后再劳作更稳妥')
  if (lateNight) lines.unshift('夜深露重，此时歇息正合时宜')
  restConsequences.value = lines
  confirmRest.value = true
}

function doRest() {
  confirmRest.value = false
  store.advanceTime()
  showToast(`歇息毕 · 永安${store.date.year}年${store.date.month}月${store.date.day}日 ${store.date.timeOfDay}`, 'success')
}
</script>

<template>
  <div class="game-screen">
    <!-- 顶栏：状态信息 -->
    <StatusBar
      @open-save="showSaveDialog = true"
      @open-settings="showSettings = true"
      @request-rest="requestRest"
    />

    <!-- 主体区域 -->
    <div class="game-main">
      <!-- 左侧：场景展示 + 故事面板 -->
      <div class="panel-left">
        <div class="panel-left-content">
          <SceneCanvas />
          <StoryPanel />
        </div>
      </div>

      <!-- 右侧：分组导航与操作面板 -->
      <div class="panel-right">
        <div class="nav-bar">
          <div class="nav-groups">
            <button
              v-for="g in PANEL_GROUPS"
              :key="g.key"
              class="nav-group-btn"
              :class="{ active: activeGroup.key === g.key }"
              @click="selectGroup(g.key)"
            >
              <Icon :name="g.icon" /> {{ g.label }}
              <span v-if="groupBadge(g.key) > 0" class="nav-badge">{{ groupBadge(g.key) }}</span>
            </button>
            <button class="nav-map-btn" title="打开村居导览" @click="showMapMenu = true">▦ 地图</button>
          </div>
          <div class="nav-sub-row">
            <button
              class="nav-flip"
              :disabled="!prevPanel"
              :title="prevPanel ? `上一项：${prevPanel.label}` : '已是本组第一项'"
              @click="flipPanel(-1)"
            >‹</button>
            <button
              v-for="p in groupPanels"
              :key="p.key"
              class="nav-sub-btn"
              :class="{ active: activeRightTab === p.key }"
              @click="selectPanel(p.key)"
            >
              <Icon :name="p.icon" /> {{ p.label }}
              <span v-if="badgeFor(p.key) > 0" class="nav-badge">{{ badgeFor(p.key) }}</span>
            </button>
            <button
              class="nav-flip"
              :disabled="!nextPanel"
              :title="nextPanel ? `下一项：${nextPanel.label}` : '已是本组最后一项'"
              @click="flipPanel(1)"
            >›</button>
          </div>
        </div>

        <div class="panel-content">
          <FarmPanel v-if="activeRightTab === 'farm'" />
          <MarketPanel v-if="activeRightTab === 'market'" />
          <NPCPanel v-if="activeRightTab === 'npc'" />
          <InventoryPanel v-if="activeRightTab === 'inventory'" />
          <ProcessingPanel v-if="activeRightTab === 'processing'" />
          <HomesteadPanel v-if="activeRightTab === 'homestead'" />
          <QuestJournal v-if="activeRightTab === 'quest'" />
          <AchievementPanel v-if="activeRightTab === 'achievement'" />
          <CharacterPanel v-if="activeRightTab === 'character'" />
        </div>
      </div>
    </div>

    <!-- 弹窗 -->
    <SeasonalEventDialog />
    <SaveDialog :show="showSaveDialog" @close="showSaveDialog = false" />
    <SettingsDialog
      :show="showSettings"
      @close="showSettings = false"
      @open-save="showSettings = false; showSaveDialog = true"
    />
    <MiniGameHub :show="store.miniGameSession.active" @close="store.endMiniGame()" />
    <MapMenu
      :open="showMapMenu"
      :current="activeRightTab"
      @close="showMapMenu = false"
      @select="selectPanel"
    />
    <ConfirmDialog
      :show="confirmRest"
      title="歇息·过一天"
      message="体力偏低或夜色已深，是否现在歇息？"
      :consequences="restConsequences"
      confirm-text="安心歇息"
      @confirm="doRest"
      @cancel="confirmRest = false"
    />
    <ToastStack />
    <MobileDock
      :low-stamina="store.player.stamina <= 20"
      @map="showMapMenu = true"
      @settings="showSettings = true"
      @save="showSaveDialog = true"
      @rest="requestRest"
    />
  </div>
</template>

<style scoped>
.game-screen {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
}

.game-main {
  flex: 1;
  display: flex;
  gap: 16px;
  padding: 0 16px 16px;
  overflow: hidden;
  min-height: 0;
}

.panel-left {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-left-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

/* 左侧故事面板随窗口伸缩：剩余高度全部交给剧情滚动区，不再依赖写死的 100vh-300px */
.panel-left-content > .story-panel {
  flex: 1 1 auto;
  min-height: 0;
}
.panel-left-content > .story-panel > .story-content {
  flex: 1 1 auto;
  min-height: 120px;
  max-height: none;
}

/* 窄屏下让左侧区域可整体滚动 */
@media (max-width: 900px) {
  .panel-left-content {
    overflow-y: auto;
  }
}

.panel-right {
  width: 440px;
  min-width: 440px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.nav-bar {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 5px;
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
  margin-bottom: 8px;
}
.nav-groups, .nav-sub-row {
  display: flex;
  gap: 4px;
  align-items: center;
}
.nav-group-btn, .nav-sub-btn, .nav-map-btn, .nav-flip {
  font-family: var(--font-game);
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 2px;
  transition: all 0.15s;
  white-space: nowrap;
}
.nav-group-btn {
  flex: 1;
  font-size: 12px;
  padding: 5px 4px;
  background: var(--bg-primary);
  color: var(--text-secondary);
  border-color: color-mix(in srgb, var(--gold) 25%, transparent);
  position: relative;
}
.nav-group-btn:hover { border-color: var(--gold); color: var(--ink); }
.nav-group-btn.active {
  background: var(--gold);
  color: #1a1917;
  border-color: var(--gold);
}
.nav-map-btn {
  font-size: 11px;
  padding: 5px 8px;
  background: var(--bg-elevated);
  color: var(--ink-light);
  border-color: color-mix(in srgb, var(--gold) 25%, transparent);
}
.nav-map-btn:hover { border-color: var(--gold); color: var(--ink); }
.nav-sub-btn {
  flex: 1;
  font-size: 12px;
  padding: 6px 4px;
  background: transparent;
  color: var(--text-muted);
}
.nav-sub-btn:hover { color: var(--ink); background: var(--bg-primary); }
.nav-sub-btn.active {
  background: var(--gold);
  color: #1a1917;
  border-color: var(--gold);
  font-weight: 600;
}
.nav-flip {
  width: 24px;
  min-width: 24px;
  font-size: 17px;
  line-height: 1;
  padding: 4px 0;
  background: var(--bg-primary);
  color: var(--ink);
  border-color: var(--border-light);
}
.nav-flip:hover:not(:disabled) { border-color: var(--gold); }
.nav-flip:disabled { opacity: 0.35; cursor: not-allowed; }
.nav-badge {
  display: inline-block;
  margin-left: 3px;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  border-radius: 2px;
  background: var(--red);
  color: var(--text-inverse);
  font-size: 10px;
  line-height: 14px;
  vertical-align: 1px;
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}

@media (max-width: 900px) {
  .game-main {
    flex-direction: column;
    padding: 0 8px 8px;
    gap: 8px;
  }
  .panel-left {
    flex: none;
    max-height: 42vh;
  }
  .panel-right {
    width: 100%;
    min-width: 100%;
    flex: 1;
  }
}
</style>
