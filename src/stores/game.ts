import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  Player, GameDate, FarmLand, NPC, MarketPrice,
  Competitor, TimeOfDay, Weather, Season,
  ChamberVote, ChamberVoter, PriceWar, PriceWarParticipant,
  CargoEvent, HostileAction, SeasonalEvent, MiniGameSession, MiniGameType,
  ProcessingState, ProcessingRecipe, ShopState,
  QuestJournalEntry, DailyQuest, QuestNotification,
  AchievementState, PlayerAttributes,
  HomesteadDailyReport
} from '../types'
import { storyNodes, chapters } from '../data/story'
import { npcs as initialNPCs } from '../data/npcs'
import { crops } from '../data/crops'
import { competitors as initialCompetitors } from '../data/competitors'
import { processingRecipes } from '../data/processing'
import { getActiveSeasonalEvent } from '../data/seasonal-events'
import { shopItems as allShopItems, getSeasonalShopItems, getLimitedShopItems, isItemUnlocked } from '../data/shop'
import { generateDailyQuests } from '../data/daily-quests'
import {
  EPIC_QUEST_TEMPLATE, EPIC_QUEST_STAGES,
  getEpicStageDialogue, getEpicStageEffects, getEpicStageRequirement
} from '../data/epic-quest'
import { achievements, titles } from '../data/achievements'
import { skillNodes, defaultAttributes, expForNextLevel, getSkillNode } from '../data/skills'
import { WEATHER_EFFECTS, WEATHER_POOL, isColdHardy } from '../data/weather'
import { homesteadItems, getHomesteadItem } from '../data/homestead'


/** 田地等级上限（对应配方 minFarmLevel 最高值） */
const FARM_LEVEL_MAX = 4

export const useGameStore = defineStore('game', () => {
  // ========== 状态 ==========
  const phase = ref<'title' | 'playing' | 'paused'>('title')
  const totalDays = ref(1)
  const currentNode = ref('prologue_start')
  const currentChapter = ref('prologue')
  const dialogueHistory = ref<{ speaker: string; content: string }[]>([])
  const flags = ref<Record<string, boolean | number>>({})
  const log = ref<{ day: number; timeOfDay: TimeOfDay; type: string; message: string }[]>([])
  const completedSeasonalEvents = ref<string[]>([])

  // 时间
  const date = ref<GameDate>({
    year: 7, month: 3, day: 1, season: '春', timeOfDay: '清晨' as TimeOfDay, weather: '晴'
  })

  // 玩家
  const player = ref<Player>({
    name: '书生',
    gold: 100,
    stamina: 80,
    maxStamina: 100,
    fame: 0,
    farmLevel: 1,
    skills: [],
    inventory: [],
    level: 1,
    exp: 0,
    skillPoints: 1,
    attributePoints: 0,
    attributes: { ...defaultAttributes },
    chamberRole: 'none',
    businessReputation: 0,
    marketShare: 5,
    allianceIds: []
  })

  // 田地（3块）
  const farmLands = ref<FarmLand[]>(
    Array.from({ length: 3 }, (_, i) => ({
      id: i,
      crop: null,
      plantedDay: 0,
      watered: false,
      fertilized: false,
      quality: 50,
      ready: false,
      autoWaterDays: 0,
      yieldBoost: 0
    }))
  )

  // NPC
  const npcs = ref<NPC[]>(JSON.parse(JSON.stringify(initialNPCs)))

  // 市场
  /**
   * 加工成品的基准市价（随 updateMarket 波动）。
   * 与配方对齐：单件成品价 ≈ 原料基准总价 × valueMultiplier ÷ 产出数量，
   * 即把原料加工后总价值按 valueMultiplier 溢价，避免「加工不如直接卖原料」。
   */
  const PROCESSED_BASE_PRICES: Record<string, number> = {
    // 原配方重算
    flour: 63, polished_rice: 82, pickled_cabbage: 41, refined_tea: 300, tea_brick: 600,
    ginseng_slices: 133, herbal_ointment: 88, cotton_cloth: 120, grape_wine: 810, raisins: 203,
    // A 项新增 11 道
    corn_meal: 75, potato_starch: 74, pickled_radish: 65, tofu: 58, soybean_milk: 36,
    rapeseed_oil: 185, roasted_peanut: 82, peach_preserve: 300, rice_wine: 168,
    noodles: 101, osmanthus_wine: 605
  }

  function buildMarket(): MarketPrice[] {
    const entries: MarketPrice[] = crops.map(c => ({
      cropId: c.id,
      price: c.baseSellPrice,
      trend: 'stable' as const,
      demand: 'normal' as const
    }))
    Object.entries(PROCESSED_BASE_PRICES).forEach(([id, price]) => {
      entries.push({ cropId: id, price, trend: 'stable' as const, demand: 'normal' as const })
    })
    return entries
  }

  const market = ref<MarketPrice[]>(buildMarket())

  // 竞争对手
  const competitors = ref<Competitor[]>(JSON.parse(JSON.stringify(initialCompetitors)))

  // ---- 商战系统 ----
  const chamberVotes = ref<ChamberVote[]>([])
  const priceWar = ref<PriceWar | null>(null)
  const cargoEvents = ref<CargoEvent[]>([])
  const hostileActions = ref<HostileAction[]>([])
  const activeSeasonalEvent = ref<SeasonalEvent | null>(null)
  const showSeasonalDialog = ref(false)

  // 小游戏
  const miniGameSession = ref<MiniGameSession>({
    active: false,
    gameType: null,
    opponentNpcId: null,
    gomoku: null,
    go: null,
    rps: null,
    archery: null,
  })

  // 加工坊
  const processingState = ref<ProcessingState>({
    slots: [
      { id: 0, status: 'idle', recipeId: null, startDay: 0, progress: 0 },
    ],
    maxSlots: 1,
    unlockedRecipes: [],
  })

  // 商店系统
  const shopState = ref<ShopState>({
    reputation: 0,
    totalSpent: 0,
    discountLevel: 0,
    dailyDeals: [],
    lastRefreshDay: 0,
  })

  // 任务系统
  const questJournal = ref<QuestJournalEntry[]>([])
  const dailyQuests = ref<DailyQuest[]>([])
  const questNotifications = ref<QuestNotification[]>([])
  const epicQuestTalkedNPCs = ref<string[]>([]) // 史诗任务阶段跟踪
  const epicQuestChamberVoteDone = ref(false)

  // 成就系统
  const achievementState = ref<AchievementState>({
    unlockedAchievements: [],
    achievementProgress: {},
    currentTitleId: null,
    newlyUnlocked: [],
    showNotification: false,
    notificationQueue: []
  })

  // 成就追踪状态（用于检查成就条件）
  const totalHarvestCount = ref(0)           // 累计收获次数
  const totalSoldValue = ref(0)              // 累计卖出价值
  const completedQuestCount = ref(0)         // 完成支线任务数
  const cropsPlanted = ref<Set<string>>(new Set()) // 种植过的作物
  const noToolHarvestCount = ref(0)          // 无工具收获次数
  const perfectHarvestCount = ref(0)         // 完美收获次数
  const giftCount = ref(0)                   // 送礼次数
  const nightActionCount = ref(0)            // 深夜行动次数
  const singleSellValue = ref(0)             // 单次卖出最高价值
  const priceWarCount = ref(0)               // 参与价格战次数
  const epicQuestCompleted = ref(false)      // 史诗任务是否完成

  // ---- 家宅庭院 ----
  const homesteadOwned = ref<string[]>([])
  const homesteadLastCollectDay = ref(0)
  const homesteadLastReport = ref<HomesteadDailyReport | null>(null)

  // ========== 计算属性 ==========
  const currentStoryNode = computed(() => storyNodes[currentNode.value] || null)

  const seasonName = computed(() => date.value.season)
  const timeOfDayName = computed(() => date.value.timeOfDay)
  const weatherName = computed(() => date.value.weather)

  const npcsInVillage = computed(() => npcs.value.filter(n => n.met))

  const plantedLands = computed(() => farmLands.value.filter(l => l.crop !== null))

  const activeChamberVote = computed(() =>
    chamberVotes.value.find(v => v.status === 'voting') || null
  )

  const activePriceWar = computed(() => priceWar.value?.active ? priceWar.value : null)

  const pendingCargoEvents = computed(() =>
    cargoEvents.value.filter(c => c.status === 'preparing' || c.status === 'in_transit')
  )

  // ---- 育成系统计算属性 ----
  const expNeeded = computed(() => expForNextLevel(player.value.level))

  function getSkillLevel(skillId: string): number {
    return player.value.skills.find(s => s.id === skillId)?.level || 0
  }

  /** 汇总称号 + 技能 + 属性对某类效果的加成 */
  function getBonus(type: 'yield_boost' | 'gold_boost' | 'stamina_boost' | 'fame_boost' | 'affection_boost' | 'processing_boost'): number {
    let total = 0
    const titleEffect = getCurrentTitleEffect()
    if (titleEffect && titleEffect.type === type) total += titleEffect.value
    skillNodes.forEach(node => {
      if (node.effectType === type) total += getSkillLevel(node.id) * node.effectPerLevel
    })
    const attrs = player.value.attributes
    if (type === 'stamina_boost') total += attrs.physique * 5
    if (type === 'yield_boost') total += attrs.craft * 2
    if (type === 'affection_boost') total += attrs.charm * 3
    if (type === 'processing_boost') total += attrs.craft * 3
    return total
  }

  const effectiveMaxStamina = computed(() => player.value.maxStamina + getBonus('stamina_boost'))
  const yieldBonusPercent = computed(() => getBonus('yield_boost'))
  const goldBonusPercent = computed(() => getBonus('gold_boost'))
  const fameBonusPercent = computed(() => getBonus('fame_boost'))
  const affectionBonusPercent = computed(() => getBonus('affection_boost'))
  const processingBoostPercent = computed(() => Math.min(60, getBonus('processing_boost')))

  // ---- 天气效果 ----
  /** 当前天气效果（icon/proverb/growthMod/yieldMod/autoWater） */
  const weatherEffect = computed(() => WEATHER_EFFECTS[date.value.weather])
  /** 天气预报：接下来 3 天的预估天气（供田地面板展示） */
  const weatherForecast = computed((): Weather[] => {
    const pool = WEATHER_POOL[date.value.season]
    // 用日期做稳定种子，避免每次渲染抖动
    const seed = date.value.year * 372 + date.value.month * 31 + date.value.day
    return [0, 1, 2].map(i => pool[(seed + i * 7) % pool.length]!)
  })
  /** 今日可采山货是否已采 */
  const forageDone = computed(() => {
    const day = flags.value.forage_day
    return typeof day === 'number' && day >= totalDays.value
  })
  /** 今日可采山货（随季节与天气变化） */
  const forageOffer = computed(() => {
    const season = date.value.season
    const weather = date.value.weather
    const table: Record<Season, { itemId: string; name: string; icon: string; desc: string; qty: number; note?: string }[]> = {
      春: [
        { itemId: 'forage_herb', name: '春野菜', icon: 'herb', desc: '田埂边冒头的荠菜、马兰头，鲜嫩可口。', qty: 3 },
        { itemId: 'forage_flower', name: '桃花瓣', icon: 'blossom', desc: '落了一地的花瓣，可酿花酒、做花糕。', qty: 4 }
      ],
      夏: [
        { itemId: 'forage_lotus', name: '莲蓬', icon: 'blossom', desc: '溪边荷塘的莲蓬，剥出的莲子清甜。', qty: 2 },
        { itemId: 'forage_berry', name: '野莓', icon: 'berry', desc: '山脚灌木丛里的酸甜野果。', qty: 4 }
      ],
      秋: [
        { itemId: 'forage_mushroom', name: '秋菇', icon: 'sprout', desc: '雨后松林里的山菇，炖汤最鲜。', qty: 3 },
        { itemId: 'forage_nut', name: '野栗子', icon: 'nut', desc: '毛栗子落满山坡，炒熟后满院飘香。', qty: 3 }
      ],
      冬: [
        { itemId: 'forage_root', name: '冬根菜', icon: 'radish', desc: '雪窝里挖出的野生根菜，耐放耐煮。', qty: 2 },
        { itemId: 'forage_firewood', name: '枯柴', icon: 'wood', desc: '山间枯枝，可添灶取暖。', qty: 3 }
      ]
    }
    const list = table[season]
    // 雨天/雪天多一份山货
    const bonus = weather === '小雨' || weather === '大雨' || weather === '雪'
    return bonus
      ? list.map(o => ({ ...o, qty: o.qty + 1, note: '雨后山货更丰' }))
      : list
  })
  /** 采集山货（每日一次） */
  function gatherForage(index: number): { ok: boolean; name?: string; qty?: number } {
    if (forageDone.value) return { ok: false }
    const offer = forageOffer.value[index]
    if (!offer) return { ok: false }
    if (player.value.stamina < 5) return { ok: false }
    player.value.stamina -= 5
    const existing = player.value.inventory.find(i => i.itemId === offer.itemId)
    if (existing) existing.quantity += offer.qty
    else player.value.inventory.push({
      itemId: offer.itemId, name: offer.name, type: 'gift', quantity: offer.qty,
      description: offer.desc, icon: offer.icon
    })
    flags.value.forage_day = totalDays.value
    addLog(`在山间采得【${offer.name}】×${offer.qty}，消耗 5 点体力。`, 'action')
    return { ok: true, name: offer.name, qty: offer.qty }
  }
  /** 今日是否已领取院中产出 */
  const homesteadCanCollect = computed(
    () => homesteadOwned.value.length > 0 && homesteadLastCollectDay.value < totalDays.value
  )
  /** 院中装饰带来的观赏值合计 */
  const homesteadCharm = computed(() =>
    homesteadOwned.value.reduce((sum, id) => {
      const def = getHomesteadItem(id)
      return sum + (def?.effect.type === 'charm' ? (def.effect.value ?? 0) : 0)
    }, 0)
  )
  /** 某庭院建筑是否可建造（解锁条件） */
  function isHomesteadUnlocked(itemId: string): boolean {
    const def = getHomesteadItem(itemId)
    if (!def) return false
    if (homesteadOwned.value.includes(itemId)) return false
    const cond = def.unlockCondition
    if (!cond) return true
    const m = cond.match(/声望\s*[≥>=]\s*(\d+)/)
    if (m) return player.value.fame >= parseInt(m[1])
    const f = cond.match(/田地等级\s*[≥>=]\s*(\d+)/)
    if (f) return player.value.farmLevel >= parseInt(f[1])
    const a = cond.match(/与(.+?)好感\s*[≥>=]\s*(\d+)/)
    if (a) {
      const npc = npcs.value.find(n => n.name === a[1])
      return !!npc && npc.affection >= parseInt(a[2])
    }
    return false
  }
  /** 建造庭院建筑 */
  function buildHomestead(itemId: string): boolean {
    const def = getHomesteadItem(itemId)
    if (!def) return false
    if (homesteadOwned.value.includes(itemId)) return false
    if (!isHomesteadUnlocked(itemId)) return false
    if (player.value.gold < def.cost) return false
    player.value.gold -= def.cost
    homesteadOwned.value.push(itemId)
    addLog(`在院中建造了【${def.name}】，花费 ${def.cost} 文。`, 'action')
    if (def.effect.type === 'charm') {
      player.value.fame += def.effect.value ?? 0
    }
    checkAchievements()
    return true
  }
  /** 领取院中产出（每日一次） */
  function collectHomestead(): boolean {
    if (!homesteadCanCollect.value) return false
    const report: HomesteadDailyReport = { day: totalDays.value, gold: 0, fame: 0, items: [] }
    const got: Record<string, { itemId: string; name: string; quantity: number }> = {}
    homesteadOwned.value.forEach(id => {
      const def = getHomesteadItem(id)
      if (!def) return
      const e = def.effect
      if (e.type === 'gold') {
        report.gold += e.value ?? 0
      } else if (e.type === 'fame') {
        report.fame += e.value ?? 0
      } else if (e.type === 'produce' && e.itemId) {
        const qty = e.quantity ?? 1
        if (!got[e.itemId]) got[e.itemId] = { itemId: e.itemId, name: e.itemName || e.itemId, quantity: 0 }
        got[e.itemId].quantity += qty
        const existing = player.value.inventory.find(i => i.itemId === e.itemId)
        if (existing) existing.quantity += qty
        else player.value.inventory.push({
          itemId: e.itemId, name: e.itemName || e.itemId, type: 'gift',
          quantity: qty, description: `院中产出的${e.itemName || e.itemId}，可送礼换取好感。`, icon: e.itemIcon || 'gem'
        })
      } else if (e.type === 'auto_water') {
        const target = farmLands.value.find(l => l.crop && !l.ready && !l.watered)
        if (target) {
          target.watered = true
          report.note = '水井已为一块田浇了水'
        }
      }
    })
    report.items = Object.values(got)
    homesteadLastCollectDay.value = totalDays.value
    homesteadLastReport.value = report
    if (report.gold > 0) {
      player.value.gold += report.gold
      addLog(`院中收入 ${report.gold} 文。`, 'action')
    }
    if (report.fame > 0) {
      player.value.fame += report.fame
      addLog(`院中景致引来宾客，声望 +${report.fame}。`, 'action')
    }
    if (report.items.length > 0) {
      addLog(`院中产出：${report.items.map(i => `${i.name}×${i.quantity}`).join('、')}。`, 'action')
    }
    return true
  }

  // ========== 方法 ==========

  // ---- 时间推进 ----
  function advanceTime() {
    date.value.day += 1

    if (date.value.day > 30) {
      date.value.day = 1
      date.value.month += 1
    }

    const m = date.value.month
    if (m <= 3) date.value.season = '春'
    else if (m <= 6) date.value.season = '夏'
    else if (m <= 9) date.value.season = '秋'
    else date.value.season = '冬'

    if (m > 12) {
      date.value.month = 1
      date.value.year += 1
    }

    // 时段轮转（清晨→上午→午后→傍晚→深夜→次日清晨）
    const timeOrder: TimeOfDay[] = ['清晨', '上午', '午后', '傍晚', '深夜']
    const tIdx = timeOrder.indexOf(date.value.timeOfDay)
    date.value.timeOfDay = timeOrder[(tIdx + 1) % timeOrder.length]

    // 按季节加权随机天气（含大雨）
    const weatherPool: Record<Season, Weather[]> = WEATHER_POOL
    const weathers = weatherPool[date.value.season]
    date.value.weather = weathers[Math.floor(Math.random() * weathers.length)]

    // 当日天气效果：雨天自动浇水，雪天作物受冻
    const wEffect = WEATHER_EFFECTS[date.value.weather]
    if (wEffect.autoWater) {
      farmLands.value.forEach(land => {
        if (land.crop && !land.ready) land.watered = true
      })
    }

    // 体力恢复（雨后延后，雪天冻手少恢复 2 点）
    const staminaRecover = wEffect.cold ? 8 : 10
    player.value.stamina = Math.min(
      effectiveMaxStamina.value,
      player.value.stamina + staminaRecover
    )

    // 作物生长 + 自动浇水
    // 天气修正：雨天生长 +2，阴天入夜仍 +1，雪天 -3（耐寒作物不受影响）
    const weatherAdjust = (cropId: string): number => {
      if (wEffect.cold && !isColdHardy(cropId)) return -3
      if (date.value.weather === '小雨') return 2
      if (date.value.weather === '大雨') return 1
      return 0
    }
    farmLands.value.forEach(land => {
      // 自动浇水消耗
      if (land.autoWaterDays > 0) {
        land.watered = true
        land.autoWaterDays--
        if (land.autoWaterDays === 0) {
          addLog(`第${land.id + 1}块田的自动浇水器已耗尽。`, 'system')
        }
      }
      if (land.crop && !land.ready) {
        const crop = crops.find(c => c.id === land.crop)
        if (crop) {
          const daysPlanted = totalDays.value - land.plantedDay
          const adjust = weatherAdjust(land.crop)
          if (daysPlanted + adjust >= crop.growthDays) {
            land.ready = true
            addLog(`【${crop.name}】成熟了，可以收获！`, 'action')
          }
        }
      }
    })

    // 查询新作物是否适合在此季节种植
    // 天气提示
    addLog(`今日${date.value.weather}：${WEATHER_EFFECTS[date.value.weather].proverb}`, 'system')

    // 市场波动
    updateMarket()

    // 商战系统推进
    advanceBusinessWar()

    // 加工坊推进
    advanceProcessing()
    checkRecipeUnlocks()

    // 季节事件检查
    checkSeasonalEvent()

    // 商店每日刷新
    refreshShop()

    // 任务系统每日维护
    // 每日刷新：如果所有任务都已被领取，生成新任务
    const allClaimed = dailyQuests.value.length > 0 && dailyQuests.value.every(q => q.claimed)
    if (dailyQuests.value.length === 0 || allClaimed) {
      dailyQuests.value = generateDailyQuests()
    }
    checkDailyQuestProgress()
    initEpicQuest()
    // 史诗任务阶段4：盛典开幕（在阶段3完成后次日自动触发）
    const epic = questJournal.value.find(e => e.questId === 'epic_taoyuan_festival' && !e.completed)
    if (epic && epic.stage === 4) {
      advanceEpicQuest()
    }

    // 章节过渡触发
    checkPendingChapterStart()

    totalDays.value += 1
  }

  // ---- 市场更新 ----
  function updateMarket() {
    market.value.forEach(m => {
      const r = Math.random()
      if (r < 0.3) {
        m.trend = 'up'
        m.price = Math.round(m.price * (1 + Math.random() * 0.2))
      } else if (r < 0.6) {
        m.trend = 'down'
        m.price = Math.round(m.price * (1 - Math.random() * 0.15))
      } else {
        m.trend = 'stable'
      }
      const crop = crops.find(c => c.id === m.cropId)
      const basePrice = crop
        ? crop.baseSellPrice
        : (PROCESSED_BASE_PRICES[m.cropId] ?? m.price)
      // 价格向基准价温和回归，避免长期漂移
      if (m.price > basePrice * 1.6) m.price = Math.round(m.price * 0.94)
      else if (m.price < basePrice * 0.55) m.price = Math.round(m.price * 1.06)
      m.demand = m.price > basePrice * 1.2 ? 'high' : m.price < basePrice * 0.8 ? 'low' : 'normal'
    })
  }

  // ---- 种植 ----
  function plantCrop(landId: number, cropId: string) {
    const land = farmLands.value.find(l => l.id === landId)
    const crop = crops.find(c => c.id === cropId)
    if (!land || !crop) return false

    const seasonOk = crop.season.includes('全季') || crop.season.includes(date.value.season)
    if (!seasonOk) {
      addLog(`${crop.name}不适合在${date.value.season}季种植。`, 'action')
      return false
    }

    if (player.value.stamina < 10) {
      addLog('体力不足，无法耕种。', 'action')
      return false
    }

    // 检查种子或购买
    const seedKey = `${cropId}_seed`
    const seedItem = player.value.inventory.find(i => i.itemId === seedKey)
    if (seedItem && seedItem.quantity > 0) {
      seedItem.quantity -= 1
    } else {
      if (player.value.gold < crop.buySeedPrice) {
        addLog('铜钱不够，买不起种子。', 'action')
        return false
      }
      player.value.gold -= crop.buySeedPrice
    }

    land.crop = cropId
    land.plantedDay = totalDays.value
    land.watered = true
    land.ready = false
    player.value.stamina -= 10
    addLog(`种下了【${crop.name}】，预计${crop.growthDays}天后成熟。`, 'action')
    
    // 成就追踪：种植过的作物
    cropsPlanted.value.add(cropId)
    checkAchievements()
    
    return true
  }

  // ---- 收获 ----
  function harvestCrop(landId: number) {
    const land = farmLands.value.find(l => l.id === landId)
    if (!land || !land.crop || !land.ready) return false

    const crop = crops.find(c => c.id === land.crop)
    if (!crop) return false

    const mp = market.value.find(m => m.cropId === land.crop)
    const price = mp ? mp.price : crop.baseSellPrice

    // 应用产量加成（工具 + 称号/技能/属性 + 天气）
    let actualYield = crop.yield
    let bonusPct = yieldBonusPercent.value
    if (land.yieldBoost > 0) {
      bonusPct += land.yieldBoost
      addLog(`金镰刀加成！产量 +${land.yieldBoost}%`, 'system')
      land.yieldBoost = 0
    }
    // 天气影响收获产量：晴天 +5%，大雨 -10%
    const harvestWeather = WEATHER_EFFECTS[date.value.weather]
    if (harvestWeather.yieldMod !== 0) {
      bonusPct += harvestWeather.yieldMod
      const sign = harvestWeather.yieldMod > 0 ? '+' : ''
      addLog(`今日${date.value.weather}：收获产量 ${sign}${harvestWeather.yieldMod}%`, 'system')
    }
    if (bonusPct > 0) {
      actualYield = Math.floor(crop.yield * (1 + bonusPct / 100))
      if (yieldBonusPercent.value > 0) {
        addLog(`称号/技能/属性加成：产量 +${yieldBonusPercent.value}%`, 'system')
      }
    } else if (bonusPct < 0) {
      actualYield = Math.max(1, Math.floor(crop.yield * (1 + bonusPct / 100)))
    }

    const existItem = player.value.inventory.find(i => i.itemId === land.crop)
    if (existItem) {
      existItem.quantity += actualYield
    } else {
      player.value.inventory.push({
        itemId: land.crop,
        name: crop.name,
        type: 'crop',
        quantity: actualYield,
        description: crop.description,
        icon: crop.icon
      })
    }

    addLog(`收获了【${crop.name}】×${actualYield}，当前市价 ${price}文/斤。`, 'action')

    land.crop = null
    land.ready = false
    land.watered = false
    land.fertilized = false
    player.value.stamina -= 10

    // 检查是否触发运货事件
    checkShipmentTrigger(crop.id, crop.yield)

    // 每日任务追踪：收获类
    dailyQuests.value.forEach(dq => {
      if (!dq.completed && !dq.claimed && dq.type === 'harvest' && dq.targetId === crop.id) {
        dq.currentProgress += 1
      }
    })
    checkDailyQuestProgress()

    // 成就追踪：收获
    totalHarvestCount.value += 1
    if (land.autoWaterDays === 0 && land.yieldBoost === 0) {
      noToolHarvestCount.value += 1
    }
    if (land.quality >= 90) {
      perfectHarvestCount.value += 1
    }
    gainExp(18, `收获【${crop.name}】`)
    checkAchievements()

    return true
  }

  // ---- 开垦新田 ----
  function expandLand() {
    const MAX_LANDS = 6
    const costs = [0, 0, 0, 150, 250, 400] // 第4/5/6块田的价格
    const currentCount = farmLands.value.length
    if (currentCount >= MAX_LANDS) return false

    const cost = costs[currentCount] || 0
    if (player.value.gold < cost) return false

    player.value.gold -= cost
    const newId = currentCount
    farmLands.value.push({
      id: newId,
      crop: null,
      plantedDay: 0,
      watered: false,
      fertilized: false,
      quality: 50,
      ready: false,
      autoWaterDays: 0,
      yieldBoost: 0
    })
    addLog(`开垦了第${newId + 1}块田地！花费${cost}文铜钱。`, 'action')
    return true
  }

  // ---- 出售 ----
  /** 计算某物品在当前市价下的最终出售单价（含加工溢价与议价/称号加成） */
  function getSellUnitPrice(itemId: string): number {
    const bonusPct = goldBonusPercent.value
    // 1) 作物：直接按集市行情
    const mp = market.value.find(m => m.cropId === itemId)
    if (mp) {
      return Math.max(1, Math.round(mp.price * (1 + bonusPct / 100)))
    }
    // 2) 加工成品：按原料市价 × 产量比 × 加工溢价估算
    const recipe = processingRecipes.find(r => r.outputItemId === itemId)
    if (recipe) {
      const inputMp = market.value.find(m => m.cropId === recipe.inputItemId)
      const inputCrop = crops.find(c => c.id === recipe.inputItemId)
      const inputPrice = inputMp ? inputMp.price : (inputCrop ? inputCrop.baseSellPrice : 10)
      const rawValue = (inputPrice * recipe.inputQuantity) / Math.max(1, recipe.outputQuantity)
      const base = Math.round(rawValue * recipe.valueMultiplier)
      return Math.max(1, Math.round(base * (1 + bonusPct / 100)))
    }
    // 3) 兜底
    return Math.max(1, Math.round(10 * (1 + bonusPct / 100)))
  }

  function sellItem(itemId: string, quantity: number) {
    const item = player.value.inventory.find(i => i.itemId === itemId)
    if (!item || item.quantity < quantity) return false

    const bonusPct = goldBonusPercent.value
    const price = getSellUnitPrice(itemId)
    const total = price * quantity

    item.quantity -= quantity
    player.value.gold += total
    addLog(`出售了【${item.name}】×${quantity}，获得 ${total} 文铜钱${bonusPct > 0 ? `（议价/称号加成 +${bonusPct}%）` : ''}。`, 'action')

    player.value.inventory = player.value.inventory.filter(i => i.quantity > 0)

    // 每日任务追踪：交付类
    dailyQuests.value.forEach(dq => {
      if (!dq.completed && !dq.claimed && dq.type === 'deliver' && dq.targetId === itemId) {
        dq.currentProgress += quantity
      }
    })
    checkDailyQuestProgress()

    // 成就追踪：卖出
    totalSoldValue.value += total
    if (total > singleSellValue.value) {
      singleSellValue.value = total
    }
    gainExp(Math.min(30, Math.max(4, Math.floor(total / 12))), `出售【${item.name}】`)
    checkAchievements()

    return true
  }

  // ---- 购买种子 ----
  function buySeed(cropId: string, quantity: number = 1) {
    const crop = crops.find(c => c.id === cropId)
    if (!crop) return false

    const totalCost = crop.buySeedPrice * quantity
    if (player.value.gold < totalCost) {
      addLog('铜钱不够。', 'action')
      return false
    }

    player.value.gold -= totalCost

    const seedKey = `${cropId}_seed`
    const existItem = player.value.inventory.find(i => i.itemId === seedKey)
    if (existItem) {
      existItem.quantity += quantity
    } else {
      player.value.inventory.push({
        itemId: seedKey,
        name: `${crop.name}种子`,
        type: 'seed',
        quantity,
        description: `${crop.name}的种子，${crop.season.join('/')}季可种植。`,
        icon: 'nut'
      })
    }

    addLog(`购买了【${crop.name}种子】×${quantity}，花费 ${totalCost} 文。`, 'action')
    updateShopReputation(totalCost)
    return true
  }

  // ---- 商店系统 ----

  /** 购买商店物品 */
  function buyShopItem(shopItemId: string, quantity: number = 1) {
    const item = allShopItems.find(i => i.id === shopItemId)
    if (!item) return false

    // 检查库存
    if (item.stock !== -1 && item.stock < quantity) {
      addLog('库存不足。', 'action')
      return false
    }

    // 检查解锁
    if (!isItemUnlocked(item, shopState.value.reputation, player.value.farmLevel)) {
      addLog('暂未满足购买条件。', 'action')
      return false
    }

    // 计算价格（含折扣和特价）
    let unitPrice = item.basePrice
    const deal = shopState.value.dailyDeals.find(d => d.itemId === shopItemId)
    if (deal) {
      unitPrice = Math.floor(item.basePrice * (1 - deal.discount / 100))
    }
    // 声望折扣
    const repDiscount = shopState.value.discountLevel * 3 // 每级3%
    unitPrice = Math.floor(unitPrice * (1 - repDiscount / 100))

    const totalCost = unitPrice * quantity
    if (player.value.gold < totalCost) {
      addLog('铜钱不够。', 'action')
      return false
    }

    // 扣钱减库存
    player.value.gold -= totalCost
    if (item.stock !== -1) item.stock -= quantity

    // 根据不同类别处理
    if (item.category === '种子') {
      // 找到对应作物
      const cropId = shopItemId.replace('shop_', '').replace('_seed', '')
      const crop = crops.find(c => c.id === cropId)
      if (crop) {
        const seedKey = `${cropId}_seed`
        const existItem = player.value.inventory.find(i => i.itemId === seedKey)
        if (existItem) {
          existItem.quantity += quantity
        } else {
          player.value.inventory.push({
            itemId: seedKey, name: `${crop.name}种子`, type: 'seed',
            quantity, description: `${crop.name}的种子`, icon: 'nut'
          })
        }
      }
    } else {
      // 工具/肥料/杂货 → 以原始 shopItemId 存入背包
      const existItem = player.value.inventory.find(i => i.itemId === shopItemId)
      if (existItem) {
        existItem.quantity += quantity
      } else {
        player.value.inventory.push({
          itemId: shopItemId, name: item.name,
          type: 'tool' as const, quantity,
          description: item.description, icon: item.icon
        })
      }
    }

    addLog(`购买了【${item.name}】×${quantity}，花费 ${totalCost} 文。`, 'action')
    updateShopReputation(totalCost)

    // 每日任务：消费类
    dailyQuests.value.forEach(dq => {
      if (!dq.completed && !dq.claimed && dq.type === 'spend') {
        dq.currentProgress += totalCost
      }
    })
    checkDailyQuestProgress()

    return true
  }

  /** 使用商店物品 */
  function useShopItem(shopItemId: string, targetLandId?: number): boolean {
    const invItem = player.value.inventory.find(i => i.itemId === shopItemId)
    if (!invItem || invItem.quantity < 1) {
      addLog('背包中没有该物品。', 'action')
      return false
    }

    const shopItem = allShopItems.find(i => i.id === shopItemId)
    if (!shopItem || !shopItem.effect) {
      addLog('该物品无法直接使用。', 'action')
      return false
    }

    const effect = shopItem.effect

    switch (effect.type) {
      case 'fertilize':
        // 加速生长：选中的田或第一块有作物的田
        let targetLand: FarmLand | undefined
        if (targetLandId !== undefined) {
          targetLand = farmLands.value.find(l => l.id === targetLandId)
        } else {
          targetLand = farmLands.value.find(l => l.crop && !l.ready)
        }
        if (!targetLand || !targetLand.crop) {
          addLog('请选择一块正在生长的田地使用。', 'action')
          return false
        }
        if (targetLand.ready) {
          addLog('该田作物已成熟，无需施肥。', 'action')
          return false
        }
        // 加速生长：减少 plantedDay
        if (effect.value > 0) {
          targetLand.plantedDay -= effect.value
          addLog(`施用【${shopItem.name}】，作物生长加速${effect.value}天！`, 'action')
        }
        // 堆肥加品质
        if (effect.value === 0) {
          targetLand.quality = Math.min(100, targetLand.quality + 10)
          addLog(`施用【${shopItem.name}】，田地品质+10。`, 'action')
        }
        targetLand.fertilized = true
        break

      case 'auto_water':
        if (targetLandId === undefined) {
          addLog('请选择一块田地使用自动浇水器。', 'action')
          return false
        }
        const waterLand = farmLands.value.find(l => l.id === targetLandId)
        if (!waterLand) return false
        waterLand.autoWaterDays += effect.value
        addLog(`为第${targetLandId + 1}块田安装了【${shopItem.name}】，自动浇水${effect.value}天。`, 'action')
        break

      case 'yield_boost':
        if (targetLandId === undefined) {
          addLog('请选择一块田地使用金镰刀。', 'action')
          return false
        }
        const boostLand = farmLands.value.find(l => l.id === targetLandId)
        if (!boostLand || !boostLand.crop) {
          addLog('该田没有种植作物。', 'action')
          return false
        }
        boostLand.yieldBoost = effect.value
        addLog(`为第${targetLandId + 1}块田装备了【${shopItem.name}】，收获时产量+${effect.value}%。`, 'action')
        break

      case 'stamina_restore':
        player.value.stamina = Math.min(effectiveMaxStamina.value, player.value.stamina + effect.value)
        addLog(`使用【${shopItem.name}】，体力恢复${effect.value}点。`, 'action')
        break

      default:
        return false
    }

    // 消耗物品
    invItem.quantity -= 1
    player.value.inventory = player.value.inventory.filter(i => i.quantity > 0)
    return true
  }

  /** 更新商店声望 */
  function updateShopReputation(amount: number) {
    shopState.value.totalSpent += amount
    // 每500文消费 = +1声望
    const newRep = Math.min(100, Math.floor(shopState.value.totalSpent / 500))
    if (newRep > shopState.value.reputation) {
      shopState.value.reputation = newRep
      shopState.value.discountLevel = Math.floor(newRep / 20)
      if (shopState.value.discountLevel > 0) {
        addLog(`商店声望提升至${newRep}，获得${shopState.value.discountLevel * 3}%永久折扣！`, 'system')
      }
    }
  }

  /** 每日刷新商店 */
  function refreshShop() {
    if (shopState.value.lastRefreshDay >= totalDays.value) return
    shopState.value.lastRefreshDay = totalDays.value

    // 刷新库存（有限库存的物品每日补1个，直到maxStock）
    allShopItems.forEach(item => {
      if (item.stock !== -1 && item.stock < item.maxStock) {
        item.stock = Math.min(item.maxStock, item.stock + 1)
      }
    })

    // 每日特价：随机选1-3个物品打8-9折，持续2-4天
    shopState.value.dailyDeals = shopState.value.dailyDeals.filter(d => d.remainingDays > 0)
    shopState.value.dailyDeals.forEach(d => d.remainingDays--)

    // 有机会新增特价
    if (Math.random() < 0.4 && shopState.value.dailyDeals.length < 3) {
      const availableItems = allShopItems.filter(item => {
        if (!isItemUnlocked(item, shopState.value.reputation, player.value.farmLevel)) return false
        return !shopState.value.dailyDeals.find(d => d.itemId === item.id)
      })
      if (availableItems.length > 0) {
        const picked = availableItems[Math.floor(Math.random() * availableItems.length)]
        const discount = 10 + Math.floor(Math.random() * 20) // 10-29%折扣
        const dur = 2 + Math.floor(Math.random() * 3) // 2-4天
        shopState.value.dailyDeals.push({ itemId: picked.id, discount, remainingDays: dur })
      }
    }
  }

  /** 获取当前可购买的商店物品 */
  function getAvailableShopItems() {
    const season = date.value.season
    const month = date.value.month
    const seasonal = getSeasonalShopItems(season)
    const limited = getLimitedShopItems(month)
    const all = [...seasonal, ...limited]
    return all.filter(item =>
      isItemUnlocked(item, shopState.value.reputation, player.value.farmLevel)
    )
  }

  // ---- 任务系统 ----

  /** 初始化每日任务 */
  function initDailyQuests() {
    dailyQuests.value = generateDailyQuests()
  }

  /** 每日任务进度检查 */
  function checkDailyQuestProgress() {
    dailyQuests.value.forEach(dq => {
      if (dq.completed || dq.claimed) return

      switch (dq.type) {
        case 'harvest': {
          const totalHarvested = dq.currentProgress // 由 harvestCrop 更新
          if (totalHarvested >= dq.targetQuantity) {
            dq.completed = true
            addLog(`每日任务【${dq.title}】已完成！领取奖励。`, 'story')
            addQuestNotification('quest_completed', dq.title, dq.flavorText)
          }
          break
        }
        case 'talk': {
          // 由 talkToNPC 更新
          if (dq.currentProgress >= dq.targetQuantity) {
            dq.completed = true
            addLog(`每日任务【${dq.title}】已完成！领取奖励。`, 'story')
            addQuestNotification('quest_completed', dq.title, dq.flavorText)
          }
          break
        }
        case 'deliver': {
          // 由 sellItem 更新
          if (dq.currentProgress >= dq.targetQuantity) {
            dq.completed = true
            addLog(`每日任务【${dq.title}】已完成！领取奖励。`, 'story')
            addQuestNotification('quest_completed', dq.title, dq.flavorText)
          }
          break
        }
        case 'spend': {
          if (dq.currentProgress >= dq.targetQuantity) {
            dq.completed = true
            addLog(`每日任务【${dq.title}】已完成！领取奖励。`, 'story')
            addQuestNotification('quest_completed', dq.title, dq.flavorText)
          }
          break
        }
        case 'craft': {
          if (dq.currentProgress >= dq.targetQuantity) {
            dq.completed = true
            addLog(`每日任务【${dq.title}】已完成！领取奖励。`, 'story')
            addQuestNotification('quest_completed', dq.title, dq.flavorText)
          }
          break
        }
      }
    })
  }

  /** 成就检查与解锁 */
  function checkAchievements() {
    const state = getAchievementCheckState()
    
    achievements.forEach(achievement => {
      // 如果已经解锁，跳过
      if (achievementState.value.unlockedAchievements.includes(achievement.id)) return
      
      // 检查是否达成
      try {
        const achieved = achievement.checkFn(state)
        if (achieved) {
          unlockAchievement(achievement.id)
        }
      } catch (e) {
        console.warn(`成就检查失败: ${achievement.id}`, e)
      }
    })
  }

  /** 构建成就检查状态 */
  function getAchievementCheckState() {
    return {
      player: player.value,
      totalDays: totalDays.value,
      totalHarvestCount: totalHarvestCount.value,
      totalSoldValue: totalSoldValue.value,
      completedQuestCount: completedQuestCount.value,
      cropsPlanted: cropsPlanted.value,
      noToolHarvestCount: noToolHarvestCount.value,
      perfectHarvestCount: perfectHarvestCount.value,
      giftCount: giftCount.value,
      nightActionCount: nightActionCount.value,
      singleSellValue: singleSellValue.value,
      priceWarCount: priceWarCount.value,
      epicQuestCompleted: epicQuestCompleted.value,
      npcs: npcs.value,
      farmLands: farmLands.value,
      processingState: processingState.value,
      shopState: shopState.value,
      currentChapter: currentChapter.value,
      questJournal: questJournal.value,
      dailyQuests: dailyQuests.value,
      market: market.value
    }
  }

  /** 解锁成就 */
  function unlockAchievement(achievementId: string) {
    const achievement = achievements.find(a => a.id === achievementId)
    if (!achievement) return
    
    // 添加到已解锁列表
    achievementState.value.unlockedAchievements.push(achievementId)
    
    // 解锁对应称号
    const title = titles.find(t => t.id === achievement.titleId)
    if (title) {
      title.unlocked = true
    }
    
    // 添加通知
    achievementState.value.notificationQueue.push({
      achievementId: achievement.id,
      title: achievement.title,
      rarity: achievement.rarity,
      day: totalDays.value,
      read: false
    })
    achievementState.value.showNotification = true
    
    // 发放奖励
    if (achievement.reward) {
      if (achievement.reward.gold) {
        player.value.gold += achievement.reward.gold
      }
      if (achievement.reward.fame) {
        player.value.fame += Math.round(achievement.reward.fame * (1 + fameBonusPercent.value / 100))
      }
      if (achievement.reward.stamina) {
        player.value.stamina = Math.min(effectiveMaxStamina.value, player.value.stamina + achievement.reward.stamina)
      }
      if (achievement.reward.itemId) {
        // 添加物品到背包
        const existItem = player.value.inventory.find(i => i.itemId === achievement.reward.itemId)
        const qty = achievement.reward.itemQuantity || 1
        if (existItem) {
          existItem.quantity += qty
        } else {
          // 需要根据 itemId 创建物品
          addLog(`获得物品【${achievement.reward.itemId}】×${qty}`, 'system')
        }
      }
    }
    
    addLog(`成就解锁：【${achievement.title}】`, 'system')
  }

  /** 装备称号 */
  function equipTitle(titleId: string) {
    const title = titles.find(t => t.id === titleId)
    if (!title || !title.unlocked) return false
    
    achievementState.value.currentTitleId = titleId
    player.value.stamina = Math.min(effectiveMaxStamina.value, player.value.stamina)
    addLog(`装备称号：【${title.name}】`, 'system')
    return true
  }

  /** 取消装备称号 */
  function unequipTitle() {
    achievementState.value.currentTitleId = null
    addLog('取消装备称号', 'system')
  }

  /** 获取当前装备的称号效果 */
  function getCurrentTitleEffect() {
    if (!achievementState.value.currentTitleId) return null
    const title = titles.find(t => t.id === achievementState.value.currentTitleId)
    return title?.effect || null
  }

  /** 获取经验（按智谋加成，自动升级） */
  function gainExp(baseAmount: number, reason?: string) {
    const bonus = 1 + player.value.attributes.intellect * 0.05
    player.value.exp += Math.round(baseAmount * bonus)
    let leveled = 0
    while (player.value.exp >= expForNextLevel(player.value.level)) {
      player.value.exp -= expForNextLevel(player.value.level)
      player.value.level += 1
      player.value.skillPoints += 2
      player.value.attributePoints += 1
      leveled += 1
    }
    // 田地随修为等级晋升：每升 2 级开一阶（2/4/6 级 → 田地 Lv.2/3/4）
    const newFarmLevel = Math.min(FARM_LEVEL_MAX, Math.floor(player.value.level / 2) + 1)
    if (newFarmLevel > player.value.farmLevel) {
      const from = player.value.farmLevel
      player.value.farmLevel = newFarmLevel
      addLog(`田地等级提升至 Lv.${newFarmLevel}！可解锁更高阶的加工配方与农具。`, 'system')
      if (from < newFarmLevel) {
        checkRecipeUnlocks()
        checkAchievements()
      }
    }
    if (leveled > 0) {
      player.value.stamina = Math.min(effectiveMaxStamina.value, player.value.stamina + 20)
      addLog(`修为精进，升至 ${player.value.level} 级！获得技能点 +${leveled * 2}、属性点 +${leveled}`, 'system')
      if (reason) addLog(`　（${reason}）`, 'system')
      checkAchievements()
    }
  }

  /** 分配属性点 */
  function upgradeAttribute(key: keyof PlayerAttributes): boolean {
    if (player.value.attributePoints < 1) return false
    player.value.attributePoints -= 1
    player.value.attributes[key] += 1
    if (key === 'physique') {
      player.value.stamina = Math.min(effectiveMaxStamina.value, player.value.stamina + 5)
    }
    addLog(`属性提升：${({ physique: '体魄', intellect: '智谋', charm: '人脉', craft: '手艺' } as Record<string, string>)[key]} +1`, 'system')
    return true
  }

  /** 检查技能是否可升级，返回不可升级原因 */
  function getSkillUpgradeBlock(skillId: string): string | null {
    const node = getSkillNode(skillId)
    if (!node) return '技能不存在'
    const current = getSkillLevel(skillId)
    if (current >= node.maxLevel) return '已满级'
    if (player.value.level < node.minPlayerLevel) return `需等级 ${node.minPlayerLevel}`
    if (player.value.skillPoints < node.costPerLevel) return '技能点不足'
    if (node.requireSkillId && getSkillLevel(node.requireSkillId) < (node.requireSkillLevel || 1)) {
      return `需前置【${getSkillNode(node.requireSkillId)?.name || node.requireSkillId}】${node.requireSkillLevel || 1}级`
    }
    return null
  }

  /** 升级技能 */
  function upgradeSkill(skillId: string): boolean {
    const node = getSkillNode(skillId)
    if (!node || getSkillUpgradeBlock(skillId)) return false
    player.value.skillPoints -= node.costPerLevel
    const existing = player.value.skills.find(s => s.id === skillId)
    if (existing) {
      existing.level += 1
    } else {
      player.value.skills.push({ id: skillId, name: node.name, level: 1, exp: 0 })
    }
    if (node.effectType === 'stamina_boost') {
      player.value.stamina = Math.min(effectiveMaxStamina.value, player.value.stamina + node.effectPerLevel)
    }
    addLog(`习得/精进【${node.name}】，当前 ${getSkillLevel(skillId)} 级。`, 'system')
    return true
  }

  /** 读取成就通知 */
  function markNotificationRead(achievementId: string) {
    const notif = achievementState.value.notificationQueue.find(n => n.achievementId === achievementId)
    if (notif) {
      notif.read = true
    }
  }

  /** 清除所有已读通知 */
  function clearReadNotifications() {
    achievementState.value.notificationQueue = achievementState.value.notificationQueue.filter(n => !n.read)
  }

  /** 认领每日任务奖励 */
  function claimDailyQuest(questId: string) {
    const dq = dailyQuests.value.find(q => q.id === questId)
    if (!dq || !dq.completed || dq.claimed) return false

    player.value.gold += dq.rewardGold
    dq.claimed = true
    addLog(`领取每日任务奖励：${dq.rewardGold}文`, 'action')

    // 额外奖励
    if (dq.reward.type === 'affection' && dq.type === 'talk' && dq.targetId) {
      const npc = npcs.value.find(n => n.id === dq.targetId)
      if (npc) {
        npc.affection = Math.min(100, npc.affection + dq.reward.value)
      }
    }
    return true
  }

  /** 完成任务并计入日志 */
  function completeQuestJournal(questId: string) {
    const entry = questJournal.value.find(e => e.questId === questId)
    if (!entry || entry.completed) return

    entry.completed = true
    entry.progress = '已完成'
    entry.progressPercent = 100
    entry.stages.forEach(s => s.done = true)
    addQuestNotification('quest_completed', entry.title, entry.reward)
    
    // 成就追踪：完成任务数
    completedQuestCount.value += 1
    gainExp(35, `完成任务【${entry.title}】`)
    checkAchievements()
  }

  /** 推进史诗任务阶段 */
  function advanceEpicQuest() {
    const epic = questJournal.value.find(e => e.questId === 'epic_taoyuan_festival')
    if (!epic || epic.completed) return

    const req = getEpicStageRequirement(epic.stage + 1)

    let canAdvance = false

    if (epic.stage === 0) {
      // 触发条件：章节≥2、老陈好感≥50、云娘好感≥40
      const laochen = npcs.value.find(n => n.id === 'laochen')
      const yunniang = npcs.value.find(n => n.id === 'yunniang')
      const chapterIdx = chapters.findIndex(c => c.id === currentChapter.value)
      if (laochen && yunniang && chapterIdx >= 1 &&
          laochen.affection >= 50 && yunniang.affection >= 40) {
        canAdvance = true
      }
    } else if (epic.stage === 1) {
      // 与老陈、云娘、李明都交谈过
      const required = req.npcTalks || []
      canAdvance = required.every((id: string) => epicQuestTalkedNPCs.value.includes(id))
    } else if (epic.stage === 2) {
      // 物资充足
      const itemsReq = req.items || {}
      const hasItems = Object.entries(itemsReq).every(([itemId, qty]) => {
        const item = player.value.inventory.find(i => i.itemId === itemId)
        return item && item.quantity >= (qty as number)
      })
      const hasGold = player.value.gold >= (req.gold || 0)
      if (hasItems && hasGold) {
        // 消耗物资
        Object.entries(itemsReq).forEach(([itemId, qty]) => {
          const item = player.value.inventory.find(i => i.itemId === itemId)
          if (item) item.quantity -= (qty as number)
        })
        player.value.gold -= (req.gold || 0)
        player.value.inventory = player.value.inventory.filter(i => i.quantity > 0)
        canAdvance = true
      }
    } else if (epic.stage === 3) {
      // 与马刀头交谈 + 商会投票
      canAdvance = epicQuestTalkedNPCs.value.includes('madaotou') && epicQuestChamberVoteDone.value
    } else if (epic.stage >= 4) {
      canAdvance = true
    }

    if (canAdvance) {
      epic.stage += 1
      const s = EPIC_QUEST_STAGES.find(s => s.stage === epic.stage)
      if (s) {
        epic.progress = s.title
        epic.progressPercent = Math.floor(epic.stage / epic.maxStage * 100)
        const stageInJournal = epic.stages.find(ss => ss.stage === epic.stage)
        if (stageInJournal) stageInJournal.done = true

        // 注入对话
        const dialogue = getEpicStageDialogue(epic.stage)
        dialogue.forEach(d => {
          dialogueHistory.value.push({
            speaker: d.speaker || '你',
            content: d.content
          })
        })
        addLog(`【${epic.title}】第${epic.stage}阶段：${s.title}`, 'story')

        // 应用效果
        const effects = getEpicStageEffects(epic.stage)
        effects.forEach((e: any) => applyEffect(e))

        if (epic.stage >= epic.maxStage) {
          completeQuestJournal('epic_taoyuan_festival')
          epicQuestCompleted.value = true
          checkAchievements()
        }

        addQuestNotification(
          epic.stage >= epic.maxStage ? 'quest_completed' : 'quest_progress',
          epic.title,
          s.title
        )
        epicQuestTalkedNPCs.value = []
        epicQuestChamberVoteDone.value = false
      }
    }
  }

  /** 初始史诗任务 */
  function initEpicQuest() {
    if (questJournal.value.find(e => e.questId === 'epic_taoyuan_festival')) return
    const laochen = npcs.value.find(n => n.id === 'laochen')
    const yunniang = npcs.value.find(n => n.id === 'yunniang')
    const chapterIdx = chapters.findIndex(c => c.id === currentChapter.value)
    if (laochen && yunniang && chapterIdx >= 1 &&
        laochen.affection >= 50 && yunniang.affection >= 40) {
      questJournal.value.push({
        ...EPIC_QUEST_TEMPLATE,
        acceptedDay: totalDays.value,
      })
      addLog('【史诗任务】「桃源盛典」已触发！老陈想举办桃源村第一届春茶市集。', 'story')
      addQuestNotification('quest_started', EPIC_QUEST_TEMPLATE.title, EPIC_QUEST_TEMPLATE.description)
    }
  }

  /** 更新支线任务的日志条目 */
  function syncSideQuestToJournal(npcId: string) {
    const npc = npcs.value.find(n => n.id === npcId)
    if (!npc) return
    npc.sideQuests.forEach(sq => {
      if (sq.stage <= 0) return
      let entry = questJournal.value.find(e => e.questId === sq.id)
      if (!entry) {
        entry = {
          questId: sq.id,
          title: sq.title,
          description: sq.description,
          category: 'side',
          npcId: npc.id,
          stage: sq.stage,
          maxStage: sq.maxStage,
          progress: `${sq.stages[sq.stage - 1]?.title || '进行中'}`,
          progressPercent: Math.floor(sq.stage / sq.maxStage * 100),
          completed: sq.completed,
          reward: sq.reward,
          stages: sq.stages.map(s => ({ stage: s.stage, title: s.title, done: s.stage <= sq.stage })),
          acceptedDay: totalDays.value,
        }
        questJournal.value.push(entry)
      } else {
        entry.stage = sq.stage
        entry.progress = `${sq.stages[sq.stage - 1]?.title || '进行中'}`
        entry.progressPercent = Math.floor(sq.stage / sq.maxStage * 100)
        entry.completed = sq.completed
        entry.stages.forEach(s => s.done = s.stage <= sq.stage)
      }
    })
  }

  /** 任务通知 */
  function addQuestNotification(type: QuestNotification['type'], title: string, message: string, npcName?: string) {
    questNotifications.value.push({
      type, questTitle: title, npcName, message, day: totalDays.value
    })
    // 最多保留 30 条
    if (questNotifications.value.length > 30) {
      questNotifications.value = questNotifications.value.slice(-30)
    }
  }

  /** 清除已读通知 */
  function clearQuestNotification(index: number) {
    questNotifications.value.splice(index, 1)
  }

  /** 史诗任务 NPC 交谈追踪 */
  function trackEpicTalk(npcId: string) {
    if (!epicQuestTalkedNPCs.value.includes(npcId)) {
      epicQuestTalkedNPCs.value.push(npcId)
    }
    advanceEpicQuest()
  }

  /** 记录商会投票完成 */
  function trackEpicVote() {
    epicQuestChamberVoteDone.value = true
    advanceEpicQuest()
  }
  function talkToNPC(npcId: string): string {
    const npc = npcs.value.find(n => n.id === npcId)
    if (!npc) return ''

    if (!npc.met) {
      npc.met = true
      addLog(`结识了【${npc.name}】——${npc.title}。`, 'action')
    }

    // 检查支线触发
    checkSideQuestTrigger(npc)
    // 同步支线到日志
    syncSideQuestToJournal(npcId)
    // 史诗任务追踪
    trackEpicTalk(npcId)

    // 每日任务：交谈类
    dailyQuests.value.forEach(dq => {
      if (!dq.completed && !dq.claimed && dq.type === 'talk' && dq.targetId === npcId) {
        dq.currentProgress += 1
      }
    })
    checkDailyQuestProgress()

    // 成就追踪：深夜行动
    if (date.value.timeOfDay === '深夜') {
      nightActionCount.value += 1
    }
    gainExp(8, `与【${npc.name}】交谈`)
    checkAchievements()

    const dialogues = npc.dailyDialogues
    const d = dialogues[Math.floor(Math.random() * dialogues.length)]
    addLog(`与【${npc.name}】交谈：${d}`, 'action')
    return d
  }

  function giveGift(npcId: string, itemId: string): boolean {
    const npc = npcs.value.find(n => n.id === npcId)
    const item = player.value.inventory.find(i => i.itemId === itemId)
    if (!npc || !item || item.quantity < 1) return false

    item.quantity -= 1
    player.value.inventory = player.value.inventory.filter(i => i.quantity > 0)

    const liked = npc.giftPreferences.some(pref =>
      itemId.includes(pref.replace('_seed', ''))
    )
    const baseAffection = liked ? 10 : 3
    const affectionChange = Math.round(baseAffection * (1 + affectionBonusPercent.value / 100))

    npc.affection = Math.min(100, npc.affection + affectionChange)
    addLog(`送给【${npc.name}】${item.name}。${liked ? '对方很喜欢！' : '对方收下了。'}好感度+${affectionChange}`, 'action')

    // 成就追踪：送礼
    giftCount.value += 1
    gainExp(10, `赠礼【${item.name}】`)
    checkAchievements()

    // 检查支线触发
    checkSideQuestTrigger(npc)

    return true
  }

  // ---- NPC 支线检查 ----
  function checkSideQuestTrigger(npc: NPC) {
    npc.sideQuests.forEach(sq => {
      if (sq.completed) return
      // 找到当前应触发但未触发的阶段
      const currentStage = sq.stages.find(s => s.stage === sq.stage + 1)
      if (!currentStage) return
      const threshold = sq.affectionThreshold[sq.stage] || 999

      // 检查扩展条件
      let extendedOK = true
      if (sq.requireItem) {
        extendedOK = player.value.inventory.some(i => i.itemId === sq.requireItem)
      }
      if (sq.requireGold && player.value.gold < sq.requireGold) extendedOK = false
      if (sq.requireFame && player.value.fame < sq.requireFame) extendedOK = false
      if (sq.requireDay && totalDays.value < sq.requireDay) extendedOK = false

      if (npc.affection >= threshold && sq.stage < sq.maxStage && extendedOK) {
        // 触发支线！
        sq.stage += 1
        const stage = sq.stages.find(s => s.stage === sq.stage)
        if (stage) {
          addLog(`【${sq.title}】第${sq.stage}阶段：${stage.title}`, 'story')
          stage.effects.forEach(e => applyEffect(e))
          // 将对话注入故事面板
          stage.dialogueLines.forEach(d => {
            dialogueHistory.value.push({
              speaker: d.speaker || '你',
              content: d.content
            })
          })
        }
        if (sq.stage >= sq.maxStage) {
          sq.completed = true
          addLog(`【${sq.title}】完成！${sq.reward}`, 'story')
        }
      }
    })
  }

  // ---- 章节过渡检测 ----
  const chapterTransitions: Record<string, string> = {
    'ch1_end_chapter': 'chapter2',
    'ch2_end_chapter': 'chapter3',
    'ch3_end_chapter': 'epilogue',
    'epilogue_credits': 'epilogue'
  }

  const chapterStartNodes: Record<string, string> = {
    'chapter2': 'ch2_intro',
    'chapter3': 'ch3_intro',
    'epilogue': 'epilogue_intro'
  }

  function checkChapterTransition() {
    const nextChapter = chapterTransitions[currentNode.value]
    if (nextChapter) {
      currentChapter.value = nextChapter
      const startNode = chapterStartNodes[nextChapter]
      if (startNode) {
        // 延迟到下一个游戏日触发新章节
        flags.value[`${nextChapter}_pending`] = true
      }
    }
  }

  function checkPendingChapterStart() {
    for (const chapterId of ['chapter2', 'chapter3', 'epilogue']) {
      const flagKey = `${chapterId}_pending`
      if (flags.value[flagKey]) {
        const startNode = chapterStartNodes[chapterId]
        if (startNode && currentNode.value !== startNode) {
          flags.value[flagKey] = false
          addLog(`【${chapterId === 'epilogue' ? '尾章' : chapterId === 'chapter3' ? '第三章' : '第二章'}】开启！`, 'story')
          goToNode(startNode)
        }
        break
      }
    }
  }

  // ---- 故事推进 ----
  function goToNode(nodeId: string) {
    if (!storyNodes[nodeId]) return

    currentNode.value = nodeId
    const node = storyNodes[nodeId]

    // 检查条件
    if (node.condition) {
      try {
        const conditionMet = node.condition({
          player: player.value,
          date: date.value,
          flags: flags.value,
          npcs: npcs.value,
          farmLands: farmLands.value,
          currentNode: currentNode.value,
          totalDays: totalDays.value,
          market: market.value,
          competitors: competitors.value
        })
        if (!conditionMet) {
          // 条件不满足，跳转到默认下一个节点
          if (node.next) {
            goToNode(node.next)
          }
          return
        }
      } catch (e) {
        console.warn(`故事节点 ${nodeId} 条件检查失败:`, e)
      }
    }

    // 触发进入效果
    if (node.onEnter) {
      node.onEnter.forEach(e => applyEffect(e))
    }

    // 记录对话
    if (node.dialogue) {
      node.dialogue.forEach(d => {
        dialogueHistory.value.push({
          speaker: d.speaker || '你',
          content: d.content
        })
      })
    }

    // 检测章节过渡
    checkChapterTransition()

    // 如果没有对话和选择，自动推进
    if (!node.dialogue && !node.choices && node.next) {
      goToNode(node.next)
    }
  }

  function applyEffect(effect: { type: string; target?: string; value: number }) {
    switch (effect.type) {
      case 'gold':
        player.value.gold += effect.value
        break
      case 'stamina':
        player.value.stamina = Math.min(effectiveMaxStamina.value, player.value.stamina + effect.value)
        break
      case 'affection':
        if (effect.target) {
          const npc = npcs.value.find(n => n.id === effect.target)
          const gain = effect.value > 0
            ? Math.round(effect.value * (1 + affectionBonusPercent.value / 100))
            : effect.value
          if (npc) npc.affection = Math.min(100, Math.max(-100, npc.affection + gain))
        }
        break
      case 'fame':
        player.value.fame += effect.value > 0
          ? Math.round(effect.value * (1 + fameBonusPercent.value / 100))
          : effect.value
        break
      case 'business_rep':
        player.value.businessReputation += effect.value
        break
      case 'market_share':
        player.value.marketShare += effect.value
        break
      case 'alliance':
        if (effect.target && !player.value.allianceIds.includes(effect.target)) {
          player.value.allianceIds.push(effect.target)
          const comp = competitors.value.find(c => c.id === effect.target)
          if (comp) comp.allied = true
        }
        break
      case 'item':
        if (effect.target) {
          const crop = crops.find(c => c.id === effect.target)
          const seedKey = `${effect.target}`
          const existItem = player.value.inventory.find(i => i.itemId === seedKey)
          if (existItem) {
            existItem.quantity += effect.value
          } else {
            player.value.inventory.push({
              itemId: seedKey,
              name: crop ? `${crop.name}种子` : effect.target,
              type: 'seed',
              quantity: effect.value,
              description: '',
              icon: 'nut'
            })
          }
        }
        break
      case 'skill':
        if (effect.target) {
          const existSkill = player.value.skills.find(s => s.id === effect.target)
          if (existSkill) {
            existSkill.level += 1
          } else {
            player.value.skills.push({ id: effect.target, name: effect.target, level: 1, exp: 0 })
          }
        }
        break
    }
  }

  // ========== 商战系统 ==========

  // ---- 商会投票 ----
  function initiateChamberVote(vote: Omit<ChamberVote, 'votes' | 'yesVotes' | 'noVotes' | 'totalVotes'>) {
    const voters: ChamberVoter[] = competitors.value
      .filter(c => c.active)
      .map(c => ({
        competitorId: c.id,
        voted: false,
        vote: null
      }))

    const newVote: ChamberVote = {
      ...vote,
      votes: voters,
      yesVotes: 0,
      noVotes: 0,
      totalVotes: voters.reduce((sum, v) => {
        const comp = competitors.value.find(c => c.id === v.competitorId)
        return sum + (comp?.voteWeight || 1)
      }, 0)
    }

    chamberVotes.value.push(newVote)
    addLog(`【商会】提案"${vote.title}"已发起，等待投票。`, 'business')

    // AI投票将在下一次时间推进时自动处理
    newVote.resolveDay = totalDays.value + 1
  }

  function castVote(voteId: string, competitorId: string, vote: 'yes' | 'no') {
    const cv = chamberVotes.value.find(v => v.id === voteId)
    if (!cv || cv.status !== 'voting') return

    const voter = cv.votes.find(v => v.competitorId === competitorId)
    if (!voter || voter.voted) return

    voter.voted = true
    voter.vote = vote
    const comp = competitors.value.find(c => c.id === competitorId)
    const weight = comp?.voteWeight || 1

    if (vote === 'yes') cv.yesVotes += weight
    else cv.noVotes += weight
  }

  function resolveChamberVote(voteId: string) {
    const cv = chamberVotes.value.find(v => v.id === voteId)
    if (!cv || cv.status !== 'voting') return

    resolveChamberVoteInternal(cv)
    // 史诗任务：商会投票追踪
    trackEpicVote()
  }

  function resolveChamberVoteInternal(cv: ChamberVote) {

    // 你方自动投赞成
    castVote(cv.id, 'zhangsifang', 'yes')
    if (player.value.allianceIds.includes('liming')) {
      castVote(cv.id, 'liming', 'yes')
    }

    // 王员外及其附庸投反对
    castVote(cv.id, 'wangyuanwai', 'no')

    // 中立派随机
    if (Math.random() > 0.5) {
      competitors.value.filter(c => c.style === 'neutral' && c.active).forEach(c => {
        castVote(cv.id, c.id, 'yes')
      })
    }

    // 判定结果
    const passed = cv.yesVotes > cv.noVotes
    cv.status = passed ? 'passed' : 'rejected'

    const resultMsg = passed ? cv.resultDescription.passed : cv.resultDescription.rejected
    addLog(`【商会投票结果】${cv.title} —— ${passed ? '通过！' : '被否决。'}${resultMsg}`, 'business')

    if (passed) {
      player.value.businessReputation += 10
      player.value.marketShare += 5
    }
  }

  // ---- 价格战 ----
  function startPriceWar(cropId: string, initiatorId: string) {
    const crop = crops.find(c => c.id === cropId)
    if (!crop) return

    const participants: PriceWarParticipant[] = competitors.value
      .filter(c => c.active)
      .map(c => ({
        competitorId: c.id,
        stamina: 100,
        goldSpent: 0,
        surrendered: false
      }))

    priceWar.value = {
      id: `pw_${totalDays.value}`,
      active: true,
      cropId,
      initiatorId,
      startDay: totalDays.value,
      currentDay: totalDays.value,
      maxDays: 30,
      basePrice: market.value.find(m => m.cropId === cropId)?.price || crop.baseSellPrice,
      currentPrice: crop.baseSellPrice,
      minPrice: Math.round(crop.baseSellPrice * 0.3),
      dailyDrop: Math.round(crop.baseSellPrice * 0.02),
      participants,
      winner: null
    }

    const initiator = competitors.value.find(c => c.id === initiatorId)
    priceWarCount.value += 1
    checkAchievements()
    addLog(`【价格战】${initiator?.name}发起了${crop.name}价格战！价格将在30天内持续下跌。`, 'business')
  }

  function advancePriceWar() {
    if (!priceWar.value?.active) return

    const pw = priceWar.value
    pw.currentDay += 1

    // 价格持续下降
    pw.currentPrice = Math.max(pw.minPrice, pw.currentPrice - pw.dailyDrop)

    // 更新市场价格
    const mp = market.value.find(m => m.cropId === pw.cropId)
    if (mp) mp.price = pw.currentPrice

    // 参与者消耗资金耐力
    pw.participants.forEach(p => {
      if (!p.surrendered) {
        p.stamina -= Math.random() * 5 + 1
        p.goldSpent += 10
        if (p.stamina <= 0) {
          p.surrendered = true
          const comp = competitors.value.find(c => c.id === p.competitorId)
          addLog(`${comp?.name}在价格战中资金耗尽，被迫退出。`, 'business')
        }
      }
    })

    // 检查结束条件
    const activeParticipants = pw.participants.filter(p => !p.surrendered)
    if (activeParticipants.length <= 1 || pw.currentDay - pw.startDay >= pw.maxDays) {
      endPriceWar()
    }
  }

  function endPriceWar() {
    if (!priceWar.value) return

    const pw = priceWar.value
    pw.active = false

    const survivors = pw.participants.filter(p => !p.surrendered)
    if (survivors.length === 1) {
      pw.winner = survivors[0].competitorId
      const winner = competitors.value.find(c => c.id === pw.winner)
      addLog(`【价格战结束】${winner?.name}赢得了价格战！`, 'business')

      if (pw.winner !== 'wangyuanwai') {
        player.value.marketShare += 10
        player.value.businessReputation += 15
      }
    } else {
      addLog('【价格战结束】双方耗尽，价格战无疾而终。', 'business')
    }

    // 价格恢复
    const mp = market.value.find(m => m.cropId === pw.cropId)
    if (mp) {
      const crop = crops.find(c => c.id === pw.cropId)
      if (crop) mp.price = crop.baseSellPrice
    }
  }

  // ---- 截货事件 ----
  function triggerCargoIntercept(targetCargoId: string, saboteurId: string) {
    const cargo = cargoEvents.value.find(c => c.id === targetCargoId)
    if (!cargo || cargo.status !== 'in_transit') return

    cargo.status = 'intercepted'
    cargo.saboteurId = saboteurId

    const saboteur = competitors.value.find(c => c.id === saboteurId)
    addLog(`【紧急】${saboteur?.name}截获了你的货物！${cargo.title}被拦截在${cargo.route}。`, 'business')

    // 创建敌对行动记录
    hostileActions.value.push({
      id: `ha_${totalDays.value}`,
      type: 'cargo_intercept',
      title: `${saboteur?.name}截获了你的货物`,
      description: `你的${cargo.cargoType}在${cargo.route}被${saboteur?.name}的人截获。货物价值${cargo.value}文。`,
      initiatorId: saboteurId,
      triggerDay: totalDays.value,
      choices: [
        {
          text: '带人夺回货物（消耗体力，可能受伤）',
          next: '',
          effects: [
            { type: 'stamina', value: -30 },
            { type: 'affection', target: 'madaotou', value: 10 }
          ]
        },
        {
          text: '报官处理（消耗铜钱，需要时间）',
          next: '',
          effects: [
            { type: 'gold', value: -80 },
            { type: 'fame', value: 5 }
          ]
        },
        {
          text: '放弃这批货，重新组织货源',
          next: '',
          effects: [
            { type: 'gold', value: -cargo.value }
          ]
        }
      ]
    })
  }

  function resolveCargoIntercept(cargoId: string, outcome: 'retrieved' | 'lost' | 'replaced') {
    const cargo = cargoEvents.value.find(c => c.id === cargoId)
    if (!cargo) return

    switch (outcome) {
      case 'retrieved':
        cargo.status = 'delivered'
        cargo.outcome = '货物被成功夺回并送达'
        player.value.gold += cargo.value
        addLog(`夺回了被截货物！获得${cargo.value}文。`, 'business')
        break
      case 'lost':
        cargo.status = 'failed'
        cargo.outcome = '货物永久损失'
        addLog(`货物损失，亏损${cargo.value}文。`, 'business')
        break
      case 'replaced':
        cargo.status = 'delivered'
        cargo.outcome = '重新组织货源后送达'
        player.value.gold += Math.round(cargo.value * 0.6)
        addLog(`用新货替代，获得${Math.round(cargo.value * 0.6)}文。`, 'business')
        break
    }
  }

  // ---- 运货触发 ----
  function checkShipmentTrigger(cropId: string, _quantity: number) {
    // 如果收了茶叶且剧情推进到合适阶段，创建运货事件
    if (cropId === 'tea' && currentNode.value === 'ch1_prep_phase' && !flags.value['first_shipment_done']) {
      flags.value['first_shipment_done'] = true

      cargoEvents.value.push({
        id: `cargo_first_tea`,
        title: '首批茶叶运货',
        description: '200斤桃源春茶运往襄州——这是打破王员外垄断的关键一役。',
        route: '鹰嘴崖小道  襄州茶市',
        cargoType: '茶叶',
        value: 120,
        status: 'preparing',
        departureDay: totalDays.value + 1,
        arrivalDay: totalDays.value + 6,
        escortStrength: 3,
        threatLevel: 5,
        saboteurId: null,
        outcome: ''
      })
      addLog('【商路】首批茶叶准备就绪，马刀头正在组织镖队。', 'business')
    }
  }

  // ---- 商战日常推进 ----
  function advanceBusinessWar() {
    // 处理待投票的商会提案
    chamberVotes.value.forEach(cv => {
      if (cv.status === 'voting' && totalDays.value >= cv.resolveDay) {
        resolveChamberVoteInternal(cv)
      }
    })

    // 价格战推进
    if (priceWar.value?.active) {
      advancePriceWar()
    }

    // 运货推进
    cargoEvents.value.forEach(cargo => {
      if (cargo.status === 'preparing' && totalDays.value >= cargo.departureDay) {
        cargo.status = 'in_transit'
        addLog(`【商路】${cargo.title}已出发，预计${cargo.arrivalDay - totalDays.value}天后到达。`, 'business')
      }
      if (cargo.status === 'in_transit' && totalDays.value >= cargo.arrivalDay) {
        // 有概率被截
        if (cargo.threatLevel > 0 && Math.random() < cargo.threatLevel / 20) {
          triggerCargoIntercept(cargo.id, 'wangyuanwai')
        } else {
          cargo.status = 'delivered'
          cargo.outcome = '货物安全送达'
          player.value.gold += cargo.value
          player.value.businessReputation += 5
          addLog(`【商路】${cargo.title}安全送达！获得${cargo.value}文。`, 'business')
        }
      }
    })

    // 王员外随机反击
    if (player.value.marketShare > 15 && Math.random() < 0.05) {
      const actions: ('price_cut' | 'rumor' | 'bribe')[] = ['price_cut', 'rumor', 'bribe']
      const action = actions[Math.floor(Math.random() * actions.length)]

      switch (action) {
        case 'price_cut':
          if (!priceWar.value?.active) {
            const targetCrops = ['tea', 'wheat', 'rice']
            const target = targetCrops[Math.floor(Math.random() * targetCrops.length)]
            startPriceWar(target, 'wangyuanwai')
          }
          break
        case 'rumor':
          player.value.businessReputation = Math.max(0, player.value.businessReputation - 5)
          addLog('【商战】王员外散布谣言，你的商业信誉受损。', 'business')
          break
        case 'bribe':
          player.value.gold = Math.max(0, player.value.gold - 30)
          addLog('【商战】王员外贿赂官府，你的部分商路被查封，损失30文。', 'business')
          break
      }
    }
  }

  // ========== 季节事件 ==========
  function checkSeasonalEvent() {
    const evt = getActiveSeasonalEvent(
      date.value.season,
      date.value.month,
      date.value.day,
      completedSeasonalEvents.value
    )

    if (evt && !activeSeasonalEvent.value) {
      activeSeasonalEvent.value = evt
      showSeasonalDialog.value = true
      addLog(`【节气】${evt.greeting}`, 'festival')
    }
  }

  function completeSeasonalEvent() {
    if (!activeSeasonalEvent.value) return

    const evt = activeSeasonalEvent.value
    evt.completed = true
    completedSeasonalEvents.value.push(evt.id)

    // 发放奖励
    evt.rewards.forEach(r => applyEffect(r))

    activeSeasonalEvent.value = null
    showSeasonalDialog.value = false
    // 不再调用 advanceTime()，避免季节事件完成后双重推进时间
  }

  function skipSeasonalEvent() {
    activeSeasonalEvent.value = null
    showSeasonalDialog.value = false
  }

  // ========== 小游戏 ==========
  function challengeNPC(npcId: string, gameType: MiniGameType = null) {
    miniGameSession.value = {
      active: true,
      gameType,
      opponentNpcId: npcId,
      gomoku: null,
      go: null,
      rps: null,
      archery: null,
    }
    if (gameType) addLog(`向${getNPCName(npcId)}发起小游戏邀约。`, 'action')
  }

  function selectMiniGame(gameType: Exclude<MiniGameType, null>) {
    miniGameSession.value.gameType = gameType
    const names: Record<string, string> = {
      gomoku: '五子棋', go: '围棋', rps: '猜拳', archery: '射箭'
    }
    addLog(`与${getNPCName(miniGameSession.value.opponentNpcId || '')}开始「${names[gameType]}」。`, 'action')
  }

  function endMiniGame() {
    miniGameSession.value = {
      active: false,
      gameType: null,
      opponentNpcId: null,
      gomoku: null,
      go: null,
      rps: null,
      archery: null,
    }
  }

  // ========== 加工坊 ==========
  function advanceProcessing() {
    processingState.value.slots.forEach(slot => {
      if (slot.status !== 'processing' || !slot.recipeId) return
      const recipe = processingRecipes.find(r => r.id === slot.recipeId)
      if (!recipe) return
      const elapsed = totalDays.value - slot.startDay
      const effectiveDays = Math.max(1, recipe.processDays * (1 - processingBoostPercent.value / 100))
      slot.progress = Math.min(100, Math.round((elapsed / effectiveDays) * 100))
      if (slot.progress >= 100) {
        slot.status = 'done'
        addLog(`【${recipe.outputName}】加工完成！`, 'action')
        gainExp(12, `加工【${recipe.outputName}】`)
      }
    })
  }

  /**
   * 配方解锁检查：返回未满足的原因，满足时返回 null。
   * 支持 "云娘好感 ≥ 30"、"田地等级 ≥ 2"、"声望 ≥ 20" 三种写法。
   */
  function getRecipeLockReason(recipe: ProcessingRecipe): string | null {
    const cond = recipe.unlockCondition
    if (cond) {
      const aff = cond.match(/(.+?)好感\s*[≥>=]\s*(\d+)/)
      if (aff) {
        const npc = npcs.value.find(n => n.name === aff[1])
        const need = parseInt(aff[2])
        if (!npc || npc.affection < need) {
          return `需${aff[1]}好感 ≥ ${need}（当前 ${npc?.affection ?? 0}）`
        }
      }
      const lv = cond.match(/田地等级\s*[≥>=]\s*(\d+)/)
      if (lv && player.value.farmLevel < parseInt(lv[1])) return `需田地等级 ≥ ${lv[1]}`
      const fame = cond.match(/声望\s*[≥>=]\s*(\d+)/)
      if (fame && player.value.fame < parseInt(fame[1])) return `需声望 ≥ ${fame[1]}`
    }
    if (player.value.farmLevel < recipe.minFarmLevel) return `需田地等级 ≥ ${recipe.minFarmLevel}`
    return null
  }

  /** 配方是否已解锁（按当前状态即时判断，不等次日） */
  function isRecipeUnlocked(recipeId: string): boolean {
    const recipe = processingRecipes.find(r => r.id === recipeId)
    if (!recipe) return false
    return getRecipeLockReason(recipe) === null
  }

  function startProcessing(slotId: number, recipeId: string): boolean {
    const recipe = processingRecipes.find(r => r.id === recipeId)
    if (!recipe) return false

    // 检查配方解锁条件（防止跨级/未解锁配方通过非 UI 路径启动）
    const lock = getRecipeLockReason(recipe)
    if (lock) {
      addLog(`配方【${recipe.name}】尚未解锁：${lock}。`, 'action')
      return false
    }

    // 检查原料
    const invItem = player.value.inventory.find(i => i.itemId === recipe.inputItemId)
    if (!invItem || invItem.quantity < recipe.inputQuantity) {
      addLog(`原料不足，需要${recipe.inputQuantity}个${invItem?.name || recipe.inputItemId}。`, 'action')
      return false
    }

    // 检查体力
    if (player.value.stamina < recipe.staminaCost) {
      addLog(`体力不足，需要${recipe.staminaCost}点体力。`, 'action')
      return false
    }

    // 检查槽位
    const slot = processingState.value.slots.find(s => s.id === slotId)
    if (!slot || slot.status !== 'idle') return false

    // 扣原料
    invItem.quantity -= recipe.inputQuantity
    if (invItem.quantity <= 0) {
      player.value.inventory = player.value.inventory.filter(i => i.itemId !== recipe.inputItemId)
    }

    // 扣体力
    player.value.stamina -= recipe.staminaCost

    // 启动加工
    slot.status = 'processing'
    slot.recipeId = recipeId
    slot.startDay = totalDays.value
    slot.progress = 0

    addLog(`开始加工【${recipe.name}】，预计${recipe.processDays}天后完成。`, 'action')

    // 每日任务：加工类
    dailyQuests.value.forEach(dq => {
      if (!dq.completed && !dq.claimed && dq.type === 'craft') {
        dq.currentProgress += 1
      }
    })
    checkDailyQuestProgress()

    return true
  }

  function claimProcessed(slotId: number): boolean {
    const slot = processingState.value.slots.find(s => s.id === slotId)
    if (!slot || slot.status !== 'done' || !slot.recipeId) return false

    const recipe = processingRecipes.find(r => r.id === slot.recipeId)
    if (!recipe) return false

    // 添加成品到背包
    const existing = player.value.inventory.find(i => i.itemId === recipe!.outputItemId)
    if (existing) {
      existing.quantity += recipe!.outputQuantity
    } else {
      player.value.inventory.push({
        itemId: recipe!.outputItemId,
        name: recipe!.outputName,
        type: 'processed',
        quantity: recipe!.outputQuantity,
        description: recipe!.description,
        icon: recipe!.outputIcon,
      })
    }

    // 重置槽位
    slot.status = 'idle'
    slot.recipeId = null
    slot.startDay = 0
    slot.progress = 0

    addLog(`领取了【${recipe!.outputName}】×${recipe!.outputQuantity}！`, 'action')
    return true
  }

  function upgradeProcessingSlot(): boolean {
    const MAX_SLOTS = 3
    const costs = [0, 200, 500] // 第2/3个槽位的价格
    const currentCount = processingState.value.maxSlots
    if (currentCount >= MAX_SLOTS) return false

    const cost = costs[currentCount]
    if (player.value.gold < cost) {
      addLog(`铜钱不足，升级加工槽位需要${cost}文。`, 'action')
      return false
    }

    player.value.gold -= cost
    const newId = processingState.value.slots.length
    processingState.value.slots.push({
      id: newId,
      status: 'idle',
      recipeId: null,
      startDay: 0,
      progress: 0,
    })
    processingState.value.maxSlots += 1
    addLog(`加工槽位已升级至${processingState.value.maxSlots}个！花费${cost}文铜钱。`, 'action')
    return true
  }

  /**
   * 记录新解锁的配方（供日志/存档标记用）。
   * 真正的可用性由 getRecipeLockReason 按当前状态即时判定，
   * 这里只负责把「刚满足条件」的配方写进 unlockedRecipes 并记一条日志。
   */
  function checkRecipeUnlocks() {
    processingRecipes.forEach(recipe => {
      if (processingState.value.unlockedRecipes.includes(recipe.id)) return
      if (getRecipeLockReason(recipe) !== null) return
      processingState.value.unlockedRecipes.push(recipe.id)
      addLog(`解锁了新的加工配方：【${recipe.name}】！`, 'system')
    })
  }

  function getNPCName(id: string): string {
    return npcs.value.find(n => n.id === id)?.name || id
  }

  // ---- 日志 ----
  function addLog(msg: string, type: string = 'action') {
    log.value.unshift({
      day: totalDays.value,
      timeOfDay: date.value.timeOfDay,
      type,
      message: msg
    })
  }

  // ---- 新游戏 ----
  function newGame() {
    phase.value = 'playing'
    totalDays.value = 1
    currentNode.value = 'prologue_start'
    dialogueHistory.value = []
    log.value = []
    flags.value = {}
    completedSeasonalEvents.value = []
    player.value = {
      name: '书生',
      gold: 100,
      stamina: 80,
      maxStamina: 100,
      fame: 0,
      farmLevel: 1,
      skills: [],
      inventory: [],
      level: 1,
      exp: 0,
      skillPoints: 1,
      attributePoints: 0,
      attributes: { ...defaultAttributes },
      chamberRole: 'none',
      businessReputation: 0,
      marketShare: 5,
      allianceIds: []
    }
    date.value = { year: 7, month: 3, day: 1, season: '春', timeOfDay: '清晨', weather: '晴' }
    farmLands.value = Array.from({ length: 3 }, (_, i) => ({
      id: i, crop: null, plantedDay: 0, watered: false, fertilized: false,
      quality: 50, ready: false, autoWaterDays: 0, yieldBoost: 0
    }))
    npcs.value = JSON.parse(JSON.stringify(initialNPCs))
    market.value = buildMarket()
    competitors.value = JSON.parse(JSON.stringify(initialCompetitors))
    chamberVotes.value = []
    priceWar.value = null
    cargoEvents.value = []
    hostileActions.value = []
    activeSeasonalEvent.value = null
    showSeasonalDialog.value = false
    shopState.value = { reputation: 0, totalSpent: 0, discountLevel: 0, dailyDeals: [], lastRefreshDay: 0 }
    questJournal.value = []
    dailyQuests.value = []
    questNotifications.value = []
    epicQuestTalkedNPCs.value = []
    epicQuestChamberVoteDone.value = false
    
    // 成就系统初始化
    achievementState.value = {
      unlockedAchievements: [],
      achievementProgress: {},
      currentTitleId: null,
      newlyUnlocked: [],
      showNotification: false,
      notificationQueue: []
    }
    totalHarvestCount.value = 0
    totalSoldValue.value = 0
    completedQuestCount.value = 0
    cropsPlanted.value = new Set()
    noToolHarvestCount.value = 0
    perfectHarvestCount.value = 0
    giftCount.value = 0
    nightActionCount.value = 0
    singleSellValue.value = 0
    priceWarCount.value = 0
    epicQuestCompleted.value = false
    // 家宅庭院重置
    homesteadOwned.value = []
    homesteadLastCollectDay.value = 0
    homesteadLastReport.value = null
    // 加工坊重置（避免上一局的槽位/解锁记录带入新游戏）
    processingState.value = {
      slots: [{ id: 0, status: 'idle', recipeId: null, startDay: 0, progress: 0 }],
      maxSlots: 1,
      unlockedRecipes: [],
    }
    
    initDailyQuests()

    player.value.inventory.push({
      itemId: 'wheat_seed', name: '小麦种子', type: 'seed', quantity: 5,
      description: '老陈给的种子', icon: 'nut'
    })

    goToNode('prologue_start')
  }

  // ---- 存档系统 ----
  const SAVE_KEY_PREFIX = 'guiyuan_save_'

  interface SaveData {
    version: number
    timestamp: number
    slotName: string
    phase: 'title' | 'playing' | 'paused'
    totalDays: number
    currentNode: string
    currentChapter: string
    dialogueHistory: { speaker: string; content: string }[]
    flags: Record<string, boolean>
    log: { day: number; timeOfDay: TimeOfDay; type: string; message: string }[]
    date: GameDate
    player: Player
    farmLands: FarmLand[]
    npcs: NPC[]
    market: MarketPrice[]
    competitors: Competitor[]
    chamberVotes: ChamberVote[]
    priceWar: PriceWar | null
    cargoEvents: CargoEvent[]
    hostileActions: HostileAction[]
    completedSeasonalEvents: string[]
    processingState: ProcessingState
    shopState: ShopState
    questJournal: QuestJournalEntry[]
    dailyQuests: DailyQuest[]
    achievementState: AchievementState
    totalHarvestCount: number
    totalSoldValue: number
    completedQuestCount: number
    cropsPlantedArray: string[]  // Set 需要转数组
    noToolHarvestCount: number
    perfectHarvestCount: number
    giftCount: number
    nightActionCount: number
    singleSellValue: number
    priceWarCount: number
    epicQuestCompleted: boolean
    // 家宅庭院
    homesteadOwned?: string[]
    homesteadLastCollectDay?: number
  }

  function getSaveData(): SaveData {
    return {
      version: 1,
      timestamp: Date.now(),
      slotName: '',
      phase: phase.value,
      totalDays: totalDays.value,
      currentNode: currentNode.value,
      currentChapter: currentChapter.value,
      dialogueHistory: JSON.parse(JSON.stringify(dialogueHistory.value)),
      flags: JSON.parse(JSON.stringify(flags.value)),
      log: JSON.parse(JSON.stringify(log.value)),
      date: JSON.parse(JSON.stringify(date.value)),
      player: JSON.parse(JSON.stringify(player.value)),
      farmLands: JSON.parse(JSON.stringify(farmLands.value)),
      npcs: JSON.parse(JSON.stringify(npcs.value)),
      market: JSON.parse(JSON.stringify(market.value)),
      competitors: JSON.parse(JSON.stringify(competitors.value)),
      chamberVotes: JSON.parse(JSON.stringify(chamberVotes.value)),
      priceWar: priceWar.value ? JSON.parse(JSON.stringify(priceWar.value)) : null,
      cargoEvents: JSON.parse(JSON.stringify(cargoEvents.value)),
      hostileActions: JSON.parse(JSON.stringify(hostileActions.value)),
      completedSeasonalEvents: JSON.parse(JSON.stringify(completedSeasonalEvents.value)),
      processingState: JSON.parse(JSON.stringify(processingState.value)),
      shopState: JSON.parse(JSON.stringify(shopState.value)),
      questJournal: JSON.parse(JSON.stringify(questJournal.value)),
      dailyQuests: JSON.parse(JSON.stringify(dailyQuests.value)),
      // 成就系统
      achievementState: JSON.parse(JSON.stringify(achievementState.value)),
      totalHarvestCount: totalHarvestCount.value,
      totalSoldValue: totalSoldValue.value,
      completedQuestCount: completedQuestCount.value,
      cropsPlantedArray: Array.from(cropsPlanted.value),
      noToolHarvestCount: noToolHarvestCount.value,
      perfectHarvestCount: perfectHarvestCount.value,
      giftCount: giftCount.value,
      nightActionCount: nightActionCount.value,
      singleSellValue: singleSellValue.value,
      priceWarCount: priceWarCount.value,
      epicQuestCompleted: epicQuestCompleted.value,
      homesteadOwned: [...homesteadOwned.value],
      homesteadLastCollectDay: homesteadLastCollectDay.value,
    }
  }

  function saveGame(slot: number, slotName?: string): boolean {
    try {
      const data = getSaveData()
      data.slotName = slotName || `存档 ${slot}`
      const key = `${SAVE_KEY_PREFIX}${slot}`
      localStorage.setItem(key, JSON.stringify(data))
      addLog(`游戏已保存到槽位 ${slot}。`, 'system')
      return true
    } catch (e) {
      console.error('存档失败:', e)
      addLog('存档失败，请检查浏览器存储空间。', 'system')
      return false
    }
  }

  function loadSaveData(slot: number): SaveData | null {
    try {
      const key = `${SAVE_KEY_PREFIX}${slot}`
      const raw = localStorage.getItem(key)
      if (!raw) return null
      return JSON.parse(raw) as SaveData
    } catch {
      return null
    }
  }

  function loadGame(slot: number): boolean {
    const data = loadSaveData(slot)
    if (!data) {
      addLog(`存档槽位 ${slot} 为空。`, 'system')
      return false
    }

    phase.value = data.phase
    totalDays.value = data.totalDays
    currentNode.value = data.currentNode
    currentChapter.value = data.currentChapter
    dialogueHistory.value = data.dialogueHistory
    flags.value = data.flags
    log.value = data.log
    date.value = data.date
    player.value = data.player
    // 育成系统兼容旧存档
    if (player.value.level === undefined) player.value.level = 1
    if (player.value.exp === undefined) player.value.exp = 0
    if (player.value.skillPoints === undefined) player.value.skillPoints = 1
    if (player.value.attributePoints === undefined) player.value.attributePoints = 0
    if (!player.value.attributes) player.value.attributes = { ...defaultAttributes }
    if (!player.value.skills) player.value.skills = []
    // 田地等级按当前修为补齐（旧存档可能停在 1 级）
    if (player.value.farmLevel === undefined) player.value.farmLevel = 1
    player.value.farmLevel = Math.max(
      player.value.farmLevel,
      Math.min(FARM_LEVEL_MAX, Math.floor(player.value.level / 2) + 1)
    )
    farmLands.value = data.farmLands
    npcs.value = data.npcs
    market.value = data.market
    // 旧存档补齐新增作物/成品的行情条目
    buildMarket().forEach(def => {
      if (!market.value.some(m => m.cropId === def.cropId)) {
        market.value.push(def)
      }
    })
    competitors.value = data.competitors
    chamberVotes.value = data.chamberVotes
    priceWar.value = data.priceWar
    cargoEvents.value = data.cargoEvents
    hostileActions.value = data.hostileActions
    completedSeasonalEvents.value = data.completedSeasonalEvents
    activeSeasonalEvent.value = null
    showSeasonalDialog.value = false
    if (data.processingState) processingState.value = data.processingState
    // 旧存档兼容：补齐加工状态缺失字段
    if (!Array.isArray(processingState.value.unlockedRecipes)) processingState.value.unlockedRecipes = []
    if (!Array.isArray(processingState.value.slots) || processingState.value.slots.length === 0) {
      processingState.value.slots = [{ id: 0, status: 'idle', recipeId: null, startDay: 0, progress: 0 }]
    }
    if (!processingState.value.maxSlots) processingState.value.maxSlots = processingState.value.slots.length
    if (data.shopState) shopState.value = data.shopState
    if (data.questJournal) questJournal.value = data.questJournal
    if (data.dailyQuests) dailyQuests.value = data.dailyQuests
    
    // 成就系统读取（兼容旧存档）
    if (data.achievementState) {
      achievementState.value = data.achievementState
    }
    if (data.totalHarvestCount !== undefined) totalHarvestCount.value = data.totalHarvestCount
    if (data.totalSoldValue !== undefined) totalSoldValue.value = data.totalSoldValue
    if (data.completedQuestCount !== undefined) completedQuestCount.value = data.completedQuestCount
    if (data.cropsPlantedArray) cropsPlanted.value = new Set(data.cropsPlantedArray)
    if (data.noToolHarvestCount !== undefined) noToolHarvestCount.value = data.noToolHarvestCount
    if (data.perfectHarvestCount !== undefined) perfectHarvestCount.value = data.perfectHarvestCount
    if (data.giftCount !== undefined) giftCount.value = data.giftCount
    if (data.nightActionCount !== undefined) nightActionCount.value = data.nightActionCount
    if (data.singleSellValue !== undefined) singleSellValue.value = data.singleSellValue
    if (data.priceWarCount !== undefined) priceWarCount.value = data.priceWarCount
    if (data.epicQuestCompleted !== undefined) epicQuestCompleted.value = data.epicQuestCompleted
    // 家宅庭院（旧存档无此字段时保持空院）
    homesteadOwned.value = Array.isArray(data.homesteadOwned) ? data.homesteadOwned : []
    homesteadLastCollectDay.value = data.homesteadLastCollectDay ?? 0
    homesteadLastReport.value = null

    addLog(`已从槽位 ${slot} 读取存档。`, 'system')
    return true
  }

  function deleteSave(slot: number): boolean {
    try {
      const key = `${SAVE_KEY_PREFIX}${slot}`
      localStorage.removeItem(key)
      return true
    } catch {
      return false
    }
  }

  function getAllSaves(): { slot: number; name: string; timestamp: number; day: number }[] {
    const saves: { slot: number; name: string; timestamp: number; day: number }[] = []
    for (let i = 1; i <= 3; i++) {
      const data = loadSaveData(i)
      if (data) {
        saves.push({
          slot: i,
          name: data.slotName,
          timestamp: data.timestamp,
          day: data.totalDays
        })
      }
    }
    return saves
  }

  return {
    // state
    phase, totalDays, currentNode, currentChapter,
    dialogueHistory, flags, log, date, player,
    farmLands, npcs, market, competitors,
    chamberVotes, priceWar, cargoEvents, hostileActions,
    activeSeasonalEvent, showSeasonalDialog, completedSeasonalEvents,
    miniGameSession,
    processingState,
    shopState,
    questJournal,
    dailyQuests,
    questNotifications,
    // 成就系统
    achievementState,
    totalHarvestCount,
    totalSoldValue,
    completedQuestCount,
    cropsPlanted,
    noToolHarvestCount,
    perfectHarvestCount,
    giftCount,
    nightActionCount,
    singleSellValue,
    priceWarCount,
    epicQuestCompleted,
    // computed
    currentStoryNode, seasonName, timeOfDayName, weatherName,
    npcsInVillage, plantedLands, activeChamberVote, activePriceWar,
    pendingCargoEvents,
    // 天气系统
    weatherEffect, weatherForecast, forageDone, forageOffer, gatherForage,
    // 家宅庭院
    homesteadOwned, homesteadLastCollectDay, homesteadLastReport,
    homesteadCanCollect, homesteadCharm,
    isHomesteadUnlocked, buildHomestead, collectHomestead,
    homesteadItems,
    // 育成系统
    expNeeded, effectiveMaxStamina, yieldBonusPercent, goldBonusPercent,
    fameBonusPercent, affectionBonusPercent, processingBoostPercent,
    getSkillLevel, getBonus, gainExp, upgradeAttribute, upgradeSkill, getSkillUpgradeBlock,
    // actions
    advanceTime, plantCrop, harvestCrop, expandLand, sellItem, buySeed,
    getSellUnitPrice,
    buyShopItem, useShopItem, getAvailableShopItems,
    talkToNPC, giveGift, goToNode, newGame, addLog, applyEffect,
    // 成就系统函数
    checkAchievements, unlockAchievement, equipTitle, unequipTitle,
    getCurrentTitleEffect, markNotificationRead, clearReadNotifications,
    // quests
    claimDailyQuest, advanceEpicQuest, clearQuestNotification,
    // save
    saveGame, loadGame, deleteSave, getAllSaves,
    // business
    initiateChamberVote, castVote, resolveChamberVote,
    startPriceWar, endPriceWar,
    triggerCargoIntercept, resolveCargoIntercept,
    advanceBusinessWar,
    // seasonal
    checkSeasonalEvent, completeSeasonalEvent, skipSeasonalEvent,
    // mini-game
    challengeNPC, selectMiniGame, endMiniGame,
    // processing
    startProcessing, claimProcessed, upgradeProcessingSlot, isRecipeUnlocked,
  }
})
