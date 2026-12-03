// The one lock the settings dialog answers to, owned by the form rather than by the
// guide.
//
// Tying it to the tour meant a Skip or an Escape left it stuck: the guide was gone, the
// form it opened was still up, and nothing on screen answered any more. Now the lock is
// just "a form this dialog contains is up", read from the DOM — it releases the moment
// the user cancels or finishes that form, guide running or not.
export const FORM_MARKER = '[data-tour-form]'

// The dialog element the lock reads, when there is one.
export const settingsRoot = (doc) => (doc?.querySelector?.('.bt-settings') ?? null)

const openForm = root => (root?.querySelector?.(FORM_MARKER) ?? null)

// A form that finished successfully hands the page on at once, before the DOM has
// swapped the form out. That release belongs to the one navigation it was given for: it
// names the form element it was handed, and a different form — the one the user opens a
// moment later on the page they came back to — is a new element, so it answers to the
// lock again. The window is a bound on the swap, not a licence for the next second: it
// is spent on the first read that finds that same form, and a form that is gone is
// already unlocked by the DOM itself.
const RELEASE_MS = 1000
let released = null // { form: Element | null, at: number }

// No argument: the form up at the moment the submission finished. Callers that hold the
// element (the criteria) pass it in.
export const releaseFormLock = (form = openForm(settingsRoot(typeof document === 'undefined' ? null : document))) => {
  released = { form: form ?? null, at: Date.now() }
}
export const resetFormLock = () => { released = null }

export const formLocks = (root, now = Date.now()) => {
  const form = openForm(root)
  if (released !== null) {
    const same = released.form !== null && released.form === form
    if (same && now - released.at < RELEASE_MS) {
      // The hand-on is for one navigation: after it, the lock is the DOM's again.
      released = null
      return false
    }
    if (now - released.at >= RELEASE_MS) released = null
  }
  return Boolean(form)
}
