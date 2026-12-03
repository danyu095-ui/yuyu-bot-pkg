# 表二 我方独有 10 件冻结基线

**本件身份**：阶段 1 交付物之一。**这 10 件此后每一棒都要对这一组 sha**；任何落盘若动到它们，当场停手。

| 项 | 值 |
|---|---|
| 生成时刻 | 2026-11-30T12:27:26+0800 |
| 基准对照 | 本表钉 `HEAD = f2c5ea8`。`base 1910cab` 上同为 **10 件**（7＋3），**且十件逐件 sha 在 base 与 HEAD 完全相同**（已逐件比过），故冻结基线不随基准变化 |
| 我方基线 | worktree `/Volumes/yudan/yuyu-src/work/settings-align-20261130`，HEAD `f2c5ea8` |
| 与上游关系 | 上游 `src/client` 与 `src/host` 里**同名件各 0 个**（`comm -13` 得来，非 grep） |

## 一 冻结基线（10 件）

| # | 全路径 | bytes | 行 | sha256 前 8 | 谁在 import 它 |
|---|---|---|---|---|---|
| 1 | `src/client/family-icons.js` | 91,907 | 51 | `29418682` | `bot-settings.js`, `mark.js` |
| 2 | `src/client/family-styles.js` | 11,568 | 1 | `70903acd` | `styles.js` |
| 3 | `src/client/form-lock.js` | 2,139 | 44 | `9182453b` | `settings.js`, `team-actions.js` |
| 4 | `src/client/reply-speech.js` | 2,490 | 58 | `68e2c3b9` | `voice.js` |
| 5 | `src/client/tour-measure.js` | 1,238 | 30 | `6b521b86` | `settings-tour.js` |
| 6 | `src/client/tour-rules.js` | 7,291 | 136 | `59c7971a` | `tour-measure.js`, `settings-tour.js`, `settings.js` |
| 7 | `src/client/webfish-styles.js` | 14,312 | 137 | `9271a42c` | `styles.js` |
| 8 | `src/host/collab.js` | 2,321 | 33 | `66a82afe` | `prompt.js` |
| 9 | `src/host/persona.js` | 1,864 | 24 | `ecbb911c` | `prompt.js` |
| 10 | `src/host/seed-docs.js` | 4,423 | 98 | `79f1fb62` | **无（未被任何件 import）** |

## 二 被覆盖会怎么坏

**`src/client/family-icons.js`**（91,907 B，导出 3 项：`FAMILY_SVG`, `familyMarkup`, `familySlot`）
- 覆盖后果：2 个消费件（`bot-settings.js`, `mark.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/client/family-styles.js`**（11,568 B，导出 1 项：`FAMILY_CSS`）
- 覆盖后果：1 个消费件（`styles.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/client/form-lock.js`**（2,139 B，导出 5 项：`FORM_MARKER`, `formLocks`, `releaseFormLock`, `resetFormLock`, `settingsRoot`）
- 覆盖后果：2 个消费件（`settings.js`, `team-actions.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/client/reply-speech.js`**（2,490 B，导出 1 项：`createReplyReader`）
- 覆盖后果：1 个消费件（`voice.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/client/tour-measure.js`**（1,238 B，导出 1 项：`createMeasurement`）
- 覆盖后果：1 个消费件（`settings-tour.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/client/tour-rules.js`**（7,291 B，导出 17 项：`FORM_MARKER`, `MISS_RECHECK_MS`, `MISS_TICKS`, `afterMissCheck`, `backdropClip`, `createMissCounter`…）
- 覆盖后果：3 个消费件（`tour-measure.js`, `settings-tour.js`, `settings.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/client/webfish-styles.js`**（14,312 B，导出 1 项：`WEBFISH_CSS`）
- 覆盖后果：1 个消费件（`styles.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/host/collab.js`**（2,321 B，导出 3 项：`COLLAB_TEMPLATE`, `DEFAULT_COLLAB`, `collabFor`）
- 覆盖后果：1 个消费件（`prompt.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/host/persona.js`**（1,864 B，导出 3 项：`PERSONA`, `PERSONA_MARK`, `personaFor`）
- 覆盖后果：1 个消费件（`prompt.js`）里这些导出一次全部失效 → 编译期 `does not provide an export named` 或运行期 `undefined`

**`src/host/seed-docs.js`**（4,423 B，导出 1 项：`install`）
- 覆盖后果：**当前无消费件**，覆盖后不会立刻报错 —— 但按宗旨四一个字节不许动；「没报错」不等于「可以删」

## 三 每棒照此核

```
for f in family-icons family-styles form-lock reply-speech tour-measure tour-rules webfish-styles; do
  shasum -a 256 src/client/$f.js | cut -c1-8; done
for f in collab persona seed-docs; do shasum -a 256 src/host/$f.js | cut -c1-8; done
```

与上表逐位相同才算过；**任何一件变了，不论理由，先停手报主管**。
