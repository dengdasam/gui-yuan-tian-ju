import { computed } from 'vue'
import { useGameStore } from '../stores/game'
import { processingRecipes, getRecipeById } from '../data/processing'
import type { ProcessingRecipe } from '../types'
import { crops } from '../data/crops'

/** 某物品的展示名：作物 → 作物名，成品 → 配方产物名，种子 → 去壳名 */
export function getItemDisplayName(itemId: string): string {
  const crop = crops.find(c => c.id === itemId)
  if (crop) return crop.name
  const recipe = processingRecipes.find(r => r.outputItemId === itemId)
  if (recipe) return recipe.outputName
  if (itemId.endsWith('_seed')) return `${itemId.replace('_seed', '')}种子`
  return itemId
}

/** 是否有配方可生产该物品（用于判断原料是作物还是中间加工品） */
export function getProducerRecipe(itemId: string): ProcessingRecipe | undefined {
  return processingRecipes.find(r => r.outputItemId === itemId)
}

/**
 * 解析配方解锁条件，返回未满足的原因（满足时返回 null）。
 * 支持 "云娘好感 ≥ 30"、"田地等级 ≥ 2"、"声望 ≥ 20" 等格式。
 */
export function getRecipeUnlockReason(
  recipe: ProcessingRecipe,
  store: ReturnType<typeof useGameStore>
): string | null {
  const cond = recipe.unlockCondition
  if (cond) {
    const aff = cond.match(/(.+?)好感\s*[≥>=]\s*(\d+)/)
    if (aff) {
      const npc = store.npcs.find(n => n.name === aff[1])
      const need = parseInt(aff[2])
      if (!npc || npc.affection < need) {
        return `需${aff[1]}好感 ≥ ${need}（当前 ${npc?.affection ?? 0}）`
      }
    }
    const lv = cond.match(/田地等级\s*[≥>=]\s*(\d+)/)
    if (lv && store.player.farmLevel < parseInt(lv[1])) {
      return `需田地等级 ≥ ${lv[1]}`
    }
    const fame = cond.match(/声望\s*[≥>=]\s*(\d+)/)
    if (fame && store.player.fame < parseInt(fame[1])) {
      return `需声望 ≥ ${fame[1]}`
    }
  }
  if (store.player.farmLevel < recipe.minFarmLevel) {
    return `需田地等级 ≥ ${recipe.minFarmLevel}`
  }
  return null
}

/**
 * 加工坊 UI 辅助工具
 * 核心状态在 game store 中管理（支持存档）
 */
export function useProcessing() {
  const store = useGameStore()

  /** 解锁条件是否已满足（含田地等级） */
  function isRecipeUnlocked(recipe: ProcessingRecipe): boolean {
    return getRecipeUnlockReason(recipe, store) === null
  }

  // ---- 可用配方：按当前状态即时判断（不再依赖次日 checkRecipeUnlocks） ----
  const availableRecipes = computed(() => {
    return processingRecipes.filter(r => getRecipeUnlockReason(r, store) === null)
  })

  /** 未解锁配方（附原因，供提示「还差什么」） */
  const lockedRecipes = computed(() => {
    return processingRecipes
      .filter(r => getRecipeUnlockReason(r, store) !== null)
      .map(r => ({ recipe: r, reason: getRecipeUnlockReason(r, store) as string }))
  })

  // ---- 检查原料是否充足 ----
  function hasIngredients(recipe: ProcessingRecipe): boolean {
    const item = store.player.inventory.find(i => i.itemId === recipe.inputItemId)
    return (item?.quantity || 0) >= recipe.inputQuantity
  }

  /** 某物品在背包中的数量 */
  function countOf(itemId: string): number {
    return store.player.inventory.find(i => i.itemId === itemId)?.quantity || 0
  }

  // ---- 检查体力是否够 ----
  function hasStamina(recipe: ProcessingRecipe): boolean {
    return store.player.stamina >= recipe.staminaCost
  }

  // ---- 能否开始加工 ----
  function canStart(recipe: ProcessingRecipe): boolean {
    if (!hasIngredients(recipe)) return false
    if (!hasStamina(recipe)) return false
    // 检查是否有空闲槽位
    const busy = store.processingState.slots.filter(s => s.status === 'processing')
    return busy.length < store.processingState.maxSlots
  }

  // ---- 获取空闲槽位 ----
  function getFreeSlot(): number | null {
    const slot = store.processingState.slots.find(s => s.status === 'idle')
    return slot ? slot.id : null
  }

  // ---- 计算进度百分比（基于总天数） ----
  function computeProgress(recipeDays: number, startDay: number, currentTotalDays: number): number {
    if (currentTotalDays <= startDay) return 0
    const elapsed = currentTotalDays - startDay
    return Math.min(100, Math.round((elapsed / recipeDays) * 100))
  }

  // ---- 获取配方 ----
  function getRecipe(id: string): ProcessingRecipe | undefined {
    return getRecipeById(id)
  }

  // ---- 检查解锁条件（供 store 使用） ----
  function checkUnlockCondition(recipe: ProcessingRecipe): boolean {
    return getRecipeUnlockReason(recipe, store) === null
  }

  return {
    availableRecipes,
    lockedRecipes,
    hasIngredients,
    hasStamina,
    canStart,
    getFreeSlot,
    computeProgress,
    getRecipe,
    checkUnlockCondition,
    isRecipeUnlocked,
    countOf,
  }
}
