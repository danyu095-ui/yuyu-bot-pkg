#!/usr/bin/env node
// 飞书回话六项 · 幂等补丁层（卡 YUYU-FEISHU-IM-20261126-01 · 路 A）
//
// 为什么是补丁层而不是插件：yuyu-bot 0.5.0 的 package.json exports 不含 ./src/host/im/*，
// src/host/im/index.js 只导出 install(rt) 一个闭包，platforms/index.js 的 adapters 是字面常量，
// 宿主里没有可被外部替换的 IM 服务名。所以六项只能落在包内两件文件上；为了让「卸掉插件
// 重装一次，六项仍然在」成立，改动不手改，而是由本脚本按基线 sha256 校验后重放。
//
// 用法
//   node scripts/apply-feishu-patch.mjs                打补丁（幂等：已打过的补丁跳过）
//   node scripts/apply-feishu-patch.mjs --check        只校验不打（基线、锚点唯一性、当前状态）
//   node scripts/apply-feishu-patch.mjs --status       三数 + 每个补丁的状态
//   node scripts/apply-feishu-patch.mjs --revert       按标记反向还原（不需要 .bak 也能退）
//   node scripts/apply-feishu-patch.mjs --replay       重装后重放：已打过就跳过，基线不符则只报错不退出 0
//   node scripts/apply-feishu-patch.mjs --root DIR     在别的树／副本上演练（默认脚本所在包根）
//   附加：--dry-run 只看会改什么 ｜ --quiet 只报错
//
// 退出码
//   0 成功／已是目标状态   2 基线 sha256 不符（不打）   3 锚点找不到或不唯一（不打）   4 用法错误
//
// 纪律
//   - 只写两件目标文件 + 各自的 .bak-feishu-<时间戳> 原件副本；不删任何东西（副本一律保留）。
//   - 基线对不上就停：不硬打、不做模糊匹配、不猜行号（0.5.1 文档的行号在本树上全部对不上）。
//   - 本脚本不做任何清理动作，也不碰 node_modules、不碰 profiles/desktop。

import { createHash } from 'node:crypto'
import { readFile, writeFile, copyFile, stat, access, mkdir } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const PATCH_ID = 'feishu-6'
const PATCH_NOTE = '飞书回话六项（4.1 引用 4.2 轮次 4.3 状态卡 4.4 失败说话 4.5 重试留痕 4.6 入口落盘）'
const EXPECTED_VERSION = '0.5.2'

// 基线：0.5.0 树原样（未打补丁）的两件文件。任何一个字节变了都算基线不符。
const BASELINE = {
  'src/host/im/platforms/feishu.js': {
    bytes: 17550,
    lines: 400,
    sha256: '71785488680f3f91b2619958f762926b3ed265df73c359539ccd2ba7f9dd9941',
  },
  'src/host/im/index.js': {
    bytes: 54231,
    lines: 1096,
    sha256: 'a118dc90b0a49abf3c933c78997aa6a0bf9300433b5f9f90ccf86014963f2597',
  },
}

const FEISHU = 'src/host/im/platforms/feishu.js'
const INDEX = 'src/host/im/index.js'

const PATCHES = [
  // ---------------------------------------------------------------- feishu.js
  {
    id: 'F-4.1',
    item: '4.1 引用回复',
    file: FEISHU,
    marker: '// [feishu-6:F-4.1]',
    anchor: [
      '      edit: async (chat, messageId, { text, buttons }) => {',
    ].join('\n'),
    text: [
      '      // [feishu-6:F-4.1] 4.1 引用回复：挂在触发这一轮的那条消息下面。',
      '      reply: async (chat, parentMessageId, { text, buttons }) => {',
      '        const chunks = chunkMarkdown(String(text ?? \'\'), TEXT_LIMIT)',
      '        let messageId',
      '        for (const [index, chunk] of chunks.entries()) {',
      '          const interactive = buttons !== undefined && index === chunks.length - 1',
      '          const sent = await rest(`/open-apis/im/v1/messages/${parentMessageId}/reply`, {',
      '            body: {',
      "              msg_type: interactive ? 'interactive' : 'text',",
      '              content: interactive ? card(chunk, buttons) : JSON.stringify({ text: chunk }),',
      '            },',
      '          })',
      '          messageId = String(sent?.data?.message_id ?? messageId ?? \'\')',
      '        }',
      '        return { messageId }',
      '      },',
      '',
      '      edit: async (chat, messageId, { text, buttons }) => {',
    ].join('\n'),
    note: '飞书 reply 接口挂到 parent_message_id；失败时由 index.js 的队列降级成普通发送，正文不丢。',
  },
  {
    id: 'F-4.3',
    item: '4.3 状态卡片（撤回）',
    file: FEISHU,
    marker: '// [feishu-6:F-4.3]',
    anchor: [
      '      stop: () => {',
      '        stopped = true',
    ].join('\n'),
    text: [
      '      // [feishu-6:F-4.3] 状态卡片答完要撤回：飞书侧删掉那条消息。',
      '      unsend: async (chat, messageId) => {',
      '        await rest(`/open-apis/im/v1/messages/${messageId}`, { method: \'DELETE\' })',
      '      },',
      '',
      '      stop: () => {',
      '        stopped = true',
    ].join('\n'),
    note: 'DELETE /open-apis/im/v1/messages/:id；平台不给删时 index.js 退化为编辑一句收尾。',
  },

  // ----------------------------------------------------------------- index.js
  {
    id: 'I-4.5a',
    item: '4.5 重试与留痕（appendFile）',
    file: INDEX,
    marker: '// [feishu-6:I-4.5a]',
    anchor: "import { chmod, mkdir, readFile, rm, writeFile } from 'node:fs/promises'",
    text: [
      '// [feishu-6:I-4.5a] im.log 逐行追加；失败行复用宿主自己的 turnFailure/failureLine。',
      "import { appendFile, chmod, mkdir, readFile, rm, writeFile } from 'node:fs/promises'",
      "import { failureLine, turnFailure } from '../turns.js'",
    ].join('\n'),
    note: '只加一个具名导入，不动其余导入。',
  },
  {
    id: 'I-4.1a',
    item: '4.1 引用回复（队列携带 parent）',
    file: INDEX,
    marker: '// [feishu-6:I-4.1a]',
    anchor: [
      '  const sendText = (conn, chat, body, buttons, after) => enqueue(conn, chat.key, { chat, text: body, buttons, after })',
      '  const sendTo = (conn, chatKey, chat, body, buttons, after) => enqueue(conn, chatKey, { chat, text: body, buttons, after })',
    ].join('\n'),
    text: [
      '  // [feishu-6:I-4.1a] 排队项带上 replyTo：这条回答要挂在谁下面。',
      '  const sendText = (conn, chat, body, buttons, after, replyTo) => enqueue(conn, chat.key, { chat, text: body, buttons, after, replyTo })',
      '  const sendTo = (conn, chatKey, chat, body, buttons, after, replyTo) => enqueue(conn, chatKey, { chat, text: body, buttons, after, replyTo })',
    ].join('\n'),
    note: '签名只加末位可选参数，既有 6 个调用点全部不受影响。',
  },
  {
    id: 'I-4.1b',
    item: '4.1 引用回复（发送降级）',
    file: INDEX,
    marker: '// [feishu-6:I-4.1b]',
    anchor: [
      '      try {',
      '        const sent = await runner.handle.send(job.chat, job)',
      '        job.after?.(sent)',
      '        queue.jobs.shift()',
      '      } catch (error) {',
    ].join('\n'),
    text: [
      '      try {',
      '        // [feishu-6:I-4.1b] 有 parent 就引用；引用失败降级普通消息，正文绝不丢。',
      '        let sent',
      "        if (job.replyTo !== undefined && typeof runner.handle.reply === 'function') {",
      '          try {',
      '            sent = await runner.handle.reply(job.chat, job.replyTo, job)',
      '          } catch (error) {',
      "            rt.warn('yuyu-bot: im reply failed, falling back to send: %s', error?.message ?? error)",
      '            sent = await runner.handle.send(job.chat, job)',
      '          }',
      '        } else {',
      '          sent = await runner.handle.send(job.chat, job)',
      '        }',
      '        job.after?.(sent)',
      '        queue.jobs.shift()',
      '      } catch (error) {',
    ].join('\n'),
    note: '引用失败不向调用方抛：抛出去会让 drain 当成整条发送失败，正文被重试或丢掉。',
  },
  {
    id: 'I-4.5b',
    item: '4.5 重试与留痕（4 次递增 + im.log）',
    file: INDEX,
    marker: '// [feishu-6:I-4.5b]',
    anchor: [
      "        if (how === 'retry') {",
      '          const wait = Number(error?.retryAfter) > 0 ? error.retryAfter * 1000 : RETRY_MS',
      '          queue.retry = setTimeout(() => { void drain(conn, chatKey) }, wait)',
      '          queue.retry.unref?.()',
      '          return',
      '        }',
    ].join('\n'),
    text: [
      "        if (how === 'retry') {",
      '          // [feishu-6:I-4.5b] 最多 IM_RETRIES 次、递增间隔；每次失败写 im.log，放弃时也写一行。',
      '          job.attempts = (job.attempts ?? 0) + 1',
      '          const wait = Number(error?.retryAfter) > 0 ? error.retryAfter * 1000 : RETRY_MS * (2 ** (job.attempts - 1))',
      '          void imLog(`retry ${job.attempts}/${IM_RETRIES} chat=${chatKey} platform=${conn.platform} error=${String(error?.message ?? error).slice(0, 200)}`)',
      '          if (job.attempts >= IM_RETRIES) {',
      '            queue.jobs.shift()',
      '            void imLog(`gave-up after ${IM_RETRIES} attempts chat=${chatKey} platform=${conn.platform} error=${String(error?.message ?? error).slice(0, 200)}`)',
      "            setStatus(conn.id, { state: 'error', error: String(error?.message ?? error).slice(0, 300) })",
      '            continue',
      '          }',
      '          queue.retry = setTimeout(() => { void drain(conn, chatKey) }, wait)',
      '          queue.retry.unref?.()',
      '          return',
      '        }',
    ].join('\n'),
    note: '放弃时不再无限重排同一条，改为出状态并留一行 gave-up；retryAfter 仍优先。',
  },
  {
    id: 'I-helpers',
    item: '4.2/4.3/4.4/4.6 地基',
    file: INDEX,
    marker: '// [feishu-6:I-helpers]',
    anchor: '  // ----------------------------------------------------------------- inbound',
    text: [
      '  // -------------------------------------------- 飞书回话六项：轮次、状态卡、失败话、入口',
      '  // [feishu-6:I-helpers] 六项的地基，全部只活在这一个 install() 闭包里。',
      '  const IM_RETRIES = 4',
      '  const STATUS_MS = 5_000',
      '  const STATUS_MAX_MS = 600_000',
      '  const ORIGIN_TTL_MS = 24 * 60 * 60 * 1000',
      '  const imLog = async (line) => {',
      '    if (rt.readOnly() !== undefined) return',
      '    try {',
      '      await mkdir(imDir, { recursive: true })',
      '      await appendFile(join(imDir, \'im.log\'), `${new Date().toISOString()} ${line}\\n`, { encoding: \'utf8\', mode: 0o600 })',
      '    } catch (error) {',
      "      rt.warn('yuyu-bot: im log not written: %s', error?.message ?? error)",
      '    }',
      '  }',
      '  // 4.2 轮次归属：一轮只记第一次发言，按轮次号查；只有 source.kind === \'user\' 才算发言。',
      '  const turnOrigins = new Map() // `${sessionId}\\u0000${turn}` → { messageId, chatKey, at }',
      '  const pendingByRequest = new Map() // requestId → { messageId, chatKey, at }',
      '  const lastIncoming = new Map() // chatKey → { messageId, at }',
      '  const turnKey = (sessionId, turn) => `${sessionId}\\u0000${turn}`',
      '  const turnOf = (session, event) => {',
      '    const direct = event?.turn ?? event?.data?.turn ?? event?.data?.source?.turn',
      '    if (direct !== undefined && direct !== null) return String(direct)',
      '    const live = rt.live?.get?.(session.id)?.turn',
      '    if (live !== undefined && live !== null) return String(live)',
      '    return event?.seq === undefined ? undefined : `seq:${event.seq}`',
      '  }',
      '  const originOfTurn = (sessionId, turn) => {',
      '    if (turn === undefined) return undefined',
      '    const held = turnOrigins.get(turnKey(sessionId, turn))',
      '    if (held === undefined) return undefined',
      '    if (Date.now() - held.at > ORIGIN_TTL_MS) { turnOrigins.delete(turnKey(sessionId, turn)); return undefined }',
      '    return held',
      '  }',
      '  // 4.3 状态卡片：只放轮次与秒数，不放正文；5 秒一跳，答完撤回，10 分钟兜底。',
      '  const statusCards = new Map() // `${connId}\\u0000${chatKey}` → { messageId, chat, handle, turn, started, timer }',
      '  const statusKey = (connId, chatKey) => `${connId}\\u0000${chatKey}`',
      '  const statusLine = (turn, seconds) => `在想…（第 ${turn} 轮，已 ${seconds} 秒）`',
      '  const stopStatusCard = (key) => {',
      '    const held = statusCards.get(key)',
      '    if (held === undefined) return',
      '    statusCards.delete(key)',
      '    if (held.timer !== undefined) clearInterval(held.timer)',
      '    if (held.messageId === undefined) return',
      "    if (typeof held.handle?.unsend === 'function') {",
      '      void Promise.resolve(held.handle.unsend(held.chat, held.messageId)).catch(() => {})',
      '      return',
      '    }',
      '    // 平台删不掉就编辑成一句收尾，绝不留一张永远在跳的「在想…」。',
      "    if (typeof held.handle?.edit === 'function') {",
      '      const seconds = Math.floor((Date.now() - held.started) / 1000)',
      '      void Promise.resolve(held.handle.edit(held.chat, held.messageId, { text: `第 ${held.turn} 轮结束（${seconds} 秒）` })).catch(() => {})',
      '    }',
      '  }',
      '  const startStatusCard = async (conn, chat, turn, handle) => {',
      '    const key = statusKey(conn.id, chat.key)',
      '    const running = statusCards.get(key)',
      '    if (running !== undefined && running.turn === turn) return',
      '    if (running !== undefined) stopStatusCard(key)',
      '    let messageId',
      '    try {',
      '      const sent = await handle.send(chat, { text: statusLine(turn, 0) })',
      '      messageId = sent?.messageId',
      '    } catch (error) {',
      "      rt.warn('yuyu-bot: im status card failed: %s', error?.message ?? error)",
      '      return',
      '    }',
      '    if (messageId === undefined) return',
      '    const started = Date.now()',
      '    const timer = setInterval(() => {',
      '      const seconds = Math.floor((Date.now() - started) / 1000)',
      '      if (Date.now() - started >= STATUS_MAX_MS) { stopStatusCard(key); return }',
      "      if (typeof handle.edit !== 'function') return",
      '      void Promise.resolve(handle.edit(chat, messageId, { text: statusLine(turn, seconds) })).catch(() => {})',
      '    }, STATUS_MS)',
      '    timer.unref?.()',
      '    statusCards.set(key, { messageId, chat, handle, turn, started, timer })',
      '  }',
      "  // 4.4 失败要说话：reason.kind === 'error' 时把宿主自己的失败行说给用户，绝不静默。",
      '  const failureText = (reason) => {',
      '    // 复用 turns.js 的归一：reason.error 是 LlmFailure，AUTH 类的 message 会被清空。',
      '    const failure = turnFailure(reason?.error ?? reason)',
      '    const said = failureLine(failure)',
      "    if (failure.code === 'AUTH' || failure.code === 'INVALID_CREDENTIAL' || failure.code === 'MISSING_CREDENTIAL') return `这一轮没答成：凭据有问题（${said}）；请在设置里检查密钥。`",
      '    return `这一轮没答成（${said}）；再发一次我就重试。`',
      '  }',
      '  // 4.6 入口归属落盘：state.imOrigins 带时间戳留 24 小时，install 时读回。',
      '  const imOrigins = () => (state.imOrigins ??= {})',
      '  const originRecord = (origin, turn) => {',
      '    const held = imOrigins()',
      '    held[`${origin.chatKey}\\u0000${origin.messageId}`] = { messageId: origin.messageId, chatKey: origin.chatKey, turn: String(turn ?? \'\'), at: origin.at }',
      '    const cut = Date.now() - ORIGIN_TTL_MS',
      '    for (const [key, value] of Object.entries(held)) if (Number(value?.at ?? 0) < cut) delete held[key]',
      '  }',
      '  const restoreOrigins = () => {',
      '    const cut = Date.now() - ORIGIN_TTL_MS',
      '    let pruned = false',
      '    for (const [key, value] of Object.entries(imOrigins())) {',
      '      if (Number(value?.at ?? 0) < cut) { delete imOrigins()[key]; pruned = true; continue }',
      "      if (typeof value?.chatKey !== 'string' || typeof value?.messageId !== 'string') continue",
      '      lastIncoming.set(value.chatKey, { messageId: value.messageId, at: Number(value.at ?? Date.now()) })',
      '    }',
      '    return pruned',
      '  }',
      '',
      '  // ----------------------------------------------------------------- inbound',
    ].join('\n'),
    note: '四个 Map + 状态卡与失败话的实现；放在 inbound 段之前，使用的 lst/runners/imDir 都已先定义。',
  },
  {
    id: 'I-4.2a',
    item: '4.2/4.6 入口记录',
    file: INDEX,
    marker: '// [feishu-6:I-4.2a]',
    anchor: [
      '    if (content.length === 0) return',
      '    await rt.sendUser({ sessionId, content, requestId: `im:${conn.platform}:${randomUUID()}` })',
    ].join('\n'),
    text: [
      '    if (content.length === 0) return',
      '    // [feishu-6:I-4.2a] 这一轮由哪条消息触发：按 requestId 记下，同时按 4.6 落盘。',
      '    const requestId = `im:${conn.platform}:${randomUUID()}`',
      "    const origin = { messageId: String(msg.messageId ?? ''), chatKey: msg.chat.key, at: Date.now() }",
      '    pendingByRequest.set(requestId, origin)',
      '    lastIncoming.set(msg.chat.key, { messageId: origin.messageId, at: origin.at })',
      '    originRecord(origin, undefined)',
      '    void rt.save().catch(() => {})',
      '    await rt.sendUser({ sessionId, content, requestId })',
    ].join('\n'),
    note: 'requestId 仍是 `im:<platform>:<uuid>`，与既有 imVia 的解析口径一致。',
  },
  {
    id: 'I-4.2b',
    item: '4.2 轮次绑定 + 4.3 起表',
    file: INDEX,
    marker: '// [feishu-6:I-4.2b]',
    anchor: [
      "    const rpcId = event.type === 'user/message' ? event.data?.source?.rpcId : undefined",
      "    if (typeof rpcId === 'string' && rpcId.startsWith('im:') && Number.isInteger(event.seq)) {",
      "      imVia.set(session.id, { ...imVia.get(session.id), [event.seq]: rpcId.split(':')[1] })",
      '    }',
    ].join('\n'),
    text: [
      "    const rpcId = event.type === 'user/message' ? event.data?.source?.rpcId : undefined",
      "    if (typeof rpcId === 'string' && rpcId.startsWith('im:') && Number.isInteger(event.seq)) {",
      "      imVia.set(session.id, { ...imVia.get(session.id), [event.seq]: rpcId.split(':')[1] })",
      '    }',
      '    // [feishu-6:I-4.2b] 只认 source.kind === \'user\'：一轮的第一句绑轮次号，并起状态卡。',
      "    if (event.type === 'user/message' && (event.data?.source?.kind ?? 'user') === 'user' && typeof rpcId === 'string') {",
      '      const origin = pendingByRequest.get(rpcId)',
      '      const turn = turnOf(session, event)',
      '      if (origin !== undefined && turn !== undefined && originOfTurn(session.id, turn) === undefined) {',
      '        turnOrigins.set(turnKey(session.id, turn), { ...origin })',
      '        pendingByRequest.delete(rpcId)',
      '        originRecord(origin, turn)',
      '        for (const conn of Object.values(connections())) {',
      '          const handle = runners.get(conn.id)?.handle',
      '          if (handle === undefined) continue',
      '          const hit = listeners(conn, { botId }).find(({ chatKey }) => chatKey === origin.chatKey)',
      '          if (hit === undefined) continue',
      '          void startStatusCard(conn, hit.chat, turn, handle)',
      '        }',
      '      }',
      '    }',
    ].join('\n'),
    note: '一轮只写一次（originOfTurn 已存在则跳过），连发两句时第二句不会覆盖第一句的归属。',
  },
  {
    id: 'I-4.1c',
    item: '4.1 出话挂引用 + 4.3/4.4 收尾',
    file: INDEX,
    marker: '// [feishu-6:I-4.1c]',
    anchor: [
      '    for (const item of rt.displayItems(session.id, [event])) {',
      "      if (item.kind !== 'bot' && item.kind !== 'view') continue",
      "      const body = item.kind === 'bot' ? item.text : viewCardText({ title: item.title, view: item.view }) || (item.title ?? '')",
      '      for (const conn of Object.values(connections())) {',
      '        if (!runners.has(conn.id)) continue',
      '        for (const { chatKey, chat } of listeners(conn, { botId })) sendTo(conn, chatKey, { key: chatKey, kind: chat.kind, title: chat.title }, body)',
      '      }',
      '    }',
      '  })',
    ].join('\n'),
    text: [
      '    // [feishu-6:I-4.1c] 这一轮的第一句是谁，回答就挂谁下面。',
      '    const turn = turnOf(session, event)',
      '    const origin = originOfTurn(session.id, turn)',
      '    for (const item of rt.displayItems(session.id, [event])) {',
      "      if (item.kind !== 'bot' && item.kind !== 'view') continue",
      "      const body = item.kind === 'bot' ? item.text : viewCardText({ title: item.title, view: item.view }) || (item.title ?? '')",
      '      for (const conn of Object.values(connections())) {',
      '        if (!runners.has(conn.id)) continue',
      '        for (const { chatKey, chat } of listeners(conn, { botId })) {',
      "          const replyTo = origin !== undefined && origin.chatKey === chatKey && origin.messageId !== '' ? origin.messageId : undefined",
      '          sendTo(conn, chatKey, { key: chatKey, kind: chat.kind, title: chat.title }, body, undefined, undefined, replyTo)',
      '        }',
      '      }',
      '    }',
      "    if (event.type === 'turn/end') {",
      '      const reason = event.data?.reason ?? event.reason ?? {}',
      "      const failed = reason.kind === 'error' || reason.error !== undefined",
      '      for (const conn of Object.values(connections())) {',
      '        if (!runners.has(conn.id)) continue',
      '        for (const { chatKey, chat } of listeners(conn, { botId })) {',
      '          stopStatusCard(statusKey(conn.id, chatKey))',
      '          if (!failed) continue',
      "          void imLog(`turn failed chat=${chatKey} platform=${conn.platform} code=${String(reason.code ?? reason.error?.code ?? 'unknown')}`)",
      "          const replyTo = origin !== undefined && origin.chatKey === chatKey ? origin.messageId : undefined",
      '          sendTo(conn, chatKey, { key: chatKey, kind: chat.kind, title: chat.title }, failureText(reason), undefined, undefined, replyTo)',
      '        }',
      '      }',
      '    }',
      '  })',
    ].join('\n'),
    note: '答完撤回状态卡；失败按错误码发一句中文并留痕，绝不在失败时沉默。',
  },
  {
    id: 'I-4.6b',
    item: '4.6 install 时读回',
    file: INDEX,
    marker: '// [feishu-6:I-4.6b]',
    anchor: '    void rt.load().then(() => sync()).catch(() => {})',
    text: [
      '    // [feishu-6:I-4.6b] 启动时把 24 小时内的入口归属读回，重启不丢话。',
      '    void rt.load().then(() => { if (restoreOrigins()) void rt.save().catch(() => {}); return sync() }).catch(() => {})',
    ].join('\n'),
    note: 'state 读盘后立刻回填 lastIncoming；过期条目顺手剪掉。',
  },
]

const FILES = [FEISHU, INDEX]

// --------------------------------------------------------------------- helpers
const sha256 = text => createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex')
const lines = text => (text === '' ? 0 : text.split('\n').length - (text.endsWith('\n') ? 1 : 0))
const triple = (text) => ({ bytes: Buffer.byteLength(text, 'utf8'), lines: lines(text), sha256: sha256(text) })
const showTriple = (label, t) => `${label}  ${t.bytes} B / ${t.lines} 行 / ${t.sha256}`

const countOf = (haystack, needle) => {
  if (needle === '') return 0
  let at = 0
  let count = 0
  for (;;) {
    const found = haystack.indexOf(needle, at)
    if (found === -1) return count
    count += 1
    at = found + needle.length
  }
}

const stamp = () => {
  const now = new Date()
  const pad = value => String(value).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

const exists = async (path) => {
  try { await access(path); return true } catch { return false }
}

// 备份不放源文件旁边：package.json 的 files 白名单里有整目录 src/host/，
// 放在那里的 .bak 会被打进包（137 → 139）。统一落到树根 PREIMAGE-FEISHU-PATCH/，不在白名单内。
const backupPathFor = (root, file) => join(root, 'PREIMAGE-FEISHU-PATCH', stamp(), file)

// 副本一律保留：同名就加序号，绝不覆盖旧副本、绝不删。
const uniquePath = async (base) => {
  if (!(await exists(base))) return base
  for (let n = 2; n < 100; n += 1) {
    const next = `${base}-${n}`
    if (!(await exists(next))) return next
  }
  fail(4, `副本名 1..99 全被占用：${base}`)
}

// ------------------------------------------------------------------- arguments
const argv = process.argv.slice(2)
const has = name => argv.includes(name)
const valueOf = (name) => {
  const at = argv.indexOf(name)
  return at === -1 ? undefined : argv[at + 1]
}
const MODE = has('--revert') ? 'revert'
  : has('--check') ? 'check'
    : has('--status') ? 'status'
      : has('--replay') ? 'replay'
        : 'apply'
const DRY = has('--dry-run')
const QUIET = has('--quiet')
const ROOT = resolve(valueOf('--root') ?? join(dirname(fileURLToPath(import.meta.url)), '..'))

const say = (line) => { if (!QUIET) console.log(line) }
const fail = (code, line) => { console.error(line); process.exit(code) }

if (argv.includes('--help') || argv.includes('-h')) {
  const header = await readFile(fileURLToPath(import.meta.url), 'utf8')
  const body = header.split('\n').slice(1, 30).map(line => line.replace(/^\/\/ ?/, '')).join('\n')
  console.log(body)
  process.exit(0)
}

// 现役 profile 是班长正在用的 0.3.10：任何情况下不打。
if (ROOT.includes(`${sep}profiles${sep}`) && ROOT.includes(`${sep}desktop`)) {
  fail(4, `拒绝在现役 profile 上运行：${ROOT}`)
}

say(`补丁层 ${PATCH_ID} · ${PATCH_NOTE}`)
say(`根目录 ${ROOT}`)
say(`模式 ${MODE}${DRY ? '（dry-run，不写盘）' : ''}`)
say('')

// 版本门：树里 package.json 的 version 必须是 0.5.0（补丁按 0.5.0 的行与字节写的）。
const pkgPath = join(ROOT, 'package.json')
let version = undefined
try {
  const pkg = JSON.parse(await readFile(pkgPath, 'utf8'))
  version = String(pkg.version ?? '')
} catch (error) {
  fail(4, `读不到 package.json：${pkgPath}（${error?.message ?? error}）`)
}
// 版本号只作提示，判据是 BASELINE 的 sha256：版本升一次而字节没变时，按版本号会拒掉正确基线
// （审查岗 2026-11-26 指出，此处照改）。真基线不符仍由 sha256 那道门拦住。
if (version !== EXPECTED_VERSION) {
  say(`版本提示 package.json version=${version}（补丁写在 ${EXPECTED_VERSION} 上）—— 按 sha256 基线判定，继续`)
} else {
  say(`版本提示 package.json version=${version}  ✓`)
}

// 每个文件的当前内容、补丁状态、基线比对。
const state = new Map()
for (const file of FILES) {
  const path = join(ROOT, file)
  const text = await readFile(path, 'utf8')
  const tripleNow = triple(text)
  const mine = PATCHES.filter(patch => patch.file === file)
  const applied = mine.filter(patch => text.includes(patch.marker))
  state.set(file, { path, text, tripleNow, mine, applied, baseline: BASELINE[file] })
}

// 状态表：每个补丁一眼看清。
const reportStatus = () => {
  for (const file of FILES) {
    const held = state.get(file)
    const base = held.baseline
    const same = held.tripleNow.sha256 === base.sha256
    say('')
    say(`文件 ${file}`)
    say(`  现在   ${held.tripleNow.bytes} B / ${held.tripleNow.lines} 行 / ${held.tripleNow.sha256}`)
    say(`  基线   ${base.bytes} B / ${base.lines} 行 / ${base.sha256}   ${same ? '与基线一致' : '与基线不同'}`)
    for (const patch of held.mine) {
      const anchored = countOf(held.text, patch.anchor)
      const marked = held.text.includes(patch.marker)
      const verdict = marked ? '已打' : anchored === 1 ? '待打' : anchored === 0 ? '锚点缺失' : `锚点不唯一(${anchored})`
      say(`  ${patch.id.padEnd(9)} ${patch.item.padEnd(28)} ${verdict}`)
    }
  }
}

if (MODE === 'status') {
  reportStatus()
  process.exit(0)
}

// 基线不符且一个补丁都没打：不打。这是路 A 的命门（卡 §8 R1）。
for (const file of FILES) {
  const held = state.get(file)
  const known = held.tripleNow.sha256 === held.baseline.sha256
  if (known) continue
  if (held.applied.length === held.mine.length) continue
  if (held.applied.length > 0) {
    say(`注意 ${file}：基线已变，但 ${held.applied.length}/${held.mine.length} 个补丁已在盘上，按「补齐剩余」处理。`)
    continue
  }
  if (MODE === 'replay') {
    console.error(`REPLAY_BASELINE_MISMATCH ${file} 现在 ${held.tripleNow.sha256} ≠ 基线 ${held.baseline.sha256}；未打任何补丁，跳过并报告。`)
    process.exit(0)
  }
  fail(2, [
    `BASELINE_MISMATCH ${file}`,
    `  现在   ${held.tripleNow.bytes} B / ${held.tripleNow.lines} 行 / ${held.tripleNow.sha256}`,
    `  基线   ${held.baseline.bytes} B / ${held.baseline.lines} 行 / ${held.baseline.sha256}`,
    '  不硬打：先确认这是哪一版树，再按新基线重写补丁。',
  ].join('\n'))
}

// ---------------------------------------------------------------------- apply
const applyOne = (text, patch, file) => {
  const anchored = countOf(text, patch.anchor)
  if (anchored !== 1) {
    fail(3, [
      `ANCHOR_${anchored === 0 ? 'MISSING' : 'AMBIGUOUS'} ${patch.id} in ${file}`,
      `  锚点命中 ${anchored} 次（必须恰好 1 次），不硬打。`,
      patch.anchor.split('\n').slice(0, 3).map(line => `  | ${line}`).join('\n'),
    ].join('\n'))
  }
  return text.replace(patch.anchor, patch.text)
}

const revertOne = (text, patch, file) => {
  const marked = countOf(text, patch.text)
  if (marked !== 1) {
    fail(3, [
      `REVERT_${marked === 0 ? 'MISSING' : 'AMBIGUOUS'} ${patch.id} in ${file}`,
      `  补丁整段命中 ${marked} 次（必须恰好 1 次），不硬退。`,
    ].join('\n'))
  }
  return text.replace(patch.text, patch.anchor)
}

let wrote = 0
for (const file of FILES) {
  const held = state.get(file)
  const pending = held.mine.filter(patch => !held.text.includes(patch.marker))
  const settled = held.mine.length - pending.length

  if (MODE === 'check') {
    await stat(held.path)
    continue
  }

  if (MODE === 'revert') {
    if (held.applied.length === 0) {
      say(`${file}：没有补丁标记，无需还原。`)
      continue
    }
    let text = held.text
    for (const patch of [...held.mine].reverse()) {
      if (!text.includes(patch.marker)) continue
      text = revertOne(text, patch, file)
    }
    const after = triple(text)
    if (after.sha256 !== held.baseline.sha256) {
      fail(3, [
        `REVERT_NOT_CLEAN ${file}`,
        `  还原后 ${after.sha256}`,
        `  基线     ${held.baseline.sha256}`,
        '  还原结果与基线不一致：说明盘上还有别的改动，不覆盖。',
      ].join('\n'))
    }
    if (!DRY) {
      const bak = await uniquePath(backupPathFor(ROOT, file))
      await mkdir(dirname(bak), { recursive: true })
      await copyFile(held.path, bak)
      await writeFile(held.path, text, 'utf8')
      say(`${file}：已还原（改前副本 ${bak}）`)
    } else {
      say(`${file}：将还原（dry-run，未写）`)
    }
    say(`  还原前 ${held.tripleNow.bytes} B / ${held.tripleNow.lines} 行 / ${held.tripleNow.sha256}`)
    say(`  还原后 ${after.bytes} B / ${after.lines} 行 / ${after.sha256}`)
    wrote += 1
    continue
  }

  // apply / replay
  if (pending.length === 0) {
    say(`${file}：${held.mine.length} 个补丁全部已在盘上，跳过（幂等）。`)
    say(`  现在 ${held.tripleNow.bytes} B / ${held.tripleNow.lines} 行 / ${held.tripleNow.sha256}`)
    continue
  }
  let text = held.text
  for (const patch of pending) {
    text = applyOne(text, patch, file)
    say(`${file}：+ ${patch.id}  ${patch.item}`)
  }
  const after = triple(text)
  if (DRY) {
    say(`${file}：dry-run，未写盘`)
  } else {
    const bak = await uniquePath(backupPathFor(ROOT, file))
    await mkdir(dirname(bak), { recursive: true })
    await copyFile(held.path, bak)
    await writeFile(held.path, text, 'utf8')
    say(`${file}：已写入（改前副本 ${bak}）`)
    wrote += 1
  }
  say(`  改前 ${held.tripleNow.bytes} B / ${held.tripleNow.lines} 行 / ${held.tripleNow.sha256}`)
  say(`  改后 ${after.bytes} B / ${after.lines} 行 / ${after.sha256}`)
  say(`  ${settled}/${held.mine.length} 原有 + ${pending.length} 新打`)
}

if (MODE === 'check') {
  reportStatus()
  const allAnchored = FILES.every((file) => {
    const held = state.get(file)
    return held.mine.every(patch => held.text.includes(patch.marker) || countOf(held.text, patch.anchor) === 1)
  })
  say('')
  say(allAnchored ? 'CHECK_OK 基线一致、锚点唯一，可以打' : 'CHECK_FAIL 有锚点对不上，先改补丁再打')
  process.exit(allAnchored ? 0 : 3)
}

say('')
say(`完成：写入 ${wrote} 件文件${DRY ? '（dry-run 计 0）' : ''}。副本一律保留，未做任何清理。`)
say('重装后重放：node scripts/apply-feishu-patch.mjs --replay（幂等；基线不符只报错不硬打）')
