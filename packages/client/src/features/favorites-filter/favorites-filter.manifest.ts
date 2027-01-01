import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'favoritesFilter',
  // 排在日期视图之后：同一张列表，先由日期分段排好，再按收藏筛掉其余的行。
  order: 268,
  contracts: ['session.row', 'session.row-key'],
  pref: 'favoritesFilter',
  stylesheets: [{ file: 'favorites-filter.css', rank: 136 }],
  settingsRows: [{
    tab: 'sidebar',
    rank: 45,
    pref: 'favoritesFilter',
    title: 'favoritesFilterTitle',
    desc: 'favoritesFilterDesc',
  }],
  cases: [],
} satisfies FeatureManifest
