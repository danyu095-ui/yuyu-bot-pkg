# 73a8fe79 构造配方（照此可独立复现）

## 目标

造一个 commit，满足三条：

```
parent = 10600a9fb86db206cf539e0105c922755f2be54a   （0.5.12 基线）
tree   = 4b6eee44c1cd2585a9d499ac9b979b87cedb8b61   （与 2264daa6^{tree} 同值）
142 文件，不含 UPGRADE-310 / student / scripts
```

## 材料来源（全部只读，不碰 /tmp）

**A base：10600a9（0.5.12 基线）**

```
所在库  /Users/macmini/.dsh/bot/workspace/RELEASE-059/ds-bot.git（裸仓）
tree    73b0b0a110dc0f12474fe10c62d3a11bdab240bc
文件数  142
```

注意：`10600a9` **不在**主树 `/Volumes/yudan/yuyu-src/ds-bot`，**也不在**施工树。在那两处 `git cat-file -t 10600a9` 返回 `fatal: Not a valid object name`。误读会得到 `e3b0c442…`（空输入的 sha）——这是「空不是零，是缺」的实例。

**B 六件材料：施工树 3faee3e 的六个文件**

```
README.md                        blob 163fbd839588a53dac355d3152768c7780623b20
client.js                        blob d256e67697563c0c718fc2b5d8b15ceff7276a3c
index.js                         blob 0d7d71b4df23c517ac5ee4af01eb687cbf5115a6
package.json                     blob 1a2ddb0ce8da77bb1ab68feb53a134162a62b9a0
src/host/channel.js              blob 86c71c80e3b66aa055e25c8aa364010996a56208
src/host/deepseek-services.js    blob ef87cd0ff7b25e9a27cc702e0e01d1db5d14ba25
```

## 复现步骤（逐条可跑）

```sh
set -e
WORK=/tmp/repro-2264daa6-check
BASE=/Users/macmini/.dsh/bot/workspace/RELEASE-059/ds-bot.git
SRC=/Volumes/yudan/yuyu-src/work/settings-align-20261130

# 1 从 base 起一个干净仓（clone 裸仓再切到 base）
rm -rf "$WORK"; mkdir -p "$WORK"
git clone --no-checkout "$BASE" "$WORK/repo"
cd "$WORK/repo"
git checkout -b base 10600a9

# 2 六件逐个用施工树 3faee3e 的内容覆盖（用 git cat-file 取 blob 内容，不经工作区）
for f in README.md client.js index.js package.json src/host/channel.js src/host/deepseek-services.js; do
  git -C "$SRC" cat-file blob "3faee3e:$f" > "$f"
done

# 3 核六件 blob 是否等于上表（不等就停）
for f in README.md client.js index.js package.json src/host/channel.js src/host/deepseek-services.js; do
  echo "$(git hash-object "$f")  $f"
done

# 4 commit
git add -A
git -c user.name="repro" -c user.email="repro@local" commit -m "0.5.14: settings-align + 上游 v0.3.10 接线（6 文件改动，发布布局不变）"

# 5 判据（三条）
git rev-parse HEAD^{tree}                                  # 应 4b6eee44c1cd2585a9d499ac9b979b87cedb8b61
git rev-parse HEAD^                                        # 应 10600a9fb86db206cf539e0105c922755f2be54a
git ls-tree -r --name-only HEAD | wc -l                    # 应 142
git ls-tree -r --name-only HEAD | grep -c '^UPGRADE-310/'  # 应 0
git ls-tree -r --name-only HEAD | grep -c '^student/'      # 应 0
```

## 判据说明（为什么比 tree 不比 commit）

```
commit 对象含 tree / parent / author / committer / 时间戳
只要 author 或时间戳不同，commit sha 必然不等 —— 与内容对不对无关
伪造那两项可以凑出同一个 commit sha，那样比对反而失去意义

tree 只由「树里有什么路径、每个 blob 什么内容、什么权限」决定
⇒ tree 相等 = 内容逐字节等价，无法伪造
```

## 已核出的结果（2026-12-01 09:0x，macmini）

```
73a8fe79e818a643629adec6e1b0c2db0244d8d3
  parent  10600a9fb86db206cf539e0105c922755f2be54a
  tree    4b6eee44c1cd2585a9d499ac9b979b87cedb8b61   = 2264daa6^{tree}
  文件数  142
  porcelain 0
  UPGRADE-310/ 0 件 ｜ student/ 0 件 ｜ scripts/ 0 件
  client.js  2,814,175 B ｜ blob d256e6769756 ｜ 文件 sha256 de54f3dd79f1bbb0
```

## 142/142 逐件比对（不是抽样）

```
git ls-tree -r 2264daa6 | awk '{print $3"  "$4}' | sort  → 142 行
git ls-tree -r 73a8fe79 | awk '{print $3"  "$4}' | sort  → 142 行
diff → 零差异（路径与 blob sha 全部一致）
权限位同比 → 零差异
```

## 未核

```
- 安装器走「clone 再 checkout」还是「旧仓按 sha 取 commit」—— 需读 @deepseek-ai/dsh-plugin-manager，
  该包打进 app.asar（215,113,994 B 单文件），本机无解包副本，NOT_RUN
```
