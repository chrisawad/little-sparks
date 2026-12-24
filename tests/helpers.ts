import { expect, type Page } from '@playwright/test'
import type { Activity } from '../src/deck.ts'

// Suites exercising prompts, Cast controls and family guesses use a device
// whose owner has already chosen grown-up mode. Fresh devices start in Kids mode.
export const grownUpState = {
  cookies: [],
  origins: [4216,4217,4218,4220].map(port => ({
    origin: 'http://127.0.0.1:' + port,
    localStorage: [{ name: 'little-sparks.kids-mode.v1', value: 'off' }],
  })),
}

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const press = (page: Page, name: string) => button(page, name).click()
export async function expectNumberKeys(page: Page) {
  const keys = page.getByRole('group',{name:'Enter a number'})
  await expect(keys).toBeVisible()
  await expect(keys.locator('button:enabled:visible')).toHaveText(['1','2','3','4','5','6','7','8','9','0'])
  await expect(page.locator('output.guess')).toHaveAccessibleName('Your answer')
}
export const clickPicture = (page: Page) => page.locator('.name-card img').click()
export const letter = (page: Page, index: number) => page.locator('.reading-card .letter').nth(index)
export const nextSound = (page: Page) => page.locator('.reading-card').click({position:{x:22,y:24}})
export const cell = (page: Page, index: number) => page.locator('.cell').nth(index)

// A real phone can decline vibration. Inspect the requested pulse and the
// actual board animation keyframes without relying on a timed screenshot.
export async function observeRetries(page: Page) {
  const events = await page.evaluateHandle(() => {
    const pulses: number[] = []
    const effects: string[] = []
    Object.defineProperty(navigator,'vibrate',{ configurable:true, value:(ms:number) => {
      pulses.push(ms)
      return true
    }})
    const animate = Element.prototype.animate
    Element.prototype.animate = function(...args) {
      const animation = animate.apply(this,args)
      if (this.matches('.board') && animation.id === 'retry') {
        const frames = (animation.effect as KeyframeEffect).getKeyframes()
        effects.push(frames.some(key => key.transform) ? 'shake' : 'outline')
      }
      return animation
    }
    return {pulses,effects}
  })
  return () => events.jsonValue()
}

export async function settingsOnRight(page: Page) {
  const position = await button(page, 'Settings').evaluate(gear => {
    const header = gear.closest('header')!.getBoundingClientRect()
    const rect = gear.getBoundingClientRect()
    return { inset: header.right - rect.right, offset: rect.top - header.top }
  })
  expect(Math.abs(position.inset)).toBeLessThan(1)
  expect(position.offset).toBeLessThan(8)
}

export async function choose(page: Page, mode: Activity, first: string) {
  await page.locator('[data-game="' + mode + '"] .game-tile').click()
  await page.locator('summary').click()
  await press(page, first)
  await expect(page.locator('.round')).toBeVisible()
}

export async function preview(page: Page) {
  await press(page, 'TV preview')
  const open = page.context().waitForEvent('page')
  await page.getByRole('link', { name: 'Open TV preview' }).click()
  const tv = await open
  await tv.setViewportSize({ width: 1280, height: 720 })
  await expect(tv.locator('.screen')).toBeVisible()
  await expect(page.locator('dialog')).toHaveCount(0)
  return tv
}

export async function visibleCounters(page: Page, dots: number, diamonds = 0) {
  await expect(page.locator('.dot')).toHaveCount(dots)
  await expect(page.locator('.diamond')).toHaveCount(diamonds)
  const sizes = await page.locator('.dot,.diamond').evaluateAll(counters => counters.map(el => {
    const rect = el.getBoundingClientRect()
    return Math.min(rect.width, rect.height)
  }))
  expect(sizes.every(n => n > 22)).toBe(true)
}

export async function noOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const faults: string[] = []
    if (document.documentElement.scrollWidth > innerWidth + 1) faults.push('page')
    const panel = document.querySelector('.live-card')?.getBoundingClientRect()
    const live = document.querySelector('.live-card .screen')?.getBoundingClientRect()
    if (panel && live && (live.top < panel.top - 1 || live.bottom > panel.bottom + 1))
      faults.push('picture left its own panel')
    for (const elem of document.querySelectorAll<HTMLElement>('button,dialog,a,summary,.ten-frame,.expression,.screen,.board,.menu,.prompt,.round-head')) {
      const box = elem.getBoundingClientRect()
      if (!box.width || elem.matches('.skip')) continue
      if (box.left < -1 || box.right > innerWidth + 1 || elem.scrollWidth > elem.clientWidth + 2)
        faults.push(elem.tagName + '.' + elem.className + ' ' + elem.innerText.slice(0,45))
      if (elem.matches('button,summary,a') && Math.min(box.width, box.height) < 43.9)
        faults.push('target too small ' + elem.innerText)
    }
    return faults
  })
  expect(overflow).toEqual([])
}
