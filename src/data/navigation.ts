export type PanelKey =
  | 'farm' | 'processing' | 'homestead'
  | 'market' | 'npc'
  | 'inventory' | 'quest' | 'achievement' | 'character'

export interface PanelDef {
  key: PanelKey
  label: string
  icon: string
  desc: string
}

export interface PanelGroup {
  key: 'homestead' | 'village' | 'personal'
  label: string
  icon: string
  panels: PanelDef[]
}

export const PANEL_GROUPS: PanelGroup[] = [
  {
    key: 'homestead',
    label: '田庄',
    icon: 'grain',
    panels: [
      { key: 'farm', label: '田地', icon: 'sprout', desc: '播种、收获、开垦' },
      { key: 'processing', label: '加工', icon: 'hammer', desc: '作坊与工坊' },
      { key: 'homestead', label: '家宅', icon: 'village', desc: '庭院装饰与每日产出' }
    ]
  },
  {
    key: 'village',
    label: '村市',
    icon: 'village',
    panels: [
      { key: 'market', label: '集市', icon: 'shop', desc: '买卖与商战' },
      { key: 'npc', label: '村中', icon: 'people', desc: '走访、送礼、对弈' }
    ]
  },
  {
    key: 'personal',
    label: '随身',
    icon: 'bag',
    panels: [
      { key: 'inventory', label: '背包', icon: 'bag', desc: '物品与道具' },
      { key: 'quest', label: '任务', icon: 'clipboard', desc: '主线与日常' },
      { key: 'achievement', label: '成就', icon: 'trophy', desc: '成就与称号' },
      { key: 'character', label: '角色', icon: 'person', desc: '属性与技能' }
    ]
  }
]

export const ALL_PANELS: PanelDef[] = PANEL_GROUPS.flatMap(g => g.panels)
