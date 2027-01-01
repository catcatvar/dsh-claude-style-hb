import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'autoFilter',
  // 排在未读筛选之后：同一张列表，三枚筛选各自加删自己的隐藏标记，互不覆盖。
  order: 272,
  contracts: ['session.row', 'session.row-key'],
  pref: 'autoFilter',
  stylesheets: [{ file: 'auto-filter.css', rank: 140 }],
  settingsRows: [{
    tab: 'sidebar',
    rank: 47,
    pref: 'autoFilter',
    title: 'autoFilterTitle',
    desc: 'autoFilterDesc',
  }],
  cases: [],
} satisfies FeatureManifest
