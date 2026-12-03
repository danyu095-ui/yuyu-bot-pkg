# 表一 上游独有 41 件逐件表

**本件身份**：阶段 1 交付物之一（全量账）。不是执行令，照它落盘前须另有派单。

| 项 | 值 |
|---|---|
| 生成时刻 | 2026-11-30T12:27:00+0800 |
| 上游基线 | `v0.3.10` = `d104d9ca18d69a35460f14e15dff4d553181433a`（`dsbot-0310` 仓；`v0.3.10` 是**轻量 tag**，`cat-file -t` 返回 `commit`） |
| 基准对照 | 本表全部数字钉 `HEAD = f2c5ea8`。同一算法在 `base 1910cab` 上为：上游独有 **47**（client 30 ＋ host 17）、我方独有 **10**（7＋3）、同名 **164**（103＋61）。**差 6 ＝ A 块搬入 1 件 ＋ D 块搬入 5 件**；拿 base 复算会得 47，表本身没错 |
| 我方基线 | worktree `/Volumes/yudan/yuyu-src/work/settings-align-20261130`，HEAD `f2c5ea8` |
| 口径 | 只数**顶层** `.js`：`src/client/*.js` 与 `src/host/*.js`，不含子目录 |

```
# 生成命令（四条，全部原样可复跑）
git -C $U ls-tree -r --name-only v0.3.10 | grep -E 'src/client/[^/]+\.js$' | sed 's|.*/||' | sort > _up_c.txt
git -C $U ls-tree -r --name-only v0.3.10 | grep -E 'src/host/[^/]+\.js$'   | sed 's|.*/||' | sort > _up_h.txt
ls $W/src/client/*.js | xargs -n1 basename | sort > _my_c.txt
ls $W/src/host/*.js   | xargs -n1 basename | sort > _my_h.txt
# 上游独有 comm -23 ｜ 我方独有 comm -13 ｜ 同名 comm -12
```

**一处必须记的坑**：`git ls-tree` 的路径**不带** `ds-bot/` 前缀（仓根就是 `/Volumes/yudan/yuyu-src/dsbot-0310`），但 `git show v0.3.10:<path>` 在 `-C <仓根>/ds-bot` 下执行时 git 会自动补 `ds-bot/` 前缀。**同一个路径两种写法各自都对，混用则一条命令全空、看起来像「上游没这个文件」**——我第一次就栽在这，`comm` 输出「我方独有 115」全部文件。

## 一 全量账

| 目录 | 上游 | 我方 | 上游独有 | 我方独有 | 同名 | 算术校验 |
|---|---|---|---|---|---|---|
| `src/client` | 133 | 115 | **25** | **7** | 108 | 133−115 ＝ 18 ＝ 25−7 ✅ |
| `src/host` | 78 | 65 | **16** | **3** | 62 | 78−65 ＝ 13 ＝ 16−3 ✅ |
| 合计 | 211 | 180 | **41** | **10** | 170 | 211−180 ＝ 31 ＝ 41−10 ✅ |

## 二 41 件逐件表

列义：`上游三数`=bytes／行数／sha256 前 8；`本地依赖`=该件 `from './x'` 的件名；`依赖缺口`=我方 `src/<dir>/` 下没有的那几个；`对等物`=我方有没有功能相近的件（**按文件名与关键词比对，非功能等价证明**）；填法见第五节，只写**命中件名＋命中词**，不写「等价／不等价」。

| # | 件 | 上游 bytes | 行 | sha8 | 本地依赖 | 依赖缺口 | 零依赖 | 对等物 |
|---|---|---|---|---|---|---|---|
| 1 | `client/agent-fork.js` | 5,468 | 140 | `66c4b46f` | storage.js | — |  | 名关键词 `agent`→agent-badge.js 等7件 |
| 2 | `client/agent-terminals.js` | 1,330 | 32 | `ded4a0f5` | — | — | 是 | 名关键词 `agent`→agent-badge.js 等7件 |
| 3 | `client/bot-tasks.js` | 45,353 | 791 | `050b20af` | cells.js, dsh-primitives.js, enter-key.js, i18n.js, icons.js, inks.js, mark.js, motion.js, text.js | — |  | **无候选** |
| 4 | `client/changes-card.js` | 2,991 | 50 | `cd115daf` | i18n.js, icons.js | — |  | **无候选** |
| 5 | `client/command-actions.js` | 2,869 | 71 | `933c949f` | i18n.js, icons.js | — |  | 名关键词 `actions`→team-actions.js |
| 6 | `client/connection-feedback.js` | 2,680 | 115 | `356d8841` | — | — | 是 | `CONNECTING_MIN_VISIBLE_MS`→settings-shell.js，`RECOVERY_CONFIRMATION_MS`→settings-shell.js |
| 7 | `client/draft-keep.js` | 4,956 | 109 | `e51d6f5f` | storage.js, text.js | — |  | 名关键词 `draft`→bot-draft.js |
| 8 | `client/file-save.js` | 1,919 | 37 | `4a916d86` | api.js, file-target.js, i18n.js | file-target.js |  | 名关键词 `file`→files.js |
| 9 | `client/file-target.js` | 734 | 13 | `685385aa` | — | — | 是 | 名关键词 `file`→files.js |
| 10 | `client/group-search.js` | 9,917 | 194 | `5c3867fa` | api.js, i18n.js, icons.js, overlay-hooks.js, text.js | — |  | 名关键词 `group`→group-settings.js 等2件 |
| 11 | `client/mark-flight.js` | 8,241 | 173 | `6b759b37` | — | — | 是 | 名关键词 `mark`→connector-marks.js 等2件 |
| 12 | `client/mention-source.js` | 477 | 9 | `4745b407` | — | — | 是 | 名关键词 `source`→sources.js |
| 13 | `client/motion-rest.js` | 5,138 | 138 | `f2bcb19f` | — | — | 是 | 名关键词 `motion`→motion.js |
| 14 | `client/notifications.js` | 4,628 | 106 | `af143ef9` | bot-settings.js, i18n.js, notify.js | notify.js |  | **无候选** |
| 15 | `client/notify.js` | 5,605 | 124 | `a0e889a0` | i18n.js | — |  | `badgeOf`→agent-badge.js 等2件，`noticeText`→groups.js 等2件 |
| 16 | `client/opening.js` | 4,202 | 92 | `80b6a844` | i18n.js, icons.js, mark.js | — |  | **无候选** |
| 17 | `client/overlay-boundary.js` | 1,843 | 50 | `6971eab1` | diagnostics.js, i18n.js | — |  | 名关键词 `overlay`→overlay-hooks.js 等2件 |
| 18 | `client/paste-card.js` | 12,501 | 222 | `64613d5a` | i18n.js, icons.js | — |  | **无候选** |
| 19 | `client/phone-browser.js` | 457 | 9 | `a531fddb` | — | — | 是 | 名关键词 `phone`→phone-page.js 等2件 |
| 20 | `client/polling.js` | 1,785 | 36 | `e1829dcb` | — | — | 是 | **无候选** |
| 21 | `client/reading.js` | 10,743 | 215 | `5b2d65f9` | i18n.js, icons.js, motion.js | — |  | **无候选** |
| 22 | `client/skin.js` | 8,041 | 159 | `4dfc0e81` | — | — | 是 | `over` 命中63件（通用形态，不计）→ 视同无候选 |
| 23 | `client/task-board.js` | 7,878 | 124 | `ed3cf955` | i18n.js, mark.js, text.js | — |  | **无候选** |
| 24 | `client/text-annotation.js` | 9,999 | 156 | `5bd7ebc9` | i18n.js, motion.js | — |  | 名关键词 `text`→context-menu.js 等4件 |
| 25 | `client/user-text-rule.js` | 2,017 | 47 | `ad5b5ea3` | — | — | 是 | 名关键词 `user`→user-message.js |
| 26 | `host/agent-commands.js` | 8,362 | 157 | `d145d311` | — | — | 是 | 仅通用名 `install`（56 件，低信息量） |
| 27 | `host/bot-tasks.js` | 67,908 | 1445 | `07701ae8` | constants.js, folders.js, links.js, text.js, threads.js, tools.js, turns.js | threads.js |  | 仅通用名 `install`（56 件，低信息量） |
| 28 | `host/builtin-packs.js` | 1,061 | 24 | `6a0921b6` | — | — | 是 | 仅通用名 `install`（56 件，低信息量） |
| 29 | `host/changes.js` | 3,680 | 90 | `263c61c3` | — | — | 是 | 仅通用名 `install`（56 件，低信息量） |
| 30 | `host/claims.js` | 4,656 | 90 | `0c149af0` | links.js | — |  | **无候选** |
| 31 | `host/entry.js` | 337 | 4 | `444702f3` | — | — | 是 | 仅通用名 `inject`／`name`（124 件，低信息量） |
| 32 | `host/group-search.js` | 2,456 | 57 | `f8622a68` | search-text.js | search-text.js |  | 名关键词 `group`→group-settings.js 等2件 |
| 33 | `host/issue-report.js` | 6,352 | 120 | `d39b93a1` | diagnostics.js, tools.js | — |  | 仅通用名 `install`（56 件，低信息量） |
| 34 | `host/manual-skills.js` | 1,533 | 43 | `1680ea7a` | — | — | 是 | 仅通用名 `install`（56 件，低信息量） |
| 35 | `host/remote.js` | 7,256 | 193 | `67cb8a1e` | — | — | 是 | 仅通用名 `install`／`plain`（56 件，低信息量） |
| 36 | `host/search-text.js` | 796 | 27 | `599a1d76` | — | — | 是 | 名关键词 `search`→memory-search.js |
| 37 | `host/secrets-crypto.js` | 6,691 | 146 | `c8f36974` | — | — | 是 | 名关键词 `secrets`→secrets.js |
| 38 | `host/services.js` | 580 | 15 | `21e0a3d0` | — | — | 是 | 名关键词 `services`→services-settings.js 等2件 |
| 39 | `host/tasks.js` | 11,262 | 212 | `8b76fb15` | tools.js | — |  | 仅通用名 `install`（56 件，低信息量） |
| 40 | `host/threads.js` | 6,157 | 115 | `e93710ea` | — | — | 是 | **无候选** |
| 41 | `host/tool-schema.js` | 2,683 | 54 | `092b8b6c` | — | — | 是 | 名关键词 `tool`→tools.js |

## 三 三条即时可用的结论

**① 零本地依赖 21 件**——落盘不牵连任何别的件，可作第一批：

　`client/agent-terminals.js`　`client/connection-feedback.js`　`client/file-target.js`　`client/mark-flight.js`　`client/mention-source.js`　`client/motion-rest.js`　`client/phone-browser.js`　`client/polling.js`　`client/skin.js`　`client/user-text-rule.js`　`host/agent-commands.js`　`host/builtin-packs.js`　`host/changes.js`　`host/entry.js`　`host/manual-skills.js`　`host/remote.js`　`host/search-text.js`　`host/secrets-crypto.js`　`host/services.js`　`host/threads.js`　`host/tool-schema.js`

**② 依赖缺口 4 件**——它们 import 的件本身也在 41 件之内，**必须同批落，先落被依赖的那一件**：

| 件 | 缺谁 | 缺的那件在不在 41 件里 |
|---|---|---|
| `client/file-save.js` | file-target.js | 在（file-target.js） |
| `client/notifications.js` | notify.js | 在（notify.js） |
| `host/bot-tasks.js` | threads.js | 在（threads.js） |
| `host/group-search.js` | search-text.js | 在（search-text.js） |

**③ 41 件里没有一件与「我方独有 7 件」同名**——冻结基线天然安全，覆盖风险只在 170 件同名件那一侧。

## 四 本表未含的（不许当已核）

```
① 功能是否重复：只按文件名与 import 比对，未逐件读实现 —— 「盘核结论」栏仍空、标 NOT_RUN
② 落盘后果：未跑过编译，任何一件落盘会不会撞名、撞路由，本表不回答
③ 对等物**等价性**：只写「命中件名＋命中词」，「功能等价／不等价」不在此栏判定（属宗旨二落盘前那一步）
```

## 五 对等物栏的填法（2026-11-30T12:47 补，采样时刻见下）

口径按小黑鱼定：**只做检索，不做判读**；命中写「命中件名＋命中词」，没命中写「无候选」。

```
① 顶层 export 名 → 我方 180 件（client 115 ＋ host 65）正文精确 `\b名\b` 匹配
② 文件名关键词 → 件名去 .js 后按 `-` 与驼峰切词，取长度 ≥ 4 的词在我方件名里匹配
③ 两者都未命中 → 无候选
通用名标记：install／name／inject／plain 这类宿主件标配导出名，命中照记但标「仅通用名」，
           并从「实质候选」计数里单列，避免「谁都有 install 所以家家都算有对等物」
```

**结果（41 件，2026-11-30T12:46:36 采样）**

| 档 | 件数 | 说明 |
|---|---|---|
| 专名命中（实质候选） | **3** | `connection-feedback.js`→`settings-shell.js`（`CONNECTING_MIN_VISIBLE_MS`／`RECOVERY_CONFIRMATION_MS`，同值同定义）；`notify.js`→`agent-badge.js`／`agent-routes.js`（`badgeOf`）＋`groups.js`／`mobile.js`（`noticeText`）；`skin.js`→`over` 63 件（通用形态，不计） |
| 仅通用名 | **9** | 全是 `install`／`inject`／`name`／`plain`，低信息量 |
| 仅文件名关键词 | **19** | 如 `file-save.js`→`host/files.js`、`secrets-crypto.js`→`host/secrets.js`、`services.js`→`host/deepseek-services.js` |
| 无候选 | **10** | `client/bot-tasks.js`／`changes-card.js`／`notifications.js`／`opening.js`／`paste-card.js`／`polling.js`／`reading.js`／`task-board.js`／`host/claims.js`／`host/threads.js` |

**正对照（否定结论必须带）**：同一脚本、同一目录、同一次运行里，`install` 在 `host/agent-commands.js` 等 9 件的命中全部命中（说明检索面确实覆盖到我方 180 件）；`over` 命中 63 件。因此上表 10 件「无候选」不是「查法失效」。

**脚本与中间产物**：`ALIGN/_eq_scan.py`、`ALIGN/_eq_scan.json`、`ALIGN/_items.txt`（41 行件名，从本表第 38–78 行机器提取）。

**一处实质发现（交给落盘卡，不由本表判）**：`connection-feedback.js` 的两个常量在我方 `settings-shell.js:39/:40` 已同值定义、且在 `:143/:151` 被使用；**这件若整件照搬会出现两份平行定义**，是 41 件里唯一明确不能整件照搬的实例。

**T3 那批不挡这一栏**：本栏按上述机械口径已完成，T3 的「解决什么／有没有害／要连带改哪几处」是另一栏（盘核结论），仍为 NOT_RUN。

