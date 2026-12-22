// ============================================
// 归园田居 - 天气系统
// 天气影响作物生长速度与当日收获产量，且自带农谚提示
// ============================================
import type { Weather, Season, CropSeason } from '../types'

export interface WeatherEffect {
  /** 天气名 */
  id: Weather
  /** 图标名（icons.ts 语义图标） */
  icon: string
  /** 一句话农谚 */
  proverb: string
  /** 生长速度修正：+1 表示一天顶两天（生长加速），-1 表示一天只算半天 */
  growthMod: number
  /** 收获产量修正百分比（当日收获生效） */
  yieldMod: number
  /** 是否自动浇水 */
  autoWater: boolean
  /** 是否寒冷（冬季/雪天） */
  cold?: boolean
}

export const WEATHER_EFFECTS: Record<Weather, WeatherEffect> = {
  晴: { id: '晴', icon: 'sun', proverb: '晴耕雨读，今天趁光照把活计赶一赶。', growthMod: 0, yieldMod: 5, autoWater: false },
  阴: { id: '阴', icon: 'cloud', proverb: '阴天不晒，干活正舒服。', growthMod: 0, yieldMod: 0, autoWater: false },
  小雨: { id: '小雨', icon: 'rain', proverb: '春雨贵如油，一场小雨胜过挑水三担。', growthMod: 1, yieldMod: 0, autoWater: true },
  大雨: { id: '大雨', icon: 'storm', proverb: '雨大路滑，田里作物倒是喝了个饱。', growthMod: 1, yieldMod: -10, autoWater: true },
  雪: { id: '雪', icon: 'snow', proverb: '瑞雪兆丰年，只是庄稼冻得不肯长。', growthMod: -1, yieldMod: 0, autoWater: true, cold: true }
}

/** 按季节加权随机天气 */
export const WEATHER_POOL: Record<Season, Weather[]> = {
  春: ['晴', '晴', '晴', '阴', '小雨', '小雨'],
  夏: ['晴', '晴', '晴', '阴', '小雨', '大雨'],
  秋: ['晴', '晴', '阴', '阴', '小雨'],
  冬: ['晴', '阴', '小雨', '雪', '雪']
}

/** 取某天气的效果 */
export function getWeatherEffect(weather: Weather): WeatherEffect {
  return WEATHER_EFFECTS[weather]
}

/** 作物是否耐寒（冬雪天仍可正常生长）——按作物 id 表 */
const COLD_HARDY_CROPS = new Set(['wheat', 'cabbage', 'radish', 'potato', 'tea', 'ginseng'])
export function isColdHardy(cropId: string): boolean {
  return COLD_HARDY_CROPS.has(cropId)
}

/** 作物当前是否适合生长（季节检查） */
export function isCropInSeason(cropSeason: CropSeason[], season: Season): boolean {
  return cropSeason.includes('全季') || cropSeason.includes(season)
}
