import type { Crop } from '../types'

export const crops: Crop[] = [
  {
    id: 'wheat',
    name: '小麦',
    description: '最基础的粮食作物，耐寒耐旱，春秋两季可种，冬麦也能扛过霜雪。',
    season: ['春', '秋', '冬'],
    growthDays: 5,
    buySeedPrice: 10,
    baseSellPrice: 25,
    yield: 20,
    icon: 'grain'
  },
  {
    id: 'rice',
    name: '水稻',
    description: '南方水田主打作物，需水较多，春种秋收。',
    season: ['春', '夏'],
    growthDays: 7,
    buySeedPrice: 15,
    baseSellPrice: 35,
    yield: 25,
    icon: 'rice'
  },
  {
    id: 'cabbage',
    name: '白菜',
    description: '四季可种，生长快，价格稳定。',
    season: ['全季'],
    growthDays: 3,
    buySeedPrice: 5,
    baseSellPrice: 15,
    yield: 15,
    icon: 'cabbage'
  },
  {
    id: 'tea',
    name: '茶叶',
    description: '终南山特产，品质极佳，商贾争购，但种植周期长。',
    season: ['春'],
    growthDays: 10,
    buySeedPrice: 30,
    baseSellPrice: 80,
    yield: 8,
    icon: 'tea'
  },
  {
    id: 'ginseng',
    name: '人参',
    description: '名贵药材，生长极慢，但价值连城。需夏秋种植。',
    season: ['夏', '秋'],
    growthDays: 15,
    buySeedPrice: 50,
    baseSellPrice: 200,
    yield: 3,
    icon: 'herb'
  },
  {
    id: 'cotton',
    name: '棉花',
    description: '纺织原料，春种秋收，与布商交易的热门商品。',
    season: ['春'],
    growthDays: 8,
    buySeedPrice: 12,
    baseSellPrice: 30,
    yield: 18,
    icon: 'cotton'
  },
  {
    id: 'herb',
    name: '草药',
    description: '常用药材，药铺常年收购，价格随季节波动。',
    season: ['春', '夏', '秋'],
    growthDays: 4,
    buySeedPrice: 8,
    baseSellPrice: 22,
    yield: 10,
    icon: 'sprout'
  },
  {
    id: 'grape',
    name: '葡萄',
    description: '可鲜食可酿酒，富商最爱，但需精心照料。',
    season: ['春'],
    growthDays: 12,
    buySeedPrice: 40,
    baseSellPrice: 90,
    yield: 12,
    icon: 'grape'
  },
  // ---- 扩展作物 ----
  {
    id: 'corn',
    name: '玉米',
    description: '粗粮之王，春播夏收，可磨玉米面也可煮食。',
    season: ['春', '夏'],
    growthDays: 6,
    buySeedPrice: 12,
    baseSellPrice: 30,
    yield: 18,
    icon: 'corn'
  },
  {
    id: 'potato',
    name: '土豆',
    description: '耐储存的块茎作物，春、秋两季可种，是屯粮首选。',
    season: ['春', '秋'],
    growthDays: 7,
    buySeedPrice: 10,
    baseSellPrice: 26,
    yield: 20,
    icon: 'potato'
  },
  {
    id: 'radish',
    name: '萝卜',
    description: '秋冬可种的根茎蔬菜，脆甜多汁，可做萝卜干。',
    season: ['秋', '冬'],
    growthDays: 4,
    buySeedPrice: 6,
    baseSellPrice: 18,
    yield: 16,
    icon: 'radish'
  },
  {
    id: 'soybean',
    name: '大豆',
    description: '春播夏收的豆类，可制豆腐、豆浆，亦可榨油。',
    season: ['春'],
    growthDays: 6,
    buySeedPrice: 8,
    baseSellPrice: 24,
    yield: 14,
    icon: 'soybean'
  },
  {
    id: 'rapeseed',
    name: '油菜',
    description: '春可赏花、秋可收籽，菜籽榨出的菜油清亮喷香。',
    season: ['秋'],
    growthDays: 8,
    buySeedPrice: 9,
    baseSellPrice: 28,
    yield: 12,
    icon: 'rapeseed'
  },
  {
    id: 'peanut',
    name: '花生',
    description: '沙地最爱种的花生，夏收后可炒食、榨油或做花生酥。',
    season: ['夏'],
    growthDays: 6,
    buySeedPrice: 10,
    baseSellPrice: 32,
    yield: 10,
    icon: 'peanut'
  },
  {
    id: 'peach',
    name: '水蜜桃',
    description: '终南山下的蜜桃，夏日成熟时满园飘香，采摘不易。',
    season: ['夏'],
    growthDays: 9,
    buySeedPrice: 30,
    baseSellPrice: 75,
    yield: 8,
    icon: 'peach'
  }
]

export function getCropById(id: string): Crop | undefined {
  return crops.find(c => c.id === id)
}
