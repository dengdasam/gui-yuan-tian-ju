// ============================================
// 归园田居 - 家宅庭院
// 院落装饰：一部分是纯观赏，一部分会带来产出（鸡舍收蛋、药架熬汤等）
// ============================================
import type { HomesteadItem } from '../types'

export const homesteadItems: HomesteadItem[] = [
  {
    id: 'hs_bamboo_fence',
    name: '竹篱笆',
    description: '一圈竹篱笆围出小院的模样，看着就让人心里踏实。',
    category: '观赏',
    cost: 120,
    icon: 'bamboo',
    unlockCondition: '田地等级 ≥ 2',
    effect: { type: 'charm', value: 4, label: '院景雅致，声望 +4' }
  },
  {
    id: 'hs_granary',
    name: '小粮仓',
    description: '储藏粮食的土仓，仓廪实而知礼节。每日多得一份口粮。',
    category: '观赏',
    cost: 260,
    icon: 'box',
    unlockCondition: '田地等级 ≥ 2',
    effect: { type: 'produce', itemId: 'wheat', itemName: '小麦', itemIcon: 'grain', quantity: 2, label: '每日收 2 小麦' }
  },
  {
    id: 'hs_well',
    name: '石砌水井',
    description: '打一口井，浇地不再费脚力。每日自动为一块田浇水。',
    category: '实用',
    cost: 380,
    icon: 'water-drop',
    effect: { type: 'auto_water', value: 1, label: '每日自动浇 1 块田' }
  },
  {
    id: 'hs_chicken_coop',
    name: '鸡舍',
    description: '养几只芦花鸡，每日清晨捡几枚新鲜鸡蛋。',
    category: '产出',
    cost: 450,
    icon: 'bird',
    unlockCondition: '与云娘好感 ≥ 20',
    effect: { type: 'produce', itemId: 'egg', itemName: '鸡蛋', itemIcon: 'egg', quantity: 2, label: '每日收 2 鸡蛋' }
  },
  {
    id: 'hs_tea_shed',
    name: '茶棚',
    description: '支一张竹棚、摆几张条凳，过路客商歇脚品茶，顺带留下些茶钱。',
    category: '产出',
    cost: 600,
    icon: 'tea',
    unlockCondition: '与李明好感 ≥ 20',
    effect: { type: 'gold', value: 18, label: '每日得 18 文茶钱' }
  },
  {
    id: 'hs_pond',
    name: '荷花池',
    description: '挖一方小池，种几株莲，夏夜荷香满院，清晨还能捞些莲子。',
    category: '产出',
    cost: 720,
    icon: 'water-drop',
    unlockCondition: '与老陈好感 ≥ 30',
    effect: { type: 'produce', itemId: 'lotus', itemName: '莲子', itemIcon: 'blossom', quantity: 1, label: '每日收 1 莲子' }
  },
  {
    id: 'hs_wine_rack',
    name: '酒架',
    description: '木架上码着一排陶坛，自家酿的酒陈上一夜，早上开一小坛换些铜钱。',
    category: '产出',
    cost: 900,
    icon: 'wine',
    unlockCondition: '田地等级 ≥ 3',
    effect: { type: 'gold', value: 32, label: '每日得 32 文酒钱' }
  },
  {
    id: 'hs_pavilion',
    name: '观山亭',
    description: '院角起一座小亭，终南山尽收眼底。文人雅士慕名而来，留下笔墨润笔。',
    category: '观赏',
    cost: 1200,
    icon: 'mountain',
    unlockCondition: '声望 ≥ 30',
    effect: { type: 'fame', value: 2, label: '每日声望 +2' }
  }
]

export function getHomesteadItem(id: string): HomesteadItem | undefined {
  return homesteadItems.find(h => h.id === id)
}
