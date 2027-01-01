import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'autoFilter',
  // 排在未读筛选之后：同一张列表，三枚筛选各自加删自己的隐藏标记，互不覆盖。
  order: 272,
  contracts: ['session.row', 'session.row-key'],
  ungated: '侧栏「工作区」标题行、只看未读信封左侧多一枚时钟按钮：按下后列表只留下有启用中定时任务的会话与含这类会话的工作区，选择记在浏览器本地；列表本身仍是宿主画的那一张',
  stylesheets: [{ file: 'auto-filter.css', rank: 140 }],
  cases: [],
} satisfies FeatureManifest
