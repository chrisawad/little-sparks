// Little Sparks theme. A four-bar call and answer with a quieter middle
// section. Each row is a bass note, a pair of soft plucks and a melody.
// The eight melody positions are eighth notes. Zero leaves room to listen.
const score = [
  [48, 55, 64,  76, 0, 79, 0, 81, 79,  0, 0],
  [45, 52, 60,  76, 0,  0, 72, 0,  0, 74, 0],
  [41, 48, 57,  77, 0, 76, 0, 72,  0, 69, 0],
  [43, 50, 59,  74, 0,  0, 0,  0,  0, 71, 74],
  [48, 55, 64,  76, 0, 79, 0, 81, 79,  0, 0],
  [45, 52, 60,  84, 0,  0, 0, 81,  0, 76, 0],
  [41, 48, 57,  77, 0, 76, 0, 72,  0, 74, 0],
  [48, 55, 64,  72, 0,  0, 0,  0,  0,  0, 0],
  [50, 57, 65,   0, 0, 69, 0, 72,  0, 77, 0],
  [43, 50, 59,  74, 0,  0, 0,  0,  0, 71, 0],
  [40, 47, 55,   0, 0, 67, 0, 71,  0, 76, 0],
  [45, 52, 60,  72, 0,  0, 0,  0,  0,  0, 0],
  [41, 48, 57,  69, 0, 72, 0, 77,  0, 76, 0],
  [43, 50, 59,  74, 0,  0, 0, 79,  0,  0, 0],
  [48, 55, 64,  76, 0, 74, 0, 72,  0,  0, 0],
  [43, 50, 60,   0, 0,  0, 0,  0,  0,  0, 0],
]

export const sampleRate = 24000
const beat = sampleRate * 60 / 80

// Render each pitch once and wrap its tail over the loop boundary. The
// finished buffer can play on a sleeping phone or TV without timer drift.
export async function writeTheme(samples: Float32Array) {
  const voices = new Map<number,Float32Array>()
  function play(midi: number, beats: number, level: number) {
    if (!midi) return
    let voice = voices.get(midi)
    if (!voice) {
      const bass = midi < 52
      const step = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / sampleRate
      voice = new Float32Array(sampleRate * (bass ? 3 : 2))
      for (let i = 0; i < voice.length; ++i) {
        const t = i / sampleRate
        const x = i * step
        const attack = 1 - Math.exp(-t * (bass ? 26 : 74))
        const decay = Math.exp(-t * (bass ? 2.4 : 3.5))
        const soft = Math.sin(x) + .18 * Math.sin(2*x) * decay
        const bell = bass ? 0 : .13 * Math.sin(3.01*x) * decay * decay
        voice[i] = (soft + bell) * attack * decay * Math.min(1,(voice.length-i)/480)
      }
      voices.set(midi,voice)
    }
    const start = Math.round(beats * beat)
    for (let i = 0; i < voice.length; ++i) samples[(start+i) % samples.length] += 1.35 * level * voice[i]
  }
  for (const [bar,[root, low, high, ...melody]] of score.entries()) {
    // Give a small phone or smart display time to paint and handle taps.
    await new Promise(resolve => setTimeout(resolve,0))
    const at = bar * 4
    play(root, at, .022)
    play(low, at + .6, .011)
    play(high, at + 1.55, .010)
    play(low, at + 2, .012)
    play(high, at + 2.6, .009)
    if (bar % 4 !== 3) play(low, at + 3.5, .007)
    melody.forEach((pitch,i) => {
      const time = at + i/2 + (i%2 ? .055 : 0)
      play(pitch, time, i%2 ? .016 : .023)
      play(pitch, time + .43, .003)
    })
  }
}
export const sampleCount = score.length * 4 * beat
