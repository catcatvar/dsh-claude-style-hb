import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'promptStash',
  order: 54,
  contracts: ['composer.right-slot'],
  pref: 'promptStash',
  stylesheets: [],
  // One switch: the shortcut is the whole feature, and it is off by default so a
  // page never takes Ctrl+S away from the browser uninvited (D121).
  settingsRows: [{
    tab: 'composer',
    rank: 95,
    pref: 'promptStash',
    title: 'promptStashTitle',
    desc: 'promptStashDesc',
  }],
  cases: ['settings'],
} satisfies FeatureManifest
