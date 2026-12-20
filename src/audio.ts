import { sampleCount, sampleRate, writeTheme } from './music.ts'

// The TV must not keep a looping song alive when a phone is suspended or
// disappears. Older senders have no renewals, so this is explicitly negotiated.
export const tvMusicTimeout = 15_000
export type SoundMessage = { type:'sound', volume:number, music:boolean, chime:boolean, renew?:true }

// Each output uses its own audio clock. A single loop needs no network
// audio stream and has no timers that a background tab can throttle.
export function gameAudio() {
  let context: AudioContext | undefined
  let master: GainNode | undefined
  let song: Promise<AudioBuffer> | undefined
  let track: { source: AudioBufferSourceNode, gain: GainNode } | undefined
  let unavailable = false
  let level = 0

  function stop() {
    if (context) void context.close().catch(() => {})
    context = master = track = undefined
    level = 0
  }

  function startMusic(ctx: AudioContext, out: GainNode) {
    if (!song) {
      const buffer = ctx.createBuffer(1, sampleCount, sampleRate)
      song = writeTheme(buffer.getChannelData(0)).then(() => buffer)
    }
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    track = {source,gain}
    void song.then(buffer => {
      if (track?.source !== source) return
      source.buffer = buffer
      source.loop = true
      source.connect(gain).connect(out)
      gain.gain.value = 0
      gain.gain.setTargetAtTime(1, ctx.currentTime, .18)
      source.start()
    }).catch(() => {
      if (track?.source === source) {
        track = undefined
        song = undefined
        unavailable = true
      }
    })
  }

  function chime(ctx:AudioContext, out:GainNode) {
    for (const [index, frequency] of [523.25, 659.25, 783.99].entries()) {
      const start = ctx.currentTime + index * .105
      const note = ctx.createOscillator()
      const gain = ctx.createGain()
      note.frequency.value = frequency
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(.042, start + .015)
      gain.gain.exponentialRampToValueAtTime(.0001, start + .45)
      note.connect(gain).connect(out)
      note.start(start)
      note.stop(start + .5)
    }
  }

  function apply(cue: SoundMessage) {
    if (!cue.volume) return stop()
    if (!context && !cue.music && !cue.chime) return
    try {
      const ctx = context ??= new AudioContext()
      if (!master) {
        master = ctx.createGain()
        master.gain.value = cue.volume / 100
        master.connect(ctx.destination)
      }
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
      level = cue.volume
      master.gain.setTargetAtTime(level / 100, ctx.currentTime, .012)
      if (cue.music && !track) startMusic(ctx, master)
      if (!cue.music && track) {
        track.gain.gain.setTargetAtTime(0,ctx.currentTime,.035)
        if (track.source.buffer) track.source.stop(ctx.currentTime+.2)
        track = undefined
      }
      if (cue.chime) chime(ctx, master)
      unavailable = false
    } catch {
      unavailable = true
      stop()
    }
  }

  function status() {
    return { state: unavailable ? 'unavailable' : context?.state ?? 'silent',
      volume: level, music: !!track?.source.buffer }
  }
  return { apply,stop,status }
}
