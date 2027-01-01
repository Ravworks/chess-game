import type { Page } from '@playwright/test'
import {
  boxOf,
  click,
  drag,
  expectBoard,
  openPage,
  openPosition,
  squareOf,
} from './helpers'
import { expect, test } from './test'

const ONE_MOVE_BEFORE_MATE = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1' // a1a8
const PROMOTION = '7k/P7/8/8/8/8/7p/K7 w - - 0 1' // a7a8, a queen gives check

/** What the page does with sound, recorded in the browser by `recordSounds`. */
type Recorder = {
  started: string[] // the sounds that really started, by the name of their file
  ended: number
  wasAllowed: boolean | null // could the page already play sound before the first press?
  files: Record<string, { seconds: number; loudest: number }> // the loaded sounds
  loudestNow(): number // what goes to the speakers at this moment, 0 is silence
}
declare global {
  interface Window {
    recorder: Recorder
  }
}

// Watches the browser's own functions, so that the tests see what the page really
// plays, and not what it means to play.
function recordSounds() {
  const names = new WeakMap<object, string>()
  const recorder: Recorder = {
    started: [],
    ended: 0,
    wasAllowed: null,
    files: {},
    loudestNow: () => 0,
  }
  window.recorder = recorder

  const { arrayBuffer } = Response.prototype
  Response.prototype.arrayBuffer = async function () {
    const bytes = await arrayBuffer.call(this)
    names.set(bytes, this.url.replace(/.*\/|\.wav.*/g, ''))
    return bytes
  }

  const { decodeAudioData } = BaseAudioContext.prototype
  BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
    const name = names.get(bytes) ?? 'unknown'
    const buffer = await decodeAudioData.call(this, bytes)
    names.set(buffer, name)
    const samples = buffer.getChannelData(0)
    const loudest = samples.reduce((high, sample) => Math.max(high, Math.abs(sample)), 0)
    recorder.files[name] = { seconds: buffer.duration, loudest }
    return buffer
  }

  const { start } = AudioBufferSourceNode.prototype
  AudioBufferSourceNode.prototype.start = function (...when) {
    recorder.started.push((this.buffer && names.get(this.buffer)) ?? 'unknown')
    this.addEventListener('ended', () => recorder.ended++)
    start.apply(this, when)
  }

  // Whatever is connected to the speakers is also connected to a meter.
  const connect = AudioNode.prototype.connect as (to: AudioNode) => AudioNode
  AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
    if (to === this.context.destination) {
      const meter = this.context.createAnalyser()
      meter.fftSize = 32768 // most of the last second
      const context = this.context
      const onPress = () => (recorder.wasAllowed = context.state === 'running')
      window.addEventListener('mousedown', onPress, { capture: true, once: true })
      connect.call(this, meter)
      recorder.loudestNow = () => {
        const samples = new Float32Array(meter.fftSize)
        meter.getFloatTimeDomainData(samples)
        return Math.max(...samples.map(Math.abs))
      }
    }
    return connect.call(this, to)
  } as typeof AudioNode.prototype.connect
}

test.beforeEach(({ page }) => page.addInitScript(recordSounds))

const soundButton = (page: Page) => page.getByRole('button', { name: 'Sound', exact: true })
const loudestNow = (page: Page) => page.evaluate(() => window.recorder.loudestNow())

/** These sounds started since the last time, such as 'pick-up move', and no others. */
async function expectSounds(page: Page, names: string) {
  const expected = names.split(' ').filter(Boolean)
  const started = () => page.evaluate(() => window.recorder.started)
  await expect.poll(async () => (await started()).length).toBe(expected.length)
  await page.waitForTimeout(50) // one too many would start about now
  expect(await started()).toEqual(expected)
  await page.evaluate(() => void (window.recorder.started = []))
}

test('a move and a capture each have a sound, by dragging and clicking', async ({ page }) => {
  await openPage(page)
  await drag(page, 'e2', 'e4')
  await expectSounds(page, 'pick-up move')
  await click(page, 'd7')
  await expectSounds(page, 'pick-up')
  await click(page, 'd5')
  await expectSounds(page, 'move')
  await drag(page, 'e4', 'd5')
  await expectSounds(page, 'pick-up capture')
})

test('picking up and putting back sound the same in every way', async ({ page }) => {
  await openPage(page)
  await click(page, 'e2')
  await expectSounds(page, 'pick-up')
  await click(page, 'd2') // another piece of the same side
  await expectSounds(page, 'pick-up')
  await click(page, 'd2')
  await expectSounds(page, 'put-back')
  await drag(page, 'e2', 'e5')
  await expectSounds(page, 'pick-up put-back')
  await click(page, 'e2')
  await click(page, 'h5')
  await expectSounds(page, 'pick-up put-back')

  // These pick nothing up.
  await click(page, 'e5')
  await drag(page, 'e7', 'e5')
  await expectSounds(page, '')
})

test('a move plays only its most important sound', async ({ page }) => {
  await openPosition(page, '4k3/3p3p/8/1B6/8/8/8/4K3 w - - 0 1')
  await drag(page, 'b5', 'd7') // a capture and a check
  await expectSounds(page, 'pick-up check')
  await openPosition(page, ONE_MOVE_BEFORE_MATE)
  await drag(page, 'a1', 'a8') // a check and the end
  await expectSounds(page, 'pick-up game-end')
  await click(page, 'g8') // no piece can be picked up any more
  await expectSounds(page, '')
  await openPosition(page, '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1')
  await drag(page, 'e1', 'e2') // a capture and a draw
  await expectSounds(page, 'pick-up game-end')
})

test('the move of a bot has the one sound that fits', async ({ page }) => {
  // The queen takes the rook, and that is a check as well.
  const position = '3qk3/8/8/8/8/3R4/7P/5K2 w - - 0 1'
  await openPage(page, { opponent: 'greedy', position })
  await drag(page, 'h2', 'h3')
  await expectSounds(page, 'pick-up move check')
  // A new opponent has no sound.
  await page.getByRole('combobox', { name: 'Opponent' }).selectOption('Random')
  await expectSounds(page, '')
  // The king has one legal move: to take the queen, which ends the game.
  await openPage(page, { opponent: 'random', position: 'k7/8/8/8/8/8/8/1Q5K w - - 0 1' })
  await drag(page, 'b1', 'b7')
  await expectSounds(page, 'pick-up check game-end')
})

test('a claimed draw sounds like the end, and a new game has no sound', async ({ page }) => {
  await openPosition(page, '4k3/8/8/8/8/8/8/R3K3 w - - 100 90')
  await click(page, 'a1')
  await expectSounds(page, 'pick-up')
  await page.getByRole('button', { name: 'Claim draw' }).click()
  await expectSounds(page, 'game-end')
  await page.getByRole('button', { name: 'New game' }).click()
  await expectSounds(page, '')
})

test('a promotion sounds like any other move', async ({ page }) => {
  await openPosition(page, PROMOTION)
  await drag(page, 'a7', 'a8')
  await expect(page.getByRole('button', { name: 'Queen' })).toBeVisible()
  await expectSounds(page, 'pick-up')
  await page.keyboard.press('Escape')
  await expectSounds(page, 'put-back')
  await drag(page, 'a7', 'a8')
  await page.getByRole('button', { name: 'Knight' }).click()
  await expectSounds(page, 'pick-up move')

  await openPosition(page, PROMOTION)
  await drag(page, 'a7', 'a8')
  await page.getByRole('button', { name: 'Queen' }).click()
  await expectSounds(page, 'pick-up check')
})

test('the very first action on the page is heard', async ({ page }) => {
  // Asking the page anything with `evaluate` already counts as an action on it, so
  // nothing may do that before the click.
  await openPage(page)
  await page.waitForLoadState('networkidle')
  await click(page, 'e2')
  await expect.poll(() => loudestNow(page)).toBeGreaterThan(0.05)
  await expectSounds(page, 'pick-up')
  await expect.poll(() => page.evaluate(() => window.recorder.ended)).toBe(1)
  // Otherwise this page was not as silent as a fresh one should be.
  expect(await page.evaluate(() => window.recorder.wasAllowed)).toBe(false)
})

/** Keeps the sounds from loading until the function it gives is called. */
async function holdSounds(page: Page) {
  let letThrough = () => {}
  const wait = new Promise<void>((resolve) => (letThrough = resolve))
  await page.route(/\.wav$/, async (route) => {
    await wait
    await route.continue()
  })
  return letThrough
}

test('the first action is also heard while the sounds still load', async ({ page }) => {
  const letThrough = await holdSounds(page)
  await openPage(page)
  await click(page, 'e2')
  await click(page, 'e4') // the game does not wait
  await expectBoard(page, { e2: null, e4: 'white-pawn' }, { lastMove: 'e2 e4' })
  await expectSounds(page, '')
  letThrough()
  await expect.poll(() => loudestNow(page)).toBeGreaterThan(0.05)
})

test('a sound that still loads does not start after turning sound off', async ({ page }) => {
  const letThrough = await holdSounds(page)
  await openPage(page)
  await click(page, 'e2')
  await soundButton(page).click()
  letThrough()
  const loaded = () => page.evaluate(() => Object.keys(window.recorder.files).length)
  await expect.poll(loaded).toBe(6)
  await expectSounds(page, '')
})

test('fast moves do not wait for a sound', async ({ page }) => {
  await openPage(page)
  // All in one go, so that no sound can end or even start in between.
  const moves = 'e2 e4 d7 d5 e4 d5 d8 d5 b1 c3 d5 e5'.split(' ')
  const points = []
  for (const name of moves) {
    const box = await boxOf(squareOf(page, name))
    points.push({ clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 })
  }
  const board = page.locator('.board')
  await board.evaluate((element, points) => {
    for (const point of points) {
      const mouse = { ...point, bubbles: true, cancelable: true }
      element.dispatchEvent(new MouseEvent('mousedown', { ...mouse, buttons: 1 }))
      element.dispatchEvent(new MouseEvent('mouseup', mouse))
    }
  }, points)
  const moved = { e2: null, d7: null, d8: null, b1: null, c3: 'white-knight' }
  await expectBoard(page, { ...moved, e5: 'black-queen' }, { lastMove: 'd5 e5' })
  await expectSounds(
    page,
    'pick-up move pick-up move pick-up capture pick-up capture pick-up move pick-up check',
  )
})

test('"Sound" turns all sound off and on', async ({ page }) => {
  await openPage(page)
  const button = soundButton(page)
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await expect(button).toHaveText('Sound: on')
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await expect(button).toHaveText('Sound: off')
  await page.screenshot({ path: 'artifacts/sound-off.png' })

  await drag(page, 'e2', 'e4')
  await drag(page, 'd7', 'd5')
  await drag(page, 'e4', 'd5')
  await drag(page, 'd8', 'd1')
  await page.getByRole('button', { name: 'New game' }).click()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await drag(page, 'e2', 'e4')
  await expectSounds(page, '')

  // By keyboard. After the click on "New game", the first Tab reaches that button.
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()
  await page.keyboard.press('Space')
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await expect(button).toHaveText('Sound: on')
  await expectSounds(page, '') // nothing from before is played now
  await drag(page, 'd7', 'd5')
  await expectSounds(page, 'pick-up move')
  await page.getByRole('button', { name: 'New game' }).click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await button.press('Enter')
  await expect(button).toHaveAttribute('aria-pressed', 'false')
})

test('turning sound off also silences a sound that is still playing', async ({ page }) => {
  // Let every sound go on for ever, so that it cannot end by itself.
  await page.addInitScript(() => {
    const { start } = AudioBufferSourceNode.prototype
    AudioBufferSourceNode.prototype.start = function (...when) {
      this.loop = true
      start.apply(this, when)
    }
  })
  await openPosition(page, ONE_MOVE_BEFORE_MATE)
  await drag(page, 'a1', 'a8')
  await expect.poll(() => loudestNow(page)).toBeGreaterThan(0.05)
  await soundButton(page).click()
  await expect.poll(() => loudestNow(page)).toBe(0)
})

test('the six sounds are short, and the most frequent are the softest', async ({ page }) => {
  await openPage(page)
  const read = () => page.evaluate(() => window.recorder.files)
  await expect.poll(async () => Object.keys(await read()).length).toBe(6)
  const files = await read()
  const soft = ['pick-up', 'put-back']
  const others = ['move', 'capture', 'check', 'game-end']
  expect(Object.keys(files).sort()).toEqual([...soft, ...others].sort())
  for (const [name, { seconds, loudest }] of Object.entries(files)) {
    expect(seconds, name).toBeLessThanOrEqual(1)
    expect(loudest, name).toBeGreaterThan(0.05)
  }
  const loudestOf = (names: string[]) => names.map((name) => files[name]?.loudest ?? 0)
  expect(Math.max(...loudestOf(soft))).toBeLessThan(Math.min(...loudestOf(others)))
})
