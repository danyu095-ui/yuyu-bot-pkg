// Spoken replies, split into chunks short enough for one synthesizer request and
// played one after another, so a stop silences the rest instead of paying for it.
// The DeepSeek voice is a host service this tree does not have (there is no
// `launchEnvironment` service and no `deepseek-services` host module), so the reply
// voice stays the browser's own engine; `replyVoice` reports that instead of
// pretending, and Settings shows the missing voice as unavailable.

const CJK = /\p{Script=Han}/u
const EDGE = /^\s+|\s+$/g
const ALWAYS_END = /^[!?。！？…；;]/
const CLOSER = /^['"”’」』）)\]]/
const ABBREV = /(?:^|[\s(["'“‘])(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e)$/i
const LIST_NUM = /(?:^|\s)\d{1,3}$/

// Split a paragraph at sentence boundaries without tearing apart decimals
// (`3.14`), version numbers (`v0.3.9`), hostnames (`api.deepseek.com`),
// numbered list markers (`1. First`) or common abbreviations (`Dr.`).
function splitSentences(paragraph) {
  const out = []
  let start = 0
  let at = 0
  const len = paragraph.length
  while (at < len) {
    const ch = paragraph[at]
    if (ALWAYS_END.test(ch)) {
      at += 1
      while (at < len && (ALWAYS_END.test(paragraph[at]) || paragraph[at] === '.' || CLOSER.test(paragraph[at]))) at += 1
      out.push(paragraph.slice(start, at))
      start = at
      continue
    }
    if (ch === '.') {
      let end = at + 1
      while (end < len && paragraph[end] === '.') end += 1
      const singleDot = end === at + 1
      let after = end
      while (after < len && CLOSER.test(paragraph[after])) after += 1
      const atBoundary = after === len || /\s/.test(paragraph[after])
      const before = paragraph.slice(start, at)
      const isAbbrev = singleDot && (ABBREV.test(before) || (after < len && LIST_NUM.test(before)))
      if (atBoundary && !isAbbrev) {
        out.push(paragraph.slice(start, after))
        start = after
        at = after
        continue
      }
      at = end
      continue
    }
    at += 1
  }
  if (start < len) out.push(paragraph.slice(start))
  return out
}

// A cut inside a long run steps back to the last pause in its tail when one is
// near the end, so chunks break at clause bounds instead of mid-word.
const SOFT = /[\s,，、：:—–-][^,，、：:—–-\s]*$/

// The billing unit of the TTS endpoint: Han characters count double. Kept here so a
// chunk never exceeds the request limit even with the browser engine speaking it.
export const billedLength = (text) => {
  let count = 0
  for (const char of text) count += CJK.test(char) ? 2 : 1
  return count
}

const billedSlice = (text, limit) => {
  let count = 0
  let end = 0
  for (const char of text) {
    count += CJK.test(char) ? 2 : 1
    if (count > limit) break
    end += char.length
  }
  if (end === 0) return [...text][0]
  const soft = SOFT.exec(text.slice(0, end))
  // Only a break late in the window wins; an early comma would leave the chunk
  // too short to be worth the extra request.
  return soft !== null && soft.index >= Math.floor(end / 2) ? text.slice(0, soft.index + 1) : text.slice(0, end)
}

// Paragraphs first (blank lines), then sentence ends; a run over the limit is
// cut at it. Whitespace between chunks is dropped — silence needs no audio.
export const splitSpeech = (text, limit = 800) => {
  const chunks = []
  const push = (piece) => {
    let rest = piece.replace(EDGE, '')
    while (rest !== '') {
      const part = billedLength(rest) <= limit ? rest : billedSlice(rest, limit)
      chunks.push(part.replace(EDGE, ''))
      rest = rest.slice(part.length).replace(EDGE, '')
    }
  }
  for (const paragraph of String(text ?? '').split(/\n\s*\n/)) {
    for (const sentence of splitSentences(paragraph)) push(sentence)
  }
  return chunks.filter(chunk => chunk !== '')
}

// The team pref `prefs.deepseekServices.tts` picks the reply voice. Only the system
// engine exists in this tree, so anything else answers as the missing service rather
// than quietly switching the user to a voice they did not pick.
export const replyVoice = prefs => (prefs?.deepseekServices?.tts === 'deepseek' ? 'deepseek' : 'system')

// Moving to another chat closes that chat's voice pane. The pane is keyed by the same
// value it takes its sessionId from, so leaving it set keeps the old reader running —
// it finishes the reply aloud, and pays for every chunk after that, for a chat nobody is
// looking at. Same chat keeps it; no pane keeps none.
export const voiceAfterSwitch = (voice, targetId) => (voice === null || voice === undefined || voice === targetId ? voice : null)

// What a save attempt leaves the row showing. The host's answer is the truth; a failed
// call returns to the last confirmed state with the reason, and never to the value that
// was asked for.
export const voiceSaveOutcome = (confirmed, next, error) => {
  if (error !== undefined && error !== null) {
    return { status: confirmed ?? undefined, error: String(error?.message ?? error), failed: true }
  }
  if (next?.tts === undefined) return { status: confirmed ?? undefined, error: '', failed: false }
  return { status: next, error: '', failed: false }
}

// Saving a voice answers with the host's status. The row applies the pick at once and
// then takes the host's word for it, so choosing DeepSeek never leaves the row reading
// "not ready" for a voice that was just accepted.
export const applyVoiceStatus = (status, tts) => {
  if (!status || !status.tts) return status
  const chosen = tts === 'deepseek'
  return {
    ...status,
    tts: { ...status.tts, enabled: chosen, ready: chosen && status.tts.configured === true },
    preferences: { ...(status.preferences ?? {}), tts },
  }
}

// Whether Settings may offer the paid voice, and whether it is the one in force.
// `selectable` asks only one question — is there a key to bill — so the option can be
// picked while the preference still says system. `active` is the narrower state the
// pane acts on. Reading `active` here was a deadlock: the choice could only be enabled
// after it had already been made, so the default could never be changed.
export const voiceOption = (status) => {
  const configured = status?.tts?.configured === true
  return { selectable: configured, active: status?.tts?.ready === true }
}

// One chunk through the browser engine, resolved 'done' | 'failed' | 'aborted'.
function speakChunk(win, chunk, lang, own, generation) {
  return new Promise((resolve) => {
    const synth = win?.speechSynthesis
    if (!synth || typeof win.SpeechSynthesisUtterance !== 'function') { resolve('failed'); return }
    const utterance = new win.SpeechSynthesisUtterance(chunk)
    utterance.lang = lang
    let settled = false
    const finish = (outcome) => {
      if (settled) return
      settled = true
      utterance.onend = utterance.onerror = null
      resolve(own === generation() ? outcome : 'aborted')
    }
    utterance.onend = () => finish('done')
    utterance.onerror = () => finish('failed')
    synth.speak(utterance)
  })
}

// Serial speaker over the browser engine. say() replaces the current speech; stop()
// silences the clip that is playing and drops every chunk still queued, so a stop
// costs one request at most and never leaves a second voice running over the first.
export const createReplySpeaker = (win) => {
  let generation = 0
  let genOf = () => generation
  let playing = Promise.resolve('done')
  let currentLang = 'en-US'
  const run = async (chunks, lang, own) => {
    for (const chunk of chunks) {
      if (own !== generation) return 'aborted'
      const outcome = await speakChunk(win, chunk, lang, own, genOf)
      if (own !== generation || outcome === 'aborted') return 'aborted'
      if (outcome === 'failed') return 'failed'
    }
    return 'done'
  }
  return {
    say(text) {
      const chunks = splitSpeech(text)
      if (chunks.length === 0) return Promise.resolve('done')
      generation += 1
      const own = generation
      win?.speechSynthesis?.cancel()
      currentLang = CJK.test(text) ? 'zh-CN' : 'en-US'
      playing = run(chunks, currentLang, own)
      return playing
    },
    stop() {
      generation += 1
      win?.speechSynthesis?.cancel()
    },
    lang() { return currentLang },
    wait() { return playing },
  }
}

// ---- DeepSeek cloud voice -------------------------------------------------------
// A clip: an object URL on an audio element, 'done' | 'failed' | 'aborted'. The URL
// is revoked at every outcome — none survives its clip.
export const bytesOf = (base64) => {
  const text = atob(base64)
  const bytes = new Uint8Array(text.length)
  for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index)
  return bytes
}

// Strict autoplay rules let a page start audio only from a user gesture. One element is
// unlocked during the press that opens the voice pane and reused for every clip after,
// so a paid synthesis is never asked for a clip the browser would then refuse to play —
// the reader would have been billed and heard nothing, and the next reply would bill again.
let player = null
let unlocking = null

export const unlockPlayback = (win = typeof window === 'undefined' ? undefined : window) => {
  if (player !== null) return Promise.resolve(true)
  if (typeof win?.Audio !== 'function') return Promise.resolve(false)
  if (unlocking !== null) return unlocking
  // Only a play() that actually started opens the element. A refused one is not cached:
  // caching it would make every later clip bill the synthesis and fail to play, and the
  // reader would never learn that pressing the button again is what fixes it.
  unlocking = (async () => {
    try {
      const audio = new win.Audio()
      // A silent WAV: starting it inside the gesture is what opens the element.
      audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA='
      audio.volume = 0
      await audio.play()
      player = audio
      return true
    } catch {
      player = null
      return false
    } finally {
      unlocking = null
    }
  })()
  return unlocking
}

export const playbackUnlocked = () => player !== null
// In a browser audio can be blocked; without an Audio constructor nothing can be, so the
// gate below only bites where it can actually happen.
export const playbackAllowed = () => typeof Audio !== 'function' || player !== null

export const playClip = (clip, signal) => new Promise((resolve) => {
  if (signal?.aborted || typeof Audio !== 'function') { resolve(signal?.aborted ? 'aborted' : 'failed'); return }
  if (typeof clip?.audioBase64 !== 'string' || clip.audioBase64 === '') { resolve('failed'); return }
  let url
  try {
    url = URL.createObjectURL(new Blob([bytesOf(clip.audioBase64)], { type: clip.mediaType || 'audio/wav' }))
  } catch {
    resolve('failed')
    return
  }
  const audio = player ?? new Audio()
  let settled = false
  const finish = (outcome) => {
    if (settled) return
    settled = true
    signal?.removeEventListener('abort', onAbort)
    audio.onended = audio.onerror = null
    audio.pause()
    audio.removeAttribute('src')
    URL.revokeObjectURL(url)
    resolve(outcome)
  }
  const onAbort = () => finish('aborted')
  audio.onended = () => finish('done')
  audio.onerror = () => finish('failed')
  signal?.addEventListener('abort', onAbort, { once: true })
  // The unlocked element is reused, so its own handlers are replaced every clip and the
  // object URL is revoked by finish() either way.
  audio.src = url
  audio.volume = 1
  Promise.resolve().then(() => audio.play()).catch(() => finish('failed'))
})

// Serial cloud speaker. say() replaces the current speech (each reply is spoken once).
// At most one synthesize request is in flight: the next chunk goes out only after the
// current clip ends, so stopping never pays for audio the user did not hear. A late
// answer that lands after a newer say is dropped, not played.
export const createCloudSpeaker = (synthesize) => {
  let generation = 0
  let active = null
  let playing = Promise.resolve('done')
  const run = async (text, voice, own) => {
    // Ask before spending: a browser that has not allowed audio yet would bill the
    // synthesis and then fail to play it.
    if (!playbackAllowed()) return { failed: 'this browser has not allowed audio yet; open the voice chat from its button' }
    for (const chunk of splitSpeech(text)) {
      if (own !== generation) return 'aborted'
      const abort = new AbortController()
      active = abort
      let clip
      try {
        clip = await synthesize(chunk, voice, abort.signal)
      } catch (error) {
        if (active === abort) active = null
        if (own !== generation) return 'aborted'
        // The reason travels back so the pane can say why the cloud voice stopped.
        return { failed: error?.message ?? String(error) }
      }
      // A stop that raced the answer still discards it: nothing plays and no URL is made.
      if (own !== generation) {
        if (active === abort) active = null
        return 'aborted'
      }
      const outcome = await playClip(clip, abort.signal)
      if (active === abort) active = null
      if (own !== generation || outcome === 'aborted') return 'aborted'
      if (outcome === 'failed') return { failed: 'the audio clip could not be played' }
    }
    return 'done'
  }
  return {
    say(text, voice) {
      generation += 1
      active?.abort()
      active = null
      const own = generation
      playing = run(text, voice, own)
      return playing
    },
    stop() {
      generation += 1
      active?.abort()
      active = null
    },
    wait() { return playing },
  }
}
