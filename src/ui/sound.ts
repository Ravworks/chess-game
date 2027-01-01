// The sounds of the game. They follow only from what happens in it.
import { settings } from '../settings'
import type { GameEvent } from './game'
import captureUrl from './sounds/capture.wav'
import checkUrl from './sounds/check.wav'
import gameEndUrl from './sounds/game-end.wav'
import moveUrl from './sounds/move.wav'
import pickUpUrl from './sounds/pick-up.wav'
import putBackUrl from './sounds/put-back.wav'

const FILES: Record<GameEvent, string | null> = {
  'pick-up': pickUpUrl,
  'put-back': putBackUrl,
  move: moveUrl,
  capture: captureUrl,
  check: checkUrl,
  'game-end': gameEndUrl,
  'new-game': null,
  'new-player': null,
}

export type Sound = {
  isOn: boolean
  play(event: GameEvent): void
}

// Loads all sounds at once, so that they can start without a delay.
export function createSound(): Sound {
  const audio = new AudioContext()
  const volume = audio.createGain()
  volume.gain.value = settings.soundVolume
  volume.connect(audio.destination)

  async function load(url: string): Promise<AudioBuffer> {
    const response = await fetch(url)
    return audio.decodeAudioData(await response.arrayBuffer())
  }
  const sounds = new Map<GameEvent, Promise<AudioBuffer>>()
  for (const [event, url] of Object.entries(FILES)) {
    if (url) sounds.set(event as GameEvent, load(url))
  }

  let isOn = true

  async function start(sound: Promise<AudioBuffer>): Promise<void> {
    const buffer = await sound
    if (!isOn) return // turned off while the sound was still loading
    const source = audio.createBufferSource() // each one plays only once
    source.buffer = buffer
    source.connect(volume)
    source.start()
  }

  return {
    get isOn() {
      return isOn
    },
    set isOn(on) {
      isOn = on
      volume.gain.value = on ? settings.soundVolume : 0 // also for one that still rings
    },
    play(event) {
      const sound = sounds.get(event)
      if (!isOn || !sound) return
      // Browsers keep a page silent until the player does something on it. A sound
      // that starts before this is done waits for it.
      if (audio.state !== 'running') void audio.resume()
      void start(sound)
    },
  }
}
