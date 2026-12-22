// ============================================
// 归园田居 - 核心类型定义
// ============================================

// ---- 时间系统 ----
export type Season = '春' | '夏' | '秋' | '冬'
export type TimeOfDay = '清晨' | '上午' | '午后' | '傍晚' | '深夜'
export type Weather = '晴' | '阴' | '小雨' | '大雨' | '雪'

export interface GameDate {
  year: number
  month: number
  day: number
  season: Season
  timeOfDay: TimeOfDay
  weather: Weather
}

// ---- 玩家 ----
export interface PlayerAttributes {
  physique: number      // 体魄：影响体力上限与农活消耗
  intellect: number     // 智谋：影响商战与技能经验
  charm: number         // 人脉：影响好感获取
  craft: number         // 手艺：影响加工与产量
}

export interface Player {
  name: string
  gold: number          // 铜钱
  stamina: number       // 体力 0-100
  maxStamina: number
  fame: number          // 声望
  farmLevel: number     // 田地等级
  skills: Skill[]
  inventory: InventoryItem[]
  // 育成系统
  level: number         // 玩家等级
  exp: number           // 当前等级经验
  skillPoints: number   // 可用技能点
  attributePoints: number // 可用属性点
  attributes: PlayerAttributes
  // 商战相关
  chamberRole: 'none' | 'member' | 'elder' | 'chairman'
  businessReputation: number  // 商业信誉 0-100
  marketShare: number         // 市场份额百分比
  allianceIds: string[]       // 盟友ID列表
}

export interface Skill {
  id: string
  name: string
  level: number
  exp: number
}

export type SkillCategory = '农耕' | '商道' | '手艺'

export interface SkillNode {
  id: string
  name: string
  category: SkillCategory
  description: string
  icon: string
  maxLevel: number
  costPerLevel: number      // 每级消耗技能点
  requireSkillId?: string   // 前置技能
  requireSkillLevel?: number
  minPlayerLevel: number
  effectType: 'yield_boost' | 'gold_boost' | 'stamina_boost' | 'fame_boost' | 'affection_boost' | 'processing_boost'
  effectPerLevel: number    // 每级效果数值（百分比或固定值）
  effectLabel: string
}

// ---- 作物与经营 ----
export type CropSeason = Season | '全季'

export interface Crop {
  id: string
  name: string
  description: string
  season: CropSeason[]
  growthDays: number
  buySeedPrice: number
  baseSellPrice: number
  yield: number         // 单块田产量
  icon: string          // emoji
}

export interface FarmLand {
  id: number
  crop: string | null   // crop id
  plantedDay: number    // 种植日（从第1天起算）
  watered: boolean
  fertilized: boolean
  quality: number       // 0-100，影响产量
  ready: boolean        // 是否可收获
  autoWaterDays: number // 自动浇水剩余天数
  yieldBoost: number    // 产量加成百分比（如50表示+50%）
}

// ---- 家宅庭院 ----
export interface HomesteadEffect {
  /** charm: 纯观赏（累计值）；produce: 每日产出物品；gold/fame: 每日收益；auto_water: 每日自动浇水田块数 */
  type: 'charm' | 'produce' | 'gold' | 'fame' | 'auto_water'
  value?: number
  itemId?: string
  itemName?: string
  itemIcon?: string
  quantity?: number
  label: string
}

export interface HomesteadItem {
  id: string
  name: string
  description: string
  category: '观赏' | '产出' | '实用'
  cost: number
  icon: string
  unlockCondition?: string
  effect: HomesteadEffect
}

export interface HomesteadDailyReport {
  day: number
  gold: number
  fame: number
  items: { itemId: string; name: string; quantity: number }[]
  note?: string
}

// ---- 杂项 ----
/** 游戏标记：键为字符串，值为布尔或数字（如 forage_day 记录采集日） */
export type GameFlagValue = boolean | number

export interface InventoryItem {
  itemId: string
  name: string
  type: 'seed' | 'crop' | 'tool' | 'gift' | 'special' | 'processed'
  quantity: number
  description: string
  icon: string
}

// ---- 市场与商战 ----
export interface MarketPrice {
  cropId: string
  price: number
  trend: 'up' | 'down' | 'stable'
  demand: 'low' | 'normal' | 'high'
}

export interface Competitor {
  id: string
  name: string
  title?: string
  description: string
  wealth: number
  relationship: number   // -100~100 关系
  style: 'cooperative' | 'aggressive' | 'neutral'
  active: boolean
  lastAction: string
  // 商战属性
  marketShare: number
  allied: boolean
  voteWeight: number     // 商会投票权重
}

// ---- 商会系统 ----
export type VoteStatus = 'proposed' | 'voting' | 'passed' | 'rejected'
export type VoteType = 'price_control' | 'trade_route' | 'member_expel' | 'tax_policy' | 'monopoly_break'

export interface ChamberVote {
  id: string
  title: string
  description: string
  type: VoteType
  status: VoteStatus
  proposerId: string
  yesVotes: number
  noVotes: number
  totalVotes: number
  votes: ChamberVoter[]
  triggerDay: number
  resolveDay: number
  resultDescription: {
    passed: string
    rejected: string
  }
}

export interface ChamberVoter {
  competitorId: string
  voted: boolean
  vote: 'yes' | 'no' | null
}

// ---- 价格战系统 ----
export interface PriceWar {
  id: string
  active: boolean
  cropId: string
  initiatorId: string
  startDay: number
  currentDay: number
  maxDays: number
  basePrice: number
  currentPrice: number
  minPrice: number
  dailyDrop: number
  participants: PriceWarParticipant[]
  winner: string | null
}

export interface PriceWarParticipant {
  competitorId: string
  stamina: number       // 资金耐力 0-100
  goldSpent: number
  surrendered: boolean
}

// ---- 截货事件 ----
export type CargoStatus = 'preparing' | 'in_transit' | 'intercepted' | 'delivered' | 'failed'

export interface CargoEvent {
  id: string
  title: string
  description: string
  route: string
  cargoType: string
  value: number
  status: CargoStatus
  departureDay: number
  arrivalDay: number
  escortStrength: number    // 护送力量
  threatLevel: number       // 威胁等级
  saboteurId: string | null // 截货者
  outcome: string
}

// ---- 季节事件 ----
export interface SeasonalEvent {
  id: string
  title: string
  season: Season
  month: number           // 触发月份
  dayRange: [number, number]  // 触发日期范围
  description: string
  greeting: string
  type: 'festival' | 'competition' | 'assembly' | 'disaster' | 'special'
  nodes: StoryNode[]
  startNode: string
  rewards: Effect[]
  repeatable: boolean
  completed: boolean
}

// ---- 敌对行动 ----
export interface HostileAction {
  id: string
  type: 'price_cut' | 'cargo_intercept' | 'rumor' | 'buyout' | 'bribe'
  title: string
  description: string
  initiatorId: string
  triggerDay: number
  choices: Choice[]
}

export interface BusinessEvent {
  id: string
  title: string
  description: string
  choices: Choice[]
  condition?: (state: any) => boolean
  triggerDay?: number
}

// ---- NPC 系统 ----
export type NPCRole = '村民' | '商人' | '官员' | '旅人' | '家人'

export interface NPC {
  id: string
  name: string
  title: string
  role: NPCRole
  description: string
  affection: number       // 好感度 0-100
  met: boolean
  questCompleted: string[]
  dailyDialogues: string[]
  specialEvents: NPCEvent[]
  giftPreferences: string[]  // 喜欢的礼物 itemId
  icon: string
  // 支线
  sideQuests: NPCSideQuest[]
}

export interface NPCSideQuest {
  id: string
  title: string
  description: string
  stage: number           // 当前阶段 0=未开始
  maxStage: number
  affectionThreshold: number[]  // 每阶段好感门槛
  stages: NPCSideQuestStage[]
  completed: boolean
  reward: string
  // 扩展条件
  requireItem?: string     // 需要背包中的物品 ID
  requireGold?: number     // 需要的铜钱数
  requireFame?: number     // 需要的声望值
  requireDay?: number      // 需要在第 N 天后触发
}

export interface NPCSideQuestStage {
  stage: number
  title: string
  description: string
  dialogueLines: DialogueLine[]
  choices?: Choice[]
  effects: Effect[]
}

export interface NPCEvent {
  id: string
  title: string
  condition: (state: any) => boolean
  dialogue: DialogueLine[]
  choices: Choice[]
}

// ---- 任务日志系统 ----
export type QuestCategory = 'main' | 'side' | 'daily' | 'epic'

export interface QuestJournalEntry {
  questId: string
  title: string
  description: string
  category: QuestCategory
  npcId?: string           // 相关 NPC（支线）
  stage: number            // 当前阶段
  maxStage: number
  progress: string         // 人类可读进度描述，如 "好感度 35/50"
  progressPercent: number  // 0-100
  completed: boolean
  reward: string
  stages: { stage: number; title: string; done: boolean }[]
  acceptedDay: number
}

export interface DailyQuest {
  id: string
  title: string
  description: string
  flavorText: string       // 风味文字
  type: 'harvest' | 'deliver' | 'talk' | 'spend' | 'craft'
  targetId: string         // 目标（作物 ID / NPC ID / 物品 ID）
  targetQuantity: number
  currentProgress: number
  completed: boolean
  claimed: boolean
  reward: { type: string; value: number }
  rewardGold: number
  season?: Season          // 限定季节
}

export interface QuestNotification {
  type: 'quest_started' | 'quest_progress' | 'quest_completed' | 'quest_available'
  questTitle: string
  npcName?: string
  message: string
  day: number
}

// ---- 故事引擎 ----
export interface DialogueLine {
  speaker: string        // NPC name 或 '旁白' 或 '' (玩家)
  content: string
  emotion?: string       // 表情: 'happy' 'sad' 'angry' 'surprised' 'neutral'
}

export interface Choice {
  text: string
  next: string           // 下一节点 ID
  condition?: (state: any) => boolean
  effects?: Effect[]
  visible?: boolean
}

export interface Effect {
  type: 'gold' | 'stamina' | 'affection' | 'fame' | 'item' | 'skill' | 'unlock' | 'business_rep' | 'market_share' | 'alliance'
  target?: string        // NPC id 或 item id
  value: number
}

export interface StoryNode {
  id: string
  type: 'dialogue' | 'narration' | 'choice' | 'event' | 'system'
  dialogue?: DialogueLine[]
  choices?: Choice[]
  background?: string    // 场景描述
  onEnter?: Effect[]
  next?: string          // 默认下一节点
  condition?: (state: any) => boolean  // 显示条件
}

export interface Chapter {
  id: string
  title: string
  subtitle: string
  startNode: string
  description: string
  unlockCondition?: (state: any) => boolean
}

// ---- 全局游戏状态 ----
export interface GameState {
  phase: 'title' | 'playing' | 'paused'
  date: GameDate
  totalDays: number
  player: Player
  farmLands: FarmLand[]
  npcs: NPC[]
  market: MarketPrice[]
  competitors: Competitor[]
  currentChapter: string
  currentNode: string
  dialogueHistory: { speaker: string; content: string }[]
  flags: Record<string, boolean>
  log: GameLogEntry[]
  // 商战
  chamberVotes: ChamberVote[]
  priceWar: PriceWar | null
  cargoEvents: CargoEvent[]
  hostileActions: HostileAction[]
  // 季节事件
  seasonalEvents: SeasonalEvent[]
  // 商店
  shopState: ShopState
  // 任务日志
  questJournal: QuestJournalEntry[]
  dailyQuests: DailyQuest[]
  questNotifications: QuestNotification[]
  // 成就/称号
  achievementState: AchievementState
}

export interface GameLogEntry {
  day: number
  timeOfDay: TimeOfDay
  type: 'action' | 'story' | 'system' | 'market' | 'business' | 'festival'
  message: string
}

// ---- 小游戏系统 ----
export type MiniGameType = 'gomoku' | 'go' | 'rps' | 'archery' | null
export type GomokuStone = 0 | 1 | 2  // 0=空, 1=黑(玩家), 2=白(AI)
export type GomokuStatus = 'playing' | 'player_win' | 'ai_win' | 'draw'

export interface GomokuMove {
  row: number
  col: number
  stone: GomokuStone
}

export interface GomokuState {
  board: GomokuStone[][]     // 15×15
  currentPlayer: 1 | 2       // 1=玩家(先手), 2=AI(后手)
  status: GomokuStatus
  moveHistory: GomokuMove[]
  playerScore: number
  aiScore: number
  lastMove: { row: number; col: number } | null
}

// 围棋（9路吃子简化版）
export interface GoState {
  board: GomokuStone[][]     // 9×9，1=黑(玩家), 2=白(AI)
  currentPlayer: 1 | 2
  status: GomokuStatus
  moveHistory: GomokuMove[]
  captures: { player: number; ai: number }
  playerScore: number
  aiScore: number
  lastMove: { row: number; col: number } | null
  koniCount: number          // 连续虚手次数
}

// 猜拳
export type RpsHand = 'rock' | 'scissors' | 'paper'
export interface RpsState {
  round: number              // 当前回合 1-5
  maxRounds: number
  playerWins: number
  aiWins: number
  draws: number
  playerHand: RpsHand | null
  aiHand: RpsHand | null
  lastResult: 'win' | 'lose' | 'draw' | null
  status: GomokuStatus
}

// 射箭
export interface ArcheryState {
  round: number              // 当前箭数 1-5
  maxRounds: number
  scores: number[]           // 每箭环数 1-10
  totalScore: number
  aimOffset: number          // 准星偏移 -50~50
  status: GomokuStatus
  lastHit: number | null
}

export interface MiniGameSession {
  active: boolean
  gameType: MiniGameType
  opponentNpcId: string | null
  gomoku: GomokuState | null
  go: GoState | null
  rps: RpsState | null
  archery: ArcheryState | null
}

// ---- 加工坊系统 ----
export type ProcessingStatus = 'idle' | 'processing' | 'done'

export interface ProcessingRecipe {
  id: string
  name: string
  description: string
  inputItemId: string        // 原料 itemId (crop id)
  inputQuantity: number       // 每次消耗原料数
  outputItemId: string        // 成品 itemId
  outputName: string
  outputQuantity: number
  outputIcon: string
  processDays: number         // 加工耗时（游戏天数）
  staminaCost: number         // 启动消耗体力
  valueMultiplier: number     // 价值倍率（基于原料 baseSellPrice）
  unlockCondition?: string    // 解锁条件描述
  minFarmLevel: number        // 最低田地等级
}

export interface ProcessingSlot {
  id: number
  status: ProcessingStatus
  recipeId: string | null     // 当前加工的配方
  startDay: number            // 开始加工的天数
  progress: number            // 0-100 进度百分比
}

export interface ProcessingState {
  slots: ProcessingSlot[]
  maxSlots: number
  unlockedRecipes: string[]   // 已解锁配方 id 列表
}

// ---- 商店系统 ----
export type ShopItemCategory = '种子' | '肥料' | '工具' | '杂货'

export interface ShopItem {
  id: string
  name: string
  description: string
  category: ShopItemCategory
  basePrice: number           // 基础价格
  icon: string
  stock: number               // 当前库存（-1 = 无限）
  maxStock: number            // 最大库存
  unlockCondition?: string    // 解锁条件描述
  effect?: ShopItemEffect     // 使用效果
  seasonal?: Season           // 仅在某季节出现
  isLimited?: boolean         // 是否为限时商品
}

export interface ShopItemEffect {
  type: 'fertilize' | 'auto_water' | 'yield_boost' | 'stamina_restore' | 'instant_grow'
  value: number
  duration?: number           // 持续天数（用于自动浇水等）
}

export interface ShopDeal {
  itemId: string
  discount: number            // 折扣百分比 0-100
  remainingDays: number       // 剩余天数
}

export interface ShopState {
  reputation: number          // 商店声望 0-100
  totalSpent: number          // 累计消费总额
  discountLevel: number       // 折扣等级 0-5（每20声望一级，每级3%折扣）
  dailyDeals: ShopDeal[]      // 每日特价
  lastRefreshDay: number      // 上次刷新天数
}

// ---- 成就/称号系统 ----
export type AchievementCategory = '经营' | '社交' | '探索' | '挑战' | '隐藏'
export type AchievementRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

export interface Achievement {
  id: string
  title: string               // 成就标题
  description: string         // 成就描述
  flavorText: string          // 风味文字
  category: AchievementCategory
  rarity: AchievementRarity
  icon: string                // emoji图标
  condition: string           // 达成条件描述
  checkFn: (state: any) => boolean  // 检查是否达成
  reward: AchievementReward   // 奖励
  titleId: string              // 对应称号ID
  hidden: boolean              // 是否隐藏（未达成时不显示）
  sortOrder: number           // 排序权重
}

export interface AchievementReward {
  gold?: number               // 铜钱奖励
  fame?: number                // 声望奖励
  stamina?: number             // 体力奖励
  itemId?: string              // 物品奖励
  itemQuantity?: number
  titleId?: string             // 解锁称号
}

export interface Title {
  id: string
  name: string                 // 称号名称
  description: string           // 称号描述
  icon: string                 // emoji图标
  rarity: AchievementRarity
  effect?: TitleEffect          // 装备后的特效
  unlocked: boolean            // 是否已解锁
  achievementId: string        // 对应的成就ID
}

export interface TitleEffect {
  type: 'yield_boost' | 'stamina_boost' | 'fame_boost' | 'gold_boost' | 'affection_boost' | 'none'
  value: number                // 效果值（百分比或固定值）
  description: string          // 效果描述
}

export interface AchievementState {
  unlockedAchievements: string[]  // 已解锁成就ID列表
  achievementProgress: Record<string, number>  // 成就进度（部分达成型）
  currentTitleId: string | null  // 当前装备的称号ID
  newlyUnlocked: string[]        // 新解锁的成就（用于通知）
  showNotification: boolean      // 是否显示成就通知
  notificationQueue: AchievementNotification[]  // 通知队列
}

export interface AchievementNotification {
  achievementId: string
  title: string
  rarity: AchievementRarity
  day: number
  read: boolean
}
