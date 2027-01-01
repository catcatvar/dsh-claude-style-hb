import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'unreadFilter',
  // 排在收藏筛选之后：同一张列表，两枚筛选各自加自己的隐藏标记，互不覆盖。
  order: 270,
  contracts: ['session.row', 'session.row-key'],
  pref: 'unreadFilter',
  stylesheets: [{ file: 'unread-filter.css', rank: 138 }],
  // 点开的会话在列表里多留一段可设的时间，免得行在指针底下消失（D124）。
  settingsRows: [{
    tab: 'sidebar',
    rank: 46,
    pref: 'unreadFilter',
    title: 'unreadFilterTitle',
    desc: 'unreadFilterDesc',
  }, {
    tab: 'sidebar',
    rank: 12,
    pref: 'unreadFilterHold',
    title: 'unreadHoldTitle',
    desc: 'unreadHoldDesc',
    choiceLabels: {
      '0': 'unreadHoldOff',
      '1': 'unreadHold1',
      '3': 'unreadHold3',
      '5': 'unreadHold5',
      '10': 'unreadHold10',
      '30': 'unreadHold30',
    },
  }],
  cases: ['settings'],
} satisfies FeatureManifest
