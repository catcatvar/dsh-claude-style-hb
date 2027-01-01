import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'unreadFilter',
  // 排在收藏筛选之后：同一张列表，两枚筛选各自加自己的隐藏标记，互不覆盖。
  order: 270,
  contracts: ['session.row', 'session.row-key'],
  ungated: '侧栏「工作区」标题行、只看收藏星标左侧多一枚未读按钮：按下后列表只留下宿主标为未读的会话与含未读会话的工作区，选择记在浏览器本地；列表本身仍是宿主画的那一张',
  stylesheets: [{ file: 'unread-filter.css', rank: 138 }],
  cases: [],
} satisfies FeatureManifest
