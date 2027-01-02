<div align="center">

# DSH Claude Style

**A theme plugin that brings the look and feel of Claude Code Desktop to DeepSeek Harness.**

> **Your next Claude Code Desktop doesn't have to be Claude Code.**

[![English](https://img.shields.io/badge/lang-English-blue.svg)](README.en.md)
[![简体中文](https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-red.svg)](README.md)
[![version](https://img.shields.io/npm/v/dsh-claude-style-hb?style=flat&label=version&color=D97757)](https://www.npmjs.com/package/dsh-claude-style-hb)
[![downloads](https://img.shields.io/npm/dm/dsh-claude-style-hb?style=flat&label=downloads&color=D97757)](https://www.npmjs.com/package/dsh-claude-style-hb)
[![GitHub stars](https://img.shields.io/github/stars/catcatvar/dsh-claude-style-hb?style=flat&label=%E2%98%85&color=08C)](https://github.com/catcatvar/dsh-claude-style-hb)

</div>

## Preview

Switch between Claude and DeepSeek styles under Theme style in plugin settings; light and dark modes follow the system. Appearance includes six built-in color presets — Claude, DeepSeek, Parchment, Forest, Dusk and Rose — and lets you edit presets or create, duplicate, rename and delete custom color schemes.

Where the host declares the matching native slots, the home greeting headline, the workspace execution-machine mark and the official team icon on the self-drawn model seat use those slots first, and plugin section groups and custom entries found in search open their section details directly. When the host supports deletion reservations, archived-session deletion holds the write lock before removing storage and archive membership, while storage backends that cannot delete sessions (such as SQLite) refuse explicitly and keep the session. Older hosts without these capabilities keep the previous behavior.

### Claude

<table>
  <tr>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/claude-home-light.png" alt="Claude style, Code home (light)" /></td>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/claude-home-dark.png" alt="Claude style, Code home (dark)" /></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/claude-conversation-light.png" alt="Claude style, conversation view (light)" /></td>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/claude-conversation-dark.png" alt="Claude style, conversation view (dark)" /></td>
  </tr>
</table>

> Code home above, conversation view below; light on the left, dark on the right.

### DeepSeek

<table>
  <tr>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/deepseek-home-light.png" alt="DeepSeek style, Code home (light)" /></td>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/deepseek-home-dark.png" alt="DeepSeek style, Code home (dark)" /></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/deepseek-conversation-light.png" alt="DeepSeek style, conversation view (light)" /></td>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/deepseek-conversation-dark.png" alt="DeepSeek style, conversation view (dark)" /></td>
  </tr>
</table>

> Deepy the pixel whale stands on the input box; below are eight representative states:

<table>
  <tr>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/idle.gif" width="120" alt="Idle" /><br />Idle</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/thinking.gif" width="120" alt="Thinking" /><br />Thinking</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/typing.gif" width="120" alt="Answering and calling tools" /><br />Answering and calling tools</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/conducting.gif" width="120" alt="Conducting subagents" /><br />Conducting subagents</td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/notification.gif" width="120" alt="Waiting on you" /><br />Waiting on you</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/error.gif" width="120" alt="Failed" /><br />Failed</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/happy.gif" width="120" alt="Finished" /><br />Finished</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/sleeping.gif" width="120" alt="Asleep" /><br />Asleep</td>
  </tr>
</table>

## Local mascot packs

Import a directory or ZIP under Appearance → Mascot to pin a local character or switch by model. Packs reuse existing scenes with default action rotation, ping-pong frames, clips, a shared reference height and optional audio. The plugin bundles no third-party character artwork and executes no pack code. See [Local mascot packs](docs/MASCOT-PACKS.md) for the format and storage contract.

## New features

These are additions `catcatvar/dsh-claude-style-hb` makes on top of the upstream theme; each has its own switch in the settings and none gets in the way by default.

### Prompt stash and polish

- **Prompt stash**: `Ctrl/Cmd+S` puts the current draft away and empties the composer; press it again on an empty composer to bring the newest one back and focus it. Drafts are kept per session, up to 10 per session, text only, in this browser. The composer toolbar carries a matching button whose hover menu lists the stashed drafts; press one to put it back.
- **Prompt polish**: `Ctrl/Cmd+Shift+P` rewrites the draft with the model the host is configured with; press it again to put your own text back. Styles: natural prose, a structured brief, an engineering task. The rewrite runs on the host half, so the model and its credential never leave the host.

### Sound manager

Pick a voice for each of the three moments — a finished turn, a permission prompt, a question from the model — with a preview button, plus one trigger (off / only unfocused / always) and a volume slider.

### Taskbar unread badge

Shows on the Windows taskbar icon how many sessions wait for you, with a choice of colour and size. Drawn by the host half.

### Sidebar filters

Three filter buttons sit on the workspace heading: favorites only (star), unread only (envelope), automated tasks only (clock). Only one is in force at a time, and each can be switched off in the settings.

- Under unread only, a session you open stays listed for a while instead of vanishing at once; set how long under Keep after opening (3 minutes by default, up to 30 minutes, or drop at once).
- Filters keep a collapsed workspace group visible when that workspace holds a matching session.

### Favorites shelf

Lists your favorite sessions at the top of the sidebar and lets you dispatch a task to them directly.

### Appearance details

- **Workspace folder icon**: show the host's own folder glyph on every workspace row, kept on hover; off by default, when only the current workspace's glyph shows.
- **Ongoing marker colour**: choose the colour of the running-conversation ring and breathing dot under Motion settings; leave it empty to follow the theme.

## Installation

Add the package name from the official Plugins page, or install from a terminal:

```
dsh-claude-style-hb
```

```bash
dsh plugin --profile web add dsh-claude-style-hb                    # npm package (recommended)
dsh plugin --profile web add catcatvar/dsh-claude-style-hb#dist      # GitHub release branch
```

Also available from the [plugin market](https://github.com/dsh-market/dsh-market) or the Skin Center of dsh-web-all. Enable one theme at a time; dsh ≥ 0.4.0-rc.2 is required (verified on 0.4.0-rc.2 and 0.4.1-alpha.1), and restart DeepSeek Harness after installing.

## Fonts

> Anthropic Sans, Anthropic Serif and Anthropic Mono have no public release; this repository only offers personal-study [copies](https://github.com/catcatvar/dsh-claude-style-hb/tree/master/packages/assets/src/fonts/anthropic).

To enable them, install the `.ttf` files on your system, or copy them into `$DSH_HOME/dsh-claude-style-hb/fonts/` and reload the page.

## Documentation

| Document | Contents |
| --- | --- |
| [Architecture](https://github.com/catcatvar/dsh-claude-style-hb/blob/master/docs/ARCHITECTURE.md) | Repository layout, engine and half boundaries, cross-module invariants |
| [Design tokens](https://github.com/catcatvar/dsh-claude-style-hb/blob/master/docs/STYLE.md) | Palette, typography, shape, motion and layer rules |
| [Architecture decisions](https://github.com/catcatvar/dsh-claude-style-hb/blob/master/docs/adr/README.md) | One page per direction: background, decision, consequences, revisiting conditions |
| [Plugin API](docs/PLUGIN_API.md) | Model and provider badges, home heatmap, waiting indicator, composer styles and on-demand appearance notifications |
| [Changelog](docs/CHANGELOG.md) | Version history |
| [Contributing](https://github.com/catcatvar/dsh-claude-style-hb/blob/master/CONTRIBUTING.md) | Contribution flow and change-fragment format |

## License

Except where otherwise stated, this repository is licensed under MIT (see [LICENSE](LICENSE)).

The Sodium rendering engine is licensed under the [PolyForm Shield License 1.0.0](packages/client/src/features/sodium/LICENSE). Third-party code and asset notices are listed in [THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md).

## Acknowledgements

- "Sodium" (钠) is named after Minecraft's [Sodium](https://github.com/CaffeineMC/sodium) rendering mod; this plugin is not affiliated with it.
- The message navigator follows SherUnlocked-4869's [dsh-plugin-msg-nav](https://github.com/SherUnlocked-4869/dsh-plugin-msg-nav) (MIT).
- The animation frames of Deepy the pixel whale come from the Deepy whale theme pack drawn by calmly-eating-bugs ([@wp3171216237](https://github.com/wp3171216237)), and ship with the plugin by the author's permission; GIFs of all 20 animations are in [docs/gifs/](https://github.com/catcatvar/dsh-claude-style-hb/tree/master/docs/gifs).
- The whale girl pixel emoji set came with issue #224.
- The enhanced animations in the conversation area are modified from [dsh-chat-ux](https://github.com/alm-allen/dsh-chat-ux) (MIT).
- Clawd is a character of Anthropic. Its frames are not covered by the MIT license (see [LICENSE](LICENSE)). This plugin is an unofficial fan work, not affiliated with or endorsed by Anthropic.

## Related projects

> Want to import your Claude Code / Codex session history into DSH and keep the conversation going? Try the author's companion plugin [Nwflower/dsh-chat-import](https://github.com/Nwflower/dsh-chat-import).

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=catcatvar/dsh-claude-style-hb&type=Date)](https://star-history.com/#catcatvar/dsh-claude-style-hb&Date)
