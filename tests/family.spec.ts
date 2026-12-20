import { test, expect, type Browser, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { button, cell, choose, noOverflow, press, preview, visibleCounters } from './helpers.ts'

async function start(page:Page) {
  await press(page,'Family room')
  await press(page,'Create private room')
  await expect(page.locator('.invite-code')).toHaveText(/^[A-HJ-NP-Z2-9]{6}$/)
  return (await page.getByRole('link',{name:'Open child screen'}).getAttribute('href'))!
}
async function join(browser:Browser,invite:string,who:string) {
  const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const tab = await context.newPage()
  await tab.goto(invite)
  await press(tab,'Join room')
  await expect(tab.locator('.player-tag')).toHaveText(who,{timeout:10_000})
  return tab
}
async function pick(page:Page,name:string) {
  await page.getByRole('button',{name:/Choose whose turn it is/}).click()
  await press(page,name)
}

test('Private room passes a live ten-frame between two children and the parent', async ({page,browser})=>{
  await page.goto('/')
  const tv = await preview(page)
  const link = await start(page)
  const star = await join(browser,link,'Star')
  const moon = await join(browser,link,'Moon')
  try {
    await press(page,'Star')
    await choose(page,'make','6')
    await expect(star.locator('h1')).toHaveText('Your turn!')
    await expect(moon.locator('h1')).toHaveText('Star’s turn')
    await expect(moon.locator('.cell:enabled')).toHaveCount(0)
    for (const i of [0,1,2]) await cell(star,i).tap()
    for (const p of [star,moon,page,tv]) await visibleCounters(p,3)
    await press(star,'I’m ready')
    await expect(page.locator('.room-status')).toContainText('Ready for you')
    await press(page,'Check')
    await expect(star.getByRole('status')).toContainText('Try adding a dot')
    await pick(page,'Moon')
    await expect(star.locator('.cell:enabled')).toHaveCount(0)
    await expect(moon.locator('.cell:enabled')).toHaveCount(10)
    for (const i of [5,6,7]) await cell(moon,i).tap()
    await visibleCounters(page,6)
    await press(page,'Check')
    for(const p of [star,moon,tv]) {
      await visibleCounters(p,6)
      await expect(p.getByText('You made 6!',{exact:true})).toBeVisible()
    }
    await expect(moon.locator('.cell:enabled')).toHaveCount(0)
    await press(page,'Next card')
    await expect(moon.locator('.cell:enabled')).toHaveCount(10)
    await pick(page,'My phone')
    await expect(moon.locator('.cell:enabled')).toHaveCount(0)
    await cell(page,9).click()
    await visibleCounters(star,1)
    await page.getByRole('button',{name:/Family room/}).click()
    await press(page,'End room')
    await press(page,'End for everyone')
    await expect(page.locator('.room-status')).toHaveCount(0)
    for (const p of [star,moon]) {
      await expect(p.locator('h1')).toHaveText('All done!')
      await expect(p.locator('.cell')).toHaveCount(0)
      expect(await p.evaluate(()=>Object.keys(sessionStorage))).toEqual([])
    }
    await visibleCounters(page,1)
    await visibleCounters(tv,1)
  } finally { await star.context().close(); await moon.context().close() }
})

test('Private clues, reading hints and answer reveals stay under parent control', async ({page,browser})=>{
  await page.goto('/')
  const invite = await start(page)
  const child = await browser.newPage({serviceWorkers:'block'})
  const requests:string[] = []
  const packets:string[] = []
  child.on('request', req=>requests.push(req.url()))
  child.on('websocket',ws=>ws.on('framereceived',frame=>packets.push(frame.payload.toString())))
  try {
    await child.goto(invite)
    await press(child,'Join room')
    await press(page,'Star')
    await choose(page,'name','dog')
    await press(page,'Give a choice')
    await press(page,'Model it')
    await expect(child.locator('.picture img')).toHaveAccessibleName('Mystery picture')
    await expect(child.locator('body')).not.toContainText(/dog|woof|show word/i)
    expect(packets.join('')).not.toMatch(/"dog"|woof|word":"dog|card.also|choice|host-|revisit|deck/)
    await press(child,'Help')
    await expect(page.locator('.room-status')).toContainText('Would like help')
    await expect(child.locator('.picture')).toBeVisible()
    await press(page,'Show word')
    await expect(child.locator('.pair .print')).toHaveText('dog')
    await press(page,'Games')
    await expect(child.locator('.child-wait')).toBeVisible()
    requests.length=packets.length=0
    await choose(page,'read','fish')
    await press(page,'Sound it out')
    await expect(child.locator('.sound')).toHaveText('f')
    await press(page,'Next sound')
    await expect(child.locator('.sound')).toHaveText('i')
    await press(page,'Next sound')
    await expect(child.locator('.sound')).toHaveText('sh')
    await expect(child.locator('img')).toHaveCount(0)
    expect(requests.join('')).not.toContain('p03')
    expect(packets.join('')).not.toMatch(/p03|goldfish|.webp|question|blen[d]|host-|deck/)
    await press(child,'I’m ready')
    await expect(page.locator('.room-status')).toContainText('Ready for you')
    await expect(child.locator('.word')).toBeVisible()
    await press(page,'Got it')
    await expect(child.locator('.pair .object')).toHaveAccessibleName('fish')
    await expect(child.locator('.pair .print')).toHaveText('fish')
    for(const action of ['Games','Got it','Next card','Check','Show word','Cast','End room'])
      await expect(button(child,action)).toHaveCount(0)
  } finally { await child.close() }
})

test('Only the active child can predict or build, with no guess sent to a spectator or the TV', async ({page,browser})=>{
  await page.goto('/')
  const tv = await preview(page)
  const invite = await start(page)
  const one = await join(browser,invite,'Star')
  const two = await join(browser,invite,'Moon')
  try {
    await press(page,'Star')
    await choose(page,'add','8 + 3')
    await expect(cell(one,0)).toBeDisabled()
    await expect(cell(one,10)).toBeDisabled()
    await cell(one,9).tap()
    await visibleCounters(tv,8,1)
    await press(one,'9')
    await press(one,'Send my guess')
    await expect(page.locator('.room-status')).toContainText('Predicted 9')
    await expect(one.getByText('Count together or try another number.')).toBeVisible()
    await expect(two.locator('.keypad')).toHaveCount(0)
    await expect(two.locator('body')).not.toContainText('9')
    await expect(tv.locator('.question')).toHaveText('8 + 3 = ?')
    await press(one,'1')
    await cell(one,8).tap()
    await visibleCounters(page,8,2)
    await expect(one.locator('.guess')).toHaveText('1')
    await press(one,'1')
    await press(one,'Send my guess')
    await expect(page.locator('.room-status')).toContainText('Predicted 11')
    await expect(tv.locator('.question')).toHaveText('8 + 3 = ?')
    await expect(two.locator('body')).not.toContainText('11')
    await expect(one.locator('.ten-frame')).toHaveCount(2)
    await expect(cell(two,13)).toBeDisabled()
    await cell(one,13).tap()
    await visibleCounters(tv,8,3)
    await press(one,'Undo')
    await visibleCounters(tv,8,2)
    await pick(page,'Moon')
    await expect(cell(two,10)).toBeEnabled()
    await cell(two,10).tap()
    for(const p of [page,one,two,tv]) {
      await visibleCounters(p,8,3)
      if (p !== page) await expect(p.locator('body')).not.toContainText('= 11')
    }
    await press(page,'Show answer')
    for(const p of [page,one,two,tv]) await expect(p.locator('body')).toContainText('8 + 3 = 10 + 1 = 11')
    await press(page,'Repeat')
    await expect(button(two,'Help')).toHaveCount(0)
    await press(two,'I said it aloud')
    await expect(button(page,'Show answer')).toBeVisible()
    await expect(tv.locator('.question')).toHaveText('+ 3 = ?')
    await expect(button(two,'Show answer')).toHaveCount(0)
  } finally {await one.context().close();await two.context().close()}
})

test('Child and host refresh recover the same room, and leaving only reassigns the correct seat',async({page,browser})=>{
  await page.goto('/')
  const invite = await start(page)
  const star = await join(browser,invite,'Star')
  const moon = await join(browser,invite,'Moon')
  try {
    await press(page,'Star')
    await choose(page,'make','6')
    await cell(star,7).tap()
    await visibleCounters(page,1)
    await star.reload()
    await expect(star.locator('.player-tag')).toHaveText('Star')
    await visibleCounters(star,1)
    await expect(page.locator('.room-status')).toContainText('My turn')
    await pick(page,'Moon')
    await cell(moon,9).tap()
    await visibleCounters(page,2)
    await page.reload()
    await expect(page.locator('.room-status')).toContainText('My turn')
    await expect(moon.locator('.player-tag')).toHaveText('Moon',{timeout:10000})
    await visibleCounters(star,2)
    await visibleCounters(moon,2)
    await pick(page,'Moon')
    await press(star,'Leave room')
    await press(star,'Yes, leave')
    await expect(page.locator('.family-link')).toContainText('Room · 2')
    await expect(moon.locator('.player-tag')).toHaveText('Moon')
    await cell(moon,3).tap()
    await visibleCounters(page,3)
    await press(moon,'Leave room')
    await press(moon,'Yes, leave')
    await expect(page.locator('.room-status')).toContainText('last child left')
    await visibleCounters(page,3)
  } finally {await star.context().close();await moon.context().close()}
})

test('Join errors stay recoverable and the parent and child controls fit small screens', async ({page,browser})=>{
  await page.goto('/play.html#room=ABC234')
  await press(page,'Join room')
  await expect(page.getByRole('status')).toContainText('Room not found')
  await page.goto('/')
  await page.setViewportSize({width:320,height:568})
  const invite=await start(page)
  const child=await join(browser,invite,'Star')
  try {
    await noOverflow(page)
    await press(page,'Star')
    await choose(page,'add','8 + 3')
    await expect(child.locator('.keypad')).toBeVisible()
    const audit = async (p:Page) => {
      const result=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
      expect(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([])
    }
    await audit(child)
    await audit(page)
    for(const [width,height,font] of [[320,568,100],[320,660,200],[568,320,100],[412,915,100],[1024,768,100]]) {
      for (const p of [page,child]) {
        await p.setViewportSize({width,height})
        await p.addStyleTag({content:'html{font-size:'+font+'%}'})
        await noOverflow(p)
      }
    }
  } finally { await child.context().close() }
})
