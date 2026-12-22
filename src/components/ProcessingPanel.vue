<script setup lang="ts">
import { ref } from 'vue'
import { useGameStore } from '../stores/game'
import { useProcessing, getItemDisplayName, getProducerRecipe } from '../composables/useProcessing'
import { showToast } from '../composables/useSettings'

const store = useGameStore()
const { availableRecipes, lockedRecipes, hasIngredients, hasStamina, canStart, getFreeSlot, countOf } = useProcessing()
const selectedRecipe = ref<string | null>(null)
const showLocked = ref(false)

/** 该配方是否是两段加工链的第二步（原料是另一种成品） */
function isChainStep(recipeId: string): boolean {
  const r = availableRecipes.value.find(x => x.id === recipeId)
  return !!r && !!getProducerRecipe(r.inputItemId)
}

function startProcess(recipeId: string) {
  const slotId = getFreeSlot()
  if (slotId === null) return
  const recipe = availableRecipes.value.find(r => r.id === recipeId)
  const ok = store.startProcessing(slotId, recipeId)
  if (ok) {
    showToast(`开始加工【${recipe?.name ?? '配方'}】，${recipe?.processDays ?? 0} 天后可取`, 'success')
  } else {
    showToast('无法开始加工：材料、体力或槽位不足', 'warn')
  }
  selectedRecipe.value = null
}

function claim(slotId: number) {
  const slot = store.processingState.slots.find(s => s.id === slotId)
  const recipe = slot?.recipeId ? availableRecipes.value.find(r => r.id === slot.recipeId) : undefined
  if (store.claimProcessed(slotId)) {
    showToast(`收取了【${recipe?.outputName ?? '成品'}】`, 'success')
  } else {
    showToast('尚未加工完成，无法收取', 'warn')
  }
}

function upgradeSlot() {
  const cost = upgradeCost()
  if (store.upgradeProcessingSlot()) {
    showToast(`加工坊升级成功，花费 ${cost} 文`, 'success')
  } else {
    showToast('升级失败：已满级或铜钱不足', 'warn')
  }
}

function canUpgrade(): boolean {
  const costs = [0, 200, 500]
  const idx = store.processingState.maxSlots
  return idx < 3 && store.player.gold >= costs[idx]
}

function upgradeCost(): number {
  const costs = [0, 200, 500]
  return costs[store.processingState.maxSlots] || 0
}
</script>

<template>
  <div class="processing-root">
    <!-- 加工槽位 -->
    <div class="slots-section">
      <div class="section-header">
        <span><Icon name="hammer" /> 加工槽位</span>
        <button
          v-if="canUpgrade()"
          class="btn btn-tiny upgrade-btn"
          @click="upgradeSlot"
        >+ 升级 ({{ upgradeCost() }}文)</button>
      </div>
      <div class="slots-grid">
        <div
          v-for="slot in store.processingState.slots"
          :key="slot.id"
          class="slot-card"
          :class="{
            'slot-processing': slot.status === 'processing',
            'slot-done': slot.status === 'done',
          }"
        >
          <!-- 空闲 -->
          <div v-if="slot.status === 'idle'" class="slot-idle">
            <span class="slot-icon"><Icon name="empty" /></span>
            <span class="slot-label">空闲</span>
          </div>

          <!-- 加工中 -->
          <div v-else-if="slot.status === 'processing'" class="slot-active">
            <span class="slot-icon"><Icon name="settings" /></span>
            <span class="slot-recipe-name">
              {{ availableRecipes.find(r => r.id === slot.recipeId)?.name || '加工中' }}
            </span>
            <div class="progress-bar-wrap">
              <div
                class="progress-bar-fill"
                :style="{ width: slot.progress + '%' }"
              ></div>
            </div>
            <span class="progress-text">{{ slot.progress }}%</span>
          </div>

          <!-- 完成 -->
          <div v-else class="slot-done-content">
            <span class="slot-icon"><Icon name="check-circle" /></span>
            <span class="slot-recipe-name">
              {{ availableRecipes.find(r => r.id === slot.recipeId)?.outputName || '成品' }}
            </span>
            <button class="btn btn-tiny claim-btn" @click="claim(slot.id)">
              领取
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 配方列表 -->
    <div class="recipes-section">
      <div class="section-header"><Icon name="scroll" /> 加工配方</div>

      <div class="no-recipes" v-if="availableRecipes.length === 0">
        <p>暂无可用的加工配方。</p>
        <p class="hint">提升田地等级或与村民增进好感来解锁新配方。</p>
      </div>

      <div
        v-for="recipe in availableRecipes"
        :key="recipe.id"
        class="recipe-card"
        :class="{ 'recipe-disabled': !canStart(recipe) }"
        @click="canStart(recipe) && startProcess(recipe.id)"
      >
        <div class="recipe-top">
          <span class="recipe-icon"><Icon :name="recipe.outputIcon" /></span>
          <div class="recipe-info">
            <div class="recipe-name">{{ recipe.name }}</div>
            <div class="recipe-desc">{{ recipe.description }}</div>
          </div>
          <div class="recipe-arrow" v-if="canStart(recipe)">▶</div>
        </div>
        <div class="recipe-meta">
          <span class="meta-item">
            <Icon name="box" /> <Icon :name="recipe.outputIcon" />×{{ recipe.outputQuantity }}
            <Icon name="arrow-left" /> {{ recipe.inputQuantity }}份{{ getItemDisplayName(recipe.inputItemId) }}
          </span>
          <span class="meta-item" :class="{ 'meta-own': hasIngredients(recipe) }">
            现有 {{ countOf(recipe.inputItemId) }}/{{ recipe.inputQuantity }}
          </span>
          <span class="meta-item meta-chain" v-if="isChainStep(recipe.id)">二次加工</span>
          <span class="meta-item">⏱ {{ recipe.processDays }}天</span>
          <span class="meta-item"><Icon name="muscle" /> {{ recipe.staminaCost }}体力</span>
          <span
            class="meta-item meta-warn"
            v-if="!hasIngredients(recipe)"
          ><Icon name="alert" /> 原料不足</span>
          <span
            class="meta-item meta-warn"
            v-else-if="!hasStamina(recipe)"
          ><Icon name="alert" /> 体力不足</span>
        </div>
      </div>

      <!-- 未解锁配方提示：告诉玩家还差什么 -->
      <div class="locked-hint" v-if="lockedRecipes.length > 0">
        <button class="locked-toggle" @click="showLocked = !showLocked">
          <Icon name="lock" /> 还有 {{ lockedRecipes.length }} 道配方未解锁
          <span class="locked-caret">{{ showLocked ? '收起' : '查看' }}</span>
        </button>
        <div v-if="showLocked" class="locked-list">
          <div v-for="l in lockedRecipes" :key="l.recipe.id" class="locked-item">
            <span class="locked-icon"><Icon :name="l.recipe.outputIcon" /></span>
            <span class="locked-name">{{ l.recipe.name }}</span>
            <span class="locked-reason">{{ l.reason }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.processing-root {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 0;
  max-height: 100%;
  overflow-y: auto;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  color: var(--ink);
  font-size: 13px;
  padding: 4px 0;
  border-bottom: 1px solid var(--border-light);
  margin-bottom: 4px;
}

/* 槽位 */
.slots-grid {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.slot-card {
  flex: 1;
  min-width: 90px;
  border-radius: 8px;
  padding: 10px;
  border: 2px dashed var(--border-light);
  background: var(--paper);
  text-align: center;
  transition: all 0.25s;
}

.slot-processing {
  border-color: var(--gold-light);
  background: linear-gradient(135deg, var(--bg-elevated), #faf3d8);
}

.slot-done {
  border-color: #6abf6a;
  background: linear-gradient(135deg, #f0faf0, #e6f5e6);
  border-style: solid;
}

.slot-idle {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  color: var(--ink-muted);
  font-size: 12px;
}

.slot-icon { font-size: 22px; }

.slot-active, .slot-done-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.slot-recipe-name {
  font-size: 12px;
  color: var(--ink);
  font-weight: 500;
}

.progress-bar-wrap {
  width: 100%;
  height: 6px;
  background: var(--border-light);
  border-radius: 3px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(to right, #c8a45c, #d4b86a);
  border-radius: 3px;
  transition: width 0.3s;
}

.progress-text {
  font-size: 11px;
  color: var(--ink-muted);
}

.claim-btn {
  background: linear-gradient(to bottom, #6abf6a, #4a9f4a);
  color: #fff;
  border: none;
  padding: 3px 14px;
}
.claim-btn:hover {
  background: linear-gradient(to bottom, #7ad07a, #5ab05a);
}

/* 配方 */
.recipes-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.recipe-card {
  border: 1px solid var(--border-light);
  border-radius: 8px;
  padding: 10px;
  cursor: pointer;
  background: var(--paper);
  transition: all 0.2s;
}
.recipe-card:hover:not(.recipe-disabled) {
  border-color: var(--gold-light);
  background: linear-gradient(135deg, var(--bg-elevated), #fff);
  box-shadow: 0 2px 6px rgba(200, 164, 92, 0.15);
}
.recipe-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.recipe-top {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.recipe-icon { font-size: 22px; flex-shrink: 0; }

.recipe-info { flex: 1; min-width: 0; }

.recipe-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.recipe-desc {
  font-size: 11px;
  color: var(--ink-muted);
  margin-top: 2px;
  line-height: 1.4;
}

.recipe-arrow {
  color: var(--gold);
  font-size: 12px;
  flex-shrink: 0;
  align-self: center;
}

.recipe-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.meta-item {
  font-size: 11px;
  color: var(--ink-muted);
  background: var(--bg-light);
  padding: 1px 6px;
  border-radius: 3px;
}

.meta-warn {
  color: #c34043;
  background: var(--bg-paper);
}

.meta-own {
  color: var(--green);
}

.meta-chain {
  color: var(--gold-dark);
  background: var(--gold-bg, #fdf6e3);
}

/* 未解锁配方提示 */
.locked-hint {
  margin-top: 8px;
}
.locked-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  font-family: var(--font-body);
  font-size: 12px;
  color: var(--ink-muted);
  background: var(--paper);
  border: 1px dashed var(--border-light);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}
.locked-toggle:hover {
  border-color: var(--gold-light);
  color: var(--gold-dark);
}
.locked-caret {
  margin-left: auto;
  font-size: 11px;
  color: var(--gold-dark);
}
.locked-list {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.locked-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  font-size: 12px;
  background: var(--bg-paper);
  border: 1px solid var(--border-light);
  border-radius: 6px;
}
.locked-icon {
  flex-shrink: 0;
  color: var(--ink-muted);
  opacity: 0.6;
}
.locked-name {
  font-weight: 600;
  color: var(--ink);
  flex-shrink: 0;
}
.locked-reason {
  font-size: 11px;
  color: var(--ink-muted);
  margin-left: auto;
  text-align: right;
}

.no-recipes {
  text-align: center;
  padding: 20px 8px;
  color: var(--ink-muted);
  font-size: 12px;
}
.no-recipes .hint {
  margin-top: 4px;
  font-size: 11px;
  color: var(--gold-dark);
}

/* tiny buttons */
.btn-tiny {
  font-size: 11px;
  padding: 2px 10px;
  border-radius: 4px;
  cursor: pointer;
  border: 1px solid var(--border-light);
  background: var(--paper);
  color: var(--ink);
  transition: all 0.2s;
}
.btn-tiny:hover {
  border-color: var(--gold);
  background: var(--gold-bg);
}

.upgrade-btn {
  border-color: var(--gold-light);
  color: var(--gold-dark);
}
</style>
