import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'promptPolish',
  order: 55,
  contracts: ['composer.primary-button'],
  pref: 'promptPolish',
  stylesheets: [],
  // A switch and the style it rewrites in: the host holds the model, so the row
  // exists only where a model is configured (D121).
  settingsRows: [{
    tab: 'composer',
    rank: 96,
    pref: 'promptPolish',
    title: 'promptPolishTitle',
    desc: 'promptPolishDesc',
  }, {
    tab: 'composer',
    rank: 97,
    pref: 'promptPolishStyle',
    parent: 'promptPolish',
    title: 'promptPolishStyleTitle',
    desc: 'promptPolishStyleDesc',
    choiceLabels: {
      natural: 'promptPolishNatural',
      structured: 'promptPolishStructured',
      engineering: 'promptPolishEngineering',
    },
  }],
  cases: ['settings'],
} satisfies FeatureManifest
