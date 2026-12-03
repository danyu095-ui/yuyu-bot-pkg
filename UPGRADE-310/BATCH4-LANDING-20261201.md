# 批4 落盘 · 2026-12-01

## 一 落盘清单（各一件 commit）

| commit | 件 | 上游三数 | 落后三数 | 判读表判定 |
|---|---|---|---|---|
| 8aad087 | src/host/links.js | 3,034 B / 55 行 / sha256 8e236726 | 同值（cmp IDENTICAL） | 见下「阶段归属」 |
| 7b5c690 | src/host/search-text.js | 796 B / 27 行 / sha256 599a1d76 | 同值（cmp IDENTICAL） | 已落·待接 |
| 5e094cc | src/host/services.js | 580 B / 15 行 / sha256 21e0a3d0 | 同值（cmp IDENTICAL） | 已落·待接 |

## 二 阶段归属（小黑鱼 2026-12-01 要求标注）

```
links.js 整件同步上游 —— 这是「阶段 5 同名件逐函数对齐」的第一块，因阻塞阶段 4 而提前做。
它不改变阶段 5 的范围，只是把阶段 5 的开头挪进阶段 4。

理由：claims.js:10 依赖 fileLinks；links.js 缺它时，一旦落 claims.js 并接线，
     ESM 链接期直接报 The module './links.js' does not provide an export named 'fileLinks'，
     整个 host 模块图加载失败，宿主起不来。这与「功能不生效」不是一回事。
```

**注**：`8aad087` 的 commit message 里没有写这句阶段归属（当时未要求）。**message 不改写，以本件为准。**

## 三 search-text / services 的「已落·待接」明细

```
search-text.js
  装载点 ledger.js:16 —— 我方 ledger.js:161/165 仍是即时 toLowerCase，未接
  装载点 group-search.js:5 —— 该件本批未落
services.js
  装载点 models.js:6 ｜ providers.js:6 ｜ secrets.js:11
         ｜ local-agents/index.js:9 ｜ browser/session-model.js:7  —— 五处我方文件均在，未接
⇒ 五件都不写「已交付」「已修好」：件在树、依赖齐、缺的是接线
```

## 四 links.js 依赖自洽核（小黑鱼要求「别只抄函数体」）

```
fileLinks → fileTarget → CODE / LINK / ABSOLUTE / SCHEME
四常量与两函数全部在本件内（:9 :10 :11 :12 :14 :31 :37）
零外部 import，无跨文件依赖 ⇒ 不存在「补进去一个调不通的函数」

实测调用（node 直跑，非读码）：
  fileLinks('see [a](src/plain.js) ok')      → ["src/plain.js"]
  fileLinks('see [a](src/we%23ird.js) ok')   → ["src/we#ird.js"]
  fileLinks('see [a](src/we%3Fird.js) ok')   → ["src/we?ird.js"]
  fileLinks('see `[a](in/code.js)` ok')      → []            （代码块内跳过）
  fileLinks('see [a](https://x.com/y.js) ok')→ []            （绝对 URL 跳过）
  absoluteLinks 四例输出 %23 / %3F 均保留编码
```

## 五 14 用例门（红绿两端本岗实跑，退出码先存 rc=$? 不用管道）

```
绿例 施工树现件       SAME=14 DIFF=0 TOTAL=14 ｜ GATE=PASS ｜ rc=0
红例 改前 2,161 B 版  SAME=12 DIFF=2 TOTAL=14 ｜ GATE=FAIL ｜ rc=1
      DIFF 落在 we%23ird.js 与 we%3Fird.js：改前输出裸 # / ?，改后保留 %23 / %3F
```

## 六 三数（采样 2026-12-01 09:2x–09:3x +0800，macmini，settings-align-20261130）

```
HEAD      b9f59e2 → d9708e5 → 8aad087 → 63 件落盘后至 5e094cc
porcelain 0
```

## 七 未核

```
接线（ledger.js 接 searchTextFor、五处接 serviceOf）—— 未做，NOT_RUN
真实界面效果 —— 需渲染，本群无图像输入，门只证纯函数层
```
