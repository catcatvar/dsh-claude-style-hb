import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'favoritesShelf',
  order: 56,
  contracts: [],
  pref: 'favoritesShelf',
  stylesheets: [{ file: 'favorites-shelf.css', rank: 126 }],
  // The shelf sits above the workspace list, so its rows live on the sidebar page.
  settingsRows: [{
    tab: 'sidebar',
    rank: 40,
    pref: 'favoritesShelf',
    title: 'favoritesShelfTitle',
    desc: 'favoritesShelfDesc',
  }, {
    tab: 'sidebar',
    rank: 41,
    pref: 'favoritesDispatch',
    parent: 'favoritesShelf',
    title: 'favoritesDispatchTitle',
    desc: 'favoritesDispatchDesc',
    choiceLabels: {
      send: 'favoritesDispatchSend',
      draft: 'favoritesDispatchDraft',
    },
  }],
  cases: ['settings'],
} satisfies FeatureManifest
