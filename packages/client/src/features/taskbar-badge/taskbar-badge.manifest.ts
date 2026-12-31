import {
  TASKBAR_BADGE_BLUE,
  TASKBAR_BADGE_CLAY,
  TASKBAR_BADGE_GREEN,
  TASKBAR_BADGE_INK,
  TASKBAR_BADGE_LARGE,
  TASKBAR_BADGE_MEDIUM,
  TASKBAR_BADGE_RED,
  TASKBAR_BADGE_SMALL,
  TASKBAR_BADGE_VIOLET,
} from '@dsh-claude-style/contracts/prefs'
import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'taskbarBadge',
  order: 53,
  contracts: [],
  pref: 'taskbarBadge',
  stylesheets: [],
  // A boolean switch with its two look rows under it: the settings page draws the
  // switch and a segmented control per row, following each preference's own
  // declaration. The rows stay visible on a host that cannot badge the taskbar and
  // refuse input there, which is what `windowsOnly` asks for (D119).
  settingsRows: [{
    tab: 'general',
    rank: 62,
    pref: 'taskbarBadge',
    title: 'taskbarBadgeTitle',
    desc: 'taskbarBadgeDesc',
    windowsOnly: true,
  }, {
    tab: 'general',
    rank: 63,
    pref: 'taskbarBadgeColor',
    parent: 'taskbarBadge',
    title: 'taskbarBadgeColorTitle',
    desc: 'taskbarBadgeColorDesc',
    windowsOnly: true,
    choiceLabels: {
      [TASKBAR_BADGE_CLAY]: 'taskbarBadgeClay',
      [TASKBAR_BADGE_INK]: 'taskbarBadgeInk',
      [TASKBAR_BADGE_BLUE]: 'taskbarBadgeBlue',
      [TASKBAR_BADGE_GREEN]: 'taskbarBadgeGreen',
      [TASKBAR_BADGE_RED]: 'taskbarBadgeRed',
      [TASKBAR_BADGE_VIOLET]: 'taskbarBadgeViolet',
    },
  }, {
    tab: 'general',
    rank: 64,
    pref: 'taskbarBadgeSize',
    parent: 'taskbarBadge',
    title: 'taskbarBadgeSizeTitle',
    desc: 'taskbarBadgeSizeDesc',
    windowsOnly: true,
    choiceLabels: {
      [TASKBAR_BADGE_SMALL]: 'taskbarBadgeSmall',
      [TASKBAR_BADGE_MEDIUM]: 'taskbarBadgeMedium',
      [TASKBAR_BADGE_LARGE]: 'taskbarBadgeLarge',
    },
  }],
  cases: ['settings'],
} satisfies FeatureManifest
