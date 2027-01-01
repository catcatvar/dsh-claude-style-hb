import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'favoritesFilter',
  // 排在日期视图之后：同一张列表，先由日期分段排好，再按收藏筛掉其余的行。
  order: 268,
  contracts: ['session.row', 'session.row-key'],
  ungated: '侧栏「工作区」标题行、日期铃铛左侧多一枚星标：按下后列表只留下收藏的会话与含收藏的工作区，选择记在浏览器本地；列表本身仍是宿主画的那一张',
  stylesheets: [{ file: 'favorites-filter.css', rank: 136 }],
  cases: [],
} satisfies FeatureManifest
