<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import { showToast } from '../composables/useSettings'
import { getCropName, getCropIcon } from '../composables/useGameHelpers'
import { processingRecipes } from '../data/processing'
import ConfirmDialog from './ConfirmDialog.vue'
import type { ShopItemCategory } from '../types'

const store = useGameStore()
const activeTab = ref<'shop' | 'market' | 'sell' | 'competitors' | 'chamber'>('shop')
const shopFilter = ref<ShopItemCategory | '全部'>('全部')
const buyQty = ref<Record<string, number>>({})

/** 行情列表名称/图标：作物走作物表，加工成品走配方表 */
function marketName(cropId: string): string {
  const recipe = processingRecipes.find(r => r.outputItemId === cropId)
  if (recipe) return recipe.outputName
  return getCropName(cropId)
}
function marketIcon(cropId: string): string {
  const recipe = processingRecipes.find(r => r.outputItemId === cropId)
  if (recipe) return recipe.outputIcon
  return getCropIcon(cropId)
}

// ---- 出售确认（防止误点"全卖"） ----
const pendingSell = ref<{ itemId: string; name: string; quantity: number } | null>(null)
const sellConsequences = ref<string[]>([])

/** 出售单价（含议价/称号加成与加工溢价，与 store.sellItem 保持一致） */
function sellPrice(itemId: string): number {
  return store.getSellUnitPrice(itemId)
}

function confirmSell(item: { itemId: string; name: string; quantity: number }) {
  pendingSell.value = { itemId: item.itemId, name: item.name, quantity: item.quantity }
  const unit = sellPrice(item.itemId)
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
  const unit = sellPrice(p.itemId)
  const ok = store.sellItem(p.itemId, p.quantity)
  if (ok) {
    showToast(`已出售【${p.name}】×${p.quantity}，得 ${unit * p.quantity} 文`, 'success')
  } else {
    showToast('出售失败，物品不足或不存在', 'warn')
  }
}

/** 购买商店物品并给出轻提示 */
function doBuy(item: { id: string; name: string; stock: number }) {
  const qty = getQty(item.id)
  const price = getItemPrice(item).current
  const ok = store.buyShopItem(item.id, qty)
  if (ok) {
    showToast(`已购买【${item.name}】×${qty}，花费 ${price * qty} 文`, 'success')
  } else {
    showToast(item.stock !== -1 && item.stock < qty ? '库存不足' : '铜钱不足，无法购买', 'warn')
  }
}

/** 刷新行情（推进一天，与休息逻辑一致：体力不足或深夜时先确认） */
const pendingRefresh = ref(false)
function refreshMarket() {
  const lateNight = store.date.timeOfDay === '深夜'
  if (store.player.stamina <= 20 || lateNight) {
    pendingRefresh.value = true
    return
  }
  store.advanceTime()
  showToast('行情已刷新，新的一天开始了', 'info')
}
function doRefresh() {
  pendingRefresh.value = false
  store.advanceTime()
  showToast('行情已刷新，新的一天开始了', 'info')
}

function getQty(itemId: string): number {
  return buyQty.value[itemId] || 1
}
function incQty(itemId: string) {
  buyQty.value[itemId] = Math.min(99, getQty(itemId) + 1)
}
function decQty(itemId: string) {
  buyQty.value[itemId] = Math.max(1, getQty(itemId) - 1)
}

const filteredShopItems = computed(() => {
  const items = store.getAvailableShopItems()
  if (shopFilter.value === '全部') return items
  return items.filter(i => i.category === shopFilter.value)
})

function getItemPrice(item: any): { original: number; current: number; discount: number } {
  const deal = store.shopState.dailyDeals.find((d: any) => d.itemId === item.id)
  const repDiscount = store.shopState.discountLevel * 3
  let price = item.basePrice
  let dealPct = 0
  if (deal) {
    dealPct = deal.discount
    price = Math.floor(price * (1 - dealPct / 100))
  }
  price = Math.floor(price * (1 - repDiscount / 100))
  return { original: item.basePrice, current: price, discount: dealPct || repDiscount }
}
</script>

<template>
  <div class="market-panel panel">
    <h3 class="panel-title"><Icon name="shop" /> 集市交易</h3>

    <!-- Tab 切换 -->
    <div class="tabs">
      <button class="tab-btn" :class="{ active: activeTab === 'shop' }" @click="activeTab = 'shop'">
        商店
        <span v-if="store.shopState.dailyDeals.length > 0" class="badge deal-badge">惠</span>
      </button>
      <button class="tab-btn" :class="{ active: activeTab === 'market' }" @click="activeTab = 'market'">行情</button>
      <button class="tab-btn" :class="{ active: activeTab === 'sell' }" @click="activeTab = 'sell'">出售</button>
      <button class="tab-btn" :class="{ active: activeTab === 'competitors' }" @click="activeTab = 'competitors'">商界</button>
      <button class="tab-btn" :class="{ active: activeTab === 'chamber' }" @click="activeTab = 'chamber'">
        商会
        <span v-if="store.activeChamberVote" class="badge">●</span>
      </button>
    </div>

    <!-- ==================== 商店 Tab ==================== -->
    <div v-if="activeTab === 'shop'" class="tab-content">
      <!-- 声望条 -->
      <div class="shop-rep-bar">
        <div class="rep-label">
          <span><Icon name="medal" /> 商店声望</span>
          <span class="rep-value">Lv.{{ store.shopState.discountLevel }} ({{ store.shopState.discountLevel * 3 }}%折扣)</span>
        </div>
        <div class="rep-progress">
          <div class="rep-fill" :style="{ width: (store.shopState.reputation % 20) / 20 * 100 + '%' }"></div>
        </div>
        <div class="rep-detail">累计消费 {{ store.shopState.totalSpent }} 文 · 声望 {{ store.shopState.reputation }}/100</div>
      </div>

      <!-- 每日特价 -->
      <div v-if="store.shopState.dailyDeals.length > 0" class="deals-section">
        <div class="deals-label"><Icon name="fire" /> 今日特价</div>
        <div class="deals-list">
          <div v-for="deal in store.shopState.dailyDeals" :key="deal.itemId" class="deal-tag">
            <span>{{ store.shopState.dailyDeals.find((d: any) => d.itemId === deal.itemId)?.discount || deal.discount }}%OFF · 剩{{ deal.remainingDays }}天</span>
          </div>
        </div>
      </div>

      <!-- 分类筛选 -->
      <div class="shop-categories">
        <button
          v-for="cat in (['全部', '种子', '肥料', '工具', '杂货'] as const)"
          :key="cat"
          class="cat-btn"
          :class="{ active: shopFilter === cat }"
          @click="shopFilter = cat"
        >{{ cat }}</button>
      </div>

      <!-- 商品列表 -->
      <div class="shop-grid" v-if="filteredShopItems.length > 0">
        <div v-for="item in filteredShopItems" :key="item.id" class="shop-card"
          :class="{ locked: !store.getAvailableShopItems().find((i: any) => i.id === item.id) }">
          <div class="shop-card-icon"><Icon :name="item.icon" /></div>
          <div class="shop-card-info">
            <div class="shop-card-name">{{ item.name }}</div>
            <div class="shop-card-desc">{{ item.description }}</div>
            <div class="shop-card-bottom">
              <div class="shop-card-price">
                <span v-if="getItemPrice(item).discount > 0" class="price-original">{{ item.basePrice }}文</span>
                <span class="price-current" :class="{ discounted: getItemPrice(item).discount > 0 }">
                  {{ getItemPrice(item).current }}文
                </span>
              </div>
              <div class="shop-card-stock" v-if="item.stock !== -1">
                库存 {{ item.stock }}
              </div>
              <div class="shop-card-stock unlimited" v-else>无限</div>
            </div>
            <!-- 购买区 -->
            <div class="shop-card-buy">
              <div class="qty-control">
                <button class="qty-btn" @click="decQty(item.id)">−</button>
                <span class="qty-num">{{ getQty(item.id) }}</span>
                <button class="qty-btn" @click="incQty(item.id)">+</button>
              </div>
              <button class="btn btn-small btn-gold buy-btn"
                :disabled="store.player.gold < getItemPrice(item).current * getQty(item.id) || (item.stock !== -1 && item.stock < getQty(item.id))"
                @click="doBuy(item)">
                购买 {{ getItemPrice(item).current * getQty(item.id) }}文
              </button>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="empty-state">该分类下暂无商品</div>

      <!-- 我的背包物品（可使用） -->
      <div class="my-tools-section" v-if="store.player.inventory.filter(i => i.type === 'tool').length > 0">
        <div class="section-label"><Icon name="bag" /> 我的工具物品</div>
        <div v-for="item in store.player.inventory.filter(i => i.type === 'tool')" :key="item.itemId" class="tool-item">
          <span class="tool-icon"><Icon :name="item.icon" /></span>
          <span class="tool-name">{{ item.name }} ×{{ item.quantity }}</span>
          <button class="btn btn-small btn-use"
            @click="store.useShopItem(item.itemId, undefined)">
            使用
          </button>
        </div>
        <div class="tool-hint"><Icon name="bulb" /> 选择特定田地请在「<Icon name="sprout" /> 田地」面板使用物品</div>
      </div>
    </div>

    <!-- 行情 Tab -->
    <div v-if="activeTab === 'market'" class="tab-content">
      <div class="market-list">
        <div v-for="item in store.market" :key="item.cropId" class="market-item">
          <span class="market-icon"><Icon :name="marketIcon(item.cropId)" /></span>
          <span class="market-name">{{ marketName(item.cropId) }}</span>
          <span class="market-price">{{ item.price }}文</span>
          <span class="market-trend" :class="item.trend">
            <Icon :name="item.trend === 'up' ? 'arrow-up' : item.trend === 'down' ? 'arrow-down' : 'arrow-right'" :size="14" />
          </span>
        </div>
      </div>

      <!-- 价格战警示 -->
      <div v-if="store.activePriceWar" class="price-war-alert">
        <div class="alert-icon"><Icon name="sword" /></div>
        <div class="alert-content">
          <div class="alert-title">价格战进行中！</div>
          <div class="alert-desc">
            {{ getCropName(store.activePriceWar.cropId) }}价格已跌至 {{ store.activePriceWar.currentPrice }}文
          </div>
          <div class="alert-progress">
            <div class="alert-bar" :style="{ width: (store.activePriceWar.currentDay - store.activePriceWar.startDay) / store.activePriceWar.maxDays * 100 + '%' }"></div>
          </div>
        </div>
      </div>

      <button class="btn btn-small" style="width:100%;margin-top:8px" @click="refreshMarket">
        刷新行情（过一天）
      </button>

      <ConfirmDialog
        :show="pendingRefresh"
        title="确认过夜"
        message="体力不足或已到深夜，过夜会消耗今日剩余体力并进入下一天。"
        :consequences="['推进到第二天，恢复 10 点体力', '作物继续生长，行情会重新波动']"
        confirm-text="过夜"
        @confirm="doRefresh"
        @cancel="pendingRefresh = false"
      />
    </div>

    <!-- 出售 Tab -->
    <div v-if="activeTab === 'sell'" class="tab-content">
      <div v-if="store.player.inventory.filter(i => i.type === 'crop' || i.type === 'processed').length === 0" class="empty-state">
        背包里还没有可出售的农产品或成品
      </div>
      <div v-else class="inventory-list">
        <div
          v-for="item in store.player.inventory.filter(i => i.type === 'crop' || i.type === 'processed')"
          :key="item.itemId"
          class="inv-item"
        >
          <span class="inv-icon"><Icon :name="item.icon" /></span>
          <div class="inv-info">
            <span class="inv-name">{{ item.name }} ×{{ item.quantity }} <em v-if="item.type === 'processed'" class="processed-tag">成品</em></span>
            <span class="inv-price">
              市价 {{ sellPrice(item.itemId) }} 文/斤 · 可得 {{ sellPrice(item.itemId) * item.quantity }} 文
            </span>
          </div>
          <button class="btn btn-small btn-gold" @click="confirmSell(item)">全卖</button>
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
    </div>

    <!-- 商界 Tab -->
    <div v-if="activeTab === 'competitors'" class="tab-content">
      <div class="comp-summary">
        <span>你的份额：{{ store.player.marketShare }}%</span>
        <span>商业信誉：{{ store.player.businessReputation }}</span>
      </div>
      <div v-for="comp in store.competitors" :key="comp.id" class="comp-item">
        <div class="comp-header">
          <span class="comp-name">{{ comp.name }}</span>
          <span class="comp-title-tag">{{ comp.title || '' }}</span>
          <span class="comp-relation" :class="{ friendly: comp.relationship > 20, hostile: comp.relationship < -20, allied: comp.allied }">
            {{ comp.allied ? '盟友' : comp.relationship > 20 ? '友好' : comp.relationship < -20 ? '敌对' : '中立' }}
          </span>
        </div>
        <div class="comp-stats">
          <span class="comp-wealth"><Icon name="coin" /> {{ comp.wealth }}贯</span>
          <span class="comp-share"><Icon name="chart" /> 份额{{ comp.marketShare }}%</span>
          <span class="comp-votes"><Icon name="ballot" /> {{ comp.voteWeight }}票</span>
        </div>
        <div class="comp-desc">{{ comp.description }}</div>
        <div class="comp-action" v-if="comp.lastAction"><Icon name="pin" /> {{ comp.lastAction }}</div>
      </div>
    </div>

    <!-- 商会 Tab -->
    <div v-if="activeTab === 'chamber'" class="tab-content">
      <!-- 活跃投票 -->
      <div v-if="store.activeChamberVote" class="chamber-vote-card">
        <div class="vote-header">
          <span class="vote-badge">投票中</span>
          <span class="vote-type">{{ store.activeChamberVote.type === 'monopoly_break' ? '打破垄断' : store.activeChamberVote.type === 'price_control' ? '价格管控' : store.activeChamberVote.type === 'trade_route' ? '商路开放' : '一般提案' }}</span>
        </div>
        <div class="vote-title">{{ store.activeChamberVote.title }}</div>
        <div class="vote-desc">{{ store.activeChamberVote.description }}</div>
        <div class="vote-progress">
          <div class="vote-bar-container">
            <div class="vote-bar yes" :style="{ width: (store.activeChamberVote.yesVotes / store.activeChamberVote.totalVotes * 100) + '%' }"></div>
          </div>
          <div class="vote-counts">
            <span class="vote-yes">赞成 {{ store.activeChamberVote.yesVotes }}</span>
            <span class="vote-no">反对 {{ store.activeChamberVote.noVotes }}</span>
            <span class="vote-total">共 {{ store.activeChamberVote.totalVotes }} 票</span>
          </div>
        </div>
        <div class="vote-voters">
          <div v-for="voter in store.activeChamberVote.votes" :key="voter.competitorId" class="voter-row">
            <span class="voter-name">{{ store.competitors.find(c => c.id === voter.competitorId)?.name || voter.competitorId }}</span>
            <span class="voter-status" :class="{ yes: voter.vote === 'yes', no: voter.vote === 'no', pending: !voter.voted }">
              <Icon v-if="voter.vote === 'yes'" name="check" :size="13" />
              <Icon v-else-if="voter.vote === 'no'" name="close" :size="13" />
              <template v-else>⋯</template>
            </span>
          </div>
        </div>
      </div>

      <!-- 过往投票 -->
      <div v-if="store.chamberVotes.filter(v => v.status !== 'voting').length > 0" class="past-votes">
        <div class="section-label">过往决议</div>
        <div v-for="vote in store.chamberVotes.filter(v => v.status !== 'voting')" :key="vote.id" class="past-vote-item">
          <span class="past-icon"><Icon :name="vote.status === 'passed' ? 'check-circle' : 'close'" :size="14" /></span>
          <span class="past-title">{{ vote.title }}</span>
          <span class="past-result">{{ vote.status === 'passed' ? '通过' : '否决' }}</span>
        </div>
      </div>

      <div v-if="!store.activeChamberVote && store.chamberVotes.filter(v => v.status !== 'voting').length === 0" class="empty-state">
        暂无商会活动。推进主线剧情以开启商会系统。
      </div>
    </div>
  </div>
</template>

<style scoped>
.market-panel { display: flex; flex-direction: column; }

.panel-title {
  font-family: var(--font-game); font-size: 12px; font-weight: 600; color: var(--gold);
  margin-bottom: 8px; display: flex; align-items: center; gap: 6px;
}

.tabs {
  display: flex; gap: 4px; margin-bottom: 10px;
  border-bottom: 1px solid var(--border-light); padding-bottom: 8px;
}

.tab-btn {
  font-family: var(--font-game); font-size: 12px; padding: 5px 12px;
  border: 1px solid transparent; background: transparent; color: var(--text-muted);
  cursor: pointer; border-radius: 2px; transition: none; position: relative;
}
.tab-btn:hover { color: var(--gold); }
.tab-btn.active { background: var(--gold); color: #1a1917; border-color: var(--gold); }

.badge {
  color: var(--red); font-size: 8px; position: absolute; top: -2px; right: 4px;
}

.tab-content { max-height: 260px; overflow-y: auto; }

.market-list { display: flex; flex-direction: column; gap: 4px; }
.market-item {
  display: flex; align-items: center; gap: 8px;
  padding: 6px 8px; border-radius: 2px; font-size: 12px;
  border: 1px solid transparent;
}
.market-item:hover { border-color: color-mix(in srgb, var(--gold) 30%, transparent); }
.market-icon { font-size: 16px; }
.market-name { flex: 1; color: var(--text-primary); font-family: var(--font-game); }
.market-price { font-weight: 600; color: var(--gold); min-width: 48px; text-align: right; font-family: var(--font-game); }
.market-trend { font-size: 14px; }
.market-trend.up { color: var(--red); }
.market-trend.down { color: var(--green); }
.market-trend.stable { color: var(--text-muted); }

.price-war-alert {
  margin-top: 8px; padding: 10px; background: var(--bg-paper);
  border: 1px solid var(--red-light); border-radius: 2px; display: flex; gap: 8px;
}
.alert-icon { font-size: 20px; }
.alert-content { flex: 1; }
.alert-title { font-size: 12px; font-weight: 700; color: var(--red); font-family: var(--font-game); }
.alert-desc { font-size: 11px; color: var(--text-secondary); margin: 2px 0; }
.alert-progress { height: 4px; background: var(--border-light); border-radius: 2px; margin-top: 4px; }
.alert-bar { height: 100%; background: var(--red); border-radius: 2px; transition: none; }

.empty-state { padding: 20px; text-align: center; color: var(--text-muted); font-size: 12px; }

.inventory-list { display: flex; flex-direction: column; gap: 6px; }
.processed-tag {
  display: inline-block;
  font-style: normal;
  font-size: 10px;
  padding: 0 4px;
  margin-left: 4px;
  color: var(--gold-dark);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
  vertical-align: 1px;
}

.inv-item {
  display: flex; align-items: center; gap: 8px; padding: 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent); border-radius: 2px;
  background: var(--bg-paper);
}
.inv-item:hover { border-color: color-mix(in srgb, var(--gold) 60%, transparent); background: var(--bg-elevated); }
.inv-icon { font-size: 20px; }
.inv-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.inv-name { font-size: 12px; font-weight: 600; font-family: var(--font-game); }
.inv-price { font-size: 11px; color: var(--text-muted); font-family: var(--font-game); }

.comp-summary {
  display: flex; justify-content: space-between; padding: 8px;
  background: var(--bg-primary); border-radius: 2px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  font-size: 11px; color: var(--text-secondary); margin-bottom: 8px;
  font-family: var(--font-game);
}

.comp-item { padding: 8px 0; border-bottom: 1px solid var(--border-light); }
.comp-item:last-child { border-bottom: none; }
.comp-header { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
.comp-name { font-weight: 600; font-size: 12px; font-family: var(--font-game); }
.comp-title-tag { font-size: 10px; color: var(--text-muted); background: var(--border-light); padding: 1px 6px; border-radius: 2px; }
.comp-relation { font-size: 10px; padding: 1px 8px; border-radius: 2px; background: var(--border-light); }
.comp-relation.friendly { background: var(--green-light); color: var(--green); }
.comp-relation.hostile { background: var(--red-light); color: var(--red); }
.comp-relation.allied { background: var(--blue-light, #e0f2fe); color: var(--blue); }
.comp-stats { display: flex; gap: 12px; font-size: 11px; color: var(--text-muted); margin-bottom: 2px; }
.comp-desc { font-size: 12px; color: var(--text-muted); margin-bottom: 4px; }
.comp-action { font-size: 11px; color: var(--text-secondary); }

/* 商会投票卡片 */
.chamber-vote-card {
  padding: 12px; background: var(--bg-paper);
  border: 1px solid var(--blue-light, #bae6fd); border-radius: 2px;
}
.vote-header { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
.vote-badge {
  font-size: 10px; padding: 2px 8px; border-radius: 2px;
  background: var(--blue-light, #dbeafe); color: var(--blue); font-weight: 600;
  font-family: var(--font-game);
}
.vote-type { font-size: 12px; color: var(--text-muted); }
.vote-title { font-size: 12px; font-weight: 700; color: var(--ink); margin-bottom: 4px; font-family: var(--font-game); }
.vote-desc { font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; }

.vote-progress { margin-bottom: 10px; }
.vote-bar-container { height: 6px; background: var(--border-light); border-radius: 2px; overflow: hidden; }
.vote-bar.yes { height: 100%; background: var(--green); border-radius: 2px; transition: none; }
.vote-counts { display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; }
.vote-yes { color: var(--green); }
.vote-no { color: var(--red); }
.vote-total { color: var(--text-muted); }

.vote-voters { display: flex; flex-direction: column; gap: 4px; }
.voter-row { display: flex; justify-content: space-between; font-size: 12px; }
.voter-name { color: var(--text-primary); font-family: var(--font-game); }
.voter-status { font-weight: 600; }
.voter-status.yes { color: var(--green); }
.voter-status.no { color: var(--red); }
.voter-status.pending { color: var(--text-muted); animation: pulse 1.5s infinite; }

.past-votes { margin-top: 10px; }
.section-label {
  font-size: 12px; font-weight: 600; color: var(--text-muted);
  text-transform: uppercase; margin-bottom: 6px;
}
.past-vote-item {
  display: flex; align-items: center; gap: 8px; padding: 6px 0;
  border-bottom: 1px solid var(--border-light); font-size: 12px;
}
.past-icon { font-size: 14px; }
.past-title { flex: 1; color: var(--text-primary); }
.past-result { font-size: 11px; color: var(--text-muted); }

/* ===== 商店 Tab 样式 ===== */
.shop-rep-bar {
  padding: 8px 10px; background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); border-radius: 2px; margin-bottom: 10px;
}
.rep-label { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 4px; font-family: var(--font-game); }
.rep-label span:first-child { font-weight: 600; color: var(--ink); }
.rep-value { color: var(--gold-dark); font-weight: 600; }
.rep-progress { height: 6px; background: var(--border-light); border-radius: 2px; overflow: hidden; margin-bottom: 2px; }
.rep-fill { height: 100%; background: var(--gold); border-radius: 2px; transition: none; }
.rep-detail { font-size: 10px; color: var(--text-muted); }

.deals-section { margin-bottom: 8px; }
.deals-label { font-size: 12px; font-weight: 700; color: var(--red); margin-bottom: 4px; font-family: var(--font-game); }
.deals-list { display: flex; gap: 6px; flex-wrap: wrap; }
.deal-tag {
  font-size: 10px; padding: 2px 8px; background: var(--bg-paper); color: var(--red);
  border: 1px solid var(--red-light); border-radius: 2px; font-weight: 600;
}

.shop-categories { display: flex; gap: 4px; margin-bottom: 10px; }
.cat-btn {
  font-family: var(--font-game); font-size: 12px; padding: 4px 10px;
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); background: transparent;
  color: var(--text-muted); cursor: pointer; border-radius: 2px; transition: none;
}
.cat-btn:hover { color: var(--gold); border-color: var(--gold); }
.cat-btn.active { background: var(--gold); color: #1a1917; border-color: var(--gold); }

.deal-badge {
  position: absolute; top: -2px; right: 4px;
  font-size: 9px; color: var(--red); font-weight: 700;
}

.shop-grid { display: flex; flex-direction: column; gap: 8px; max-height: 320px; overflow-y: auto; }
.shop-card {
  display: flex; gap: 10px; padding: 10px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent); border-radius: 2px;
  background: var(--bg-paper); transition: none;
}
.shop-card:hover { border-color: color-mix(in srgb, var(--gold) 60%, transparent); background: var(--bg-elevated); }
.shop-card.locked { opacity: 0.4; pointer-events: none; }
.shop-card-icon { font-size: 28px; min-width: 36px; display: flex; align-items: flex-start; justify-content: center; padding-top: 2px; }
.shop-card-info { flex: 1; min-width: 0; }
.shop-card-name { font-size: 12px; font-weight: 700; color: var(--ink); margin-bottom: 2px; font-family: var(--font-game); }
.shop-card-desc { font-size: 11px; color: var(--text-muted); line-height: 1.4; margin-bottom: 6px; }
.shop-card-bottom { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.shop-card-price { display: flex; align-items: baseline; gap: 4px; }
.price-original { font-size: 11px; color: var(--text-muted); text-decoration: line-through; }
.price-current { font-size: 13px; font-weight: 700; color: var(--gold); font-family: var(--font-game); }
.price-current.discounted { color: var(--red); }
.shop-card-stock { font-size: 11px; color: var(--text-muted); }
.shop-card-stock.unlimited { color: var(--green); }
.shop-card-buy { display: flex; align-items: center; gap: 8px; }
.qty-control { display: flex; align-items: center; gap: 0; border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); border-radius: 2px; overflow: hidden; }
.qty-btn {
  width: 24px; height: 24px; border: none; background: var(--bg-primary);
  color: var(--text-primary); font-size: 14px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-game);
}
.qty-btn:hover { background: var(--gold); color: #1a1917; }
.qty-num {
  width: 28px; text-align: center; font-size: 12px; font-weight: 600;
  color: var(--ink); border-left: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-right: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  font-family: var(--font-game);
}
.buy-btn { flex: 1; font-size: 12px !important; white-space: nowrap; }

.my-tools-section { margin-top: 12px; border-top: 1px solid var(--border-light); padding-top: 10px; }
.tool-item {
  display: flex; align-items: center; gap: 8px; padding: 6px 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent); border-radius: 2px;
  margin-bottom: 4px; background: var(--bg-primary);
}
.tool-icon { font-size: 18px; }
.tool-name { flex: 1; font-size: 12px; color: var(--text-primary); font-family: var(--font-game); }
.btn-use {
  background: var(--bg-paper); color: var(--blue); border: 1px solid var(--blue-light);
  padding: 3px 12px !important;
}
.btn-use:hover { background: var(--blue-light); }
.tool-hint { font-size: 10px; color: var(--text-muted); margin-top: 4px; text-align: center; }
</style>
