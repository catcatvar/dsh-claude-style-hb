<div align="center">

# DSH Claude Style

**为 DeepSeek Harness 复刻 Claude Code Desktop 风格与交互体验的主题插件。**

> **你的下一个 Claude Code Desktop，何必是 Claude Code。**

[![简体中文](https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-red.svg)](README.md)
[![English](https://img.shields.io/badge/lang-English-blue.svg)](README.en.md)
[![version](https://img.shields.io/npm/v/dsh-claude-style-hb?style=flat&label=version&color=D97757)](https://www.npmjs.com/package/dsh-claude-style-hb)
[![downloads](https://img.shields.io/npm/dm/dsh-claude-style-hb?style=flat&label=downloads&color=D97757)](https://www.npmjs.com/package/dsh-claude-style-hb)
[![GitHub stars](https://img.shields.io/github/stars/catcatvar/dsh-claude-style-hb?style=flat&label=%E2%98%85&color=08C)](https://github.com/catcatvar/dsh-claude-style-hb)

</div>

## 预览

在插件设置的「主题风格」中切换 Claude 与 DeepSeek 风格，明暗外观跟随系统。外观设置内置 Claude、DeepSeek、羊皮纸、森林、暮色、蔷薇六套配色预设，支持修改预设，或新建、复制、重命名与删除配色方案。

在提供对应原生扩展点的宿主上，首页问候标题、工作区远程执行机标记与自绘模型座位的官方团队图标优先使用宿主原生插槽；搜索结果中的插件扩展分组与自定义条目可直接打开对应分组详情。宿主支持删除预留时，已归档会话删除先持有写锁再移除存储与归档，不支持删除的存储后端（如 SQLite）会明确提示并保留会话。未声明这些能力的旧版宿主继续使用原有实现。

### Claude

<table>
  <tr>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/claude-home-light.png" alt="Claude 风格编程首页（浅色）" /></td>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/claude-home-dark.png" alt="Claude 风格编程首页（深色）" /></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/claude-conversation-light.png" alt="Claude 风格对话界面（浅色）" /></td>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/claude-conversation-dark.png" alt="Claude 风格对话界面（深色）" /></td>
  </tr>
</table>

> 编程首页（上），对话界面（下）；浅色在左，深色在右。

### DeepSeek

<table>
  <tr>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/deepseek-home-light.png" alt="DeepSeek 风格编程首页（浅色）" /></td>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/deepseek-home-dark.png" alt="DeepSeek 风格编程首页（深色）" /></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/deepseek-conversation-light.png" alt="DeepSeek 风格对话界面（浅色）" /></td>
    <td align="center" width="50%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/screenshots/deepseek-conversation-dark.png" alt="DeepSeek 风格对话界面（深色）" /></td>
  </tr>
</table>

> 输入框上沿站着像素小鲸鱼 Deepy，以下展示八种代表性状态：

<table>
  <tr>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/idle.gif" width="120" alt="空闲" /><br />空闲</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/thinking.gif" width="120" alt="思考" /><br />思考</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/typing.gif" width="120" alt="写回答、调用工具" /><br />写回答、调用工具</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/conducting.gif" width="120" alt="指挥子代理" /><br />指挥子代理</td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/notification.gif" width="120" alt="等你操作" /><br />等你操作</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/error.gif" width="120" alt="失败" /><br />失败</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/happy.gif" width="120" alt="完成" /><br />完成</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/catcatvar/dsh-claude-style-hb/master/docs/gifs/sleeping.gif" width="120" alt="睡着" /><br />睡着</td>
  </tr>
</table>

## 本地角色包

在「外观 → 吉祥物」导入目录或 ZIP，即可固定本地角色或按模型切换。角色包复用现有场景，支持默认动作轮播、往返帧、选段、统一基准身高和可选音效。插件不捆绑第三方角色素材，也不执行包内代码。制作格式与存储说明见[本地角色包](docs/MASCOT-PACKS.md)。

## 新增特性

以下功能是 `catcatvar/dsh-claude-style-hb` 在上游主题基础上增加的，开关都在设置页里，默认不打扰。

### 提示词暂存与润色

- **提示词暂存**：`Ctrl/Cmd+S` 把当前草稿收起来并清空输入框；输入框空着时再按一次，把最新一条取回并聚焦。按会话分开存放，每个会话保留最近 10 条，只存文字，存在浏览器本地。输入框工具栏上有同名按钮，悬停会展开已暂存的草稿列表，点某一条直接放回输入框。
- **提示词润色**：`Ctrl/Cmd+Shift+P` 借宿主已配置的模型把草稿改写一遍，再按一次换回原文。风格可选自然表达、要点清单、开发任务。改写在宿主半边完成，模型与凭据不出宿主。

### 提示音管理

会话结束、等待你批准、模型向你提问三个时刻各自选音色并可试听，另有统一的触发时机（关闭 / 仅未聚焦 / 始终）与音量滑杆。

### 任务栏未读角标

Windows 任务栏图标上显示等待你处理的会话数量，可选颜色与大小。由宿主半边绘制。

### 侧栏筛选

工作区标题行上有三枚筛选按钮：只看收藏（星标）、只看未读（信封）、只看自动任务（时钟）。同一时刻只生效一枚，各自可在设置里单独关闭。

- 只看未读时，点开的会话不会立刻从列表消失，而是按「点开后保留」设置的时长（默认 3 分钟，可调至 30 分钟或立刻消失）继续列出。
- 筛选在收起的工作区上也能保留含符合条件会话的工作区分组。

### 收藏夹

在侧边栏顶部列出已收藏的会话，可直接给它们下达任务。

### 外观细节

- **工作区文件夹图标**：开启后侧栏每个工作区行前面显示宿主原本的文件夹图标，悬停时也保留；默认关闭，只显示当前工作区那一个。
- **进行中动效颜色**：设置 → 动效里可指定进行中对话的圆环与呼吸点颜色，留空跟随主题。

## 安装

在官方插件页添加包名，或通过终端安装：

```
dsh-claude-style-hb
```

```bash
dsh plugin --profile web add dsh-claude-style-hb                    # npm 包（推荐）
dsh plugin --profile web add catcatvar/dsh-claude-style-hb#dist      # GitHub 发布分支
```

也可从[插件市场](https://github.com/dsh-market/dsh-market)或 dsh-web-all 皮肤中心安装。同一时刻只启用一个主题；需要 dsh ≥ 0.4.0-rc.2（已在 0.4.0-rc.2 与 0.4.1-alpha.1 上验证），安装后重启 DeepSeek Harness。

## 字体

> Anthropic Sans、Anthropic Serif 与 Anthropic Mono 未公开发行；本仓库仅提供仅供个人研究使用的[副本](https://github.com/catcatvar/dsh-claude-style-hb/tree/master/packages/assets/src/fonts/anthropic)。

启用方式二选一：安装进操作系统，或将 `.ttf` 文件复制到 `$DSH_HOME/dsh-claude-style-hb/fonts/` 后刷新页面。

## 文档

| 文档 | 说明 |
| --- | --- |
| [架构](https://github.com/catcatvar/dsh-claude-style-hb/blob/master/docs/ARCHITECTURE.md) | 仓库结构、引擎与两半边边界、跨模块不变量 |
| [设计令牌](https://github.com/catcatvar/dsh-claude-style-hb/blob/master/docs/STYLE.md) | 配色、字体、形状、动效与层级规则 |
| [架构决策](https://github.com/catcatvar/dsh-claude-style-hb/blob/master/docs/adr/README.md) | 方向性决策记录：背景、决定、后果与重审条件 |
| [插件接入](docs/PLUGIN_API.md) | 模型与供应商标签、首页热力图、等待动画、输入样式与按需外观通知 |
| [更新日志](docs/CHANGELOG.md) | 版本历史 |
| [贡献指南](https://github.com/catcatvar/dsh-claude-style-hb/blob/master/CONTRIBUTING.md) | 贡献流程与变更记录格式 |

## 许可

除特别说明，本仓库以 MIT 授权（见 [LICENSE](LICENSE)）。

钠（Sodium）渲染引擎以 [PolyForm Shield 1.0.0](packages/client/src/features/sodium/LICENSE) 授权。第三方代码与资源许可见 [THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md)。

## 鸣谢

- 「钠 / Sodium」取名致敬 Minecraft 的 [Sodium](https://github.com/CaffeineMC/sodium) 渲染优化模组，本插件与它无关。
- 消息导航参考 SherUnlocked-4869 的 [dsh-plugin-msg-nav](https://github.com/SherUnlocked-4869/dsh-plugin-msg-nav)（MIT）。
- Deepy 小鲸鱼的动画帧图来自 calmly-eating-bugs（[@wp3171216237](https://github.com/wp3171216237)）绘制的主题包，经作者授权随插件发布；全部 20 个动画的 GIF 见 [docs/gifs/](https://github.com/catcatvar/dsh-claude-style-hb/tree/master/docs/gifs)。
- 鲸娘像素表情来自 issue #224。
- 对话区的增强动效改自 [dsh-chat-ux](https://github.com/alm-allen/dsh-chat-ux)（MIT）。
- Clawd 是 Anthropic 的角色形象，其帧图不在 MIT 许可范围内（见 [LICENSE](LICENSE)）。本插件是非官方爱好者作品，与 Anthropic 没有关联。

## 友链

> 想把 Claude Code / Codex 等外部代理的会话历史导入 DSH 接着聊？推荐作者的另一个插件 [Nwflower/dsh-chat-import](https://github.com/Nwflower/dsh-chat-import)。

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=catcatvar/dsh-claude-style-hb&type=Date)](https://star-history.com/#catcatvar/dsh-claude-style-hb&Date)
