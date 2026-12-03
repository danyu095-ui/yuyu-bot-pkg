// Interactive step-by-step spotlight walkthrough for Settings.
// Highlights actual controls inside `.bt-settings` (`[data-tour="..."]`) and gives one
// concise action cue telling the user where to click. Runs once automatically on first
// open, can be replayed from About 鱼鱼, and every section has its own focused guide.
import { createElement as h, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { t } from './i18n.js'
import { ownedPopups } from './popup-ownership.js'
import { backdropClip, firstUsable, FORM_MARKER, MISS_RECHECK_MS, mutationWantsMissCheck, nextStepAfterMiss, shouldIsolatePage, stepControls, targetPresent, tourBackdropBlocks, tourStepLocked } from './tour-rules.js'
import { createMeasurement } from './tour-measure.js'

export const TOUR_SEEN_KEY = 'yuyu:settings-tour-v1'

// Enter-key convention the composer uses too: an IME's confirmation Enter is not ours.
const isImeComposing = event => event.isComposing === true || event.keyCode === 229

// A section guide keeps its own mark. Finishing the newcomer's guide must not silence the
// one-step guides of the pages it walked past, and each page's own guide should appear
// once — the full tour answers "what is this place", a section guide answers "what do I
// press here", so one mark cannot stand for both.
export const tourSeenKey = mode => (mode === undefined || mode === 'full' ? TOUR_SEEN_KEY : `${TOUR_SEEN_KEY}:${mode}`)

// A profile with no writable storage (private mode, a blocked quota) must still not be
// shown the same guide twice in one run: the marks are kept here as well as in the profile.
const seenHere = new Set()

export function canAutoStartTour(mode) {
  if (seenHere.has(tourSeenKey(mode))) return false
  if (typeof window === 'undefined') return false
  try {
    if (typeof window.localStorage?.getItem !== 'function') return false
    return window.localStorage.getItem(tourSeenKey(mode)) !== '1'
  } catch {
    return false
  }
}

export function markTourSeen(mode) {
  seenHere.add(tourSeenKey(mode))
  if (typeof window === 'undefined') return
  try {
    window.localStorage?.setItem?.(tourSeenKey(mode), '1')
  } catch {
    // Storage unavailable in restricted browser contexts.
  }
}

// Every `target` below must exist in this tree as `[data-tour="<target>"]`; the page
// audit (test of record) scans the sources for exactly that and fails on a miss.
const SECTION_TOURS = {
  general: [
    { target: 'tour-theme', title: 'Theme', cue: 'Pick a theme for the whole team, on every device.' },
    { target: 'tour-accent', title: 'Accent', cue: 'Pick a preset color or click the last swatch for a custom color.' },
    { target: 'tour-layout', title: 'Messages', cue: 'Switch between Bubble and Flat layout, or adjust width below.' },
    { target: 'tour-default-model', title: 'Default model', cue: 'Pick the model new Bots start with.' },
    { target: 'tour-locations', title: 'Locations', cue: 'Click the folder menu to change the default team workspace.' },
    { target: 'tour-memory', title: 'Memory', cue: 'Tune how much each Bot remembers, and when memory comes up on its own.' },
  ],
  models: [
    { target: 'tour-provider-list', title: 'Providers', cue: 'Click any provider row to expand it and enter your API key.', also: ['tour-provider-add'] },
    { target: 'tour-provider-add', title: 'Add a provider', cue: 'Click here to add a custom endpoint.' },
  ],
  'local-agents': [
    { target: 'tour-la-detected', title: 'Detected agents', cue: 'Click "Refresh" to scan local CLIs, or "Sign in" to copy the login command.' },
    { target: 'tour-la-add', title: 'Custom agents', cue: 'Click "Add agent" to register a command an agent CLI runs.' },
  ],
  bots: [
    { target: 'tour-main-bot', title: 'Main Bot', cue: 'Pick your primary Main Bot from this dropdown.' },
    { target: 'tour-motion', title: 'Animation', cue: 'Tune interface motion and Bot animation intensity here.' },
    { target: 'tour-new-bot', title: 'New Bot', cue: 'Click "New Bot" to create a new team member.' },
    { target: 'tour-bot-list', title: 'Bots', cue: 'Click any Bot row to edit its role, model, folder, and permissions.' },
  ],
  groups: [
    { target: 'tour-new-group', title: 'Create group chat', cue: 'Click "Create group chat" to put multiple Bots in one room.' },
    { target: 'tour-group-list', title: 'Group chats', cue: 'Click a group row to change its members, admin, or shared folder.' },
  ],
  schedules: [
    {
      target: 'tour-new-task',
      title: 'New task',
      cue: 'Click "New task" to pick a Bot, schedule, and prompt.',
      fallback: {
        target: 'tour-open-plugins',
        title: 'Turn on scheduled tasks in DSH',
        cue: 'Switch on the schedules plugin on the DSH plugins page, then come back here.',
      },
    },
  ],
  connectors: [
    { target: 'tour-conn-grid', title: 'Connectors', cue: 'Click "Connect" on any card to sign in or paste credentials.' },
  ],
  im: [
    { target: 'tour-im-platforms', title: 'Add an IM bot', cue: 'Click a platform below and follow its steps to bind a Bot.' },
  ],
  phone: [
    {
      target: 'tour-phone-pair',
      // Off, the next thing to press is the switch; on with the relay online, it is Show.
      // Order matters: once Show has been pressed the button is gone and the QR area takes
      // over — if that area is not in the list at all, the guide falls back to the switch
      // and leaves the live QR (Cancel included) inert. Present it first, then Show, then
      // the switch, which is the order a reader actually presses them in.
      targets: ['tour-phone-pair', 'tour-phone-show', 'tour-phone-power'],
      also: ['tour-phone-power'],
      title: 'Pair a phone',
      cue: 'Turn phone access on, then click Show to get a one-time QR code and scan it on your phone.',
    },
  ],
  computer: [
    { target: 'tour-comp-switch', title: 'Computer use', cue: 'Turn on this switch and grant system permissions when prompted.' },
  ],
  browser: [
    { target: 'tour-browser-allow', title: 'Allowed actions', cue: 'Click a button here to pre-approve posting, uploads, downloads, or deletes.' },
  ],
  capabilities: [
    { target: 'tour-cap-add', title: 'Shared capabilities', cue: 'Click "Add capability" to add a shared MCP server, skill, or pack.' },
  ],
  secrets: [
    { target: 'tour-secret-add', title: 'Secrets', cue: 'Click "Add a key" to save a key and choose which Bots can use it.' },
  ],
  usage: [
    { target: 'tour-usage-tabs', title: 'Time range', cue: 'Switch time ranges here, or click the calendar to pick custom dates.', also: ['tour-usage-span'] },
  ],
}

export const hasSectionTour = page => Object.hasOwn(SECTION_TOURS, page)

// The skip rule lives in tour-rules.js so a test can run it without React; re-exported
// here for callers that already import this module.
export { nextStepAfterMiss }

// The newcomer's guide: one page at a time, in the order a new team is set up.
export function stepsForTour(mode, { hasProviders = true } = {}) {
  if (mode === 'full') {
    return [
      hasProviders
        ? { page: 'models', target: 'tour-provider-list', title: 'Models', cue: 'Click a provider to enter your API key, or click "Add a provider".', also: ['tour-provider-add'] }
        : { page: 'models', target: 'tour-provider-add', title: 'Models', cue: 'Click "Add a provider" to connect your own endpoint.' },
      { page: 'bots', target: 'tour-new-bot', title: 'Team', cue: 'Click "New Bot" to add a member, or click any Bot row to edit it.', also: ['tour-bot-list'] },
      // Same order as the section guide: the QR area first when it is up, then Show, then
      // the switch — otherwise pressing Show leaves the live QR (and Cancel) unreachable.
      { page: 'phone', target: 'tour-phone-pair', targets: ['tour-phone-pair', 'tour-phone-show', 'tour-phone-power'], title: 'Connect', cue: 'Turn phone access on, then click Show to get a one-time QR code and scan it on your phone.', also: ['tour-phone-power'] },
      { page: 'general', target: 'tour-theme', title: 'Appearance', cue: 'Pick a theme, accent color, and layout here. Replay this guide anytime in About 鱼鱼.', also: ['tour-accent', 'tour-layout'] },
    ]
  }
  return SECTION_TOURS[mode] ?? []
}

const PAD = 6
const EDGE = 16
const GAP = 14

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function sameSpot(a, b) {
  if (a === b) return true
  if (!a || !b) return false
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height && a.dialogW === b.dialogW && a.dialogH === b.dialogH
}

function findTourTarget(dialogEl, targetKey) {
  if (!dialogEl || !targetKey || typeof dialogEl.querySelector !== 'function') return null
  // The same target can sit in two places (the rail and, at phone width, Overview);
  // the one on screen wins.
  const all = typeof dialogEl.querySelectorAll === 'function' ? [...dialogEl.querySelectorAll(`[data-tour="${targetKey}"]`)] : [dialogEl.querySelector(`[data-tour="${targetKey}"]`)].filter(Boolean)
  return all.find((el) => {
    if (typeof el.getBoundingClientRect !== 'function') return false
    const rect = el.getBoundingClientRect()
    return rect.width > 0 && rect.height > 0
  }) ?? null
}

function resolveStep(dialogEl, step) {
  if (!step) return { step: null, targetEl: null }
  // A step can name several controls and take whichever is usable right now: the phone
  // pairing step points at the power switch while phone access is off or the relay is
  // away, and at Show once both are in place. A disabled button is not the next thing to
  // press, so it is skipped.
  const usable = firstUsable(step, name => findTourTarget(dialogEl, name))
  if (usable !== null) return { step: { ...step, target: usable.name }, targetEl: usable.el }
  const primary = findTourTarget(dialogEl, step.target)
  if (primary || !step.fallback) return { step, targetEl: primary }
  const fallback = findTourTarget(dialogEl, step.fallback.target)
  return fallback ? { step: step.fallback, targetEl: fallback } : { step, targetEl: null }
}

export function measureSpotlight(dialogEl, targetKey) {
  const el = findTourTarget(dialogEl, targetKey)
  if (!el || typeof dialogEl.getBoundingClientRect !== 'function') return null
  const dialogRect = dialogEl.getBoundingClientRect()
  const rect = el.getBoundingClientRect()
  if (dialogRect.width <= 0 || dialogRect.height <= 0) return null

  let left = rect.left - dialogRect.left - PAD
  let top = rect.top - dialogRect.top - PAD
  let right = rect.right - dialogRect.left + PAD
  let bottom = rect.bottom - dialogRect.top + PAD

  // Clip against the scroll viewport when the target lives inside `.bt-settings-scroll`
  // so a tall section never highlights over the header or sub-tabs.
  const scrollBox = typeof el.closest === 'function' ? el.closest('.bt-settings-scroll') : null
  if (scrollBox && typeof scrollBox.getBoundingClientRect === 'function') {
    const clip = scrollBox.getBoundingClientRect()
    const clipTop = clip.top - dialogRect.top
    const clipBottom = clip.bottom - dialogRect.top
    const clipLeft = clip.left - dialogRect.left
    const clipRight = clip.right - dialogRect.left
    top = Math.max(top, clipTop + 2)
    bottom = Math.min(bottom, clipBottom - 2)
    left = Math.max(left, clipLeft + 2)
    right = Math.min(right, clipRight - 2)
  } else {
    left = Math.max(left, 4)
    top = Math.max(top, 4)
    right = Math.min(right, dialogRect.width - 4)
    bottom = Math.min(bottom, dialogRect.height - 4)
  }

  const width = right - left
  const height = bottom - top
  if (width <= 8 || height <= 8) return null
  return {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(width),
    height: Math.round(height),
    dialogW: Math.round(dialogRect.width),
    dialogH: Math.round(dialogRect.height),
  }
}

export function placeCard(spot, cardW, cardH) {
  if (!spot) return null
  const { left, top, width, height, dialogW, dialogH } = spot
  const right = left + width
  const bottom = top + height

  // Narrow / mobile viewport: dock cleanly at bottom (or top if spotlight covers bottom).
  if (dialogW <= 640) {
    const fitsBottom = bottom + GAP + cardH <= dialogH - EDGE
    return fitsBottom
      ? { left: 12, right: 12, bottom: 12 }
      : { left: 12, right: 12, top: 12 }
  }

  const maxLeft = Math.max(EDGE, dialogW - cardW - EDGE)
  const maxTop = Math.max(EDGE, dialogH - cardH - EDGE)

  // Left rail target: place to the right of the spotlight.
  if (left < 220 && right + GAP + cardW <= dialogW - EDGE) {
    return { left: Math.round(right + GAP), top: Math.round(clamp(top, EDGE, maxTop)) }
  }
  // Below spotlight.
  if (bottom + GAP + cardH <= dialogH - EDGE) {
    return { left: Math.round(clamp(left, EDGE, maxLeft)), top: Math.round(bottom + GAP) }
  }
  // Above spotlight.
  if (top - GAP - cardH >= EDGE) {
    return { left: Math.round(clamp(left, EDGE, maxLeft)), top: Math.round(top - GAP - cardH) }
  }
  // Left of spotlight.
  if (left - GAP - cardW >= EDGE) {
    return { left: Math.round(left - GAP - cardW), top: Math.round(clamp(top, EDGE, maxTop)) }
  }
  // Fallback inside dialog bottom-right.
  return { left: Math.round(maxLeft), top: Math.round(maxTop) }
}

export function SettingsTour({ tour, currentPage, dialogRef, hasProviders, onNavigate, onDismiss, onFormOpenChange = null }) {
  const steps = useMemo(() => (tour ? stepsForTour(tour.mode, { hasProviders }) : []), [tour?.mode, hasProviders])
  const tourKey = tour ? `${tour.mode}:${tour.nonce}` : ''
  const [stepState, setStepState] = useState({ key: tourKey, index: 0 })
  if (tourKey === '' && stepState.key !== '') setStepState({ key: '', index: 0 })
  const index = stepState.key === tourKey ? stepState.index : 0
  const [spot, setSpot] = useState(null)
  // Every allowed control gets a hole in the mask, so a mouse and a finger reach it too.
  const [holes, setHoles] = useState([])
  const holesRef = useRef('')
  const [resolvedStep, setResolvedStep] = useState(null)
  const [cardSize, setCardSize] = useState({ width: 304, height: 140 })
  const layerRef = useRef(null)
  const cardRef = useRef(null)
  const scrolledRef = useRef('')
  const formOpenRef = useRef(false)
  const [formOpen, setFormOpen] = useState(false)
  const recheckRef = useRef(0)
  // The measurement sequence lives in tour-measure.js so it can run headless; this ref
  // only holds the instance. A counter built inline here is what let an undeclared
  // identifier reach the first render.
  const measurementRef = useRef(null)
  const currentPageRef = useRef(currentPage)
  currentPageRef.current = currentPage
  const onNavigateRef = useRef(onNavigate)
  onNavigateRef.current = onNavigate

  const active = Boolean(tour && steps.length > 0)
  const step = active ? steps[Math.min(index, steps.length - 1)] : null
  const isLast = active && index >= steps.length - 1

  // Skip, Done and Escape all land here: every way out marks the guide that was up, so
  // none of them leaves the next visit to show it again.
  const dismiss = useCallback(() => {
    markTourSeen(tour?.mode)
    onDismiss()
  }, [tour?.mode, onDismiss])

  const next = useCallback(() => {
    // A form the user opened from this step owns the page until they finish or cancel;
    // stepping away would unmount it under their hands.
    if (!active || tourStepLocked(formOpenRef.current)) return
    if (isLast) dismiss()
    else setStepState(prev => ({ key: tourKey, index: Math.min((prev.key === tourKey ? prev.index : 0) + 1, steps.length - 1) }))
  }, [active, isLast, dismiss, tourKey, steps.length])

  const prev = useCallback(() => {
    if (!active || tourStepLocked(formOpenRef.current)) return
    setStepState(prev => ({ key: tourKey, index: Math.max(0, (prev.key === tourKey ? prev.index : 0) - 1) }))
  }, [active, tourKey])

  // Capture phase, so the guide takes Escape before the dialog's own useEscape (a
  // bubble-phase listener on window) ever sees it: one Escape closes the guide only.
  // `overlay-hooks.js` stays untouched — its 10 existing call sites keep their stack.
  useEffect(() => {
    if (!active || typeof window === 'undefined') return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || isImeComposing(event)) return
      event.preventDefault()
      event.stopPropagation()
      dismiss()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [active, dismiss])

  useLayoutEffect(() => {
    if (!active) return undefined
    const dialog = dialogRef?.current ?? layerRef.current?.closest?.('.bt-settings')
    const doc = dialog?.ownerDocument
    const card = cardRef.current
    const layer = layerRef.current
    if (!doc?.body || !card || !layer) return undefined
    const inert = new Map()
    let interactive = [card]
    let disposed = false
    const restore = () => {
      for (const [element, previous] of inert) element.inert = previous
      inert.clear()
    }
    const allowed = element => interactive.some(root => root.contains(element))
    const sync = () => {
      restore()
      const here = !step.page || step.page === currentPage ? resolveStep(dialog, step) : { step, targetEl: null }
      const target = here.targetEl
      interactive = [target, card].filter(Boolean)
      // A cue can name a second control ("... or click Add a provider"). A control the
      // step tells the reader to press must stay live, not sit under the mask.
      for (const name of stepControls(here.step).slice(1)) {
        const extra = findTourTarget(dialog, name)
        if (extra && !interactive.includes(extra)) interactive.push(extra)
      }
      // A form the user just opened by pressing this step's control stays usable.
      const form = dialog?.querySelector?.(FORM_MARKER)
      if (form && !interactive.includes(form)) interactive.push(form)
      interactive.push(...ownedPopups(interactive))
      const roots = [layer, ...interactive]
      const isolate = element => {
        if (roots.includes(element)) return
        if (roots.some(root => element.contains(root))) {
          for (const child of element.children) isolate(child)
        } else {
          inert.set(element, element.inert)
          element.inert = true
        }
      }
      // With a form open the page must not be free-for-all: the sidebar and the rest of
      // Settings stay isolated, and only the form, its popups and the card are live —
      // otherwise a click outside the form would tear down what the step asked for.
      if (shouldIsolatePage(Boolean(target), Boolean(form))) isolate(doc.body)
      if (!allowed(doc.activeElement)) card.focus({ preventScroll: true })
    }
    const onFocus = () => {
      // React autofocus runs before the enclosing portal's ref has been attached.
      queueMicrotask(() => { if (!disposed) sync() })
    }
    const onTab = event => {
      if (event.key !== 'Tab') return
      sync()
      const selector = 'button,input,select,textarea,a[href],[tabindex],[contenteditable],summary,audio[controls],video[controls]'
      const controls = interactive.flatMap(root => [root, ...root.querySelectorAll(selector)])
        .filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && !element.closest('[inert]') && element.getClientRects().length > 0 && doc.defaultView.getComputedStyle(element).visibility === 'visible')
      event.preventDefault()
      event.stopPropagation()
      const current = controls.indexOf(doc.activeElement)
      const nextIndex = current < 0 ? (event.shiftKey ? controls.length - 1 : 0) : (current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length
      ;(controls[nextIndex] ?? card).focus({ preventScroll: true })
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-leaving'] })
    doc.addEventListener('focusin', onFocus, true)
    doc.addEventListener('keydown', onTab, true)
    return () => {
      disposed = true
      observer.disconnect()
      doc.removeEventListener('focusin', onFocus, true)
      doc.removeEventListener('keydown', onTab, true)
      restore()
    }
  }, [active, tourKey, step, currentPage, dialogRef])

  useEffect(() => {
    if (!active || typeof window === 'undefined') return undefined
    const onKeyDown = (event) => {
      if (event.defaultPrevented || isImeComposing(event) || event.metaKey || event.ctrlKey || event.altKey) return
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return
      if (event.key === 'ArrowRight') { event.preventDefault(); next() }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); prev() }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, next, prev])

  // Cross-page tour steps switch pages only when entering a step.
  useEffect(() => {
    if (!active || !step?.page || step.page === currentPageRef.current) return
    onNavigateRef.current(step.page)
  }, [active, tourKey, index, step?.page])

  // Measure target element & keep spotlight glued on scroll, resize, animations, and async page mounts.
  useEffect(() => {
    if (!active || !step) { scrolledRef.current = ''; setSpot(null); setResolvedStep(null); holesRef.current = ''; setHoles([]); return undefined }
    if (step.page && step.page !== currentPage) { setSpot(null); setResolvedStep(null); holesRef.current = ''; setHoles([]); return undefined }
    const dialogEl = dialogRef?.current ?? layerRef.current?.closest?.('.bt-settings')
    if (!dialogEl) { setSpot(null); return undefined }

    let raf = 0
    let missRaf = 0
    const stepKey = `${tourKey}:${index}`
    // The one place a miss is counted. Returns whether the reader should look again.
    const judgeMissing = (dialogEl, resolved, loading = false) => {
      const measurement = measurementRef.current ??= createMeasurement()
      measurement.setStep(`${tourKey}:${index}:${currentPage ?? ''}`)
      const verdict = measurement.tick({
        // A page still waiting on the host has not lost its control: counting that as a
        // miss walked the guide past the very step the reader was looking at.
        found: targetPresent(resolved.targetEl, loading),
        formOpen: formOpenRef.current,
        index,
        total: steps.length,
      })
      if (verdict.skip) {
        if (verdict.nextIndex < 0) dismiss()
        else setStepState({ key: tourKey, index: verdict.nextIndex })
        return
      }
      // One absence may only be a swap in progress: look once more rather than wait
      // for some outside event to happen to trigger it.
      if (verdict.seen >= 1 && verdict.seen < 2 && recheckRef.current === 0) {
        recheckRef.current = setTimeout(() => {
          recheckRef.current = 0
          if (typeof requestAnimationFrame === 'function') missRaf = requestAnimationFrame(() => sync(true))
          else sync(true)
        }, MISS_RECHECK_MS)
      }
    }
    const sync = (countMiss = false) => {
      const box = cardRef.current
      if (box && box.offsetWidth > 0 && box.offsetHeight > 0) {
        setCardSize(prev => (prev.width === box.offsetWidth && prev.height === box.offsetHeight ? prev : { width: box.offsetWidth, height: box.offsetHeight }))
      }
      // Scroll off-screen targets into view BEFORE clipping against `.bt-settings-scroll`.
      const resolved = resolveStep(dialogEl, step)
      const shown = resolved.step ?? step
      setResolvedStep(prev => (prev?.key === stepKey && prev.step === shown ? prev : { key: stepKey, step: shown }))
      const targetKey = `${stepKey}:${shown.target}`
      if (resolved.targetEl && scrolledRef.current !== targetKey) {
        scrolledRef.current = targetKey
        resolved.targetEl.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      }
      const measured = measureSpotlight(dialogEl, shown.target)
      setSpot(prev => (sameSpot(prev, measured) ? prev : measured))
      // The mask is cut around every control the step allows, not only the highlighted one:
      // a second control the cue names has to be reachable with a mouse or a finger.
      // A step can name the same control twice — the phone step does: the target it falls
      // back to is also in its `also` list. Two identical rings cancel each other under
      // even-odd, so the hole disappeared and the mask sat on the switch the cue tells the
      // reader to press. Collect the names once, and skip the one already highlighted.
      const extras = [...new Set(stepControls(shown))]
        .filter(name => name !== shown.target)
        .map(name => measureSpotlight(dialogEl, name))
        .filter(Boolean)
      const holeKey = JSON.stringify(extras)
      if (holesRef.current !== holeKey) { holesRef.current = holeKey; setHoles(extras) }
      // The control a step names can be replaced by a form the user just opened (New
      // Bot, Add a key). One absent sighting may only be a swap in progress; a second
      // means the step can never be shown, so the guide moves on instead of holding the
      // page inert around a form the user is trying to use.
      // Scrolling, animation and DOM updates re-measure geometry only. Missing-target
      // bookkeeping happens on the recheck tick below, so a page that is still loading
      // (or busy repainting) cannot spend the count and get its step skipped.
      const form = dialogEl?.querySelector?.(FORM_MARKER)
      const open = Boolean(form)
      formOpenRef.current = open
      setFormOpen(previous => (previous === open ? previous : open))
      // The dialog guards its page switches and its close path on this: a form the user
      // opened from a step must not be torn down by a shortcut or a page click.
      onFormOpenChange?.(open)
      if (countMiss) judgeMissing(dialogEl, resolved, Boolean(dialogEl?.querySelector?.('[data-tour-loading]')))
    }
    const schedule = () => {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
      if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(() => sync(false))
      else sync(false)
    }
    let missTimer = 0
    const onMutate = (records) => {
      const layer = layerRef.current
      if (layer && Array.isArray(records) && records.every(record => layer.contains?.(record.target))) return
      schedule()
      // A removed anchor never comes back into view on its own: look once more, debounced,
      // so a swap in progress is not spent as a miss and a real removal still moves the
      // guide on instead of holding the page inert around a control that is gone.
      if (mutationWantsMissCheck(records)) {
        clearTimeout(missTimer)
        missTimer = setTimeout(() => {
          if (typeof requestAnimationFrame === 'function') missRaf = requestAnimationFrame(() => sync(true))
          else sync(true)
        }, MISS_RECHECK_MS)
      }
    }

    sync(true)
    // Re-measure after dialog/page entrance transforms finish (SPRING_SHAPE + stagger).
    const settleTimer = setTimeout(() => sync(true), 580)
    window.addEventListener?.('resize', schedule)
    dialogEl.addEventListener?.('scroll', schedule, true)
    dialogEl.addEventListener?.('animationend', schedule, true)
    let observer = null
    if (typeof MutationObserver === 'function') {
      observer = new MutationObserver(onMutate)
      observer.observe(dialogEl, { childList: true, subtree: true, attributes: false })
    }
    return () => {
      clearTimeout(settleTimer)
      if (recheckRef.current !== 0) { clearTimeout(recheckRef.current); recheckRef.current = 0 }
      if (typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(raf); cancelAnimationFrame(missRaf) }
      window.removeEventListener?.('resize', schedule)
      dialogEl.removeEventListener?.('scroll', schedule, true)
      dialogEl.removeEventListener?.('animationend', schedule, true)
      observer?.disconnect()
    }
  }, [active, step, currentPage, dialogRef, tourKey, index])

  if (!active || !step) return null

  const stepKey = `${tourKey}:${index}`
  const shownStep = resolvedStep?.key === stepKey ? resolvedStep.step : step
  const activeSpot = step.page && step.page !== currentPage ? null : spot
  const narrowViewport = typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth <= 640
  const fallbackStyle = narrowViewport ? { left: 12, right: 12, bottom: 12 } : { right: 20, bottom: 20 }
  const cardStyle = placeCard(activeSpot, cardSize.width, cardSize.height) ?? fallbackStyle
  const holeList = step.page && step.page !== currentPage ? [] : holes
  const backdropStyle = activeSpot ? { clipPath: backdropClip(activeSpot, holeList) } : undefined

  return h('div', {
    ref: layerRef,
    className: 'bt-tour-layer',
    role: 'dialog',
    'aria-modal': false,
    'aria-label': t(shownStep.title),
    'data-tour-mode': tour.mode,
    'data-tour-step': shownStep.target,
  },
  h('div', {
    className: activeSpot ? 'bt-tour-backdrop' : 'bt-tour-backdrop bt-tour-backdrop-dim',
    // The mask catches stray clicks so the guide stays put; with a form open it must
    // stop doing that, or the input the user just asked for cannot be clicked at all.
    style: tourBackdropBlocks(formOpen) ? backdropStyle : { ...backdropStyle, pointerEvents: 'none' },
    'data-tour-blocking': tourBackdropBlocks(formOpen) ? 'yes' : 'no',
    onMouseDown: event => event.stopPropagation(),
  }),
  activeSpot ? h('div', {
    className: 'bt-tour-spot',
    'aria-hidden': true,
    style: { left: activeSpot.left, top: activeSpot.top, width: activeSpot.width, height: activeSpot.height },
  }) : null,
  h('div', {
    ref: cardRef,
    tabIndex: -1,
    className: 'bt-tour-card',
    'data-tour-card': '',
    style: cardStyle,
    onMouseDown: event => event.stopPropagation(),
  },
  h('div', { className: 'bt-tour-head' },
    h('span', { className: 'bt-tour-title' }, t(shownStep.title)),
    steps.length > 1 ? h('span', { className: 'bt-tour-count' }, `${index + 1} / ${steps.length}`) : null),
  h('p', { className: 'bt-tour-cue' }, t(shownStep.cue)),
  h('div', { className: 'bt-tour-foot' },
    h('button', { type: 'button', className: 'bt-tour-skip', onClick: dismiss }, t('Skip')),
    h('div', { className: 'bt-tour-nav' },
      index > 0 ? h('button', { type: 'button', className: 'bt-soft bt-soft-sm', onClick: prev }, t('Back')) : null,
      h('button', { type: 'button', className: 'bt-send bt-soft-sm', onClick: next, 'data-tour-next': '' }, isLast ? t('Done') : t('Next'))))))
}
