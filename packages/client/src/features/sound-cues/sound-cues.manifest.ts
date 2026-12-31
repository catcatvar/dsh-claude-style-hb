import { SOUND_TRIGGER_ALWAYS, SOUND_TRIGGER_UNFOCUSED } from '@dsh-claude-style/contracts/sound'
import type { FeatureManifest } from '../../core/feature'

export default {
  id: 'soundCues',
  order: 50,
  contracts: [],
  pref: 'soundTrigger',
  // Off is a trigger like the other two: the feature is not installed, so a
  // silenced page subscribes to nothing and starts no player (D120).
  prefValues: [SOUND_TRIGGER_UNFOCUSED, SOUND_TRIGGER_ALWAYS],
  stylesheets: [],
  // One row per moment, each drawn by the feature's own control
  // (features/sound-cues/sound-cues.settings.ts): the row names its moment and
  // carries a pick of the voices beside a button that sounds it, because a
  // voice has to be heard to be chosen (D120).
  settingsRows: [{
    tab: 'general',
    rank: 65,
    pref: 'soundTrigger',
    title: 'soundTriggerTitle',
    desc: 'soundTriggerDesc',
    choiceLabels: {
      off: 'soundTriggerOff',
      unfocused: 'soundTriggerUnfocused',
      always: 'soundTriggerAlways',
    },
  }, {
    tab: 'general',
    rank: 66,
    pref: 'soundTurnComplete',
    title: 'soundTurnCompleteTitle',
    desc: 'soundTurnCompleteDesc',
    control: 'sound-voice-turn-complete',
    controlLayout: 'inline',
  }, {
    tab: 'general',
    rank: 67,
    pref: 'soundApproval',
    title: 'soundApprovalTitle',
    desc: 'soundApprovalDesc',
    control: 'sound-voice-approval',
    controlLayout: 'inline',
  }, {
    tab: 'general',
    rank: 68,
    pref: 'soundQuestion',
    title: 'soundQuestionTitle',
    desc: 'soundQuestionDesc',
    control: 'sound-voice-question',
    controlLayout: 'inline',
  }, {
    tab: 'general',
    rank: 69,
    pref: 'soundVolume',
    title: 'soundVolumeTitle',
    desc: 'soundVolumeDesc',
    control: 'sound-volume',
    controlLayout: 'inline',
  }],
  cases: ['settings'],
} satisfies FeatureManifest
