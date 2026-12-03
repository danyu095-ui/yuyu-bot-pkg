import { createElement as h, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { IconSettingsOutlineMedium } from '@deepseek-ai/dsh-client-ui-primitives'
import { BotAvatar, RoomAvatar } from './mark.js'
import { GearIcon, SearchIcon } from './icons.js'
import { isLocalRoute } from './agent-routes.js'
import { isImeComposing } from './enter-key.js'
import { SPRING_SHAPE } from './motion.js'
import { installStyles } from './styles.js'
import { t } from './i18n.js'
import { modelLine } from './bot-models-page.js'

// Every page and key control in 5.x Settings, with English and Chinese keywords.
// Every `page` belongs to SETTINGS_PAGES in settings.js (16 valid routes).
export const SEARCH_ENTRIES = [
  { id: 'general', label: 'General', group: 'General', page: 'general', icon: 'general', keywords: 'basics language workspace 语言 工作区 默认模型' },
  { id: 'default-model', label: 'Default model', group: 'General', page: 'general', icon: 'general', keywords: 'new bots model 默认模型' },
  { id: 'enter-send', label: 'Enter sends message', group: 'General', page: 'general', icon: 'general', keywords: 'input keyboard enter 回车 发送' },
  { id: 'locations', label: 'Locations', group: 'General', page: 'general', icon: 'general', keywords: 'team workspace data location folder path 目录 位置 文件夹 总工作区 数据位置' },
  { id: 'memory', label: 'Memory', group: 'General', page: 'general', icon: 'general', keywords: 'bring up related memory group bot team memory size recall limits 记忆 上限 召回 自动召回' },
  { id: 'mode', label: 'Classic Agent mode', group: 'General', page: 'general', icon: 'general', requiresSurface: true, keywords: 'bot mode agent mode surface 经典模式 切换' },
  { id: 'appearance', label: 'Appearance', group: 'General', page: 'general', icon: 'general', keywords: 'theme accent color dark light font size 主题 强调色 颜色 深色 浅色 字体 字号' },
  { id: 'layout', label: 'Message layout', group: 'General', page: 'general', icon: 'general', keywords: 'bubble flat text bubble width text width show thinking 气泡 平铺 宽度 气泡宽度 正文宽度 显示思考过程 思考' },
  { id: 'motion', label: 'Bot animation', group: 'Bots', page: 'bots', icon: 'bots', keywords: 'motion bot animation quiet normal lively 动效 动画 安静 正常 活泼' },
  { id: 'models', label: 'Providers', group: 'Models', page: 'models', icon: 'models', keywords: 'api key openai anthropic gemini deepseek 模型 服务商 密钥' },
  { id: 'local-agents', label: 'Local agents', group: 'Models', page: 'local-agents', icon: 'local-agents', keywords: 'cli claude codex antigravity acp 本地 代理' },
  { id: 'spoken-replies', label: 'Spoken replies', group: 'General', page: 'general', icon: 'general', keywords: 'tts speech voice reply voice deepseek 语音 朗读 朗读回复 音色' },
  { id: 'bots', label: 'Bots', group: 'Team', page: 'bots', icon: 'bots', keywords: 'main bot create private 主bot 新建 隐私' },
  { id: 'groups', label: 'Group chats', group: 'Team', page: 'groups', icon: 'groups', keywords: 'room members admin 群聊 群组 成员' },
  { id: 'schedules', label: 'Scheduled tasks', group: 'Team', page: 'schedules', icon: 'schedules', keywords: 'cron timer automation 定时任务 周期' },
  { id: 'connectors', label: 'Connectors', group: 'Connect', page: 'connectors', icon: 'connectors', keywords: 'github mail email notion figma linear slack 连接器 邮箱 应用' },
  { id: 'im', label: 'IM', group: 'Connect', page: 'im', icon: 'im', keywords: 'wechat weixin feishu dingtalk wecom qq telegram discord slack 微信 飞书 钉钉 企微 聊天软件' },
  { id: 'phone', label: 'Phone', group: 'Connect', page: 'phone', icon: 'phone', keywords: 'mobile app qr relay android ios remote 手机 二维码 远控 配对' },
  { id: 'computer', label: 'Computer use', group: 'Tools', page: 'computer', icon: 'computer', keywords: 'screen accessibility mouse keyboard desktop 电脑操控 屏幕 辅助功能' },
  { id: 'browser', label: 'Browser', group: 'Tools', page: 'browser', icon: 'browser', keywords: 'grants site web interactive 浏览器 权限 网站' },
  { id: 'capabilities', label: 'Capabilities', group: 'Tools', page: 'capabilities', icon: 'capabilities', keywords: 'shared mcp skill pack 能力 技能 包' },
  { id: 'secrets', label: 'Secrets', group: 'Tools', page: 'secrets', icon: 'secrets', keywords: 'password keys secret token 密钥 令牌 密码' },
  { id: 'usage', label: 'Usage', group: 'Usage', page: 'usage', icon: 'usage', keywords: 'tokens cost stats chart 用量 统计 消耗' },
  { id: 'about', label: 'About 鱼鱼 Bot', group: 'About 鱼鱼 Bot', page: 'about', icon: 'about', keywords: 'version update release guide walkthrough 关于 版本 更新 引导' },
  { id: 'feedback', label: 'Feedback', group: 'About 鱼鱼 Bot', page: 'feedback', icon: 'feedback', keywords: 'bug error log diagnostics 反馈 报错 日志 诊断' },
]


const matches = (haystack, tokens) => tokens.every(token => haystack.includes(token))
const PER_KIND = 6

// The hits for one query, in the order the list shows them: settings, Bots, group chats,
// then models.
export function searchHits(query, { roster, extra = [], pageAvailable = () => true, hasSurface = false }) {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return []
  const settings = [
    ...SEARCH_ENTRIES.filter(entry => pageAvailable(entry.page) && (!entry.requiresSurface || hasSurface)).map(entry => ({
      ...entry,
      kind: 'setting',
      title: t(entry.label),
      meta: t(entry.group),
      haystack: `${entry.label} ${t(entry.label)} ${entry.group} ${t(entry.group)} ${entry.keywords}`.toLowerCase(),
    })),
    ...extra.map(row => ({
      id: `dsh:${row.id}`, kind: 'setting', title: row.label, meta: t('Engine'), page: 'dsh', dshId: row.id, dshRow: row,
      haystack: `${row.label} ${row.id} dsh engine ${t('Engine')}`.toLowerCase(),
    })),
  ].filter(entry => matches(entry.haystack, tokens))
  const bots = pageAvailable('bots')
    ? (roster?.bots ?? []).map(bot => ({
        id: `bot:${bot.id}`, kind: 'bot', bot, title: bot.name, meta: modelLine(bot, roster), page: 'bots', target: bot.id,
        haystack: `${bot.name} ${bot.role ?? ''} ${bot.model ?? bot.appliedModel ?? ''}`.toLowerCase(),
      })).filter(entry => matches(entry.haystack, tokens)).slice(0, PER_KIND)
    : []
  const rooms = pageAvailable('groups')
    ? (roster?.rooms ?? []).map(room => ({
        id: `room:${room.id}`, kind: 'room', room, title: room.name, meta: t('{count} members', { count: room.members?.length ?? 0 }), page: 'groups', target: room.id,
        haystack: `${room.name} ${t('Group chats')}`.toLowerCase(),
      })).filter(entry => matches(entry.haystack, tokens)).slice(0, PER_KIND)
    : []
  const usable = pageAvailable('models')
    ? (roster?.models ?? []).filter(entry => !entry.needsKey && !isLocalRoute(entry.ref))
    : []
  const models = usable
    .filter(entry => matches(`${entry.name ?? ''} ${entry.ref} ${entry.providerName ?? ''}`.toLowerCase(), tokens))
    .slice(0, 3)
    .map(entry => ({
      id: `model:${entry.ref}`, kind: 'model', title: entry.name ?? entry.ref,
      meta: entry.providerName ?? entry.ref.split('/')[0], page: 'models', icon: 'models',
    }))
  return [...settings, ...bots, ...rooms, ...models]
}

const KIND_TITLES = { setting: 'Settings', bot: 'Bots', room: 'Group chats', model: 'Models' }

// Search over Settings, opened from the rail or with ⌘K / Ctrl+K.
// Focus comes back to what opened it when it closes. Tab stays on the field: the list is
// read through aria-activedescendant.
export function SettingsPalette({ roster, extra, dsh, icons, pageAvailable, hasSurface, onPick, onClose, returnFocus = false }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const listRef = useRef(null)
  const inputRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    if (!returnFocus || typeof document === 'undefined') return undefined
    const opener = document.activeElement
    return () => { if (opener && typeof opener.focus === 'function' && opener.isConnected !== false) opener.focus({ preventScroll: true }) }
  }, [])
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || isImeComposing(event)) return
      event.preventDefault()
      event.stopPropagation()
      onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [])
  const hits = useMemo(() => searchHits(query, { roster, extra, pageAvailable, hasSurface }), [query, roster, extra, hasSurface])
  useEffect(() => { setIndex(0) }, [query])
  useEffect(() => {
    inputRef.current?.focus?.({ preventScroll: true })
    const frame = typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame(() => inputRef.current?.focus?.({ preventScroll: true }))
      : 0
    return () => { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame) }
  }, [])
  useEffect(() => {
    listRef.current?.querySelector?.('[aria-selected=true]')?.scrollIntoView?.({ block: 'nearest' })
  }, [index, query])
  const pick = (hit) => { if (hit) onPick(hit) }
  const icon = (hit) => {
    if (hit.kind === 'bot') return h(BotAvatar, { bot: hit.bot, size: 22, badge: false, live: false })
    if (hit.kind === 'room') return h(RoomAvatar, { room: hit.room, roster, size: 22 })
    if (hit.dshRow) {
      const fallback = IconSettingsOutlineMedium ? h(IconSettingsOutlineMedium, { size: 15 }) : h(GearIcon)
      return h('span', { className: 'bt-set-hit-icon' }, dsh?.renderSlot?.('settings.section.icon', { size: 15, active: false }, {
        only: hit.dshRow.id, fallback,
      }) ?? fallback)
    }
    const Icon = icons?.[hit.icon] ?? GearIcon
    return h('span', { className: 'bt-set-hit-icon' }, h(Icon))
  }
  const rows = []
  hits.forEach((hit, at) => {
    const title = KIND_TITLES[hit.kind]
    if (at === 0 || KIND_TITLES[hits[at - 1].kind] !== title) rows.push(h('div', { key: `head:${title}`, className: 'bt-set-palette-group', role: 'presentation' }, t(title)))
    rows.push(h('button', {
      key: hit.id,
      id: `bt-set-hit-${at}`,
      type: 'button',
      tabIndex: -1,
      role: 'option',
      'aria-selected': at === index,
      className: 'bt-set-search-hit',
      'data-active': at === index || undefined,
      onMouseMove: () => { if (at !== index) setIndex(at) },
      onClick: () => pick(hit),
    },
    icon(hit),
    h('span', { className: 'bt-set-search-title' }, hit.title),
    hit.meta && hit.meta !== hit.title ? h('span', { className: 'bt-set-search-meta' }, hit.meta) : null))
  })
  return h('div', { className: 'bt-set-palette-layer' },
    h('div', { className: 'bt-set-palette-scrim', onMouseDown: onClose }),
    h('div', { className: 'bt-set-palette', role: 'dialog', 'aria-label': t('Search settings') },
      h('div', { className: 'bt-set-palette-head' },
        h(SearchIcon),
        h('input', {
          ref: inputRef,
          type: 'text',
          className: 'bt-set-search-input',
          value: query,
          placeholder: t('Search settings'),
          'aria-label': t('Search settings'),
          role: 'combobox',
          'aria-expanded': hits.length > 0,
          'aria-controls': 'bt-set-hits',
          'aria-activedescendant': hits.length > 0 ? `bt-set-hit-${index}` : undefined,
          autoComplete: 'off',
          spellCheck: false,
          onChange: event => setQuery(event.target.value),
          onKeyDown: (event) => {
            if (isImeComposing(event)) {
              if (event.key === 'Escape') {
                event.stopPropagation()
                event.nativeEvent?.stopPropagation?.()
              }
              return
            }
            if (event.key === 'Tab') { event.preventDefault(); return }
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              event.nativeEvent?.stopPropagation?.()
              onClose()
              return
            }
            if (hits.length === 0) return
            if (event.key === 'ArrowDown') { event.preventDefault(); setIndex(at => (at + 1) % hits.length) }
            else if (event.key === 'ArrowUp') { event.preventDefault(); setIndex(at => (at - 1 + hits.length) % hits.length) }
            else if (event.key === 'Enter') { event.preventDefault(); pick(hits[index] ?? hits[0]) }
          },
        }),
        h('kbd', { className: 'bt-set-kbd' }, 'esc')),
      query.trim() === '' ? null
        : h('div', { ref: listRef, id: 'bt-set-hits', className: 'bt-set-search-list', role: 'listbox', 'aria-label': t('Search settings') },
            hits.length === 0 ? h('div', { className: 'bt-set-search-empty' }, t('No matching settings')) : rows)))
}

export const isMac = () => typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform ?? navigator.userAgent ?? '')

export const SETTINGS_PALETTE_CSS = `
.bt-settings-rail{width:var(--bt-set-nav-w,198px);flex:none;display:flex;flex-direction:column;min-height:0;border-right:.5px solid var(--bt-line);background:var(--bt-sidebar);box-sizing:border-box}
.bt-settings-rail>.bt-settings-nav{width:100%;flex:1;min-height:0;padding:4px 8px 16px;border-right:0;background:none}
.bt-set-search{flex:none;display:flex;align-items:center;gap:7px;margin:14px 8px 8px;padding:0 6px 0 10px;height:32px;border-radius:10px;border:.5px solid var(--bt-line);background:var(--bt-card);color:var(--bt-ink-3);font:inherit;font-size:12px;line-height:16px;text-align:left;cursor:pointer;transition:border-color .14s ease,box-shadow .14s ease,color .14s ease}
.bt-set-search:hover{color:var(--bt-ink-2);border-color:var(--bt-line-2)}
.bt-set-search:focus-visible{outline:2px solid var(--bt-accent);outline-offset:2px}
.bt-set-search-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-set-kbd{flex:none;font:500 11px/16px var(--bt-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);padding:0 5px;border-radius:4px;background:var(--bt-hover);color:var(--bt-ink-2)}
.bt-set-search>svg{flex:none;width:14px;height:14px}
.bt-set-search-input{flex:1;min-width:0;border:0;outline:none;background:none;color:var(--bt-ink);font:inherit;font-size:12px;line-height:16px}
.bt-set-search-input::placeholder{color:var(--bt-ink-3)}
.bt-set-search-list{flex:1;min-height:0;overflow-y:auto;padding:4px 10px 16px;display:flex;flex-direction:column;gap:2px;scrollbar-width:thin}
.bt-set-search-hit{display:flex;align-items:center;gap:8px;padding:7px 10px;border:0;border-radius:10px;background:none;color:var(--bt-ink-2);font:inherit;font-size:13px;line-height:18px;text-align:left;cursor:pointer;transition:background-color .12s ease,color .12s ease}
.bt-set-search-hit:hover,.bt-set-search-hit[data-active]{background:var(--bt-hover);color:var(--bt-ink)}
.bt-set-search-hit:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-set-search-hit>svg{flex:none;width:14px;height:14px;color:var(--bt-ink-2)}
.bt-set-search-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-set-search-meta{flex:none;font-size:11px;line-height:16px;color:var(--bt-ink-3)}
.bt-set-search-empty{padding:16px 10px;font-size:12px;line-height:16px;color:var(--bt-ink-3);text-align:center}
.bt-set-palette-layer{position:absolute;inset:0;z-index:20;display:flex;justify-content:center;padding-top:84px;border-radius:inherit}
.bt-set-palette-scrim{position:absolute;inset:0;background:rgba(0,0,0,.28);border-radius:inherit;animation:bt-fade .16s ease-out}
body[data-ds-dark-theme] .bt-set-palette-scrim{background:rgba(0,0,0,.5)}
.bt-set-palette{position:relative;align-self:flex-start;width:min(620px,calc(100% - 32px));max-height:min(520px,calc(100% - 120px));display:flex;flex-direction:column;border-radius:16px;border:.5px solid var(--bt-glass-rim);background:var(--bt-card);box-shadow:var(--bt-dialog-shadow,0 24px 80px rgba(0,0,0,.24));overflow:hidden;animation:bt-q-in ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing},bt-veil-in .16s ease-out}
.bt-set-palette-head{flex:none;display:flex;align-items:center;gap:12px;height:52px;padding:0 16px;border-bottom:.5px solid var(--bt-line);color:var(--bt-ink-3)}
.bt-set-palette-head>svg{flex:none;width:18px;height:18px}
.bt-set-palette-head .bt-set-search-input{font-size:15px;line-height:20px}
.bt-set-palette .bt-set-search-list{padding:6px 8px 10px}
.bt-set-palette-group{padding:8px 10px 4px;font-size:11px;line-height:16px;color:var(--bt-ink-3)}
.bt-set-palette .bt-set-search-hit{gap:12px;min-height:40px}
.bt-set-hit-icon{flex:none;width:22px;height:22px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;background:var(--bt-hover);color:var(--bt-ink-2)}
.bt-set-hit-icon svg{width:14px;height:14px}
@media(max-width:640px){.bt-set-palette-layer{padding-top:12px}.bt-set-search-input{font-size:16px}}
`

let styleRefs = 0
let styleNode = null

export function useSettingsPaletteStyles() {
  useLayoutEffect(() => {
    if (typeof document === 'undefined' || !document.head) return undefined
    styleRefs += 1
    if (styleNode === null || !styleNode.isConnected) {
      styleNode = installStyles(SETTINGS_PALETTE_CSS, 'settings-palette')
    }
    return () => {
      styleRefs = Math.max(0, styleRefs - 1)
      if (styleRefs === 0 && styleNode !== null) {
        styleNode.remove()
        styleNode = null
      }
    }
  }, [])
}
