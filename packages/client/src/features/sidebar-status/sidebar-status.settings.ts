import * as React from 'react'
import { HEX_COLOR_RE } from '@dsh-claude-style/contracts/records'
import { copy } from './copy'
import type { SettingsControlsOf, SettingsRowView } from '../../core/feature'
import type manifest from './sidebar-status.manifest'

/** The colour the marker takes when the reader has not chosen one: the theme's own dot. */
const DEFAULT_COLOR = '#898781'

/**
 * The colour of the ongoing-conversation marker (D40): a swatch opening the system's
 * colour picker, a hex field to paste one in, and a way back to the theme's own colour.
 * An empty preference hands the marker back to the theme; the field shows the colour
 * that theme paints meanwhile.
 */
function OngoingColor({ prefs, write, disabled }: SettingsRowView) {
  const stored = prefs.ongoingColor
  const [text, setText] = React.useState(stored === '' ? DEFAULT_COLOR : stored)
  React.useEffect(() => { setText(prefs.ongoingColor === '' ? DEFAULT_COLOR : prefs.ongoingColor) }, [prefs.ongoingColor])

  function commit(next: string) {
    const color = next.trim().toLowerCase()
    if (!HEX_COLOR_RE.test(color)) {
      setText(stored === '' ? DEFAULT_COLOR : stored)
      return
    }
    setText(color)
    if (color !== stored) write({ ongoingColor: color })
  }

  return React.createElement(
    'div',
    { className: 'dsh-claude-settings-inline-control dsh-claude-ongoing-color' },
    React.createElement('input', {
      className: 'dsh-claude-ongoing-color-swatch',
      type: 'color',
      value: HEX_COLOR_RE.test(text) ? text : DEFAULT_COLOR,
      disabled: disabled === true,
      'aria-label': copy('colorTitle'),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => { commit(event.target.value) },
    }),
    React.createElement('input', {
      className: 'dsh-claude-settings-input dsh-claude-ongoing-color-hex',
      type: 'text',
      value: text,
      maxLength: 7,
      disabled: disabled === true,
      spellCheck: false,
      autoComplete: 'off',
      'aria-label': copy('colorHex'),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const next = event.target.value
        setText(next)
        if (HEX_COLOR_RE.test(next.trim())) write({ ongoingColor: next.trim().toLowerCase() })
      },
      onBlur: () => { commit(text) },
      onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        event.currentTarget.blur()
      },
    }),
    stored === ''
      ? null
      : React.createElement('button', {
          type: 'button',
          className: 'dsh-claude-settings-button dsh-claude-ongoing-color-reset',
          disabled: disabled === true,
          onClick: () => {
            setText(DEFAULT_COLOR)
            write({ ongoingColor: '' })
          },
        }, copy('colorFollowTheme')),
  )
}

export const controls: SettingsControlsOf<typeof manifest> = { 'ongoing-color': OngoingColor }
