# 从本根构建（BUILD）

本仓是「鱼鱼 5.x」的根：官方 0.5.12 的干净完整源码。与上游相比有两处会直接把人拦住，写在最前面。

## 一 三步，缺一不可

```sh
# 1 clone（不要从任何施工树 cp）
git clone --branch v0.5.12-root /Volumes/yudan/yuyu-src/ds-bot <副本目录>

# 2 借构建期依赖（本仓 .gitignore 排除 node_modules，clone 出来一定没有）
cp -a <某个构建树>/node_modules <副本目录>/node_modules
#    需要这 8 个包：esbuild  @esbuild/darwin-arm64  qrcode-generator
#                 deep-view  react  react-dom  @xmldom/...  playwright-core
#    src/client 有 4 处外部 import 要解析：
#      im-page.js:7      qrcode-generator
#      phone-page.js:2   qrcode-generator
#      widget-cell.js:10 deep-view/react
#      widget-cell.js:11 deep-view/core
#    缺任何一个都报 Cannot find package '...'（不是根坏了）

# 3 构建，必须带 --only client
<node> scripts/build-client.mjs --only client
#    node = /Applications/DeepSeek Harness.app/Contents/Resources/runtime/
#           primary-runtime/dependencies/node/bin/node   （真二进制，v24.22.3）
```

## 二 一律带 `--only client`

不带 `--only` 时 `build-client.mjs` 会同时重建 `office.js`，而重建结果与随包文件不同：

```
随包 office.js     318,615 B / 46da55912c51d2c4
脚本重建 office.js 234,371 B / e93726d8…           差约 84 KB
```

**官方树上跑也一样，所以这不是本根 fork 出来的缺陷，是脚本与产物本来就对不上。** 后果只有一个：树立刻变脏，之后所有三数核对都对不上。
⇒ 根上、副本上、任何自动化里，一律 `--only client`。

## 三 构建结果应该是多少

```sh
stat -f%z client.js                     # 2686188
wc -l < client.js                       # 43566
shasum -a 256 client.js                 # 57a7996f6dc46bbc…
```

三条全对，说明这棵树与官方 0.5.12 一致。

**反例对照（判断「构建真的跑过」用）**：

```sh
<node> scripts/build-client.mjs --check --only client   # exit=0 表示仓内 client.js 与源码一致
```

第一次在没装依赖的树上跑，`--check` 会 exit=1 且报 `Cannot find package`，此时 `client.js` 一字未动 —— **sha 相同不等于「没构建」**，要用 `--check` 区分「没跑」与「跑出来就一样」。

## 四 版本号不进 client.js

`build-client.mjs` 不读 `package.json` 的 `version`（全文 `grep version` 命中 0）。所以：

- 只改 `version` 再构建，`client.js` 的 bytes／行数／sha **都不该变**；
- **若只改版本号而 sha 变了，说明有别的改动夹带进来了**，回去查 diff。

## 五 office.js 不可由脚本重建

见第二节。要在根上升级 `office.js`，只能整件替换，不能靠这条构建链生成。
