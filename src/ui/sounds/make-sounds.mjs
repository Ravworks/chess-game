// Makes the sounds of the game by calculation, without recordings. Run it after a
// change with: node src/ui/sounds/make-sounds.mjs
// It writes every set to docs/taste/sounds, and the set in use also to this folder.
import { mkdirSync, writeFileSync } from 'node:fs'
import { URL } from 'node:url'

const IN_USE = 'a-wood'
const SAMPLES_PER_SECOND = 32000
const FADE_IN = 0.002 // seconds, so that no sound starts with a click

// One tone that starts at once and dies away. `at` is when it starts and `fade` how
// quickly it dies away, both in seconds. `pitch` is in hertz, and `from` is the pitch
// it slides from. Each overtone is [times the pitch, loudness, times the fade].
const tone = (at, pitch, loudness, fade, overtones = [], from = pitch) => ({
  at, pitch, loudness, fade, overtones, from,
})

// A hit on wood: a short, dull tone and higher ones that are gone almost at once.
const wood = (at, pitch, loudness, fade = 0.035) =>
  tone(at, pitch, loudness, fade, [[2.57, 0.45, 0.5], [4.95, 0.22, 0.25], [8.3, 0.1, 0.15]])

// A wooden bar that rings a little, like a marimba.
const bar = (at, pitch, loudness, fade = 0.12) =>
  tone(at, pitch, loudness, fade, [[3.98, 0.22, 0.3], [9.2, 0.07, 0.12]])

// A small bell: clear, with overtones that ring on.
const bell = (at, pitch, loudness, fade = 0.14) =>
  tone(at, pitch, loudness, fade, [[2, 0.25, 0.7], [3.01, 0.12, 0.45], [5.4, 0.05, 0.25]])

// A drop: one round tone that slides up or down to its pitch.
const drop = (at, from, pitch, loudness, fade = 0.05) =>
  tone(at, pitch, loudness, fade, [[2, 0.08, 0.6]], from)

// Per sound: how loud its loudest moment is, from 0 to 1, and its tones. Picking up
// and putting back happen most often, so those are the softest.
const SETS = {
  'a-wood': {
    'pick-up': [0.15, wood(0, 620, 1, 0.02)],
    'put-back': [0.16, wood(0, 430, 1, 0.025)],
    move: [0.34, wood(0, 300, 1, 0.04)],
    capture: [0.46, wood(0, 390, 0.7, 0.03), wood(0.055, 215, 1, 0.06)],
    check: [0.27, wood(0, 300, 0.8, 0.04), bar(0.07, 587, 0.9), bar(0.18, 784, 0.9)],
    'game-end': [
      0.42, wood(0, 260, 0.7, 0.05),
      bar(0.08, 587, 0.8, 0.12), bar(0.19, 440, 0.8, 0.12), bar(0.3, 294, 1, 0.125),
    ],
  },
  'b-bells': {
    'pick-up': [0.06, bell(0, 880, 1, 0.05)],
    'put-back': [0.06, bell(0, 659, 1, 0.05)],
    move: [0.17, bell(0, 523, 1, 0.1)],
    capture: [0.22, bell(0, 659, 0.8, 0.08), bell(0.07, 440, 1, 0.13)],
    check: [0.19, bell(0, 784, 0.9), bell(0.12, 1047, 1, 0.16)],
    'game-end': [
      0.28, bell(0, 784, 0.8, 0.13), bell(0.12, 659, 0.8, 0.13),
      bell(0.24, 523, 1, 0.14), bell(0.24, 262, 0.6, 0.14),
    ],
  },
  'c-drops': {
    'pick-up': [0.12, drop(0, 380, 520, 1, 0.03)],
    'put-back': [0.12, drop(0, 480, 340, 1, 0.03)],
    move: [0.38, drop(0, 420, 260, 1, 0.045)],
    capture: [0.48, drop(0, 520, 300, 0.8, 0.035), drop(0.075, 340, 170, 1, 0.07)],
    check: [0.27, drop(0, 330, 440, 0.9, 0.05), drop(0.11, 500, 660, 1, 0.08)],
    'game-end': [
      0.42, drop(0, 480, 440, 0.8, 0.09), drop(0.14, 370, 330, 0.9, 0.09),
      drop(0.28, 250, 220, 1, 0.13),
    ],
  },
}

// Adds a tone with one pitch to the samples.
function add(samples, { at, pitch, from, loudness, fade }) {
  const SLIDE = 0.02 // seconds
  let phase = 0
  for (let i = Math.round(at * SAMPLES_PER_SECOND); i < samples.length; i++) {
    const time = i / SAMPLES_PER_SECOND - at
    samples[i] +=
      Math.sin(phase) * loudness * Math.exp(-time / fade) * Math.min(1, time / FADE_IN)
    const pitchNow = pitch + (from - pitch) * Math.exp(-time / SLIDE)
    phase += (2 * Math.PI * pitchNow) / SAMPLES_PER_SECOND
  }
}

function render([loudest, ...tones]) {
  // After five times its fade, a tone is too soft to hear. The last bit still fades to
  // nothing, so that it does not end with a click.
  const length = Math.max(...tones.map(({ at, fade }) => at + 5 * fade))
  if (length > 1) throw new Error(`A sound may take 1 second, not ${length}`)
  const samples = new Float64Array(Math.round(length * SAMPLES_PER_SECOND))
  for (const { overtones, ...main } of tones) {
    add(samples, main)
    for (const [times, loudness, fade] of overtones) {
      add(samples, {
        at: main.at,
        pitch: main.pitch * times,
        from: main.from * times,
        loudness: main.loudness * loudness,
        fade: main.fade * fade,
      })
    }
  }
  const highest = samples.reduce((high, sample) => Math.max(high, Math.abs(sample)), 0)
  const fadeOut = 0.01 * SAMPLES_PER_SECOND
  return samples.map(
    (sample, i) =>
      (sample / highest) * loudest * Math.min(1, (samples.length - 1 - i) / fadeOut),
  )
}

// The samples as a WAV file, with one channel of 16 bits.
function toWav(samples) {
  const BYTES = 2
  const header = new DataView(new ArrayBuffer(44))
  const text = (at, letters) =>
    [...letters].forEach((letter, i) => header.setUint8(at + i, letter.charCodeAt(0)))
  text(0, 'RIFF')
  header.setUint32(4, 36 + samples.length * BYTES, true)
  text(8, 'WAVEfmt ')
  header.setUint32(16, 16, true) // the size of this part
  header.setUint16(20, 1, true) // not compressed
  header.setUint16(22, 1, true) // channels
  header.setUint32(24, SAMPLES_PER_SECOND, true)
  header.setUint32(28, SAMPLES_PER_SECOND * BYTES, true)
  header.setUint16(32, BYTES, true)
  header.setUint16(34, 8 * BYTES, true)
  text(36, 'data')
  header.setUint32(40, samples.length * BYTES, true)

  const data = new DataView(new ArrayBuffer(samples.length * BYTES))
  samples.forEach((sample, i) =>
    data.setInt16(i * BYTES, Math.round(sample * 32767), true),
  )
  return new Uint8Array([...new Uint8Array(header.buffer), ...new Uint8Array(data.buffer)])
}

const here = new URL('./', import.meta.url)
const choices = new URL('../../../docs/taste/sounds/', import.meta.url)
for (const [set, sounds] of Object.entries(SETS)) {
  mkdirSync(new URL(`${set}/`, choices), { recursive: true })
  for (const [name, sound] of Object.entries(sounds)) {
    const wav = toWav(render(sound))
    writeFileSync(new URL(`${set}/${name}.wav`, choices), wav)
    if (set === IN_USE) writeFileSync(new URL(`${name}.wav`, here), wav)
  }
}
