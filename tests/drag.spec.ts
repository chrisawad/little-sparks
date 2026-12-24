import { test, expect, type Locator, type Page } from '@playwright/test'
import { grownUpState, button, cell, choose, press, visibleCounters } from './helpers.ts'

test.use({ hasTouch:true, isMobile:true, storageState: grownUpState })

// Use native touch dispatch so the browser decides when to scroll, cancel a
// pointer or synthesize a click. Event handlers alone cannot exercise that.
async function finger(page:Page) {
  const cdp = await page.context().newCDPSession(page)
  const touch = async (type:'touchStart'|'touchMove', target:Locator) => {
    const point = await target.evaluate(el=>{
      const r = el.getBoundingClientRect()
      return {x:r.x+r.width/2, y:r.y+r.height/2}
    })
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[point]})
  }
  return {
    start: (index:number) => touch('touchStart',cell(page,index)),
    move: (index:number) => touch('touchMove',cell(page,index)),
    outside: () => touch('touchMove',page.locator('.goal')),
    end: () => cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),
    cancel: () => cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]}),
  }
}

test('Make the Number adds dots on a fast swipe and never checks on release outside the frame', async ({page})=>{
  await page.goto('/')
  await choose(page,'make','5')
  const drag = await finger(page)
  await cell(page,2).tap()
  await drag.start(0)
  await drag.move(4)
  await visibleCounters(page,5)
  await drag.move(0)
  await drag.outside()
  await drag.end()
  await visibleCounters(page,5)
  for (let i=0;i<5;i++) await expect(cell(page,i)).toHaveAttribute('aria-pressed','true')
  await expect(button(page,'Check 5')).toBeVisible()
  await expect(button(page,'Next card')).toHaveCount(0)

  await cell(page,2).tap()
  await visibleCounters(page,4)
  await cell(page,2).press('Space')
  await visibleCounters(page,5)
  await press(page,'Check 5')
  await expect(button(page,'Next card')).toBeVisible()
})

test('A cancelled touch keeps painted dots and the next stroke starts independently', async ({page})=>{
  await page.goto('/')
  await choose(page,'make','6')
  const drag = await finger(page)
  await cell(page,2).tap()
  await drag.start(2)
  await drag.move(0)
  await visibleCounters(page,3)
  await drag.cancel()
  await drag.start(9)
  await drag.move(7)
  await drag.end()
  await visibleCounters(page,6)
  await expect(cell(page,2)).toHaveAttribute('aria-pressed','true')
  await expect(cell(page,4)).toHaveAttribute('aria-pressed','false')
  await expect(button(page,'Check 6')).toBeVisible()
  await press(page,'Undo')
  await visibleCounters(page,5)
  await expect(cell(page,7)).toHaveAttribute('aria-pressed','false')
})

test('Add It Up fills ten and continues into the second frame in one touch', async ({page})=>{
  await page.goto('/')
  await choose(page,'add','8 + 3')
  const drag = await finger(page)
  await expect(cell(page,14)).toBeDisabled()
  await drag.start(8)
  await drag.move(9)
  await visibleCounters(page,8,2)
  await drag.move(14)
  await drag.move(10)
  await drag.end()
  await visibleCounters(page,8,3)
  for (const i of [8,9,14]) await expect(cell(page,i).locator('.diamond')).toHaveCount(1)
  await expect(cell(page,0)).toBeDisabled()
  await expect(page.locator('.guess')).toHaveText('?')
  await cell(page,14).tap()
  await visibleCounters(page,8,2)
})

test('Take Away drags across both frames and stops after the required number of crosses', async ({page})=>{
  await page.goto('/')
  await page.locator('[data-game=add] .game-tile').tap()
  await page.getByRole('radio',{name:'Subtraction'}).tap()
  await page.locator('summary').tap()
  await button(page,'11 − 3').tap()
  const drag = await finger(page)
  await drag.start(10)
  await drag.move(5)
  await expect(page.locator('.crossed')).toHaveCount(2)
  await drag.move(9)
  await drag.end()
  await visibleCounters(page,8)
  for (const i of [10,5,6]) await expect(cell(page,i).locator('.crossed')).toHaveCount(1)
  await expect(page.locator('.guess')).toHaveText('?')
  await cell(page,5).tap()
  await visibleCounters(page,9)
  await expect(page.locator('.crossed')).toHaveCount(2)
})
