import { test, expect } from '@playwright/test'
import { grownUpState, button, cell, choose, letter, nextSound, press, preview } from './helpers.ts'

test.use({ storageState: grownUpState })

// A Gray-code walk changes exactly one cell at a time. Collect the board from
// the actual preview DOM, independently of the phone reducer and bit counter.
test('All 1,024 arrangements arrive in order with no missing or moving cells', async ({page}) => {
  await page.emulateMedia({ reducedMotion:'reduce' })
  await page.goto('/')
  const tv = await preview(page)
  await choose(page,'make','6')
  await expect(tv.locator('.screen.make')).toBeVisible()
  const received = await tv.evaluateHandle(() => {
    const screen = document.getElementById('screen')!
    const masks: number[] = [0]
    new MutationObserver(() => {
      const cells = screen.querySelectorAll('.cell')
      masks.push(Array.from(cells).reduce((value, tile, i) => value + (tile.childElementCount ? 2 ** i : 0), 0))
    }).observe(screen,{ childList:true })
    return masks
  })
  const start = await cell(page,0).boundingBox()
  const walk = Array.from({length:1024},(_,i) => i ^ (i >> 1))
  await page.evaluate(async masks => {
    const cells = document.querySelectorAll<HTMLButtonElement>('.cell')
    for (let i=1; i<masks.length; ++i) {
      const changed = Math.log2(masks[i] ^ masks[i-1])
      cells[changed].click()
      await Promise.resolve()
      if (cells[changed].getAttribute('aria-pressed') !== String(Boolean(masks[i] & (1 << changed))))
        throw Error('Wrong phone tile on step ' + i)
    }
  },walk)
  await expect.poll(() => received.evaluate(masks => masks.length),
    {timeout:12000}).toBe(1024)
  expect(await received.jsonValue()).toEqual(walk)
  await page.locator('.goal').click()
  expect(await cell(page,0).boundingBox()).toEqual(start)
})

test('Sound is optional, stays private, and never plays a pronunciation or reconnect cue', async ({page}) => {
  await page.addInitScript(() => {
    const note = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      sessionStorage.setItem('test.notes',String(Number(sessionStorage.getItem('test.notes')) + 1))
      return note.call(this)
    }
  })
  await page.goto('/')
  const tv = await preview(page)
  const notes = () => page.evaluate(() => Number(sessionStorage.getItem('test.notes')))
  await press(page,'Settings')
  await expect(page.getByRole('slider',{name:'Volume'})).toHaveValue('100')
  await press(page,'Mute sound')
  await expect(page.getByRole('slider',{name:'Volume'})).toHaveValue('0')
  await press(page,'Close')
  await choose(page,'read','fish')
  await press(page,'Show picture')
  expect(await notes()).toBe(0)
  await press(page,'Settings')
  await press(page,'Unmute sound')
  await press(page,'Close')
  expect(await notes()).toBe(3)
  await press(page,'Repeat')
  await nextSound(page)
  await letter(page,3).click()
  expect(await notes()).toBe(3)
  await press(page,'Show picture')
  expect(await notes()).toBe(6)
  await page.reload()
  await expect(tv.locator('.pair')).toBeVisible()
  await press(page,'Settings')
  await expect(page.getByRole('slider',{name:'Volume'})).toHaveValue('100')
  expect(await notes()).toBe(6)
  expect(await tv.evaluate(() => sessionStorage.getItem('test.notes'))).toBeNull()
  await press(page,'Mute sound')
  await press(page,'Close')
  await press(page,'Repeat')
  await press(page,'Show picture')
  expect(await notes()).toBe(6)
  const next = await page.context().newPage()
  await next.goto('/')
  await press(next,'Settings')
  await expect(button(next,'Unmute sound')).toBeVisible()
})
