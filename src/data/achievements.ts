// ============================================
// 归园田居 - 成就与称号数据库
// ============================================

import type { Achievement, Title } from '../types'
import { crops } from './crops'

/** 作物总数（成就「作物百科」按实际作物表动态取，避免增删作物后失配） */
const CROP_COUNT = crops.length

// ---- 成就数据库 ----
export const achievements: Achievement[] = [
  // ============ 经营类成就 ============
  {
    id: 'first_harvest',
    title: '初尝甘甜',
    description: '首次收获作物',
    flavorText: '田间的第一抹收获，是希望的开始。',
    category: '经营',
    rarity: 'common',
    icon: 'sprout',
    condition: '收获任意作物1次',
    checkFn: (state: any) => state.totalHarvestCount >= 1,
    reward: { gold: 50, fame: 5, titleId: 'title_first_harvest' },
    titleId: 'title_first_harvest',
    hidden: false,
    sortOrder: 1
  },
  {
    id: 'harvest_100',
    title: '丰收达人',
    description: '累计收获作物100次',
    flavorText: '田地是你的舞台，丰收是你的勋章。',
    category: '经营',
    rarity: 'uncommon',
    icon: 'grain',
    condition: '累计收获作物100次',
    checkFn: (state: any) => state.totalHarvestCount >= 100,
    reward: { gold: 500, fame: 20, titleId: 'title_harvest_100' },
    titleId: 'title_harvest_100',
    hidden: false,
    sortOrder: 2
  },
  {
    id: 'harvest_500',
    title: '田园之王',
    description: '累计收获作物500次',
    flavorText: '每一株作物都见证着你的辛勤。',
    category: '经营',
    rarity: 'rare',
    icon: 'crown',
    condition: '累计收获作物500次',
    checkFn: (state: any) => state.totalHarvestCount >= 500,
    reward: { gold: 2000, fame: 50, titleId: 'title_harvest_500' },
    titleId: 'title_harvest_500',
    hidden: false,
    sortOrder: 3
  },
  {
    id: 'gold_1000',
    title: '小有积蓄',
    description: '累计拥有1000文铜钱',
    flavorText: '铜钱叮当响，日子有盼头。',
    category: '经营',
    rarity: 'common',
    icon: 'coin',
    condition: '拥有1000文铜钱',
    checkFn: (state: any) => state.player.gold >= 1000,
    reward: { fame: 10, titleId: 'title_gold_1000' },
    titleId: 'title_gold_1000',
    hidden: false,
    sortOrder: 10
  },
  {
    id: 'gold_10000',
    title: '富甲一方',
    description: '累计拥有10000文铜钱',
    flavorText: '腰缠万贯，不忘初心。',
    category: '经营',
    rarity: 'rare',
    icon: 'trophy',
    condition: '拥有10000文铜钱',
    checkFn: (state: any) => state.player.gold >= 10000,
    reward: { fame: 50, titleId: 'title_gold_10000' },
    titleId: 'title_gold_10000',
    hidden: false,
    sortOrder: 11
  },
  {
    id: 'sell_1000',
    title: '商贾新星',
    description: '累计卖出商品总价值1000文',
    flavorText: '买卖之间，商机无限。',
    category: '经营',
    rarity: 'common',
    icon: 'chart-up',
    condition: '累计卖出1000文',
    checkFn: (state: any) => state.totalSoldValue >= 1000,
    reward: { gold: 200, fame: 15, titleId: 'title_sell_1000' },
    titleId: 'title_sell_1000',
    hidden: false,
    sortOrder: 20
  },
  {
    id: 'sell_10000',
    title: '商界精英',
    description: '累计卖出商品总价值10000文',
    flavorText: '商场如战场，你已崭露头角。',
    category: '经营',
    rarity: 'epic',
    icon: 'gem',
    condition: '累计卖出10000文',
    checkFn: (state: any) => state.totalSoldValue >= 10000,
    reward: { gold: 1000, fame: 80, titleId: 'title_sell_10000' },
    titleId: 'title_sell_10000',
    hidden: false,
    sortOrder: 21
  },
  {
    id: 'farm_level_3',
    title: '田地专家',
    description: '田地等级达到3级',
    flavorText: '精耕细作，田地生辉。',
    category: '经营',
    rarity: 'uncommon',
    icon: 'tractor',
    condition: '田地等级≥3',
    checkFn: (state: any) => state.player.farmLevel >= 3,
    reward: { gold: 300, fame: 25, titleId: 'title_farm_level_3' },
    titleId: 'title_farm_level_3',
    hidden: false,
    sortOrder: 30
  },
  {
    id: 'all_crops',
    title: '作物百科',
    description: `种植过所有${CROP_COUNT}种作物`,
    flavorText: '春华秋实，样样精通。',
    category: '经营',
    rarity: 'rare',
    icon: 'books',
    condition: `种植过全部${CROP_COUNT}种作物`,
    checkFn: (state: any) => state.cropsPlanted?.size >= CROP_COUNT,
    reward: { gold: 800, fame: 40, titleId: 'title_all_crops' },
    titleId: 'title_all_crops',
    hidden: false,
    sortOrder: 40
  },

  // ============ 社交类成就 ============
  {
    id: 'meet_all_npcs',
    title: '社交达人',
    description: '与所有6位NPC交谈过',
    flavorText: '邻里和睦，人情温暖。',
    category: '社交',
    rarity: 'common',
    icon: 'people',
    condition: '与全部NPC交谈',
    checkFn: (state: any) => state.npcs?.filter((n: any) => n.met).length >= 6,
    reward: { gold: 100, fame: 15, titleId: 'title_meet_all_npcs' },
    titleId: 'title_meet_all_npcs',
    hidden: false,
    sortOrder: 50
  },
  {
    id: 'affection_50',
    title: '知心好友',
    description: '与任意NPC好感度达到50',
    flavorText: '真心换真心，友情值千金。',
    category: '社交',
    rarity: 'uncommon',
    icon: 'gift-heart',
    condition: 'NPC好感度≥50',
    checkFn: (state: any) => state.npcs?.some((n: any) => n.affection >= 50),
    reward: { gold: 200, fame: 20, titleId: 'title_affection_50' },
    titleId: 'title_affection_50',
    hidden: false,
    sortOrder: 51
  },
  {
    id: 'affection_80',
    title: '莫逆之交',
    description: '与任意NPC好感度达到80',
    flavorText: '君子之交淡如水，知己难求。',
    category: '社交',
    rarity: 'rare',
    icon: 'star',
    condition: 'NPC好感度≥80',
    checkFn: (state: any) => state.npcs?.some((n: any) => n.affection >= 80),
    reward: { gold: 500, fame: 40, titleId: 'title_affection_80' },
    titleId: 'title_affection_80',
    hidden: false,
    sortOrder: 52
  },
  {
    id: 'complete_5_quests',
    title: '热心助人',
    description: '完成5个NPC支线任务',
    flavorText: '助人为乐，福报自来。',
    category: '社交',
    rarity: 'uncommon',
    icon: 'handshake',
    condition: '完成5个支线',
    checkFn: (state: any) => state.completedQuestCount >= 5,
    reward: { gold: 300, fame: 30, titleId: 'title_complete_5_quests' },
    titleId: 'title_complete_5_quests',
    hidden: false,
    sortOrder: 60
  },
  {
    id: 'complete_10_quests',
    title: '侠义之士',
    description: '完成10个NPC支线任务',
    flavorText: '江湖路远，侠义之心永存。',
    category: '社交',
    rarity: 'rare',
    icon: 'sword',
    condition: '完成10个支线',
    checkFn: (state: any) => state.completedQuestCount >= 10,
    reward: { gold: 800, fame: 60, titleId: 'title_complete_10_quests' },
    titleId: 'title_complete_10_quests',
    hidden: false,
    sortOrder: 61
  },
  {
    id: 'epic_quest_complete',
    title: '桃源传说',
    description: '完成「桃源盛典」史诗任务',
    flavorText: '一段传奇，千古流传。',
    category: '社交',
    rarity: 'epic',
    icon: 'medal',
    condition: '完成史诗任务',
    checkFn: (state: any) => state.epicQuestCompleted === true,
    reward: { gold: 2000, fame: 100, titleId: 'title_epic_quest_complete' },
    titleId: 'title_epic_quest_complete',
    hidden: false,
    sortOrder: 70
  },

  // ============ 探索类成就 ============
  {
    id: 'chapter_2',
    title: '初入江湖',
    description: '到达第2章',
    flavorText: '世界在你面前展开。',
    category: '探索',
    rarity: 'common',
    icon: 'map',
    condition: '到达第2章',
    checkFn: (state: any) => parseInt(state.currentChapter?.replace('ch', '') || '1') >= 2,
    reward: { gold: 100, fame: 10, titleId: 'title_chapter_2' },
    titleId: 'title_chapter_2',
    hidden: false,
    sortOrder: 80
  },
  {
    id: 'chapter_3',
    title: '名动四方',
    description: '到达第3章',
    flavorText: '你的名字，已传遍乡里。',
    category: '探索',
    rarity: 'uncommon',
    icon: 'globe',
    condition: '到达第3章',
    checkFn: (state: any) => parseInt(state.currentChapter?.replace('ch', '') || '1') >= 3,
    reward: { gold: 500, fame: 30, titleId: 'title_chapter_3' },
    titleId: 'title_chapter_3',
    hidden: false,
    sortOrder: 81
  },
  {
    id: 'fame_100',
    title: '声名鹊起',
    description: '声望达到100',
    flavorText: '名声在外，路人皆知。',
    category: '探索',
    rarity: 'uncommon',
    icon: 'megaphone',
    condition: '声望≥100',
    checkFn: (state: any) => state.player.fame >= 100,
    reward: { gold: 300, titleId: 'title_fame_100' },
    titleId: 'title_fame_100',
    hidden: false,
    sortOrder: 90
  },
  {
    id: 'fame_500',
    title: '德高望重',
    description: '声望达到500',
    flavorText: '一呼百应，众望所归。',
    category: '探索',
    rarity: 'epic',
    icon: 'ribbon',
    condition: '声望≥500',
    checkFn: (state: any) => state.player.fame >= 500,
    reward: { gold: 2000, titleId: 'title_fame_500' },
    titleId: 'title_fame_500',
    hidden: false,
    sortOrder: 91
  },
  {
    id: 'all_processed',
    title: '加工大师',
    description: '解锁所有加工配方',
    flavorText: '匠心独运，化腐朽为神奇。',
    category: '探索',
    rarity: 'rare',
    icon: 'factory',
    condition: '解锁全部加工配方',
    checkFn: (state: any) => state.processingState?.unlockedRecipes?.length >= 6,
    reward: { gold: 1000, fame: 50, titleId: 'title_all_processed' },
    titleId: 'title_all_processed',
    hidden: false,
    sortOrder: 100
  },

  // ============ 挑战类成就 ============
  {
    id: 'day_30',
    title: '月度耕夫',
    description: '游戏时间达到30天',
    flavorText: '一月耕耘，见证成长。',
    category: '挑战',
    rarity: 'common',
    icon: 'calendar',
    condition: '游戏30天',
    checkFn: (state: any) => state.totalDays >= 30,
    reward: { gold: 200, stamina: 50, titleId: 'title_day_30' },
    titleId: 'title_day_30',
    hidden: false,
    sortOrder: 110
  },
  {
    id: 'day_100',
    title: '百日坚守',
    description: '游戏时间达到100天',
    flavorText: '百日如一日，坚持终有报。',
    category: '挑战',
    rarity: 'uncommon',
    icon: 'clock',
    condition: '游戏100天',
    checkFn: (state: any) => state.totalDays >= 100,
    reward: { gold: 500, stamina: 100, titleId: 'title_day_100' },
    titleId: 'title_day_100',
    hidden: false,
    sortOrder: 111
  },
  {
    id: 'no_tool_harvest',
    title: '赤手空拳',
    description: '在不使用任何工具的情况下收获10次',
    flavorText: '纯靠双手，也能丰收。',
    category: '挑战',
    rarity: 'rare',
    icon: 'fist',
    condition: '无工具收获10次',
    checkFn: (state: any) => state.noToolHarvestCount >= 10,
    reward: { gold: 400, fame: 30, titleId: 'title_no_tool_harvest' },
    titleId: 'title_no_tool_harvest',
    hidden: false,
    sortOrder: 120
  },
  {
    id: 'perfect_harvest',
    title: '完美丰收',
    description: '在作物质量90以上时收获',
    flavorText: '精益求精，品质至上。',
    category: '挑战',
    rarity: 'uncommon',
    icon: 'sparkle',
    condition: '质量90以上收获',
    checkFn: (state: any) => state.perfectHarvestCount >= 1,
    reward: { gold: 300, fame: 25, titleId: 'title_perfect_harvest' },
    titleId: 'title_perfect_harvest',
    hidden: false,
    sortOrder: 130
  },
  {
    id: 'shop_reputation_max',
    title: '商店常客',
    description: '商店声望达到最高（100）',
    flavorText: '诚信为本，口碑载道。',
    category: '挑战',
    rarity: 'rare',
    icon: 'cart',
    condition: '商店声望100',
    checkFn: (state: any) => state.shopState?.reputation >= 100,
    reward: { gold: 1000, fame: 50, titleId: 'title_shop_reputation_max' },
    titleId: 'title_shop_reputation_max',
    hidden: false,
    sortOrder: 140
  },
  {
    id: 'chamber_chairman',
    title: '商会领袖',
    description: '成为商会会长',
    flavorText: '统领商界，一呼百应。',
    category: '挑战',
    rarity: 'epic',
    icon: 'crown',
    condition: '成为商会会长',
    checkFn: (state: any) => state.player.chamberRole === 'chairman',
    reward: { gold: 3000, fame: 100, titleId: 'title_chamber_chairman' },
    titleId: 'title_chamber_chairman',
    hidden: false,
    sortOrder: 150
  },

  // ============ 隐藏类成就 ============
  {
    id: 'secret_gift_master',
    title: '送礼达人',
    description: '给NPC送礼10次',
    flavorText: '礼轻情意重，真心换真心。',
    category: '隐藏',
    rarity: 'uncommon',
    icon: 'gift',
    condition: '送礼10次',
    checkFn: (state: any) => state.giftCount >= 10,
    reward: { gold: 200, fame: 20, titleId: 'title_secret_gift_master' },
    titleId: 'title_secret_gift_master',
    hidden: true,
    sortOrder: 200
  },
  {
    id: 'secret_night_owl',
    title: '夜猫子',
    description: '在深夜时段进行3次行动',
    flavorText: '月色如水，正是劳作时。',
    category: '隐藏',
    rarity: 'common',
    icon: 'owl',
    condition: '深夜行动3次',
    checkFn: (state: any) => state.nightActionCount >= 3,
    reward: { gold: 50, titleId: 'title_secret_night_owl' },
    titleId: 'title_secret_night_owl',
    hidden: true,
    sortOrder: 201
  },
  {
    id: 'secret_item_collector',
    title: '收藏家',
    description: '同时拥有20种不同的物品',
    flavorText: '每一件物品都有它的故事。',
    category: '隐藏',
    rarity: 'rare',
    icon: 'box',
    condition: '拥有20种物品',
    checkFn: (state: any) => state.player.inventory?.length >= 20,
    reward: { gold: 500, fame: 30, titleId: 'title_secret_item_collector' },
    titleId: 'title_secret_item_collector',
    hidden: true,
    sortOrder: 202
  },
  {
    id: 'secret_golden_touch',
    title: '点金手',
    description: '单次卖出商品获得500文以上',
    flavorText: '慧眼识珠，点石成金。',
    category: '隐藏',
    rarity: 'epic',
    icon: 'hand',
    condition: '单次卖出≥500文',
    checkFn: (state: any) => state.singleSellValue >= 500,
    reward: { gold: 1000, fame: 50, titleId: 'title_secret_golden_touch' },
    titleId: 'title_secret_golden_touch',
    hidden: true,
    sortOrder: 203
  },
  {
    id: 'secret_speed_runner',
    title: '风驰电掣',
    description: '在50天内到达第3章',
    flavorText: '快如疾风，势如破竹。',
    category: '隐藏',
    rarity: 'legendary',
    icon: 'bolt',
    condition: '50天内到第三章',
    checkFn: (state: any) => state.totalDays <= 50 && parseInt(state.currentChapter?.replace('ch', '') || '1') >= 3,
    reward: { gold: 5000, fame: 200, titleId: 'title_secret_speed_runner' },
    titleId: 'title_secret_speed_runner',
    hidden: true,
    sortOrder: 204
  },
  {
    id: 'secret_pacifist',
    title: '和平主义者',
    description: '在整个游戏中不进行任何价格战',
    flavorText: '以和为贵，化干戈为玉帛。',
    category: '隐藏',
    rarity: 'legendary',
    icon: 'dove',
    condition: '从未进行价格战',
    checkFn: (state: any) => state.priceWarCount === 0,
    reward: { gold: 3000, fame: 150, titleId: 'title_secret_pacifist' },
    titleId: 'title_secret_pacifist',
    hidden: true,
    sortOrder: 205
  }
]

// ---- 称号数据库 ----
export const titles: Title[] = [
  // 经营类称号
  {
    id: 'title_first_harvest',
    name: '初耕者',
    description: '首次收获的纪念',
    icon: 'sprout',
    rarity: 'common',
    effect: { type: 'yield_boost', value: 5, description: '作物产量+5%' },
    unlocked: false,
    achievementId: 'first_harvest'
  },
  {
    id: 'title_harvest_100',
    name: '丰收达人',
    description: '收获百次的荣耀',
    icon: 'grain',
    rarity: 'uncommon',
    effect: { type: 'yield_boost', value: 10, description: '作物产量+10%' },
    unlocked: false,
    achievementId: 'harvest_100'
  },
  {
    id: 'title_harvest_500',
    name: '田园之王',
    description: '五百次收获的传奇',
    icon: 'crown',
    rarity: 'rare',
    effect: { type: 'yield_boost', value: 20, description: '作物产量+20%' },
    unlocked: false,
    achievementId: 'harvest_500'
  },
  {
    id: 'title_gold_1000',
    name: '小富即安',
    description: '千金在手，心安理得',
    icon: 'coin',
    rarity: 'common',
    effect: { type: 'none', value: 0, description: '' },
    unlocked: false,
    achievementId: 'gold_1000'
  },
  {
    id: 'title_gold_10000',
    name: '富甲一方',
    description: '万贯家财，德配其位',
    icon: 'trophy',
    rarity: 'rare',
    effect: { type: 'gold_boost', value: 10, description: '卖出价格+10%' },
    unlocked: false,
    achievementId: 'gold_10000'
  },
  {
    id: 'title_sell_1000',
    name: '商贾新星',
    description: '商业新秀的崛起',
    icon: 'chart-up',
    rarity: 'common',
    effect: { type: 'gold_boost', value: 5, description: '卖出价格+5%' },
    unlocked: false,
    achievementId: 'sell_1000'
  },
  {
    id: 'title_sell_10000',
    name: '商界精英',
    description: '商海沉浮，终成大器',
    icon: 'gem',
    rarity: 'epic',
    effect: { type: 'gold_boost', value: 15, description: '卖出价格+15%' },
    unlocked: false,
    achievementId: 'sell_10000'
  },
  {
    id: 'title_farm_level_3',
    name: '田地专家',
    description: '精耕细作的专家',
    icon: 'tractor',
    rarity: 'uncommon',
    effect: { type: 'stamina_boost', value: 10, description: '体力上限+10' },
    unlocked: false,
    achievementId: 'farm_level_3'
  },
  {
    id: 'title_all_crops',
    name: '作物百科',
    description: '通晓所有作物的智者',
    icon: 'books',
    rarity: 'rare',
    effect: { type: 'yield_boost', value: 15, description: '作物产量+15%' },
    unlocked: false,
    achievementId: 'all_crops'
  },

  // 社交类称号
  {
    id: 'title_meet_all_npcs',
    name: '社交达人',
    description: '人脉广泛的交际家',
    icon: 'people',
    rarity: 'common',
    effect: { type: 'affection_boost', value: 10, description: 'NPC好感获取+10%' },
    unlocked: false,
    achievementId: 'meet_all_npcs'
  },
  {
    id: 'title_affection_50',
    name: '知心好友',
    description: '真诚待人的朋友',
    icon: 'gift-heart',
    rarity: 'uncommon',
    effect: { type: 'affection_boost', value: 15, description: 'NPC好感获取+15%' },
    unlocked: false,
    achievementId: 'affection_50'
  },
  {
    id: 'title_affection_80',
    name: '莫逆之交',
    description: '生死不移的友谊',
    icon: 'star',
    rarity: 'rare',
    effect: { type: 'affection_boost', value: 25, description: 'NPC好感获取+25%' },
    unlocked: false,
    achievementId: 'affection_80'
  },
  {
    id: 'title_complete_5_quests',
    name: '热心助人',
    description: '乐于助人的善者',
    icon: 'handshake',
    rarity: 'uncommon',
    effect: { type: 'fame_boost', value: 10, description: '声望获取+10%' },
    unlocked: false,
    achievementId: 'complete_5_quests'
  },
  {
    id: 'title_complete_10_quests',
    name: '侠义之士',
    description: '仗义疏财的侠客',
    icon: 'sword',
    rarity: 'rare',
    effect: { type: 'fame_boost', value: 20, description: '声望获取+20%' },
    unlocked: false,
    achievementId: 'complete_10_quests'
  },
  {
    id: 'title_epic_quest_complete',
    name: '桃源传说',
    description: '传奇史诗的缔造者',
    icon: 'medal',
    rarity: 'epic',
    effect: { type: 'yield_boost', value: 10, description: '全属性+10%（产量/体力/好感/声望）' },
    unlocked: false,
    achievementId: 'epic_quest_complete'
  },

  // 探索类称号
  {
    id: 'title_chapter_2',
    name: '初入江湖',
    description: '踏出第一步的勇者',
    icon: 'map',
    rarity: 'common',
    effect: { type: 'none', value: 0, description: '' },
    unlocked: false,
    achievementId: 'chapter_2'
  },
  {
    id: 'title_chapter_3',
    name: '名动四方',
    description: '声名远播的名人',
    icon: 'globe',
    rarity: 'uncommon',
    effect: { type: 'fame_boost', value: 15, description: '声望获取+15%' },
    unlocked: false,
    achievementId: 'chapter_3'
  },
  {
    id: 'title_fame_100',
    name: '声名鹊起',
    description: '小有名气的乡里名人',
    icon: 'megaphone',
    rarity: 'uncommon',
    effect: { type: 'fame_boost', value: 10, description: '声望获取+10%' },
    unlocked: false,
    achievementId: 'fame_100'
  },
  {
    id: 'title_fame_500',
    name: '德高望重',
    description: '万众敬仰的长者',
    icon: 'ribbon',
    rarity: 'epic',
    effect: { type: 'fame_boost', value: 25, description: '声望获取+25%' },
    unlocked: false,
    achievementId: 'fame_500'
  },
  {
    id: 'title_all_processed',
    name: '加工大师',
    description: '化平凡为神奇的匠人',
    icon: 'factory',
    rarity: 'rare',
    effect: { type: 'gold_boost', value: 10, description: '加工品价值+10%' },
    unlocked: false,
    achievementId: 'all_processed'
  },

  // 挑战类称号
  {
    id: 'title_day_30',
    name: '月度耕夫',
    description: '坚持30天的勤劳者',
    icon: 'calendar',
    rarity: 'common',
    effect: { type: 'stamina_boost', value: 5, description: '体力上限+5' },
    unlocked: false,
    achievementId: 'day_30'
  },
  {
    id: 'title_day_100',
    name: '百日坚守',
    description: '百日如一日的毅者',
    icon: 'clock',
    rarity: 'uncommon',
    effect: { type: 'stamina_boost', value: 15, description: '体力上限+15' },
    unlocked: false,
    achievementId: 'day_100'
  },
  {
    id: 'title_no_tool_harvest',
    name: '赤手空拳',
    description: '纯靠双手的硬汉',
    icon: 'fist',
    rarity: 'rare',
    effect: { type: 'yield_boost', value: 12, description: '作物产量+12%' },
    unlocked: false,
    achievementId: 'no_tool_harvest'
  },
  {
    id: 'title_perfect_harvest',
    name: '完美主义者',
    description: '追求极致的匠人',
    icon: 'sparkle',
    rarity: 'uncommon',
    effect: { type: 'yield_boost', value: 8, description: '作物品质+8%' },
    unlocked: false,
    achievementId: 'perfect_harvest'
  },
  {
    id: 'title_shop_reputation_max',
    name: '商店常客',
    description: '诚信经营的典范',
    icon: 'cart',
    rarity: 'rare',
    effect: { type: 'gold_boost', value: 8, description: '购买价格-8%' },
    unlocked: false,
    achievementId: 'shop_reputation_max'
  },
  {
    id: 'title_chamber_chairman',
    name: '商会领袖',
    description: '统领商界的霸主',
    icon: 'crown',
    rarity: 'epic',
    effect: { type: 'gold_boost', value: 20, description: '全商业收益+20%' },
    unlocked: false,
    achievementId: 'chamber_chairman'
  },

  // 隐藏类称号
  {
    id: 'title_secret_gift_master',
    name: '送礼达人',
    description: '精通送礼之道的社交家',
    icon: 'gift',
    rarity: 'uncommon',
    effect: { type: 'affection_boost', value: 20, description: 'NPC好感获取+20%' },
    unlocked: false,
    achievementId: 'secret_gift_master'
  },
  {
    id: 'title_secret_night_owl',
    name: '夜猫子',
    description: '喜欢深夜劳作的怪人',
    icon: 'owl',
    rarity: 'common',
    effect: { type: 'stamina_boost', value: 5, description: '体力恢复速度+5%' },
    unlocked: false,
    achievementId: 'secret_night_owl'
  },
  {
    id: 'title_secret_item_collector',
    name: '收藏家',
    description: '收集各种物品的爱好者',
    icon: 'box',
    rarity: 'rare',
    effect: { type: 'none', value: 0, description: '' },
    unlocked: false,
    achievementId: 'secret_item_collector'
  },
  {
    id: 'title_secret_golden_touch',
    name: '点金手',
    description: '拥有商业天赋的奇才',
    icon: 'hand',
    rarity: 'epic',
    effect: { type: 'gold_boost', value: 18, description: '卖出价格+18%' },
    unlocked: false,
    achievementId: 'secret_golden_touch'
  },
  {
    id: 'title_secret_speed_runner',
    name: '风驰电掣',
    description: '行动迅速的传奇人物',
    icon: 'bolt',
    rarity: 'legendary',
    effect: { type: 'stamina_boost', value: 30, description: '全属性大幅提升' },
    unlocked: false,
    achievementId: 'secret_speed_runner'
  },
  {
    id: 'title_secret_pacifist',
    name: '和平主义者',
    description: '以和为贵的智者',
    icon: 'dove',
    rarity: 'legendary',
    effect: { type: 'affection_boost', value: 30, description: '全NPC好感+30%' },
    unlocked: false,
    achievementId: 'secret_pacifist'
  }
]

// ---- 辅助函数 ----
export function getAchievementsByCategory(category: string): Achievement[] {
  if (category === '全部') return achievements.sort((a, b) => a.sortOrder - b.sortOrder)
  return achievements
    .filter(a => a.category === category)
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

export function getTitlesByRarity(rarity: string): Title[] {
  if (rarity === '全部') return titles
  return titles.filter(t => t.rarity === rarity)
}

export function getRarityLabel(rarity: string): string {
  const map: Record<string, string> = {
    common: '普通',
    uncommon: '优秀',
    rare: '稀有',
    epic: '史诗',
    legendary: '传说'
  }
  return map[rarity] || rarity
}

export function getRarityColor(rarity: string): string {
  const map: Record<string, string> = {
    common: '#9d9d9d',
    uncommon: '#1eff00',
    rare: '#0070dd',
    epic: '#a335ee',
    legendary: '#ff8000'
  }
  return map[rarity] || '#9d9d9d'
}
