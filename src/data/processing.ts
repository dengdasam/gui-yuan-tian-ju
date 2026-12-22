import type { ProcessingRecipe } from '../types'

// ============================================
// 加工坊配方数据
// ============================================

export const processingRecipes: ProcessingRecipe[] = [
  // ---- 粮食加工 ----
  {
    id: 'mill_wheat',
    name: '磨面粉',
    description: '将小麦用石磨碾成精细面粉，是做面食的基础原料。',
    inputItemId: 'wheat',
    inputQuantity: 5,
    outputItemId: 'flour',
    outputName: '面粉',
    outputQuantity: 3,
    outputIcon: 'flatbread',
    processDays: 2,
    staminaCost: 10,
    valueMultiplier: 1.5,
    minFarmLevel: 1
  },
  {
    id: 'polish_rice',
    name: '碾精米',
    description: '用木砻去壳碾白，出的精米粒粒晶莹，身价倍增。',
    inputItemId: 'rice',
    inputQuantity: 5,
    outputItemId: 'polished_rice',
    outputName: '精米',
    outputQuantity: 3,
    outputIcon: 'rice',
    processDays: 2,
    staminaCost: 10,
    valueMultiplier: 1.4,
    minFarmLevel: 1
  },

  // ---- 蔬菜加工 ----
  {
    id: 'pickle_cabbage',
    name: '腌泡菜',
    description: '以盐水、花椒、姜片腌制白菜，酸甜爽口，城中酒楼争相收购。',
    inputItemId: 'cabbage',
    inputQuantity: 3,
    outputItemId: 'pickled_cabbage',
    outputName: '泡菜',
    outputQuantity: 2,
    outputIcon: 'canned',
    processDays: 3,
    staminaCost: 12,
    valueMultiplier: 1.8,
    minFarmLevel: 2,
    unlockCondition: '云娘好感 ≥ 30'
  },

  // ---- 茶叶精加工 ----
  {
    id: 'refine_tea',
    name: '炒制绿茶',
    description: '手工炒青，火候恰到好处，茶香四溢。李家商号常年收购。',
    inputItemId: 'tea',
    inputQuantity: 3,
    outputItemId: 'refined_tea',
    outputName: '精制绿茶',
    outputQuantity: 2,
    outputIcon: 'tea',
    processDays: 4,
    staminaCost: 18,
    valueMultiplier: 2.5,
    minFarmLevel: 3
  },
  {
    id: 'tea_brick',
    name: '压制茶砖',
    description: '将茶叶蒸软后压制成砖，便于长途贩运，茶马古道上的硬通货。',
    inputItemId: 'tea',
    inputQuantity: 5,
    outputItemId: 'tea_brick',
    outputName: '茶砖',
    outputQuantity: 2,
    outputIcon: 'brick',
    processDays: 7,
    staminaCost: 25,
    valueMultiplier: 3.0,
    minFarmLevel: 4,
    unlockCondition: '李明好感 ≥ 50'
  },

  // ---- 药材加工 ----
  {
    id: 'slice_ginseng',
    name: '切参片',
    description: '将人参洗净切片，阴干保存，药效不减而便于使用。',
    inputItemId: 'ginseng',
    inputQuantity: 1,
    outputItemId: 'ginseng_slices',
    outputName: '参片',
    outputQuantity: 3,
    outputIcon: 'medicine',
    processDays: 5,
    staminaCost: 20,
    valueMultiplier: 2.0,
    minFarmLevel: 3
  },
  {
    id: 'make_ointment',
    name: '制药膏',
    description: '将草药捣碎熬制，佐以蜂蜡成膏，是跌打损伤的良药。',
    inputItemId: 'herb',
    inputQuantity: 4,
    outputItemId: 'herbal_ointment',
    outputName: '药膏',
    outputQuantity: 2,
    outputIcon: 'flask',
    processDays: 3,
    staminaCost: 15,
    valueMultiplier: 2.0,
    minFarmLevel: 2,
    unlockCondition: '云娘好感 ≥ 40'
  },

  // ---- 纺织加工 ----
  {
    id: 'weave_cotton',
    name: '纺棉布',
    description: '轧花弹棉后纺纱织布，一匹好布抵得上十斤原棉。',
    inputItemId: 'cotton',
    inputQuantity: 5,
    outputItemId: 'cotton_cloth',
    outputName: '棉布',
    outputQuantity: 2,
    outputIcon: 'thread',
    processDays: 3,
    staminaCost: 14,
    valueMultiplier: 1.6,
    minFarmLevel: 2
  },

  // ---- 酿酒 ----
  {
    id: 'brew_wine',
    name: '酿葡萄酒',
    description: '选取饱满葡萄，入缸发酵数月，酿出的美酒价值不菲。',
    inputItemId: 'grape',
    inputQuantity: 6,
    outputItemId: 'grape_wine',
    outputName: '葡萄酒',
    outputQuantity: 2,
    outputIcon: 'wine',
    processDays: 10,
    staminaCost: 30,
    valueMultiplier: 3.0,
    minFarmLevel: 4,
    unlockCondition: '老陈好感 ≥ 40'
  },

  // ---- 快速加工 ----
  {
    id: 'dry_grape',
    name: '晒葡萄干',
    description: '将葡萄晾晒成干，甘甜可口，便于保存和携带。',
    inputItemId: 'grape',
    inputQuantity: 3,
    outputItemId: 'raisins',
    outputName: '葡萄干',
    outputQuantity: 2,
    outputIcon: 'berry',
    processDays: 2,
    staminaCost: 8,
    valueMultiplier: 1.5,
    minFarmLevel: 1
  },

  // ---- 五谷杂粮加工 ----
  {
    id: 'corn_meal',
    name: '磨玉米面',
    description: '玉米晒干后石磨成面，可蒸窝头、熬糊糊，是农家常备的粗粮。',
    inputItemId: 'corn',
    inputQuantity: 5,
    outputItemId: 'corn_meal',
    outputName: '玉米面',
    outputQuantity: 3,
    outputIcon: 'flatbread',
    processDays: 2,
    staminaCost: 10,
    valueMultiplier: 1.5,
    minFarmLevel: 1
  },
  {
    id: 'potato_starch',
    name: '刨土豆粉',
    description: '土豆洗净磨浆、滤渣沉淀、晒干成粉，滑溜劲道，可做粉条。',
    inputItemId: 'potato',
    inputQuantity: 5,
    outputItemId: 'potato_starch',
    outputName: '土豆粉',
    outputQuantity: 3,
    outputIcon: 'canned',
    processDays: 2,
    staminaCost: 12,
    valueMultiplier: 1.7,
    minFarmLevel: 1
  },
  {
    id: 'pickle_radish',
    name: '腌萝卜干',
    description: '萝卜切条晾晒，加盐、辣椒、花椒入坛腌制，脆爽下饭。',
    inputItemId: 'radish',
    inputQuantity: 4,
    outputItemId: 'pickled_radish',
    outputName: '萝卜干',
    outputQuantity: 2,
    outputIcon: 'canned',
    processDays: 3,
    staminaCost: 10,
    valueMultiplier: 1.8,
    minFarmLevel: 1
  },
  {
    id: 'make_tofu',
    name: '磨豆腐',
    description: '大豆泡发磨浆，点卤成豆腐，是村里最受喜爱的吃食。',
    inputItemId: 'soybean',
    inputQuantity: 4,
    outputItemId: 'tofu',
    outputName: '豆腐',
    outputQuantity: 3,
    outputIcon: 'tofu',
    processDays: 2,
    staminaCost: 12,
    valueMultiplier: 1.8,
    minFarmLevel: 2
  },
  {
    id: 'soybean_milk',
    name: '磨豆浆',
    description: '大豆浸泡后细细磨成的豆浆，浓白香甜，清晨来一碗最是舒坦。',
    inputItemId: 'soybean',
    inputQuantity: 2,
    outputItemId: 'soybean_milk',
    outputName: '豆浆',
    outputQuantity: 2,
    outputIcon: 'soybean_milk',
    processDays: 1,
    staminaCost: 6,
    valueMultiplier: 1.5,
    minFarmLevel: 1
  },
  {
    id: 'press_rapeseed_oil',
    name: '榨菜籽油',
    description: '油菜籽炒香后上榨，压出的菜油清亮喷香，是村里灶台的常客。',
    inputItemId: 'rapeseed',
    inputQuantity: 3,
    outputItemId: 'rapeseed_oil',
    outputName: '菜籽油',
    outputQuantity: 1,
    outputIcon: 'flask',
    processDays: 3,
    staminaCost: 14,
    valueMultiplier: 2.2,
    minFarmLevel: 2
  },
  {
    id: 'roast_peanut',
    name: '炒花生',
    description: '花生入锅细火慢炒，香气扑鼻，下酒配茶都是好物。',
    inputItemId: 'peanut',
    inputQuantity: 3,
    outputItemId: 'roasted_peanut',
    outputName: '炒花生',
    outputQuantity: 2,
    outputIcon: 'nut',
    processDays: 1,
    staminaCost: 6,
    valueMultiplier: 1.7,
    minFarmLevel: 1
  },
  {
    id: 'dry_peach',
    name: '做桃脯',
    description: '蜜桃去核切块，糖渍后晾晒成脯，甜软耐存，进城能卖好价钱。',
    inputItemId: 'peach',
    inputQuantity: 4,
    outputItemId: 'peach_preserve',
    outputName: '桃脯',
    outputQuantity: 2,
    outputIcon: 'berry',
    processDays: 3,
    staminaCost: 14,
    valueMultiplier: 2.0,
    minFarmLevel: 3
  },
  {
    id: 'brew_rice_wine',
    name: '酿米酒',
    description: '糯米蒸熟拌曲，入缸发酵数日，滤出清酒，入口甘醇。',
    inputItemId: 'rice',
    inputQuantity: 4,
    outputItemId: 'rice_wine',
    outputName: '米酒',
    outputQuantity: 2,
    outputIcon: 'rice-wine',
    processDays: 5,
    staminaCost: 18,
    valueMultiplier: 2.4,
    minFarmLevel: 2,
    unlockCondition: '老陈好感 ≥ 20'
  },
  {
    id: 'make_noodles',
    name: '擀面条',
    description: '面粉和面擀薄切条，晒干后耐存放，是走亲访友的实惠礼品。',
    inputItemId: 'flour',
    inputQuantity: 2,
    outputItemId: 'noodles',
    outputName: '挂面',
    outputQuantity: 2,
    outputIcon: 'noodle',
    processDays: 1,
    staminaCost: 10,
    valueMultiplier: 1.6,
    minFarmLevel: 2
  },
  {
    id: 'brew_osmanthus_wine',
    name: '酿桂花酒',
    description: '米酒为底，拌入金桂花瓣密封窖藏，开坛时满室生香。',
    inputItemId: 'rice_wine',
    inputQuantity: 2,
    outputItemId: 'osmanthus_wine',
    outputName: '桂花酒',
    outputQuantity: 1,
    outputIcon: 'wine',
    processDays: 6,
    staminaCost: 20,
    valueMultiplier: 1.8,
    minFarmLevel: 4,
    unlockCondition: '李明好感 ≥ 30'
  }
]

export function getRecipeById(id: string): ProcessingRecipe | undefined {
  return processingRecipes.find(r => r.id === id)
}

export function getRecipesForItem(itemId: string): ProcessingRecipe[] {
  return processingRecipes.filter(r => r.inputItemId === itemId)
}
