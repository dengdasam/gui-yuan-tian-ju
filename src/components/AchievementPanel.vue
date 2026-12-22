<!--
  归园田居 - 成就/称号面板
  显示成就列表、称号装备、成就通知
-->
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import { achievements, titles, getAchievementsByCategory, getRarityLabel } from '../data/achievements'
import type { Achievement, Title, AchievementRarity } from '../types'

const store = useGameStore()

const activeTab = ref<'achievements' | 'titles' | 'notifications'>('achievements')
const selectedCategory = ref('全部')
const selectedRarity = ref('全部')
const selectedAchievement = ref<Achievement | null>(null)
const selectedTitle = ref<Title | null>(null)

const categories = ['全部', '经营', '社交', '探索', '挑战', '隐藏']
const rarityFilters = ['全部', 'common', 'uncommon', 'rare', 'epic', 'legendary']

const filteredAchievements = computed(() => {
  let list = getAchievementsByCategory(selectedCategory.value)
  
  // 隐藏未达成的隐藏成就
  list = list.filter(a => {
    if (!a.hidden) return true
    return store.achievementState.unlockedAchievements.includes(a.id)
  })
  
  // 稀有度筛选
  if (selectedRarity.value !== '全部') {
    list = list.filter(a => a.rarity === selectedRarity.value)
  }
  
  return list
})

const filteredTitles = computed(() => {
  let list = titles
  if (selectedRarity.value !== '全部') {
    list = list.filter(t => t.rarity === selectedRarity.value)
  }
  return list
})

const unlockedCount = computed(() => store.achievementState.unlockedAchievements.length)
const totalCount = computed(() => achievements.filter(a => !a.hidden || store.achievementState.unlockedAchievements.includes(a.id)).length)
const completionRate = computed(() => totalCount.value > 0 ? Math.round(unlockedCount.value / totalCount.value * 100) : 0)

function isUnlocked(achievementId: string): boolean {
  return store.achievementState.unlockedAchievements.includes(achievementId)
}

function selectAchievement(achievement: Achievement) {
  selectedAchievement.value = achievement
  selectedTitle.value = null
}

function selectTitle(title: Title) {
  selectedTitle.value = title
  selectedAchievement.value = null
}

/** 按称号 ID 查找并选中（用于成就详情跳转） */
function selectTitleById(titleId?: string) {
  if (!titleId) return
  const found = titles.find(t => t.id === titleId)
  if (found) selectTitle(found)
}

function equipSelectedTitle() {
  if (!selectedTitle.value || !selectedTitle.value.unlocked) return
  store.equipTitle(selectedTitle.value.id)
}

function unequipCurrentTitle() {
  store.unequipTitle()
}

function closeNotification(achievementId: string) {
  store.markNotificationRead(achievementId)
}

function clearAllNotifications() {
  store.clearReadNotifications()
}

function getRarityClass(rarity: AchievementRarity): string {
  return `rarity-${rarity}`
}
</script>

<template>
  <div class="achievement-panel">
    <div class="panel-header">
      <h2><Icon name="trophy" /> 成就/称号</h2>
      <div class="completion-info">
        完成度: {{ unlockedCount }}/{{ totalCount }} ({{ completionRate }}%)
      </div>
    </div>

    <!-- 通知区 -->
    <div v-if="store.achievementState.notificationQueue.filter(n => !n.read).length > 0" class="notification-area">
      <div class="notification-header">
        <span><Icon name="party" /> 新成就解锁！</span>
        <button class="btn-clear" @click="clearAllNotifications">清除已读</button>
      </div>
      <div
        v-for="notif in store.achievementState.notificationQueue.filter(n => !n.read)"
        :key="notif.achievementId"
        class="notification-item"
        :class="getRarityClass(notif.rarity)"
        @click="closeNotification(notif.achievementId)"
      >
        <span class="notif-icon"><Icon :name="achievements.find(a => a.id === notif.achievementId)?.icon || 'trophy'" /></span>
        <span class="notif-title">{{ notif.title }}</span>
        <span class="notif-rarity">{{ getRarityLabel(notif.rarity) }}</span>
        <span class="notif-close"><Icon name="close" /></span>
      </div>
    </div>

    <!-- Tab 切换 -->
    <div class="tab-bar">
      <button
        v-for="tab in (['achievements', 'titles', 'notifications'] as const)"
        :key="tab"
        :class="['tab-btn', { active: activeTab === tab }]"
        @click="activeTab = tab"
      >
        {{ tab === 'achievements' ? '成就' : tab === 'titles' ? '称号' : '通知' }}
      </button>
    </div>

    <!-- 成就列表 -->
    <div v-if="activeTab === 'achievements'" class="achievement-list">
      <div class="filter-bar">
        <div class="filter-group">
          <label>分类:</label>
          <select v-model="selectedCategory" class="filter-select">
            <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>
        <div class="filter-group">
          <label>稀有度:</label>
          <select v-model="selectedRarity" class="filter-select">
            <option v-for="r in rarityFilters" :key="r" :value="r">{{ r === '全部' ? '全部' : getRarityLabel(r) }}</option>
          </select>
        </div>
      </div>

      <div class="achievement-grid">
        <div
          v-for="achievement in filteredAchievements"
          :key="achievement.id"
          :class="['achievement-card', { unlocked: isUnlocked(achievement.id) }, getRarityClass(achievement.rarity)]"
          @click="selectAchievement(achievement)"
        >
          <div class="achievement-icon"><Icon :name="achievement.icon" /></div>
          <div class="achievement-info">
            <div class="achievement-title">{{ achievement.title }}</div>
            <div class="achievement-desc">{{ achievement.description }}</div>
            <div class="achievement-meta">
              <span :class="['rarity-badge', getRarityClass(achievement.rarity)]">{{ getRarityLabel(achievement.rarity) }}</span>
              <span v-if="isUnlocked(achievement.id)" class="unlocked-badge"><Icon name="check-circle" /> 已解锁</span>
              <span v-else class="locked-badge"><Icon name="lock" /> 未解锁</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 成就详情 -->
      <div v-if="selectedAchievement" class="detail-panel">
        <div class="detail-header">
          <span class="detail-icon"><Icon :name="selectedAchievement.icon" /></span>
          <div class="detail-title-area">
            <h3 :class="getRarityClass(selectedAchievement.rarity)">{{ selectedAchievement.title }}</h3>
            <span :class="['rarity-badge', getRarityClass(selectedAchievement.rarity)]">{{ getRarityLabel(selectedAchievement.rarity) }}</span>
          </div>
        </div>
        <div class="detail-flavor">{{ selectedAchievement.flavorText }}</div>
        <div class="detail-description">{{ selectedAchievement.description }}</div>
        <div class="detail-condition">达成条件: {{ selectedAchievement.condition }}</div>
        <div v-if="selectedAchievement.reward" class="detail-reward">
          奖励:
          <span v-if="selectedAchievement.reward.gold"> <Icon name="coin" />{{ selectedAchievement.reward.gold }}文</span>
          <span v-if="selectedAchievement.reward.fame"> <Icon name="megaphone" />{{ selectedAchievement.reward.fame }}声望</span>
          <span v-if="selectedAchievement.reward.stamina"> <Icon name="bolt" />{{ selectedAchievement.reward.stamina }}体力</span>
        </div>
        <div v-if="isUnlocked(selectedAchievement.id)" class="detail-title-reward">
          解锁称号: <span class="title-link" @click="selectTitleById(selectedAchievement?.titleId)">{{ titles.find(t => t.id === (selectedAchievement?.titleId ?? ''))?.name }}</span>
        </div>
      </div>
    </div>

    <!-- 称号列表 -->
    <div v-if="activeTab === 'titles'" class="title-list">
      <div class="filter-bar">
        <div class="filter-group">
          <label>稀有度:</label>
          <select v-model="selectedRarity" class="filter-select">
            <option v-for="r in rarityFilters" :key="r" :value="r">{{ r === '全部' ? '全部' : getRarityLabel(r) }}</option>
          </select>
        </div>
        <div class="current-title">
          当前装备: {{ store.achievementState.currentTitleId ? titles.find(t => t.id === store.achievementState.currentTitleId)?.name : '无' }}
        </div>
      </div>

      <div class="title-grid">
        <div
          v-for="title in filteredTitles"
          :key="title.id"
          :class="['title-card', { unlocked: title.unlocked, equipped: store.achievementState.currentTitleId === title.id }, getRarityClass(title.rarity)]"
          @click="selectTitle(title)"
        >
          <div class="title-icon"><Icon :name="title.icon" /></div>
          <div class="title-info">
            <div class="title-name">{{ title.name }}</div>
            <div class="title-desc">{{ title.description }}</div>
            <div class="title-meta">
              <span :class="['rarity-badge', getRarityClass(title.rarity)]">{{ getRarityLabel(title.rarity) }}</span>
              <span v-if="title.unlocked" class="unlocked-badge"><Icon name="check-circle" /> 已解锁</span>
              <span v-else class="locked-badge"><Icon name="lock" /> 未解锁</span>
              <span v-if="store.achievementState.currentTitleId === title.id" class="equipped-badge"><Icon name="crown" /> 已装备</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 称号详情 -->
      <div v-if="selectedTitle" class="detail-panel">
        <div class="detail-header">
          <span class="detail-icon"><Icon :name="selectedTitle.icon" /></span>
          <div class="detail-title-area">
            <h3 :class="getRarityClass(selectedTitle.rarity)">{{ selectedTitle.name }}</h3>
            <span :class="['rarity-badge', getRarityClass(selectedTitle.rarity)]">{{ getRarityLabel(selectedTitle.rarity) }}</span>
          </div>
        </div>
        <div class="detail-description">{{ selectedTitle.description }}</div>
        <div v-if="selectedTitle.effect && selectedTitle.effect.type !== 'none'" class="detail-effect">
          装备效果: {{ selectedTitle.effect.description }}
        </div>
        <div class="detail-actions">
          <button
            v-if="selectedTitle.unlocked && store.achievementState.currentTitleId !== selectedTitle.id"
            class="btn-equip"
            @click="equipSelectedTitle"
          >
            装备称号
          </button>
          <button
            v-if="store.achievementState.currentTitleId === selectedTitle.id"
            class="btn-unequip"
            @click="unequipCurrentTitle"
          >
            取消装备
          </button>
          <span v-if="!selectedTitle.unlocked" class="unlock-hint">
            完成成就【{{ achievements.find(a => a.id === selectedTitle?.achievementId)?.title }}】解锁
          </span>
        </div>
      </div>
    </div>

    <!-- 通知列表 -->
    <div v-if="activeTab === 'notifications'" class="notification-list">
      <div v-if="store.achievementState.notificationQueue.length === 0" class="empty-notice">
        暂无通知
      </div>
      <div
        v-for="notif in store.achievementState.notificationQueue"
        :key="notif.achievementId"
        :class="['notification-item', getRarityClass(notif.rarity), { read: notif.read }]"
      >
        <span class="notif-icon"><Icon :name="achievements.find(a => a.id === notif.achievementId)?.icon || 'trophy'" /></span>
        <div class="notif-content">
          <div class="notif-title">{{ notif.title }}</div>
          <div class="notif-day">第{{ notif.day }}天解锁</div>
        </div>
        <span :class="['notif-rarity', getRarityClass(notif.rarity)]">{{ getRarityLabel(notif.rarity) }}</span>
        <button v-if="!notif.read" class="btn-mark-read" @click="closeNotification(notif.achievementId)">标为已读</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.achievement-panel {
  padding: 16px;
  height: 100%;
  overflow-y: auto;
  background: var(--bg-primary);
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid var(--text-muted);
}

.panel-header h2 {
  margin: 0;
  color: var(--text-secondary);
}

.completion-info {
  font-size: 14px;
  color: var(--text-muted);
  font-weight: bold;
}

/* 通知区 */
.notification-area {
  background: var(--bg-elevated);
  border: 2px solid #ffd700;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 5px rgba(255, 215, 0, 0.5); }
  50% { box-shadow: 0 0 15px rgba(255, 215, 0, 0.8); }
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-weight: bold;
  color: var(--text-muted);
}

.btn-clear {
  background: var(--text-muted);
  color: white;
  border: none;
  padding: 4px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.notification-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  margin-bottom: 4px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.notification-item:hover {
  transform: translateX(4px);
}

.notif-icon {
  font-size: 24px;
}

.notif-title {
  flex: 1;
  font-weight: bold;
}

.notif-rarity {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.notif-close {
  color: #999;
  cursor: pointer;
  padding: 4px;
}

/* Tab 栏 */
.tab-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.tab-btn {
  flex: 1;
  padding: 8px 16px;
  border: 2px solid var(--text-muted);
  background: var(--bg-paper);
  color: var(--text-secondary);
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.tab-btn.active {
  background: var(--text-muted);
  color: white;
}

.tab-btn:hover {
  background: var(--border-color);
  color: white;
}

/* 筛选栏 */
.filter-bar {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  align-items: center;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-group label {
  font-size: 14px;
  color: var(--text-secondary);
  font-weight: bold;
}

.filter-select {
  padding: 4px 8px;
  border: 1px solid var(--text-muted);
  border-radius: 4px;
  background: var(--bg-paper);
  color: var(--text-secondary);
}

.current-title {
  margin-left: auto;
  font-size: 14px;
  color: var(--text-muted);
  font-weight: bold;
}

/* 成就网格 */
.achievement-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.achievement-card {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: var(--bg-paper);
  border: 2px solid var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.achievement-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.achievement-card.unlocked {
  border-color: #ffd700;
  background: var(--bg-paper);
}

.achievement-icon {
  font-size: 32px;
  min-width: 40px;
  text-align: center;
}

.achievement-info {
  flex: 1;
}

.achievement-title {
  font-weight: bold;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.achievement-card.unlocked .achievement-title {
  color: var(--text-muted);
}

.achievement-desc {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.achievement-meta {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* 稀有度颜色 */
.rarity-common { color: #9d9d9d; }
.rarity-uncommon { color: #1eff00; }
.rarity-rare { color: #0070dd; }
.rarity-epic { color: #a335ee; }
.rarity-legendary { color: #ff8000; }

.rarity-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: bold;
}

.rarity-badge.rarity-common { background: #9d9d9d; color: white; }
.rarity-badge.rarity-uncommon { background: #1eff00; color: #333; }
.rarity-badge.rarity-rare { background: #0070dd; color: white; }
.rarity-badge.rarity-epic { background: #a335ee; color: white; }
.rarity-badge.rarity-legendary { background: #ff8000; color: white; }

.unlocked-badge {
  font-size: 11px;
  color: #4caf50;
  font-weight: bold;
}

.locked-badge {
  font-size: 11px;
  color: #999;
}

/* 详情面板 */
.detail-panel {
  background: var(--bg-paper);
  border: 2px solid var(--text-muted);
  border-radius: 8px;
  padding: 16px;
  margin-top: 12px;
}

.detail-header {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}

.detail-icon {
  font-size: 48px;
}

.detail-title-area {
  flex: 1;
}

.detail-title-area h3 {
  margin: 0 0 4px 0;
  font-size: 18px;
}

.detail-flavor {
  font-style: italic;
  color: var(--text-muted);
  margin-bottom: 8px;
  padding: 8px;
  background: var(--bg-primary);
  border-radius: 4px;
  border-left: 3px solid var(--text-muted);
}

.detail-description {
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.detail-condition {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 8px;
  padding: 8px;
  background: var(--bg-primary);
  border-radius: 4px;
}

.detail-reward {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 8px;
  font-weight: bold;
}

.detail-title-reward {
  font-size: 14px;
  color: var(--text-muted);
  margin-top: 8px;
}

.title-link {
  color: #0070dd;
  cursor: pointer;
  text-decoration: underline;
}

.title-link:hover {
  color: #a335ee;
}

/* 称号列表 */
.title-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.title-card {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: var(--bg-paper);
  border: 2px solid var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.title-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.title-card.unlocked {
  border-color: #ffd700;
  background: var(--bg-paper);
}

.title-card.equipped {
  border-color: #a335ee;
  background: var(--bg-paper);
}

.title-icon {
  font-size: 32px;
  min-width: 40px;
  text-align: center;
}

.title-info {
  flex: 1;
}

.title-name {
  font-weight: bold;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.title-card.unlocked .title-name {
  color: var(--text-muted);
}

.title-desc {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.title-meta {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.equipped-badge {
  font-size: 11px;
  color: #a335ee;
  font-weight: bold;
}

.detail-effect {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 8px;
  padding: 8px;
  background: var(--bg-paper);
  border-radius: 4px;
  border-left: 3px solid #a335ee;
  font-weight: bold;
}

.detail-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.btn-equip {
  background: #4caf50;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
}

.btn-equip:hover {
  background: #45a049;
}

.btn-unequip {
  background: #f44336;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
}

.btn-unequip:hover {
  background: #da190b;
}

.unlock-hint {
  font-size: 13px;
  color: var(--text-muted);
  font-style: italic;
}

/* 通知列表 */
.notification-list {
  max-height: 500px;
  overflow-y: auto;
}

.empty-notice {
  text-align: center;
  color: var(--text-muted);
  padding: 40px;
  font-style: italic;
}

.notification-list .notification-item {
  background: var(--bg-paper);
  border: 2px solid var(--border-color);
  margin-bottom: 8px;
}

.notification-list .notification-item.read {
  opacity: 0.6;
  border-color: #e0e0e0;
}

.notif-content {
  flex: 1;
}

.notif-day {
  font-size: 12px;
  color: var(--text-muted);
}

.btn-mark-read {
  background: var(--text-muted);
  color: white;
  border: none;
  padding: 4px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}
</style>
