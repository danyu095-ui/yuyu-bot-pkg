// Rules the settings guide follows when the page moves under it. Kept plain so a test
// can run them: the guide itself needs React and a DOM, these two do not.

// A step whose control is gone: a page a form took over (New Bot, Add a key) no longer
// holds the anchor the step named. Skipping keeps the guide moving; -1 means there is
// no next step and the guide ends. Blocking instead would leave the page inert with the
// user inside the form they just opened.
export const nextStepAfterMiss = (index, total) => (index + 1 < total ? index + 1 : -1)

// How many consecutive sightings of a missing target mean "it is really gone".
// One is not enough — a page swaps its DOM for a frame or two while a form mounts —
// and waiting forever is the bug this rule exists to fix.
export const MISS_TICKS = 2

// How long to wait before re-measuring a page that just lost its target. A form mounts
// over several frames, so one absence means nothing and two immediate absences can be
// the same swap seen twice; this is the shortest wait that is still a second look.
export const MISS_RECHECK_MS = 120

// Called on every measurement pass. `seen` is the running count of passes where the
// target was absent; the answer says whether to skip now and what the count becomes.
//
// `formOpen` is the case the guide must not walk out on: the user pressed the control
// the step highlighted (New Bot, Add a key) and a form took the page over. That form is
// the step's own consequence, so the guide waits for it — skipping there would move the
// user off the thing they just asked for.
export const afterMissCheck = (targetFound, seen, { formOpen = false } = {}) => {
  if (targetFound) return { skip: false, seen: 0 }
  if (formOpen) return { skip: false, seen: 0 }
  const next = seen + 1
  return { skip: next >= MISS_TICKS, seen: next }
}

// A counter belongs to one step of one page. Moving anywhere resets it, so an absence
// seen on General is never spent against the next step's control.
export const missKey = (tourKey, index, page) => `${tourKey}:${index}:${page ?? ''}`

// The element that marks a form as "the consequence of this step", if one is open.
export const FORM_MARKER = '[data-tour-form]'

// The mask over the dialog catches stray clicks so the guide stays put. With a form open
// that behaviour is exactly wrong: the input the user just asked for would not take a
// click or a touch.
export const tourBackdropBlocks = (formOpen) => formOpen !== true

// Stepping away while a form is open unmounts it under the user's hands — buttons, the
// arrow keys and Skip all go through this one answer.
export const tourStepLocked = (formOpen) => formOpen === true

// The miss counter as an object, so "geometry never counts, only the recheck tick does"
// is a rule that can be run rather than a claim about a component.
export const createMissCounter = () => {
  let key = ''
  let seen = 0
  let forms = false
  return {
    // A scroll, an animation end or a DOM update: measure only.
    geometry() { return seen },
    setForm(open) { forms = open === true },
    // The recheck tick: the only place a miss is added. The key ties the count to one
    // step of one page, so moving anywhere starts again from zero.
    recheck(found, stepKey) {
      if (key !== stepKey) { key = stepKey; seen = 0 }
      const verdict = afterMissCheck(found, seen, { formOpen: forms })
      seen = verdict.seen
      return verdict
    },
    reset() { seen = 0 },
    peek() { return seen },
  }
}

// Whether the page around the guide stays isolated. With a form open the page must not
// become free-for-all: the sidebar and the rest of Settings keep their `inert`, and only
// the form, its popups and the card are live. Without a target and without a form there
// is nothing to hold the page down for.
export const shouldIsolatePage = (hasTarget, hasForm) => Boolean(hasTarget || hasForm)

// The dialog's two exits — a page switch and a close — answer to the same rule: while a
// form the user opened from a step is up, neither may take the page away from them.
export const tourPageGuard = (formOpen) => ({ allowPage: formOpen !== true, allowClose: formOpen !== true })

// Every control a step asks the reader to press: the one it highlights, plus any a cue
// names beside it ("... or click Add a provider"). All of them stay live under the mask —
// a control the step tells you to press and then covers is the step failing itself.
export const stepControls = (step) => [step?.target, ...(Array.isArray(step?.also) ? step.also : [])].filter(Boolean)

// Whether the step's control is on screen yet. A page still waiting on the host has not
// lost it, so a loading page is not a missing target and must not spend the miss count.
export const targetPresent = (targetEl, loading) => Boolean(targetEl) || loading === true

// The mask's clip path: the full box minus one hole per control the step allows. Every
// allowed control gets its own hole, not just the highlighted ones — a second control the
// cue names has to be clickable with a mouse and a finger, which a keyboard allowlist
// alone never made true.
export const backdropClip = (spot, holes = []) => {
  const ring = box => [
    `${box.left}px ${box.top}px`,
    `${box.left}px ${box.top + box.height}px`,
    `${box.left + box.width}px ${box.top + box.height}px`,
    `${box.left + box.width}px ${box.top}px`,
    `${box.left}px ${box.top}px`,
  ].join(', ')
  const parts = ['0 0', '100% 0', '100% 100%', '0 100%', '0 0']
  // Under even-odd two identical rings cancel and the hole closes again — the mask then
  // sits on the very control the step names. Draw each box once, whatever feeds it twice.
  const drawn = new Set()
  for (const box of [spot, ...holes]) {
    if (!box || !Number.isFinite(box.left) || !Number.isFinite(box.top) || !Number.isFinite(box.width) || !Number.isFinite(box.height)) continue
    const key = `${box.left},${box.top},${box.width},${box.height}`
    if (drawn.has(key)) continue
    drawn.add(key)
    parts.push(ring(box))
  }
  return `polygon(evenodd, ${parts.join(', ')})`
}

// A DOM change that removed nodes is the one thing a geometry pass cannot see: the target
// is simply gone, so it deserves one debounced lookup. An attribute or text change does not
// — re-measuring already covers it.
export const mutationWantsMissCheck = (records) => Array.isArray(records) && records.some(record => (record.removedNodes?.length ?? 0) > 0)

// Some steps point at whichever control is the next thing to press: a disabled button is
// not that control, so the first usable name in the list wins.
export const firstUsable = (step, lookup) => {
  for (const name of Array.isArray(step?.targets) ? step.targets : []) {
    const el = lookup(name)
    if (el !== null && el !== undefined && el.disabled !== true) return { name, el }
  }
  return null
}

// Where the dialog stands when a guide ends. Only the guide that opened by itself moved
// the reader here, so only it moves them back; a section guide was started on the page it
// is showing, and ending it leaves the reader where they went on their own.
export const exitPageAfterTour = (guide) => (guide?.selfStarted === true && typeof guide?.entrance === 'string' ? guide.entrance : null)
