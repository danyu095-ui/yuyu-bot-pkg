// Modified locally for 鱼鱼 Bot display naming, 2026-11-15; original Fei2411 DS-Bot source retained.
import { Component, createElement as h, useCallback, useEffect, useRef, useState } from 'react'
import { ACCENT_INKS, INKS } from './inks.js'
import { isMainOf } from './sources.js'
import { MESSAGE_WIDTH, allThemes, effectsOf, flatWidthOf, layoutOf, thinkingShown, widthOf } from './themes.js'
import { CloseIcon, ChevronLeftIcon, ChevronRightIcon, ChatsIcon, ClockIcon, ConnectorIcon, GlobeIcon, InfoIcon, MonitorIcon, OverviewIcon, PhoneIcon, PlugIcon, PlusIcon, SearchIcon, SlidersIcon, TerminalIcon, SETTINGS_ICONS, PaletteIcon, ArrowUpIcon, CheckIcon } from './icons.js'
import { IconAgentPresetOutlineMedium, IconArchiveOutlineMedium, IconPersonalizationOutlineMedium, IconSettingsOutlineMedium, IconUserOutlineMedium } from '@deepseek-ai/dsh-client-ui-primitives'
import { AdminStar, BotAvatar, RoomAvatar } from './mark.js'
import { useEscape } from './overlay-hooks.js'
import { BotSettingsForm, Switch } from './bot-settings.js'
import { Segmented, useGlide, reducedMotion } from './motion.js'
import { GroupSettingsForm, NewGroupForm } from './group-settings.js'
import { CreateBot } from './create-bot.js'
import { KeptPrivateSection } from './kept-private.js'
import { KeyIcon, SecretsPage } from './secret-card.js'
import { UsagePage } from './usage-page.js'
import { ConnectorsPage } from './connectors-page.js'
import { PhonePage } from './phone-page.js'
import { ImPage } from './im-page.js'
import { CapabilitiesPage } from './capability-settings.js'
import { BrowserPage } from './browser-settings.js'
import { ComputerPage } from './computer.js'
import { SchedulesPage } from './schedules.js'
import { FeedbackIcon, FeedbackPage } from './feedback.js'
import { AboutPage } from './about.js'
import { ProvidersPage } from './providers-page.js'
import { McpPage } from './mcp-page.js'
import { BotModelsPage } from './bot-models-page.js'
import { DeepSeekServicesPage } from './services-settings.js'
import { LocalAgentsPage } from './local-agents-page.js'
import { FolderMenu } from './folder-menu.js'
import { ModelMenu } from './model-menu.js'
import { isLocalRoute } from './agent-routes.js'
import { t } from './i18n.js'
import { SettingsTour, canAutoStartTour, hasSectionTour, markTourSeen } from './settings-tour.js'
import { formLocks, releaseFormLock } from './form-lock.js'
import { exitPageAfterTour } from './tour-rules.js'
import { applyVoiceStatus, replyVoice, voiceOption, voiceSaveOutcome } from './speech-playback.js'
import { isImeComposing } from './enter-key.js'
import { SettingsPalette, isMac, useSettingsPaletteStyles } from './settings-palette.js'
import { OverviewPage } from './settings-overview.js'
import { PREFERENCE_ITEMS, SettingsPreferences } from './settings-preferences.js'

const capitalize = word => word[0].toUpperCase() + word.slice(1)

// Settings dialog: a 198px page list beside the page. Bots and group chats each list
// their members, and one opens on its own settings form. Usage widens the dialog.
// Yuyu Bot's pages come first; below a rule, the pages DSH and other plugins register
// (`settings.section`), then Feedback and About. DSH's General rows join General, and
// its Models page opens from Yuyu Bot's Models page as the advanced settings.
// Settings pages in nine groups, two levels: a group opens on its first page and the rest
// sit beside it as anchors. Ported from upstream v0.3.10 (NAV_GROUPS, tag d104d9ca).
const NAV_GROUPS = [
  { id: 'overview', label: 'Overview', icon: 'overview', pages: [['overview', 'Overview']], section: 'top' },
  { id: 'general', label: 'General', icon: 'general', pages: [['general', 'General']], section: 'main' },
  { id: 'appearance', label: 'Appearance', icon: 'appearance', pages: [['appearance', 'Appearance']], section: 'main' },
  {
    id: 'models',
    label: 'Models',
    icon: 'models',
    pages: [['models', 'Models'], ['local-agents', 'Local agents'], ['bot-models', 'Bot models'], ['deepseek-services', 'DeepSeek services']],
    section: 'main',
  },
  {
    id: 'team',
    label: 'Team',
    icon: 'bots',
    pages: [['bots', 'Bots'], ['groups', 'Group chats'], ['schedules', 'Scheduled tasks']],
    section: 'main',
  },
  {
    id: 'connect',
    label: 'Connect',
    icon: 'connectors',
    pages: [['connectors', 'Connectors'], ['im', 'IM'], ['phone', 'Phone'], ['mcp', 'MCP access']],
    section: 'main',
  },
  {
    id: 'tools',
    label: 'Tools',
    icon: 'capabilities',
    pages: [['computer', 'Computer use'], ['browser', 'Browser'], ['capabilities', 'Capabilities'], ['secrets', 'Secrets']],
    section: 'main',
  },
  { id: 'usage', label: 'Usage', icon: 'usage', pages: [['usage', 'Usage']], section: 'main' },
  { id: 'feedback', label: 'Feedback', icon: 'feedback', pages: [['feedback', 'Feedback']], section: 'last' },
  { id: 'about', label: 'About 鱼鱼 Bot', icon: 'about', pages: [['about', 'About 鱼鱼 Bot']], section: 'last' },
]
// `team` and the like were pages before they became groups; an old route still lands.
const GROUP_ALIASES = { team: 'bots', connect: 'connectors', tools: 'computer', guide: 'overview' }
// The flat list every other part of this file reads, derived so the two cannot drift.
const SETTINGS_PAGES = NAV_GROUPS.flatMap(group => group.pages)
const LAST_PAGES = new Set(['feedback', 'about'])
// DSH sections Yuyu Bot's own pages already hold.
const MERGED_SECTIONS = new Set(['general', 'models'])
// DSH General rows that sit under Appearance; the rest go under More.
const LOOK_ITEMS = ['appearance', 'font-size']
const DSH_ICONS = { account: IconUserOutlineMedium, 'agent-presets': IconAgentPresetOutlineMedium, plugins: IconPersonalizationOutlineMedium, 'archived-sessions': IconArchiveOutlineMedium }
export const dshPages = dsh => (dsh?.sections ?? []).filter(row => row.id !== '' && !MERGED_SECTIONS.has(row.id))
const hasSection = (dsh, id) => (dsh?.sections ?? []).some(row => row.id === id)
const dshItem = (dsh, id) => h('div', { key: id, className: 'bt-dsh-item', 'data-item': id },
  dsh.preferences && PREFERENCE_ITEMS.has(id) ? h(SettingsPreferences, { id, preferences: dsh.preferences }) : dsh.renderSlot('settings.general.item', {}, { only: id }))
const PAGE_ICONS = { ...SETTINGS_ICONS, overview: OverviewIcon, appearance: PaletteIcon, models: SlidersIcon, 'local-agents': TerminalIcon, connectors: ConnectorIcon, im: ChatsIcon, phone: PhoneIcon, capabilities: PlugIcon, browser: GlobeIcon, computer: MonitorIcon, schedules: ClockIcon, secrets: KeyIcon, feedback: FeedbackIcon, about: InfoIcon }

// What each MEMORY.md holds by default, in characters of entry text.
const MEMORY_SIZES = [
  { scope: 'group', label: 'Group memory size', size: 12_000 },
  { scope: 'bot', label: 'Bot memory size', size: 8_000 },
  { scope: 'team', label: 'Team memory size', size: 4_000 },
]
function MemorySize({ label, value, save }) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const commit = () => {
    const number = Number(text)
    if (Number.isInteger(number) && number >= 1_000 && number <= 200_000 && number !== value) save(number)
    else setText(String(value))
  }
  return h('input', { className: 'bt-input bt-set-number', type: 'number', min: 1_000, max: 200_000, step: 1_000, 'aria-label': label, value: text, onChange: event => setText(event.target.value), onBlur: commit, onKeyDown: event => { if (event.key === 'Enter') event.target.blur() } })
}

function SetSection({ title, className = '', ...rest }) {
  const rows = rest.children
  return h('section', { className: `bt-set-section ${className}`.trim(), 'data-tour': rest['data-tour'] },
    h('h3', null, title), h('div', { className: 'bt-set-card' }, rows))
}
function SetRow({ label, hint, children, className = '', ...rest }) {
  return h('div', { className: `bt-set-row ${className}`.trim(), 'data-tour': rest['data-tour'] },
    h('div', { className: 'bt-set-copy' }, h('span', null, label), hint ? h('span', { className: 'bt-set-hint' }, hint) : null),
    children ? h('div', { className: 'bt-set-control' }, children) : null)
}

const LAYOUTS = [['bubble', 'Bubble'], ['flat', 'Flat']]
// Interface motion: Full keeps every transition, Reduced drops the decorative ones, None
// turns them off. Bot animation is a separate axis (MOTIONS).
const EFFECTS = [['full', 'Full'], ['reduced', 'Reduced'], ['off', 'None']]
const VOICE_CHOICES = [['system', 'System'], ['deepseek', 'DeepSeek']]

function Choice({ label, value, options, pick }) {
  return h(Segmented, { label, value, className: 'bt-look-seg' }, options.map(([id, text, off]) => h('button', {
    key: id, type: 'button', 'aria-pressed': value === id, 'aria-disabled': off || undefined, disabled: off === true,
    onClick: () => { if (value !== id && !off) pick(id) },
  }, t(text))))
}

// A width in percent of the column. A drag saves once it rests, as the custom accent
// does; a change still waiting when the dialog closes is saved, not dropped.
function WidthSlider({ label, value, save }) {
  const [width, setWidth] = useState(value)
  const pending = useRef(null)
  const timer = useRef(0)
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => { if (pending.current === null) setWidth(value) }, [value])
  const flush = () => {
    const next = pending.current
    pending.current = null
    if (next !== null) saveRef.current(next)
  }
  useEffect(() => () => { clearTimeout(timer.current); flush() }, [])
  const pick = (next) => {
    setWidth(next)
    pending.current = next
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 350)
  }
  const { min, max, step } = MESSAGE_WIDTH
  return h('div', { className: 'bt-range', style: { '--bt-fill': `${((width - min) / (max - min)) * 100}%` } },
    h('input', { type: 'range', min, max, step, value: width, 'aria-label': label, 'aria-valuetext': `${width}%`, onChange: event => pick(Number(event.target.value)) }),
    h('output', null, `${width}%`))
}

function GeneralPage({ roster, actions, run, dsh }) {
  const items = (dsh?.items ?? []).map(row => row.id).filter(id => id !== '')
  const look = LOOK_ITEMS.filter(id => items.includes(id))
  const more = items.filter(id => !LOOK_ITEMS.includes(id))
  const prefs = roster.prefs ?? {}
  const [voice, setVoice] = useState(null)
  const [voiceSaving, setVoiceSaving] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  // The last state the host actually confirmed; a failed save returns to this, never to
  // the value the request asked for.
  const confirmedVoice = useRef(null)
  // Re-read whenever the roster lands a new snapshot: a 401 changes what the host calls
  // ready, and a page that was already mounted would otherwise keep showing "ready" for
  // a key the endpoint just refused. The call does not touch the roster, so this cannot
  // loop back into itself.
  useEffect(() => {
    if (typeof actions.deepseekServices !== 'function') return
    let live = true
    void Promise.resolve(actions.deepseekServices()).then((next) => {
      if (!live) return
      confirmedVoice.current = next
      setVoice(next)
    }).catch(() => {})
    return () => { live = false }
  }, [roster])
  // Two different questions: may the paid voice be picked (is there a key to bill), and
  // is it the one in force. Only the first may disable the option — gating it on the
  // second was a deadlock, since it only became true after the pick was made.
  const { selectable: voiceSelectable, active: voiceActive } = voiceOption(voice)
  // A refusal is recoverable: after a 401 the key is changed here, after a 402 the balance
  // is topped up out there. Both need one press to re-ask, and neither should require the
  // reader to flip the voice to system and back to clear a recorded verdict.
  const retryVoice = () => {
    if (typeof actions.retryDeepseekServices !== 'function') return
    setVoiceSaving(true)
    setVoiceError('')
    void Promise.resolve(actions.retryDeepseekServices()).then((next) => {
      confirmedVoice.current = next
      setVoice(next)
    }, (error) => setVoiceError(error?.message ?? String(error))).finally(() => setVoiceSaving(false))
  }
  const voiceChoices = voiceSelectable ? VOICE_CHOICES : VOICE_CHOICES.map(([id, text]) => [id, text, id === 'deepseek'])
  const themes = allThemes()
  const current = themes[prefs.theme] ? prefs.theme : 'deepseek'
  const [custom, setCustom] = useState(prefs.accent ?? '#4d6bfe')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const pickCustom = (value) => {
    setCustom(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => run(actions.setPrefs({ accent: value })), 350)
  }
  return [
    h(SetSection, { key: 'look', title: t('Appearance') },
      h(SetRow, { label: t('Theme'), 'data-tour': 'tour-theme', hint: t('Colors for the whole team, on every device.') },
        h('select', { className: 'bt-select', 'aria-label': t('Theme'), value: current, onChange: event => run(actions.setPrefs({ theme: event.target.value })) },
          Object.entries(themes).map(([id, theme]) => h('option', { key: id, value: id }, t(theme.label))))),
      h(SetRow, { label: t('Accent'), 'data-tour': 'tour-accent', hint: t('Unread marks, badges, and the brand mark.') },
        h('div', { className: 'bt-swatches' },
          h('button', { type: 'button', className: 'bt-swatch bt-swatch-default', title: t('Theme accent'), 'aria-label': t('Theme accent'), 'aria-pressed': !prefs.accent, onClick: () => run(actions.setPrefs({ accent: null })) }),
          ACCENT_INKS.map(ink => h('button', {
            key: ink, type: 'button', className: 'bt-swatch', title: t(capitalize(ink)), 'aria-label': t(capitalize(ink)), 'aria-pressed': prefs.accent === INKS[ink][0],
            style: { background: INKS[ink][0] }, onClick: () => run(actions.setPrefs({ accent: INKS[ink][0] })),
          })),
          h('label', { className: 'bt-swatch bt-swatch-custom', title: t('Custom accent'), 'data-on': Boolean(prefs.accent) && !ACCENT_INKS.some(ink => INKS[ink][0] === prefs.accent) },
            h('input', { type: 'color', value: custom, 'aria-label': t('Custom accent'), onChange: event => pickCustom(event.target.value) })))),
      h(SetRow, { label: t('Message layout'), 'data-tour': 'tour-layout' }, h(Choice, { label: t('Message layout'), value: layoutOf(prefs), options: LAYOUTS, pick: id => run(actions.setPrefs({ layout: id })) })),
      // The flat layout's text has a width of its own; the bubble width stays for the user's messages.
      layoutOf(prefs) === 'flat' ? h(SetRow, { label: t('Text width') }, h(WidthSlider, { label: t('Text width'), value: flatWidthOf(prefs), save: flatWidth => run(actions.setPrefs({ flatWidth })) })) : null,
      h(SetRow, { label: t('Bubble width') }, h(WidthSlider, { label: t('Bubble width'), value: widthOf(prefs), save: width => run(actions.setPrefs({ width })) })),
      h(SetRow, { label: t('Show thinking') }, h(Switch, { label: t('Show thinking'), on: thinkingShown(prefs), onChange: thinking => run(actions.setPrefs({ thinking })) })),
      look.map(id => dshItem(dsh, id))),
    h(SetSection, { key: 'new', title: t('New Bots') },
      h(SetRow, { label: t('Default model'), 'data-tour': 'tour-default-model', className: 'bt-set-model' },
        h(ModelMenu, {
          bot: { id: 'new-bots', name: t('New Bots'), model: isLocalRoute(prefs.defaultBotModel) ? undefined : prefs.defaultBotModel },
          roster, actions, run, wide: true, withEfforts: false,
          onPick: ref => run(actions.setPrefs({ defaultBotModel: ref })),
        }),
        prefs.defaultBotModel ? h('button', { type: 'button', className: 'bt-soft bt-soft-sm', onClick: () => run(actions.setPrefs({ defaultBotModel: null })) }, t('Reset')) : null)),
    h(SetSection, { key: 'input', title: t('Input') },
      h(SetRow, { label: t('Enter sends message') },
        h(Switch, { label: t('Enter sends message'), on: prefs.enterToSend !== false, onChange: enterToSend => run(actions.setPrefs({ enterToSend })) }))),
    h(SetSection, { key: 'speech', title: t('Spoken replies') },
      h(SetRow, {
        label: t('Reply voice'),
        hint: voiceSelectable ? t('The DeepSeek voice bills your own API key on api.deepseek.com. The system voice is free and works offline.')
          : t('The DeepSeek voice is off until the DeepSeek API key is set. The system voice is free and works offline.'),
      }, h(Choice, { label: t('Reply voice'), value: replyVoice(prefs), options: voiceChoices, pick: (id) => {
        // Saving has three states. The row takes the host's answer as the truth (never
        // the value it asked for), says so while the call is out, and on failure returns
        // to the last confirmed state with the reason.
        setVoiceSaving(true)
        setVoiceError('')
        void Promise.resolve(actions.setReplyVoice(id)).then(
          (next) => {
            const outcome = voiceSaveOutcome(confirmedVoice.current, next, null)
            if (outcome.status !== undefined) { confirmedVoice.current = outcome.status; setVoice(outcome.status) }
            setVoiceError(outcome.error)
          },
          (error) => {
            const outcome = voiceSaveOutcome(confirmedVoice.current, undefined, error)
            if (outcome.status !== undefined) setVoice(outcome.status)
            setVoiceError(outcome.error)
          },
        ).finally(() => setVoiceSaving(false))
      } })),
      voice === null ? null : h('div', { className: 'bt-set-row', 'data-voice-state': voiceSaving ? 'saving' : voiceActive ? 'ready' : 'off' },
        h('span', { className: 'bt-set-hint', 'data-error': voiceError ? '' : undefined }, voiceSaving
          ? t('Saving…')
          : voiceError || (voiceActive
            ? t('Ready. Replies are read by DeepSeek in the voice you picked.')
            : (voice?.tts?.reason ?? t('The DeepSeek voice is not ready.')))),
        voiceActive ? null : h('button', {
          type: 'button', className: 'bt-soft bt-soft-sm', disabled: voiceSaving,
          'data-voice-retry': '', onClick: retryVoice,
        }, t('Check again')))),
    h(SetSection, { key: 'memory', title: t('Memory'), 'data-tour': 'tour-memory' },
      h(SetRow, { label: t('Bring up related memory') },
        h(Switch, { label: t('Bring up related memory'), on: prefs.memoryAutoRecall !== false, onChange: memoryAutoRecall => run(actions.setPrefs({ memoryAutoRecall })) })),
      MEMORY_SIZES.map(({ scope, label, size }) => h(SetRow, { key: scope, label: t(label) },
        h(MemorySize, { label: t(label), value: prefs.memoryLimits?.[scope] ?? size, save: value => run(actions.setPrefs({ memoryLimits: { [scope]: value } })) })))),
    // Settings opens in Agent mode too; there the way goes back to Bot mode.
    actions.setSurface ? h(SetSection, { key: 'mode', title: t('Mode') },
      actions.surfaceMode?.() === 'agent'
        ? h(SetRow, { label: t('Bot mode') }, h('button', { type: 'button', className: 'bt-soft bt-soft-sm', onClick: () => actions.setSurface('bot') }, t('Switch')))
        : h(SetRow, { label: t('Classic Agent mode') }, h('button', { type: 'button', className: 'bt-soft bt-soft-sm', onClick: () => actions.setSurface('agent') }, t('Switch')))) : null,
    h(LocationsSection, { key: 'places', actions, run }),
    more.length > 0 ? h(SetSection, { key: 'more', title: t('More'), className: 'bt-dsh-items' }, more.map(id => dshItem(dsh, id))) : null,
  ]
}

// The desktop app's preload hands its window `dsBotApp`; only there does the data location
// show, since DSH keeps the plugin's data where it runs.
function LocationsSection({ actions, run }) {
  const app = globalThis.dsBotApp
  const [team, setTeam] = useState(null)
  const [data, setData] = useState(null)
  // One change at a time: the data move checks the new folder against the team workspace, and
  // a later team workspace must not finish before an earlier one.
  const [moving, setMoving] = useState(false)
  const busy = useRef(false)
  useEffect(() => {
    void Promise.resolve(actions.folders()).then(info => setTeam(info?.team ?? null)).catch(() => {})
    if (app !== undefined) void Promise.resolve(app.dataLocation()).then(setData).catch(() => {})
  }, [])
  const pickTeam = (path) => {
    if (busy.current) return undefined
    busy.current = true
    setMoving(true)
    return run(Promise.resolve(actions.setTeamWorkspace(path)).then((answer) => {
      setTeam(answer.team)
      app?.teamWorkspaceChanged(answer.team)
    }).finally(() => {
      busy.current = false
      setMoving(false)
    }))
  }
  return h(SetSection, { title: t('Locations'), className: 'bt-set-places' },
    h(SetRow, { label: t('Team workspace'), 'data-tour': 'tour-locations', hint: t('Where Bots without a folder of their own work.') },
      team === null ? null : h(FolderMenu, { value: team, team: true, actions, run, onPick: pickTeam, disabled: moving })),
    data === null ? null : h(SetRow, { label: t('Data location'), hint: data.path },
      data.fixed ? null : h('button', { type: 'button', className: 'bt-soft bt-soft-sm', disabled: moving, onClick: () => { if (!busy.current) void run(app.moveData(team ?? undefined)) } }, t('Change…'))))
}

// The first Main Bot is the sidebar tile. Picking another Bot there hands it the role
// in one step; more Main Bots can sit beside it.
function MainBotsSection({ roster, actions, run }) {
  const mains = (roster.mainBotIds ?? []).map(id => roster.byId[id]).filter(Boolean)
  const [first, ...others] = mains
  const candidates = roster.bots.filter(bot => !isMainOf(roster, bot.id))
  return h(SetSection, { title: t('Main Bot'), 'data-tour': 'tour-main-bot' },
    h(SetRow, {
      label: t('Main Bot'),
      hint: first ? t('First in the sidebar. Pick another Bot to hand it the role; {name} then stops being a Main Bot.', { name: first.name }) : undefined,
    },
    h('select', {
      className: 'bt-select', 'aria-label': t('Main Bot'), value: first?.id ?? '',
      onChange: event => run(actions.setMain(event.target.value, true, first ? { replace: first.id } : {})),
    }, first ? null : h('option', { value: '' }, t('Choose a Bot…')), roster.bots.map(bot => h('option', { key: bot.id, value: bot.id }, bot.name)))),
    others.map(bot => h(SetRow, { key: bot.id, label: bot.name, hint: t('Also a Main Bot.') },
      h('button', { type: 'button', className: 'bt-soft bt-soft-sm', onClick: () => run(actions.setMain(bot.id, true, { primary: true })) }, t('Move to first')),
      h('button', { type: 'button', className: 'bt-soft bt-soft-sm', onClick: () => run(actions.setMain(bot.id, false)) }, t('Remove Main Bot role')))),
    candidates.length > 0 ? h(SetRow, { label: t('Add a Main Bot'), hint: t('Main Bots can create and change Bots, and run every group chat.') },
      h('select', {
        className: 'bt-select', 'aria-label': t('Add a Main Bot'), value: '',
        onChange: (event) => { if (event.target.value) void run(actions.setMain(event.target.value, true)) },
      }, h('option', { value: '' }, t('Choose a Bot…')), candidates.map(bot => h('option', { key: bot.id, value: bot.id }, bot.name)))) : null)
}

const MOTIONS = [['quiet', 'Quiet'], ['normal', 'Normal'], ['lively', 'Lively']]
function MotionSection({ roster, actions, run }) {
  const motion = roster.prefs?.motion === 'quiet' || roster.prefs?.motion === 'lively' ? roster.prefs.motion : 'normal'
  return h(SetSection, { title: t('Animation'), 'data-tour': 'tour-motion' },
    h(SetRow, { label: t('Bot animation') },
      h(Segmented, { label: t('Bot animation'), value: motion, className: 'bt-motion-seg' }, MOTIONS.map(([id, label]) => h('button', {
        key: id, type: 'button', 'aria-pressed': motion === id,
        onClick: () => { if (motion !== id) run(actions.setPrefs({ motion: id })) },
      }, t(label))))))
}

// Whether the shell is in its dark theme, read from the body flag DSH sets and kept in
// step through a MutationObserver: the preview below has to follow a switch made in
// another window (upstream v0.3.10 settings.js:182).
function useDarkMode() {
  const read = () => typeof document !== 'undefined' && document.body?.hasAttribute?.('data-ds-dark-theme') === true
  const [dark, setDark] = useState(read)
  useEffect(() => {
    if (typeof document === 'undefined' || !document.body || typeof MutationObserver !== 'function') return undefined
    const sync = () => setDark(read())
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
    return () => observer.disconnect()
  }, [])
  return dark
}

// Every theme as the card it will look like: its own page, sidebar, accent and two
// bubbles, drawn from the palette the theme declares for the theme in use.
function ThemeGallery({ themes, current, dark, onPick }) {
  return h('div', { className: 'bt-theme-grid', role: 'group', 'aria-label': t('Theme'), 'data-tour': 'theme-grid' },
    Object.entries(themes).map(([id, theme]) => {
      const palette = dark ? theme.dark : theme.light
      const active = current === id
      return h('button', {
        key: id,
        type: 'button',
        className: 'bt-theme-card',
        'aria-pressed': active,
        onClick: () => { if (!active) onPick(id) },
      },
      h('span', { className: 'bt-theme-preview', style: { background: palette.bg } },
        h('span', { className: 'bt-theme-preview-side', style: { background: palette.sidebar } },
          h('span', { className: 'bt-theme-preview-dot', style: { background: palette.accent } }),
          h('span', { className: 'bt-theme-preview-bar', style: { background: palette.text } }),
          h('span', { className: 'bt-theme-preview-bar bt-theme-preview-bar-sm', style: { background: palette.text } })),
        h('span', { className: 'bt-theme-preview-main' },
          h('span', { className: 'bt-theme-preview-b1', style: { background: palette.bubble } }),
          h('span', { className: 'bt-theme-preview-b2', style: { background: palette.user } }))),
      h('span', { className: 'bt-theme-card-foot' },
        h('span', null, t(theme.label)),
        active ? h('span', { className: 'bt-theme-check', 'aria-hidden': true }, h(CheckIcon)) : null))
    }))
}

// The look as it is now: the page's own colors, sizes and widths on a short exchange.
// Every control below saves at once, so the preview reads the live theme.
function LookPreview({ roster, prefs }) {
  const bots = roster.bots ?? []
  const main = roster.byId?.[roster.mainBotIds?.[0]] ?? bots[0]
  const shown = [main, ...bots.filter(bot => bot !== main)].filter(Boolean).slice(0, 3)
  const flat = layoutOf(prefs) === 'flat'
  const width = widthOf(prefs)
  return h('div', { className: 'bt-look', 'aria-hidden': true, 'data-flat': flat || undefined },
    h('div', { className: 'bt-look-side' },
      shown.map((bot, at) => h('span', { key: bot.id, className: 'bt-look-row', 'data-on': at === 0 || undefined },
        h(BotAvatar, { bot, size: 22, badge: false, live: at === 0 }),
        h('span', { className: 'bt-look-name' }, bot.name)))),
    h('div', { className: 'bt-look-chat' },
      h('div', { className: 'bt-look-user', style: { maxWidth: `${width}%` } }, t('Plan a three-day trip to Kyoto.')),
      thinkingShown(prefs) ? h('div', { className: 'bt-look-think' }, h(ClockIcon), t('Thought for a few seconds'), h(ChevronRightIcon)) : null,
      h('div', { className: 'bt-look-bot', style: { maxWidth: `${flat ? flatWidthOf(prefs) : width}%` } },
        t('Day one: the eastern temples. Day two: Arashiyama. Day three: Nishiki Market and a quiet tea house.')),
      h('div', { className: 'bt-look-composer' }, h('span', { className: 'bt-look-placeholder' }, t('Message')), h('span', { className: 'bt-look-send' }, h(ArrowUpIcon)))))
}

// Appearance: the theme, the accent, the layout widths and the two motion axes, with the
// look itself above them. Upstream v0.3.10 settings.js:243-301; the DSH rows that belong
// to the look (appearance, font-size) draw through dshItem, so a plugin's own control
// still lands here.
function AppearancePage({ roster, actions, run, dsh }) {
  const dark = useDarkMode()
  const items = (dsh?.items ?? []).map(row => row.id).filter(id => id !== '')
  const look = LOOK_ITEMS.filter(id => items.includes(id))
  const prefs = roster.prefs ?? {}
  const themes = allThemes()
  const current = themes[prefs.theme] ? prefs.theme : 'deepseek'
  const motion = prefs.motion === 'quiet' || prefs.motion === 'lively' ? prefs.motion : 'normal'
  const [custom, setCustom] = useState(prefs.accent ?? '#4d6bfe')
  const timer = useRef(0)
  const pendingAccent = useRef(null)
  const saveAccent = useRef((value) => run(actions.setPrefs({ accent: value })))
  saveAccent.current = (value) => run(actions.setPrefs({ accent: value }))
  const flushAccent = () => {
    clearTimeout(timer.current)
    const value = pendingAccent.current
    if (value === null) return
    pendingAccent.current = null
    void saveAccent.current(value)
  }
  useEffect(() => flushAccent, [])
  const pickCustom = (value) => {
    setCustom(value)
    pendingAccent.current = value
    clearTimeout(timer.current)
    timer.current = setTimeout(flushAccent, 350)
  }
  const pickPreset = (value) => {
    clearTimeout(timer.current)
    pendingAccent.current = null
    return run(actions.setPrefs({ accent: value }))
  }
  return [
    h(LookPreview, { key: 'preview', roster, prefs }),
    h(SetSection, { key: 'look', title: t('Theme') },
      h('div', { className: 'bt-set-row bt-theme-row' },
        h(ThemeGallery, { themes, current, dark, onPick: theme => run(actions.setPrefs({ theme })) })),
      h(SetRow, { label: t('Accent'), tour: 'accent' },
        h('div', { className: 'bt-swatches' },
          h('button', { type: 'button', className: 'bt-swatch bt-swatch-default', title: t('Theme accent'), 'aria-label': t('Theme accent'), 'aria-pressed': !prefs.accent, onClick: () => pickPreset(null) }),
          ACCENT_INKS.map(ink => h('button', {
            key: ink, type: 'button', className: 'bt-swatch', title: t(capitalize(ink)), 'aria-label': t(capitalize(ink)), 'aria-pressed': prefs.accent === INKS[ink][0],
            style: { background: `var(--bt-ink-${ink})` }, onClick: () => pickPreset(INKS[ink][0]),
          })),
          h('label', { className: 'bt-swatch bt-swatch-custom', title: t('Custom accent'), 'data-on': Boolean(prefs.accent) && !ACCENT_INKS.some(ink => INKS[ink][0] === prefs.accent) },
            h('input', { type: 'color', value: custom, 'aria-label': t('Custom accent'), onChange: event => pickCustom(event.target.value) })))),
      look.map(id => dshItem(dsh, id))),
    h(SetSection, { key: 'messages', title: t('Messages'), tour: 'layout' },
      h(SetRow, { label: t('Message layout') }, h(Choice, { label: t('Message layout'), value: layoutOf(prefs), options: LAYOUTS, pick: id => run(actions.setPrefs({ layout: id })) })),
      // The flat layout's text has a width of its own; the bubble width stays for the user's messages.
      layoutOf(prefs) === 'flat' ? h(SetRow, { label: t('Text width') }, h(WidthSlider, { label: t('Text width'), value: flatWidthOf(prefs), save: flatWidth => run(actions.setPrefs({ flatWidth })) })) : null,
      h(SetRow, { label: t('Bubble width') }, h(WidthSlider, { label: t('Bubble width'), value: widthOf(prefs), save: width => run(actions.setPrefs({ width })) })),
      h(SetRow, { label: t('Show thinking') }, h(Switch, { label: t('Show thinking'), on: thinkingShown(prefs), onChange: thinking => run(actions.setPrefs({ thinking })) }))),
    h(SetSection, { key: 'motion', title: t('Motion'), tour: 'motion' },
      h(SetRow, { label: t('Interface motion') }, h(Choice, { label: t('Interface motion'), value: effectsOf(prefs), options: EFFECTS, pick: id => run(actions.setPrefs({ effects: id })) })),
      h(SetRow, { label: t('Bot animation') }, h(Choice, { label: t('Bot animation'), value: motion, options: MOTIONS, className: 'bt-motion-seg', pick: id => run(actions.setPrefs({ motion: id })) }))),
  ]
}

function BotsPage({ roster, actions, run, startCreating = false }) {
  const [creating, setCreating] = useState(startCreating)
  useEffect(() => { if (startCreating) setCreating(true) }, [startCreating])
  return [
    h(MainBotsSection, { key: 'main', roster, actions, run }),
    h(MotionSection, { key: 'motion', roster, actions, run }),
    creating
      // Marked so the guide knows this form replaced the button it just highlighted:
      // that form is the step's consequence, not a page that lost its control.
      ? h('div', { key: 'create', 'data-tour-form': 'new-bot' }, h(CreateBot, { roster, actions, inline: true, onBack: () => setCreating(false), onCreated: (bot) => { actions.allowTourClose?.(); actions.openSettings('bots', bot.id) } }))
      : h('div', { key: 'new', className: 'bt-actions', 'data-tour': 'tour-new-bot' },
          h('button', { type: 'button', className: 'bt-soft bt-soft-sm bt-with-icon', onClick: () => setCreating(true) }, h(PlusIcon), t('New Bot'))),
    h(SetSection, { key: 'bots', title: t('Bots · {count}', { count: roster.bots.length }), 'data-tour': 'tour-bot-list' },
      roster.bots.map(bot => h('button', { key: bot.id, type: 'button', className: 'bt-set-row', onClick: () => actions.openSettings('bots', bot.id) },
        h('span', { className: 'bt-set-bot' },
          h(BotAvatar, { bot, size: 28, badge: false, live: false }),
          h('span', { className: 'bt-row-title' }, bot.name),
          bot.role ? h('span', { className: 'bt-tag' }, bot.role) : null,
          isMainOf(roster, bot.id) ? h('span', { className: 'bt-tag' }, t('Main Bot')) : null,
          bot.hidden && !isMainOf(roster, bot.id) ? h('span', { className: 'bt-tag' }, t('Hidden')) : null),
        h('span', { className: 'bt-chevron' }, h(ChevronRightIcon))))),
    h(KeptPrivateSection, { key: 'kept', roster, actions, run, Section: SetSection, Row: SetRow }),
  ]
}

function GroupsPage({ roster, actions, run }) {
  const [creating, setCreating] = useState(false)
  return [
    creating
      ? h(NewGroupForm, { key: 'create', roster, actions, run, onCancel: () => setCreating(false), onCreated: (room) => { actions.allowTourClose?.(); actions.openSettings('groups', room.id) } })
      : h('div', { key: 'new', className: 'bt-actions', 'data-tour': 'tour-new-group' },
          h('button', { type: 'button', className: 'bt-soft bt-soft-sm bt-with-icon', disabled: roster.bots.length < 2, title: roster.bots.length < 2 ? t('A group chat needs at least two Bots') : undefined, onClick: () => setCreating(true) }, h(PlusIcon), t('Create group chat'))),
    h(SetSection, { key: 'groups', title: t('Group chats · {count}', { count: roster.rooms.length }), 'data-tour': 'tour-group-list' },
      roster.rooms.length === 0
        ? h(SetRow, { label: t('No group chats yet.'), hint: t('A group chat lets several Bots work on one thing with you.') })
        : roster.rooms.map((room) => {
            const admin = roster.byId[room.admin]
            return h('button', { key: room.id, type: 'button', className: 'bt-set-row', onClick: () => actions.openSettings('groups', room.id) },
              h('span', { className: 'bt-set-bot' },
                h(RoomAvatar, { room, roster, size: 28 }),
                h('span', { className: 'bt-row-title' }, room.name),
                h('span', { className: 'bt-tag' }, t('{count} members', { count: room.members.length })),
                admin ? h('span', { className: 'bt-tag bt-tag-admin' }, h(AdminStar), admin.name) : null,
                room.hidden ? h('span', { className: 'bt-tag' }, t('Hidden')) : null),
              h('span', { className: 'bt-chevron' }, h(ChevronRightIcon)))
          })),
  ]
}

// A page that throws while it renders shows a line in its place. Uncaught, the
// error takes down the plugin's whole overlay, and no dialog opens again until
// the window reloads. The page's key resets it; Usage stays mounted, so its
// boundary resets when the shown page changes.
class PageBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidUpdate(previous) { if (this.state.failed && previous.reset !== this.props.reset) this.setState({ failed: false }) }
  componentDidCatch(error) { console.error('yuyu-bot: a settings page failed', error) }
  render() { return this.state.failed ? h('div', { className: 'bt-error', role: 'alert' }, t('This page could not be shown.')) : this.props.children }
}

// Where a part of a scrolling page sits, for the anchor row: the last part whose top
// has passed the top of the box, or the last one once the box is scrolled to its end.
// Upstream v0.3.10 settings.js:469-477.
function partAt(box) {
  const parts = [...(box?.querySelectorAll?.('[data-part]') ?? [])]
  if (parts.length === 0) return null
  if (box.scrollTop + box.clientHeight >= box.scrollHeight - 2) return parts.at(-1).dataset.part
  const top = box.getBoundingClientRect().top + 24
  let found = parts[0]
  for (const part of parts) if (part.getBoundingClientRect().top <= top) found = part
  return found.dataset.part
}

// While `leaving`, the dialog plays its exit and takes no input.
export function SettingsDialog({ page, id, roster, actions: rawActions, useUpdate, leaving = false, dsh }) {
  // The lock itself lives where every exit passes — `team-actions`' openSettings and
  // closeSettings — and it is owned by the form (see form-lock.js), so leaving the guide
  // no longer leaves it stuck. This object only carries the "finished successfully" hand-on.
  const actions = { ...rawActions, allowTourClose: () => releaseFormLock() }
  const [error, setError] = useState('')
  const dialogRef = useRef(null)
  // The scrolling body of a domain's shared page, for the anchor row (upstream :489).
  const scrollRef = useRef(null)
  const [tour, setTour] = useState(null)
  const startTour = useCallback(mode => setTour({ mode, nonce: Date.now() }), [])
  // A fresh profile opens Settings for the first time: the newcomer's guide runs by
  // itself, but only when the dialog was opened at its own general page. Opening usage,
  // plugins or a Bot's form is not a request for a tour, and the guide must not drag the
  // user off to Models. On the way out it puts the page back where they were.
  // Only the guide that opened by itself puts the reader back where they were. A section
  // guide started from that section's own button must not drag them off the page they
  // went to on their own — "Open Plugins" would otherwise bounce straight back.
  const entranceRef = useRef(null)
  const selfStartedRef = useRef(false)
  // A fresh profile has no key yet, so Settings opens on Models; the guide starts there.
  // It also starts when the reader walks to General themselves — that is what they do
  // after reading the Models page, and the old mount-only check never looked again, so a
  // real newcomer saw no card at all. Usage, plugins and a Bot's form are still not a
  // request for a guide. One attempt per dialog is enough: the seen flag decides the rest.
  // Each mode is tried once per dialog: General and Models open the newcomer's guide, and
  // any other page that has its own guide (Connectors, Usage, …) opens that one. Both go
  // through the same canAutoStartTour — fixing only the General path would leave half the
  // guide unseen, which is what a real newcomer ran into.
  const autoTriedRef = useRef(new Set())
  useEffect(() => {
    if (tour !== null) return
    const here = page ?? 'general'
    const mode = here === 'overview' || here === 'general' || here === 'models' ? 'full' : (hasSectionTour(here) ? here : null)
    if (mode === null || autoTriedRef.current.has(mode)) return
    if (!canAutoStartTour(mode)) return
    autoTriedRef.current.add(mode)
    entranceRef.current = here
    selfStartedRef.current = true
    setTour({ mode, nonce: 1 })
  }, [page, tour])
  const endTour = useCallback(() => {
    const back = exitPageAfterTour({ selfStarted: selfStartedRef.current, entrance: entranceRef.current })
    // One restore per self-started guide: a later section guide ends where it was.
    entranceRef.current = null
    selfStartedRef.current = false
    setTour(null)
    if (back !== null) rawActions.openSettings(back)
  }, [rawActions])
  useSettingsPaletteStyles()
  const [palette, setPalette] = useState(id === 'search')
  const paletteRef = useRef(palette)
  paletteRef.current = palette
  const tourRef = useRef(tour)
  tourRef.current = tour
  const openPalette = useCallback(() => {
    if (formLocks(dialogRef.current)) return
    if (tourRef.current !== null) {
      markTourSeen(tourRef.current.mode)
      endTour()
    }
    setPalette(true)
  }, [endTour])
  useEffect(() => {
    if (id !== 'search') return
    setPalette(true)
    rawActions.openSettings(page ?? 'general', null)
  }, [id, page, rawActions])
  useEffect(() => {
    if (!palette || tour === null || !selfStartedRef.current) return
    entranceRef.current = null
    selfStartedRef.current = false
    setTour(null)
  }, [palette, tour])
  // ⌘K on a Mac, Ctrl+K elsewhere, toggles search from anywhere in Settings. Ctrl+K on a
  // Mac stays the text fields' delete-to-end.
  useEffect(() => {
    if (leaving || typeof window === 'undefined') return undefined
    const mac = isMac()
    const onKeyDown = (event) => {
      if (event.defaultPrevented || isImeComposing(event)) return
      const modifier = mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
      if (!modifier || event.altKey || event.shiftKey || (event.code !== 'KeyK' && String(event.key).toLowerCase() !== 'k')) return
      event.preventDefault()
      event.stopPropagation()
      if (paletteRef.current) setPalette(false)
      else openPalette()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [leaving, openPalette])
  // Closing the dialog while the guide is up counts as leaving it: without this the
  // next open would show it again, which is the other half of "it keeps coming back".
  const close = useCallback(() => {
    if (tour !== null) markTourSeen(tour.mode)
    actions.closeSettings()
  }, [tour, actions])
  useEscape(close)
  const run = promise => Promise.resolve(promise)
    .then(() => { setError(''); return true })
    .catch(failure => { setError(failure?.message ?? String(failure)); return false })
  // A Bot or group deleted while its form is open leaves its page on the list.
  const bot = page === 'bots' && id ? roster.byId[id] : undefined
  const room = page === 'groups' && id ? roster.roomsById[id] : undefined
  const pages = SETTINGS_PAGES.filter(([key]) => key !== 'models' || actions.providers !== undefined)
  const extra = dshPages(dsh)
  // A DSH page is `dsh` with its section id; one no longer registered falls back to General.
  const section = page === 'dsh' ? extra.find(row => row.id === id) : undefined
  // DSH's Models page, one level into Models.
  const advanced = page === 'models' && id === 'advanced' && hasSection(dsh, 'models')
  const shown = section ? 'dsh' : pages.some(([key]) => key === page) ? page : 'general'
  const pageAvailable = key => pages.some(([pageKey]) => pageKey === key)
  const hasSurface = typeof actions.setSurface === 'function'
  const pickHit = (hit) => {
    if (!hit || formLocks(dialogRef.current)) return
    setPalette(false)
    if (tourRef.current !== null) {
      markTourSeen(tourRef.current.mode)
      endTour()
    }
    if (hit.page === 'dsh') actions.openSettings('dsh', hit.dshId)
    else if (hit.target === undefined) actions.openSettings(hit.page)
    else actions.openSettings(hit.page, hit.target)
  }
  const usageFocus = shown === 'usage' && id ? id : null
  const label = section ? section.label : advanced ? t('Advanced settings') : t(pages.find(([key]) => key === shown)[1])
  const back = bot ? t('Back to Bots') : room ? t('Back to group chats') : usageFocus ? t('All usage') : advanced ? t('Back to models') : null
  const nav = useGlide(section ? `dsh:${section.id}` : shown, { axis: 'y' })
  const depth = bot || room || advanced ? 1 : 0
  const activeGroup = NAV_GROUPS.find(group => group.pages.some(([key]) => key === shown)) ?? NAV_GROUPS[0]
  // The parts of a domain share one scrolling page while none is drilled into
  // (upstream v0.3.10 settings.js:610). A single-page domain has no parts, and so no
  // anchor row: overview／general／usage／feedback／about are not missing anything.
  const parts = !section && depth === 0 && activeGroup.pages.length > 1 ? activeGroup.pages : null
  const partKeys = parts ? parts.map(([key]) => key) : []
  const [spied, setSpied] = useState(null)
  const activePart = parts ? (partKeys.includes(spied) ? spied : shown) : null
  const anchors = useGlide(activePart ?? '', { axis: 'x', selector: '[aria-current="location"]' })
  // Phone width: the anchor row scrolls sideways, so the current one stays in it.
  useEffect(() => {
    anchors.box.current?.querySelector?.('[aria-current=location]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [activePart])
  // A page enters from the right when it is one level in, from the left when it comes
  // back out, and from below beside it. Parts of one domain share a page, so moving
  // between them scrolls instead — the key is the domain, not the page (upstream :622).
  const pageKey = parts
    ? `group:${activeGroup.id}`
    : `${shown}:${bot?.id ?? room?.id ?? section?.id ?? (advanced ? 'advanced' : '')}`
  const last = useRef({ key: pageKey, depth, move: 'up' })
  if (last.current.key !== pageKey) {
    last.current = { key: pageKey, depth, move: depth > last.current.depth ? 'in' : depth < last.current.depth ? 'out' : 'up' }
  }
  // The part an anchor scrolled to itself; the route it sets does not jump again.
  const anchored = useRef(null)
  // A user's own scroll wins over the settle that follows a route change.
  const userScrolled = useRef(false)
  const heading = useRef(null)
  const headingTimer = useRef(0)
  useEffect(() => () => clearTimeout(headingTimer.current), [])
  const scrollToPart = (key, smooth) => {
    const box = scrollRef.current
    const target = box?.querySelector?.(`[data-part="${key}"]`)
    if (!box || !target) return
    const top = key === partKeys[0] ? 0 : target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 4
    box.scrollTo?.({ top: Math.max(0, top), behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' })
  }
  useEffect(() => {
    if (!parts) return undefined
    if (anchored.current === shown) { anchored.current = null; return undefined }
    anchored.current = null
    heading.current = null
    setSpied(shown)
    userScrolled.current = false
    const settle = () => { if (!userScrolled.current) scrollToPart(shown, false) }
    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(settle) : 0
    const later = setTimeout(settle, 420)
    return () => { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame); clearTimeout(later) }
  }, [shown, pageKey])
  const onPartsScroll = () => {
    const next = partAt(scrollRef.current)
    if (heading.current !== null) {
      if (next !== heading.current) return
      heading.current = null
    }
    if (next && next !== spied) setSpied(next)
  }
  // Wheel, touch and the scrollbar all mean the user took over.
  const takeOver = () => {
    userScrolled.current = true
    heading.current = null
  }
  const goPart = (key) => {
    userScrolled.current = true
    heading.current = key
    clearTimeout(headingTimer.current)
    // The hold lapses without moving the mark: a short last part the box cannot bring to
    // the top keeps the anchor that was picked until the user scrolls.
    headingTimer.current = setTimeout(() => { heading.current = null }, 900)
    setSpied(key)
    scrollToPart(key, true)
    if (key !== shown) {
      anchored.current = key
      actions.openSettings(key)
    }
  }
  // A group's pages render as parts of one page titled with the page's own name.
  const beta = key => (key === 'phone' ? h('span', { className: 'bt-tag bt-tab-tag' }, t('Beta')) : null)
  // One page's content, whichever part of the domain is showing (upstream :792-793).
  const pageOf = key => h(PageBoundary, null,
    key === 'computer' ? h(ComputerPage, { roster, actions, run, Section: SetSection, Row: SetRow, Switch }) : null,
    key === 'general' ? h(GeneralPage, { roster, actions, run, dsh }) : null,
    key === 'appearance' ? h(AppearancePage, { roster, actions, run, dsh }) : null,
    key === 'overview' ? h(OverviewPage, { roster, actions, run, icons: PAGE_ICONS, onSearch: openPalette }) : null,
    key === 'models' && !advanced ? h(ProvidersPage, { actions, run, Section: SetSection, advanced: hasSection(dsh, 'models') ? () => actions.openSettings('models', 'advanced') : null }) : null,
    advanced ? h('div', { className: 'bt-dsh-section' }, dsh.renderSlot('settings.section', { close }, { only: 'models' })) : null,
    section ? h('div', { className: 'bt-dsh-section' }, dsh.renderSlot('settings.section', { close }, { only: section.id })) : null,
    key === 'local-agents' ? h(LocalAgentsPage, { run, Section: SetSection, Row: SetRow }) : null,
    key === 'bot-models' ? h(BotModelsPage, { roster, actions, run, Section: SetSection }) : null,
    key === 'deepseek-services' ? h(DeepSeekServicesPage, { actions, run, Section: SetSection, Row: SetRow, Switch, Segmented }) : null,
    key === 'mcp' ? h(McpPage, { roster, actions, Section: SetSection, Row: SetRow }) : null,
    bot ? h('div', { className: 'bt-settings-form' }, h(BotSettingsForm, { key: bot.id, bot, roster, actions, run })) : null,
    key === 'bots' && !bot ? h(BotsPage, { roster, actions, run, startCreating: id === 'new' }) : null,
    room ? h('div', { className: 'bt-settings-form' }, h(GroupSettingsForm, { key: room.id, room, roster, actions, run })) : null,
    key === 'groups' && !room ? h(GroupsPage, { roster, actions, run }) : null,
    key === 'connectors' ? h(ConnectorsPage, { roster, actions }) : null,
    key === 'im' ? h(ImPage, { roster, actions }) : null,
    key === 'capabilities' ? h(CapabilitiesPage, { roster, actions, run }) : null,
    key === 'phone' ? h(PhonePage, { roster, actions, Section: SetSection, Row: SetRow }) : null,
    key === 'browser' ? h(BrowserPage, { roster, actions, run, Section: SetSection, Row: SetRow }) : null,
    key === 'schedules' ? h(SchedulesPage, { roster, actions, start: id ?? undefined }) : null,
    key === 'secrets' ? h(SecretsPage, { roster, actions, run, Section: SetSection }) : null,
    key === 'feedback' ? h(FeedbackPage, { actions, run, Section: SetSection, Row: SetRow }) : null,
    key === 'about' ? h(AboutPage, { useUpdate, actions, run, Section: SetSection, Row: SetRow, onStartTour: () => startTour('full') }) : null)
  // Usage stays mounted from its first visit until Settings closes: coming back to it
  // shows the same page at once instead of loading it again. Meanwhile it keeps its
  // rendered state off screen (content-visibility).
  const [usageOpened, setUsageOpened] = useState(shown === 'usage')
  if (shown === 'usage' && !usageOpened) setUsageOpened(true)
  const errorLine = error ? h('div', { className: 'bt-error', role: 'alert', style: { padding: 0 } }, error) : null
  const pageButton = (key, text) => h('button', {
    key, type: 'button', className: 'bt-settings-item', 'aria-current': shown === key ? 'page' : undefined, onClick: () => actions.openSettings(key),
  }, h(PAGE_ICONS[key]), t(text), key === 'phone' ? h('span', { className: 'bt-tag', style: { marginLeft: 'auto' } }, t('Beta')) : null)
  // Upstream v0.3.10 settings.js:721-741. The rail lists one entry per domain and the
  // domain's own pages share one scrolling page behind a row of anchors, so a group is
  // one button that lands on its first page rather than a label with every page under it.
  // The corner marker needs four live values the host does not hand us yet; the empty
  // implementation keeps the shape landing now and the markers come in a second pass.
  // What each group's mark says. Upstream v0.3.10 settings.js:721-727. The data all comes
  // from the roster the shell already holds: host/channel.js:114 gives models, :146 gives
  // phone as rt.phoneView() — { on, status, phones: [{ connected }] }.
  const hasProviders = actions.providers !== undefined
  const update = useUpdate?.(value => value) ?? {}
  const usableModels = (roster.models ?? []).filter(entry => entry.needsKey !== true && !isLocalRoute(entry.ref))
  const needsModel = hasProviders && usableModels.length === 0
  const keyMissing = (roster.models ?? []).some(entry => entry.needsKey === true && (roster.bots ?? []).some(one => (one.model ?? one.appliedModel) === entry.ref))
  const phoneConnected = Boolean(roster.phone?.on && roster.phone?.status === 'online' && (roster.phone?.phones ?? []).some(entry => entry.connected))
  // Three of the four marks draw. The styles for them (bt-settings-dot／-count／-chip) are
  // not in this tree yet, so they land as elements without a look; that is expected and
  // written into the screenshot note for this round.
  const groupStatus = (groupId) => {
    if (groupId === 'models' && (needsModel || keyMissing)) return h('span', { className: 'bt-settings-dot', 'data-tone': 'warn', role: 'img', 'aria-label': t('Needs your attention') })
    if (groupId === 'connect' && phoneConnected) return h('span', { className: 'bt-settings-dot', 'data-tone': 'ok', role: 'img', 'aria-label': t('Phone online') })
    if (groupId === 'team' && (roster.bots?.length ?? 0) > 0) return h('span', { className: 'bt-settings-count' }, roster.bots.length)
    if (groupId === 'about' && update.available) return h('span', { className: 'bt-settings-chip' }, t('Update'))
    return null
  }
  const groupButton = (group) => {
    const active = !section && activeGroup.id === group.id
    return h('button', {
      key: group.id,
      type: 'button',
      className: 'bt-settings-item',
      'aria-current': active ? 'page' : undefined,
      onClick: () => actions.openSettings(group.pages[0][0]),
    },
    h(PAGE_ICONS[group.icon]),
    h('span', { className: 'bt-settings-label' }, t(group.label)),
    groupStatus(group.id))
  }
  return h('div', { className: 'bt-settings-layer', 'data-leaving': leaving || undefined },
    h('div', { className: 'bt-scrim', onMouseDown: close }),
    h('div', { className: 'bt-settings', ref: dialogRef, role: 'dialog', 'aria-modal': true, 'aria-label': t('Settings'), 'data-shortcut-modal': 'settings' },
      h('div', { className: 'bt-settings-rail' },
        h('button', { type: 'button', className: 'bt-set-search', 'data-tour': 'search', 'aria-haspopup': 'dialog', 'aria-keyshortcuts': isMac() ? 'Meta+K' : 'Control+K', onClick: openPalette },
          h(SearchIcon),
          h('span', { className: 'bt-set-search-label' }, t('Search')),
          h('kbd', { className: 'bt-set-kbd' }, isMac() ? '⌘K' : 'Ctrl K')),
      h('nav', { ref: nav.box, className: 'bt-settings-nav', 'aria-label': t('Settings pages') },
        h('span', { ref: nav.thumb, className: 'bt-thumb', 'aria-hidden': true }),
        NAV_GROUPS.filter(group => group.section !== 'last' && group.pages.some(([key]) => pageAvailable(key))).map(groupButton),
        extra.length > 0 ? h('span', { className: 'bt-settings-rule', 'aria-hidden': true }) : null,
        extra.map(row => h('button', {
          key: `dsh:${row.id}`, type: 'button', className: 'bt-settings-item', 'aria-current': section?.id === row.id ? 'page' : undefined,
          onClick: () => actions.openSettings('dsh', row.id),
        }, h('span', { className: 'bt-settings-icon', 'aria-hidden': true }, dsh.renderSlot('settings.section.icon', { size: 16, active: section?.id === row.id }, {
          only: row.id, fallback: h(DSH_ICONS[row.id] ?? IconSettingsOutlineMedium, { size: 16 }),
        })), row.label)),
        h('span', { className: 'bt-settings-rule', 'aria-hidden': true }),
        pages.filter(([key]) => LAST_PAGES.has(key)).map(([key, text]) => pageButton(key, text)))),
      h('div', { className: 'bt-settings-main' },
        h('div', { className: 'bt-settings-head' },
          back ? h('button', { type: 'button', className: 'bt-icon-btn', 'aria-label': back, title: back, onClick: () => actions.openSettings(shown) }, h(ChevronLeftIcon)) : null,
          h('h2', { key: bot?.id ?? room?.id ?? section?.id ?? (advanced ? 'advanced' : shown) }, bot?.name ?? room?.name ?? label),
          h('div', { className: 'bt-settings-actions' },
            hasSectionTour(shown) ? h('button', { type: 'button', className: 'bt-soft bt-soft-sm bt-tour-trigger', 'data-tour-guide': shown, onClick: () => startTour(shown) }, t('Guide')) : null,
            dsh ? dsh.renderSlot('settings.action', {}) : null)),
        // The anchor row sits between the head and the page it scrolls (upstream :848).
        parts ? h('nav', { ref: anchors.box, className: 'bt-settings-anchors', 'aria-label': t('On this page') },
          h('span', { ref: anchors.thumb, className: 'bt-thumb', 'aria-hidden': true }),
          parts.map(([key, partLabel]) => h('button', {
            key,
            type: 'button',
            className: 'bt-anchor',
            'aria-current': activePart === key ? 'location' : undefined,
            onClick: () => goPart(key),
          }, t(partLabel), beta(key)))) : null,
        shown === 'usage' ? null : h('div', { key: pageKey, ref: scrollRef, className: `bt-settings-scroll bt-settings-page${parts ? ' bt-settings-parts' : ''}`, 'data-move': last.current.move, onScroll: onPartsScroll, onWheel: takeOver, onTouchMove: takeOver },
          errorLine,
          parts
            ? parts.map(([key, partLabel]) => h('section', { key, className: 'bt-set-part', 'data-part': key, 'aria-labelledby': `bt-part-${key}` },
              h('h3', { id: `bt-part-${key}`, className: 'bt-set-part-title' }, t(partLabel), beta(key)),
              pageOf(key)))
            : pageOf(shown)),
        usageOpened ? h('div', { key: 'usage', className: 'bt-settings-scroll bt-settings-usage', 'data-off': shown === 'usage' ? undefined : '', 'aria-hidden': shown === 'usage' ? undefined : true },
          shown === 'usage' ? errorLine : null,
          h(PageBoundary, { reset: shown }, h(UsagePage, { roster, actions, focusId: usageFocus }))) : null),
      h(SettingsTour, {
        tour, currentPage: shown, dialogRef,
        hasProviders: actions.providers !== undefined,
        onNavigate: target => actions.openSettings(target),
        onDismiss: endTour,
      }),
      palette && !leaving ? h(SettingsPalette, {
        roster, extra, dsh, icons: PAGE_ICONS, pageAvailable, hasSurface,
        onPick: pickHit,
        onClose: () => setPalette(false),
        returnFocus: true,
      }) : null,
      h('button', { type: 'button', className: 'bt-settings-close', 'aria-label': t('Close settings'), onClick: close }, h(CloseIcon))))
}
