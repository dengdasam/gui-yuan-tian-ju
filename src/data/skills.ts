import type { SkillCategory, SkillNode, PlayerAttributes } from '../types'

// ============================================
// 多角色育成系统 — 技能树与属性定义
// ============================================

export const skillCategories: { id: SkillCategory; name: string; icon: string; description: string }[] = [
  { id: '农耕', name: '农耕', icon: 'grain', description: '耕耘之道，增产提质，安身立命之本' },
  { id: '商道', name: '商道', icon: 'coin', description: '货殖之术，议价聚财，驰骋商海之凭' },
  { id: '手艺', name: '手艺', icon: 'hammer', description: '百工之巧，强身精艺，润泽乡邻之德' }
]

export const skillNodes: SkillNode[] = [
  // ---- 农耕系 ----
  {
    id: 'diligent_farming', name: '勤耕', category: '农耕', icon: 'sprout',
    description: '熟谙节气，勤于耕作，五谷自当丰登。',
    maxLevel: 5, costPerLevel: 1, minPlayerLevel: 1,
    effectType: 'yield_boost', effectPerLevel: 4, effectLabel: '收获产量 +4%/级'
  },
  {
    id: 'irrigation', name: '水利', category: '农耕', icon: 'water-drop',
    description: '疏渠引水，旱涝无忧，田地润泽有度。',
    maxLevel: 4, costPerLevel: 1, minPlayerLevel: 2,
    requireSkillId: 'diligent_farming', requireSkillLevel: 2,
    effectType: 'yield_boost', effectPerLevel: 3, effectLabel: '收获产量 +3%/级'
  },
  {
    id: 'fine_seed', name: '良种', category: '农耕', icon: 'grain',
    description: '选种留种，择优而播，岁岁收成更胜。',
    maxLevel: 4, costPerLevel: 2, minPlayerLevel: 4,
    requireSkillId: 'irrigation', requireSkillLevel: 2,
    effectType: 'yield_boost', effectPerLevel: 5, effectLabel: '收获产量 +5%/级'
  },
  {
    id: 'harvest_master', name: '丰收诀', category: '农耕', icon: 'sunflower',
    description: '集耕、灌、播之大成，一亩可抵数亩。',
    maxLevel: 3, costPerLevel: 2, minPlayerLevel: 7,
    requireSkillId: 'fine_seed', requireSkillLevel: 2,
    effectType: 'yield_boost', effectPerLevel: 6, effectLabel: '收获产量 +6%/级'
  },

  // ---- 商道系 ----
  {
    id: 'bargaining', name: '议价', category: '商道', icon: 'scale',
    description: '察言观市，寸步不让，出货常得善价。',
    maxLevel: 5, costPerLevel: 1, minPlayerLevel: 1,
    effectType: 'gold_boost', effectPerLevel: 5, effectLabel: '出售收入 +5%/级'
  },
  {
    id: 'chamber_craft', name: '商会周旋', category: '商道', icon: 'bank',
    description: '周旋于商会诸公之间，名望渐隆。',
    maxLevel: 4, costPerLevel: 1, minPlayerLevel: 2,
    requireSkillId: 'bargaining', requireSkillLevel: 2,
    effectType: 'fame_boost', effectPerLevel: 8, effectLabel: '声望获取 +8%/级'
  },
  {
    id: 'wealth_management', name: '理财', category: '商道', icon: 'scroll',
    description: '量入为出，周转有方，积铢累寸成巨富。',
    maxLevel: 4, costPerLevel: 2, minPlayerLevel: 4,
    requireSkillId: 'bargaining', requireSkillLevel: 2,
    effectType: 'gold_boost', effectPerLevel: 4, effectLabel: '出售收入 +4%/级'
  },
  {
    id: 'trade_hegemony', name: '商道通达', category: '商道', icon: 'truck',
    description: '商路四通，货殖天下，一诺可动一城之市。',
    maxLevel: 3, costPerLevel: 2, minPlayerLevel: 7,
    requireSkillId: 'wealth_management', requireSkillLevel: 2,
    effectType: 'gold_boost', effectPerLevel: 6, effectLabel: '出售收入 +6%/级'
  },

  // ---- 手艺系 ----
  {
    id: 'sturdy_body', name: '强身', category: '手艺', icon: 'muscle',
    description: '早睡早起，劳逸结合，体魄日壮。',
    maxLevel: 5, costPerLevel: 1, minPlayerLevel: 1,
    effectType: 'stamina_boost', effectPerLevel: 6, effectLabel: '体力上限 +6/级'
  },
  {
    id: 'refined_craft', name: '精工', category: '手艺', icon: 'hammer',
    description: '琢磨器物，熟能生巧，加工坊出品更精。',
    maxLevel: 4, costPerLevel: 1, minPlayerLevel: 2,
    requireSkillId: 'sturdy_body', requireSkillLevel: 1,
    effectType: 'processing_boost', effectPerLevel: 8, effectLabel: '加工耗时 -8%/级'
  },
  {
    id: 'medicinal_art', name: '药理', category: '手艺', icon: 'herb',
    description: '识草药、通人情，赠礼交谈更得欢心。',
    maxLevel: 4, costPerLevel: 1, minPlayerLevel: 3,
    requireSkillId: 'refined_craft', requireSkillLevel: 2,
    effectType: 'affection_boost', effectPerLevel: 6, effectLabel: '好感获取 +6%/级'
  },
  {
    id: 'artisan_heart', name: '匠心', category: '手艺', icon: 'sparkle',
    description: '以诚待物，以技济世，所出皆成上品。',
    maxLevel: 3, costPerLevel: 2, minPlayerLevel: 6,
    requireSkillId: 'medicinal_art', requireSkillLevel: 2,
    effectType: 'yield_boost', effectPerLevel: 4, effectLabel: '收获产量 +4%/级'
  }
]

export const attributeMeta: {
  key: keyof PlayerAttributes
  name: string
  icon: string
  description: string
}[] = [
  { key: 'physique', name: '体魄', icon: 'muscle', description: '每点 +5 体力上限' },
  { key: 'intellect', name: '智谋', icon: 'book-open', description: '每点 +5% 经验获取' },
  { key: 'charm', name: '人脉', icon: 'handshake', description: '每点 +3% 好感获取' },
  { key: 'craft', name: '手艺', icon: 'wood', description: '每点 +2% 产量、+3% 加工效率' }
]

export const defaultAttributes: PlayerAttributes = {
  physique: 5,
  intellect: 5,
  charm: 5,
  craft: 5
}

/** 升到下一级所需经验 */
export function expForNextLevel(level: number): number {
  return 100 + (level - 1) * 60
}

/** 累计经验（达到某等级） */
export function totalExpForLevel(level: number): number {
  let sum = 0
  for (let i = 1; i < level; i++) sum += expForNextLevel(i)
  return sum
}

export function getSkillNode(id: string): SkillNode | undefined {
  return skillNodes.find(n => n.id === id)
}

export function getSkillsByCategory(category: SkillCategory): SkillNode[] {
  return skillNodes.filter(n => n.category === category)
}
