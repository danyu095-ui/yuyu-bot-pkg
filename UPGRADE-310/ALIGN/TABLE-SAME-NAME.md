# 表三 同名件 170 件：相同 / 不同 对照

**本件身份**：阶段 1 交付物之一。只做**同或不同**的判定，**不判「该不该跟上」**——那是阶段 3 的活。

| 项 | 值 |
|---|---|
| 生成时刻 | 2026-11-30T12:27:52+0800 |
| 基准对照 | 本表全部数字钉 `HEAD = f2c5ea8`：同名 **170**（client 108 ＋ host 62）。`base 1910cab` 上为 **164**（103＋61），差 6 ＝ 已落的 6 件。**不同 135 是真比出来的，不是估的** |
| 判法 | 只比 sha256：相同＝逐字节同；不同＝sha 不同（**bytes 与行数相同也照样算不同**，等长替换只有 sha 抓得住） |

## `src/client` 同名 108 件：相同 27 ／ 不同 81

**逐字节相同（无需动作，27 件）**：

`agent-new.js`　`api.js`　`at-menu.js`　`avatar-library.js`　`bot-model-batch.js`　`bot-models-page.js`　`browser-overlap.js`　`btw-model.js`　`card-hold.js`　`connector-marks.js`　`dsh-offer.js`　`dsh-primitives.js`　`exchange.js`　`folder-menu.js`　`handoff-card.js`　`header-navigation.js`　`kept-private.js`　`mcp-page.js`　`open-window.js`　`permission-picker.js`　`read-page.js`　`right-panel.js`　`services-settings.js`　`settings-preferences.js`　`shared-map.js`　`turn-reasoning.js`　`usage-data.js`

**不同（阶段 3 逐件判，81 件）**：

`about.js`　`activity-row.js`　`agent-badge.js`　`agent-cards.js`　`agent-logos.js`　`agent-routes.js`　`approval-notices.js`　`bot-browsers.js`　`bot-draft.js`　`bot-settings.js`　`browser-pane.js`　`browser-settings.js`　`btw.js`　`capability-settings.js`　`cell-empty.js`　`cells.js`　`characters.js`　`composer.js`　`computer.js`　`connectors-page.js`　`connectors.js`　`context-menu.js`　`create-bot.js`　`details-drawer.js`　`diagnostics.js`　`enter-key.js`　`enter-steer.js`　`feedback.js`　`fold.js`　`frame-layout.js`　`frame-watch.js`　`goal.js`　`group-settings.js`　`header.js`　`i18n.js`　`icons.js`　`im-page.js`　`index.js`　`inks.js`　`learning-card-model.js`　`learning-card.js`　`local-agents-page.js`　`mark.js`　`member-status.js`　`memory-panel.js`　`model-menu.js`　`motion.js`　`new-chat.js`　`open-listed.js`　`overlay-hooks.js`　`overlays.js`　`palette.js`　`phone-page.js`　`popup-ownership.js`　`providers-page.js`　`questions.js`　`queue-dock.js`　`schedules.js`　`secret-card.js`　`settings-overview.js`　`settings-palette.js`　`settings-shell.js`　`settings-tour.js`　`settings.js`　`side-chat.js`　`side-model.js`　`sidebar.js`　`sources.js`　`speech-playback.js`　`speech.js`　`storage.js`　`styles.js`　`surface.js`　`team-actions.js`　`text.js`　`themes.js`　`turn-error.js`　`usage-page.js`　`user-message.js`　`voice.js`　`widget-cell.js`

## `src/host` 同名 62 件：相同 8 ／ 不同 54

**逐字节相同（无需动作，8 件）**：

`avatar.js`　`files.js`　`mcp-server.js`　`memory-pending.js`　`office-skills.js`　`preview-worker.js`　`preview.js`　`time-context.js`

**不同（阶段 3 逐件判，54 件）**：

`agents.js`　`approvals.js`　`avatar-library.js`　`browser-plugins.js`　`browser.js`　`btw.js`　`capabilities.js`　`channel.js`　`chat-index.js`　`constants.js`　`deepseek-services.js`　`delivery.js`　`diagnostics.js`　`dsh-update.js`　`feed.js`　`folders.js`　`goal-skills.js`　`goals.js`　`groups.js`　`handoffs.js`　`home-lock.js`　`images.js`　`learning.js`　`ledger.js`　`links.js`　`memory-copy.js`　`memory-entries.js`　`memory-review.js`　`memory-search.js`　`memory-tidy.js`　`memory.js`　`mobile.js`　`models.js`　`parts.js`　`permissions.js`　`phone.js`　`privacy.js`　`prompt.js`　`providers.js`　`requests.js`　`resume.js`　`roster.js`　`schedules.js`　`secrets.js`　`side.js`　`steer.js`　`steward.js`　`store.js`　`text.js`　`thinking.js`　`tools.js`　`turns.js`　`update.js`　`usage.js`

## 合计

| 项 | 数 |
|---|---|
| 同名件 | 170 |
| 逐字节相同 | **35** |
| 不同 | **135** |

**一条必须先说清的**：这 135 件「不同」里，**大部分是我们自己的改动**（我们的 5.x fork 主战场），不是上游领先。**阶段 3 判「跟不跟」，判据是「上游这个改动解决什么、对我们有没有害」，不是「谁新跟谁」**——照「上游新就跟」的做法，会把我们自己的改动整片抹掉。

## 生成命令（可复跑）

```
U=/Volumes/yudan/yuyu-src/dsbot-0310              # 上游仓根；ls-tree 路径不带 ds-bot/ 前缀
W=/Volumes/yudan/yuyu-src/work/settings-align-20261130
A=/Users/macmini/.dsh/bot/workspace/UPGRADE-310/ALIGN

# ① 两侧同名件清单（三类各一套，comm 三向）
git -C $U ls-tree -r --name-only v0.3.10 | grep -E 'src/client/[^/]+\.js$' | sed 's|.*/||' | sort > $A/_up_c.txt
git -C $U ls-tree -r --name-only v0.3.10 | grep -E 'src/host/[^/]+\.js$'   | sed 's|.*/||' | sort > $A/_up_h.txt
ls $W/src/client/*.js | xargs -n1 basename | sort > $A/_my_c.txt
ls $W/src/host/*.js   | xargs -n1 basename | sort > $A/_my_h.txt
comm -12 $A/_up_c.txt $A/_my_c.txt > $A/_same_c.txt      # 同名 client
comm -12 $A/_up_h.txt $A/_my_h.txt > $A/_same_h.txt      # 同名 host
wc -l < $A/_same_c.txt ; wc -l < $A/_same_h.txt          # 须 108 / 62

# ② 逐件比 sha256（不许经 $(...) 内联；必须 git show 落临时件再算）
while read f; do
  git -C $U show v0.3.10:ds-bot/src/client/$f > /tmp/_u.js
  /bin/cp -p "$W/src/client/$f" /tmp/_m.js
  us=$(shasum -a 256 /tmp/_u.js | cut -d' ' -f1); ms=$(shasum -a 256 /tmp/_m.js | cut -d' ' -f1)
  [ "$us" = "$ms" ] && echo "SAME  client/$f $us" || echo "DIFF  client/$f $us $ms"
done < $A/_same_c.txt > $A/_cmp_c.txt
# host 同法，把 client 换成 host；两文件计数即表三的 35 / 135
grep -c '^SAME' $A/_cmp_c.txt $A/_cmp_h.txt
grep -c '^DIFF' $A/_cmp_c.txt $A/_cmp_h.txt
```

**正对照（否定结论必须带）**：同一 `shasum -a 256` 在同一个文件上跑两次必须同值；`cmp -s /tmp/_u.js /tmp/_m.js` 与 sha 结论必须一致。今天验收岗用 `cmp` 复核抽样六件（3 相同 3 不同），与本表逐件结论一致。

**一条口径**：`SAME` 只表示两侧 sha256 逐位相同；`DIFF` 不表示上游更新，**只表示不同**。「谁新谁旧、跟不跟」属阶段 3，不在本表。
