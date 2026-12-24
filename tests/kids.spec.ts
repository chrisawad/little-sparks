import { test, expect } from '@playwright/test'
import { button, choose, noOverflow, press } from './helpers.ts'

test('A new device starts all six games in Kids mode and remembers a grown-up choice', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('.invitation')).toContainText('Kids mode')
  const board = page.locator('.kids .board')
  for (const [mode,first] of [['name','dog'],['read','fish'],['make','6'],['add','8 + 3'],
    ['abc','Aa'],['blocks','8'],['blocks','12']] as const) {
    if (mode === 'abc' || mode === 'blocks') {
      await page.locator('[data-game='+mode+'] .game-tile').click()
      if (first === '12') await press(page,'Dice faces')
      await press(page,first)
    } else await choose(page,mode,first)
    await expect(board).toBeVisible()
    await expect(page.locator('.prompt,.round-head,.card-links,.turn-links')).toHaveCount(0)
    if (mode === 'add') await expect(page.locator('.kids .keypad')).toBeVisible()
    await expect(button(page,'Switch to grown-up mode')).toBeVisible()
    await noOverflow(page)
    if (first !== '12') await press(page,'Games')
  }
  await expect(board.locator('.pip')).toHaveCount(12)
  await expect(board.locator('.blocks-number')).toHaveCount(0)
  await expect(board.locator('.blocks-card')).toHaveAccessibleName('Count the dots. Tap to show the number')
  expect(await board.ariaSnapshot()).not.toMatch(/\d|twelve/i)
  await board.locator('.blocks-card').click()
  await expect(board.locator('.blocks-number')).toHaveText('12')
  await press(page,'Switch to grown-up mode')
  await expect(page.locator('.controls')).toBeVisible()
  await page.reload()
  await expect(page.locator('.blocks-number')).toHaveText('12')
  await expect(page.locator('.pip')).toHaveCount(12)
  await expect(button(page,'Switch to Kids mode')).toBeVisible()
  await press(page,'Games')
  await choose(page,'name','dog')
  await expect(button(page,'Give a choice')).toBeVisible()
})

test('Kids mode also works when the device blocks local preferences', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window,'localStorage',{get() { throw new Error('Storage blocked') }})
  })
  await page.goto('/')
  await choose(page,'read','fish')
  await expect(page.locator('.kids .sounds')).toHaveText('f · i · sh')
  await press(page,'Switch to grown-up mode')
  await expect(button(page,'Finish')).toBeVisible()
})
