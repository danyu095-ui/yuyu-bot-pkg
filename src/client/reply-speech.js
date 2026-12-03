// What reads a reply aloud: the paid DeepSeek voice when the preference names it and
// the host says its key resolves, the browser's own engine otherwise.
//
// The whole decision lives here rather than inside the React pane, so it can be run by
// a test with fake ports — a guard copied into the test would prove nothing about this
// code. The pane only wires ports and calls stop().
import { splitSpeech, replyVoice } from './speech-playback.js'

// One reader per pane. `generation` bumps on every say() and on stop(); every await
// re-checks it, so a stop that lands while the status query or a clip is in flight
// cancels the paid request instead of starting one the user already refused.
export const createReplyReader = (ports) => {
  const { readStatus, synthesize, prefs, onNote, makeSystem } = ports
  let generation = 0
  let cloud = null
  let system = null
  const cloudVoice = () => {
    if (cloud === null) {
      cloud = ports.makeCloud((chunk, voice, signal) => synthesize({ text: chunk, ...(voice === undefined ? {} : { voice }) }, signal))
    }
    return cloud
  }
  return {
    generation: () => generation,
    stop() {
      generation += 1
      cloud?.stop()
      system?.stop()
    },
    // Resolves 'done' | 'failed' | 'aborted' | 'unavailable'. Never throws: a missing
    // key, a dead network and a refused request all end as the system voice speaking.
    async say(text, options = {}) {
      const own = generation
      const cancelled = () => generation !== own
      const voice = options.voice
      if (replyVoice(prefs()) === 'deepseek' && typeof synthesize === 'function') {
        let status
        try { status = await readStatus() } catch { status = undefined }
        // The stop may have happened while the status was being read.
        if (cancelled()) return 'aborted'
        if (status?.tts?.ready === true) {
          const outcome = await cloudVoice().say(text, voice)
          if (outcome === 'aborted') return 'aborted'
          if (outcome === 'done') return 'done'
          onNote?.({ kind: 'cloud-failed', reason: outcome?.failed ?? '' })
        } else {
          onNote?.({ kind: 'cloud-not-ready', reason: status?.tts?.reason ?? '' })
        }
      }
      if (cancelled()) return 'aborted'
      if (system === null) system = makeSystem()
      return system.say(text)
    },
  }
}

// The preference in force, for callers that only need to know which voice is picked.
export { replyVoice, splitSpeech }
