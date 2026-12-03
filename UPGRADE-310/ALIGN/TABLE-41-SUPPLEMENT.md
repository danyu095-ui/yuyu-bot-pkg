# 表一补篇：41 件上游独有的「导出名 ＋ 我方近名候选」

**本件身份**：`TABLE-41-UPSTREAM-ONLY.md` 的补篇。**只补两栏能机械核的**，不替代盘核结论。

| 项 | 值 |
|---|---|
| 生成时刻 | 2026-11-30T12:32:39+0800 |
| 补的是什么 | ① 每件的顶层 export 名（看出它对外提供什么）② 我方 `src/<dir>` 下名字里含其词干的件（对等物候选） |
| **没补什么** | **「盘核结论」（解决什么／有没有害）—— 这一栏必须读实现，脚本给不出，任何脚本给的都只能算推测** |

## 逐件

| 件 | bytes | 顶层导出 | 我方近名候选（**只是候选，非对等证明**） | 能不能搬（第一层·机械） | 依据 |
|---|---|---|---|---|---|
| `client/agent-fork.js` | 5,468 | `installAgentForks` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/agent-terminals.js` | 1,330 | `watchAgentTerminals` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/bot-tasks.js` | 45,353 | `ACTIVE_TASK_STATUSES`, `DetailsTaskList`, `SidebarTaskPill`, `TASKS_CSS`, `TaskIslandPanel` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/changes-card.js` | 2,991 | `CHANGES_CSS`, `ChangesCard` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/command-actions.js` | 2,869 | `SCHEDULED_TASK`, `commandEntries`, `installCommandActions` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/connection-feedback.js` | 2,680 | `CONNECTING_MIN_VISIBLE_MS`, `CONNECTION_GRACE_MS`, `RECOVERY_CONFIRMATION_MS`, `createConnectionFeedback` | **无** | 要先补：合并常量 | 无撞名/无缺依赖；但 `RECOVERY_CONFIRMATION_MS`/`CONNECTING_MIN_VISIBLE_MS` 与 settings-shell.js:39/:40 重复且在用，不可整件照搬 |
| `client/draft-keep.js` | 4,956 | `chatOfSession`, `forgetKeptFiles`, `keepDraft`, `pruneDrafts`, `takeDraft` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/file-save.js` | 1,919 | `SaveFileAction` | **无** | 要先补依赖 | 缺 file-target.js（在 41 件内）＋ `../shared/file-chunks.js` 我方无 |
| `client/file-target.js` | 734 | `presentedFileTarget` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/group-search.js` | 9,917 | `GroupSearch` | **无** | 要先补路由+依赖 | `group-search` 路由我方 channel.js 无（上游 channel.js:361 有）＋ 依赖 search-text.js 缺 |
| `client/mark-flight.js` | 8,241 | `FLIGHT_ENDS`, `INTENT_MS`, `createFlight`, `flightBox`, `flightEnd` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/mention-source.js` | 477 | `fileMentionSource` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/motion-rest.js` | 5,138 | `REST_MS`, `installMotionRest` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/notifications.js` | 4,628 | `NotificationWatcher`, `NotificationsRow`, `changeNotify`, `isMuted`, `toggleMuted` | **无** | 要先补依赖 | 缺 notify.js（在 41 件内） |
| `client/notify.js` | 5,605 | `NOTIFY_KEY`, `badgeOf`, `noticeText`, `notificationRows`, `notifyKind` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/opening.js` | 4,202 | `OPENING_CSS`, `OPENING_WAIT_MS`, `OpeningCover`, `bindOpeningWait`, `openingModel` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/overlay-boundary.js` | 1,843 | `OverlayBoundary` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/paste-card.js` | 12,501 | `PASTE_CSS`, `PASTE_LIMIT`, `PasteCard`, `PasteDock`, `PasteGuard` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/phone-browser.js` | 457 | `browserPairingUrl` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/polling.js` | 1,785 | `POLL_MAX_MS`, `needsIdleSample`, `pollDelay` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/reading.js` | 10,743 | `ReplyGuide`, `fillsBand`, `followScroll`, `headingsIn`, `outlineOf` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/skin.js` | 8,041 | `MIN_SKIN_ALPHA`, `SKIN_VARIABLES`, `alphaOf`, `contrastRatio`, `over` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由；`over` 命 63 件属通用形态，不影响搬运 |
| `client/task-board.js` | 7,878 | `TASK_CSS`, `TaskBoard` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/text-annotation.js` | 9,999 | `ANNOTATION_CSS`, `TextSelectionAction`, `annotatedMessage`, `annotationKey`, `insertAnnotation` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `client/user-text-rule.js` | 2,017 | `BOT_MENTION_ID`, `botMentionRule`, `installBotMentionRule` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/agent-commands.js` | 8,362 | `install` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/bot-tasks.js` | 67,908 | `install` | **无** | 要先补依赖 | 缺 threads.js（在 41 件内） |
| `host/builtin-packs.js` | 1,061 | `BUILTIN_PACKS`, `install` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/changes.js` | 3,680 | `install` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/claims.js` | 4,656 | `announcesWork`, `claimsFor`, `fileRefs`, `missingFileRefs` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/entry.js` | 337 | `inject`, `name` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/group-search.js` | 2,456 | `searchGroupBook` | **无** | 要先补依赖 | 缺 search-text.js（在 41 件内） |
| `host/issue-report.js` | 6,352 | `PUBLISH_ISSUE`, `install` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/manual-skills.js` | 1,533 | `install`, `manualDirectory`, `manualProvider` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/remote.js` | 7,256 | `RPC_NAMESPACE`, `createRemoteService`, `install`, `plain` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/search-text.js` | 796 | `searchTextFor` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/secrets-crypto.js` | 6,691 | `MAX_PASSPHRASE`, `MIN_PASSPHRASE`, `PASSPHRASE_ENV`, `PASSPHRASE_FILE_ENV`, `SECRETS_ENCRYPTED_VERSION` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/services.js` | 580 | `serviceOf` | `deepseek-services.js` | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/tasks.js` | 11,262 | `blockedLine`, `install`, `openTasksOf`, `pastTasksOf` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/threads.js` | 6,157 | `ACTIVE_TASK_STATUSES`, `activeTasksOf`, `currentSession`, `isActiveTask`, `isTaskSession` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |
| `host/tool-schema.js` | 2,683 | `plainToolSchema` | **无** | 可搬 | 无撞名/无缺依赖/无碰冻结/无缺路由 |

## 一条可以直接用的结论

**我方近名候选为「无」的 40 件**——这些是上游有、我方连名字相近的都没有的，**按宗旨一必须整件搬**：

`client/agent-fork.js`　`client/agent-terminals.js`　`client/bot-tasks.js`　`client/changes-card.js`　`client/command-actions.js`　`client/connection-feedback.js`　`client/draft-keep.js`　`client/file-save.js`　`client/file-target.js`　`client/group-search.js`　`client/mark-flight.js`　`client/mention-source.js`　`client/motion-rest.js`　`client/notifications.js`　`client/notify.js`　`client/opening.js`　`client/overlay-boundary.js`　`client/paste-card.js`　`client/phone-browser.js`　`client/polling.js`　`client/reading.js`　`client/skin.js`　`client/task-board.js`　`client/text-annotation.js`　`client/user-text-rule.js`　`host/agent-commands.js`　`host/bot-tasks.js`　`host/builtin-packs.js`　`host/changes.js`　`host/claims.js`　`host/entry.js`　`host/group-search.js`　`host/issue-report.js`　`host/manual-skills.js`　`host/remote.js`　`host/search-text.js`　`host/secrets-crypto.js`　`host/tasks.js`　`host/threads.js`　`host/tool-schema.js`

**其余 1 件有近名候选**：不代表功能相同，只是「我方可能有一块相近的实现」，这些要先比再决定整件搬还是合并。

## 生成命令（可复跑，跨机器一致）

```
U=/Volumes/yudan/yuyu-src/dsbot-0310            # 上游仓根（ls-tree 路径不带 ds-bot/ 前缀）
W=/Volumes/yudan/yuyu-src/work/settings-align-20261130
A=/Users/macmini/.dsh/bot/workspace/UPGRADE-310/ALIGN

# ① 41 件清单（从表一第 38–78 行机器提取，不手抄）
sed -n '38,78p' $A/TABLE-41-UPSTREAM-ONLY.md | grep -oE '`(client|host)/[a-z0-9-]+\.js`' | tr -d '`' > $A/_items.txt
wc -l < $A/_items.txt          # 必须 41

# ② 逐件顶层导出名 ＋ 近名候选（本表主栏）
python3 $A/_eq_scan.py         # 读 _items.txt，git show v0.3.10:ds-bot/src/<area>/<件> 取 export

# ③ 能不能搬：撞名／缺依赖／碰冻结／缺路由
python3 $A/_move_scan.py       # 撞名＝我方 src/<area> 同名件存在性；依赖＝from './x' 且我方缺；冻结＝10 件名单交集
python3 $A/_route_need.py      # 件内 kebab 字面量 ∩ 我方 channel.js 缺失 case（19 条）
python3 $A/_ext_dep.py         # from '../xxx/yyy.js' 子目录依赖在我方是否存在

# ④ 正对照（否定结论必须带）：同一查法在已知存在的对象上必须命中
grep -oE "case '[a-z0-9-]+'" $W/src/host/channel.js | sort -u | wc -l     # 我方 case 总数
grep -c "'/mcp'" $W/src/host/mcp-server.js                                 # ≥1，证路线正则可用
```

**三个机械口径（写死，防各人各解）**

```
撞名      我方 src/<area>/<同名件> 存在 → 撞名。41 件全部为「上游独有」，撞名恒为 0（表一已证）
缺依赖    只认 `from './x.js'` 与 `from '../<子目录>/x.js'`；我方缺即「要先补 X」
缺路由    只认件内 kebab 字面量 ∩ 我方 src/host/channel.js 的 case 集合；不认「读实现才看得出」的路由
碰冻结    只认文件名与那 10 件相同；不同名即 0（import 关系不算碰，按宗旨四覆盖才算）
```

## 能不能搬：三值统计（第一层，2026-11-30T12:53:46 采样）

| 三值 | 件数 | 件 |
|---|---|---|
| **可搬** | **35** | 除下列 6 件外的其余 35 件 |
| **要先补依赖** | **4** | `client/file-save.js`（缺 `file-target.js` ＋ `../shared/file-chunks.js` 我方无）｜`client/notifications.js`（缺 `notify.js`）｜`host/bot-tasks.js`（缺 `threads.js`）｜`host/group-search.js`（缺 `search-text.js`） |
| **要先补路由＋依赖** | **1** | `client/group-search.js`（`group-search` 路由我方 `channel.js` 无，上游在 `channel.js:361`） |
| **要先补：合并常量** | **1** | `client/connection-feedback.js`（两常量与 `settings-shell.js:39/:40` 重复且在用，不可整件照搬） |
| **不可搬** | **0** | — |

**两条要单独拎出来的事实**

```
① 我方 channel.js 比上游少 19 条 case：agent-chat｜bot-stop-task｜bot-task-read｜bot-task-send｜changes-check
   ｜file-download｜group-relay-replies｜group-search｜markdown-image｜provider-models-save｜room-todo
   ｜schedule-pause｜secret-decrypt｜secret-encrypt｜secret-store｜secret-unlock｜stop-agent｜task-cancel｜task-note
   41 件里只有 client/group-search.js 用到了其中一条（group-search）；其余 18 条不在本表范围，登记给阶段 3
② `../shared/file-chunks.js` 我方没有：这是 client/file-save.js 的唯一外部缺口，落它之前必须先搬这一件
   （它不在 41 件里，属 41 件之外的新缺口，须单独报）
```

**本栏只回答「能不能搬」，不回答「该不该搬、搬了会不会坏」**——后者是宗旨二第二层，逐批落盘前过，不在表里。
