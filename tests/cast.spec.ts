import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { namespace, validSnapshot, type Snapshot } from '../src/display.ts'
import { button, cell, choose, noOverflow, press, visibleCounters } from './helpers.ts'

const origin = 'http://127.0.0.1:4217'
const senderPath = '**/cv/js/sender/v1/cast_sender.js*'
const receiverPath = '**/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js'
declare global {
  interface Window {
    fake: {
      picker: string, lookups: string[], options: Record<string,unknown>, wake(): void,
      rediscover(id: string): void, lose(): void, sent: {namespace: string, data: Snapshot}[],
      gestures: boolean[], failNext: boolean, endings: boolean[], pending: () => void
    }
    receiver: {
      inject(sender: string,data: unknown):void, namespace: string, data: Snapshot[],
      disconnect(event: {senderId:string}):void, replies: {to: string}[]
    }
  }
}

async function bridge(context: BrowserContext, page: Page) {
  await context.addInitScript(() => {
    if (!('PresentationRequest' in window)) Object.defineProperty(window,'PresentationRequest',{value:class {}})
  })
  await context.route(senderPath, route => route.fulfill({ path:'tests/fake-sender.js', contentType:'text/javascript' }))
  await context.route(receiverPath, route => route.fulfill({ path:'tests/fake-receiver.js', contentType:'text/javascript' }))
  const tv = await context.newPage()
  await tv.setViewportSize({width:1280,height:720})
  await tv.goto(origin + '/receiver.html')
  await expect(tv.locator('.waiting')).toBeVisible()
  expect(await tv.evaluate(() => window.receiver.namespace)).toBe(namespace)
  await page.goto(origin)
  await expect(button(page,'Cast')).toBeVisible()
  await expect.poll(() => page.evaluate(() => !!window.fake?.options)).toBe(true)
  expect(await page.evaluate(() => window.fake.gestures)).toEqual([])
  await expect(page.getByRole('dialog')).toHaveCount(0)
  return tv
}
async function pair(page: Page) {
  await press(page,'Cast')
  await expect(button(page,'Connected')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
async function messages(page: Page) {
  return page.evaluate(() => window.fake.sent.filter(entry => entry.data.type === 'view').map(entry => entry.data))
}
async function last(page: Page) {
  const data = (await messages(page)).at(-1)!
  expect(validSnapshot(data)).toBe(true)
  return data
}

test('Hosted phone can finish a card with no setup and no registered Chromecast', async ({page}) => {
  const app = 'http://127.0.0.1:4220/'
  const remote: string[] = []
  page.on('request', request => { if (!request.url().startsWith(app)) remote.push(request.url()) })
  await page.goto(app)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await choose(page,'make','6')
  for (const i of [0,2,4,5,7,9]) await cell(page,i).click()
  await press(page,'Check')
  await expect(page.getByText('You made 6!')).toBeVisible()
  await press(page,'Cast')
  await expect(page.getByRole('dialog')).toContainText('play every game on this phone')
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(0)
  await expect(page.locator('a[href*="tv.html"]')).toHaveCount(0)
  await press(page,'Play on this screen')
  await visibleCounters(page,6)
  expect(remote).toEqual([])
})

test('Cast is optional and a phone can start, cast and stop mid-card with every counter intact', async ({context,page}) => {
  const tv = await bridge(context,page)
  await choose(page,'make','6')
  for (const i of [2,5,8]) await cell(page,i).click()
  await visibleCounters(page,3)
  expect(await page.evaluate(() => window.fake.gestures)).toEqual([])
  await expect(tv.locator('.waiting')).toBeVisible()
  await pair(page)
  await visibleCounters(tv,3)
  expect(await page.evaluate(() => window.fake.gestures)).toEqual([true])
  await press(page,'Connected')
  await expect(page.getByRole('dialog')).not.toContainText('preview')
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(0)
  await press(page,'Stop casting')
  await expect(tv.locator('.waiting')).toBeVisible()
  await visibleCounters(page,3)
  for (const i of [3,4,7]) await cell(page,i).click()
  await press(page,'Check')
  await expect(page.getByText('You made 6!')).toBeVisible()
  await expect(tv.locator('.waiting')).toBeVisible()
})

test('Two WebRTC children share one parent-controlled Cast receiver', async ({ context, page, browser }) => {
  const tv = await bridge(context,page)
  await pair(page)
  const signal: string[] = []
  page.on('websocket', ws=>signal.push(ws.url()))
  await press(page,'Family room')
  await press(page,'Create private room')
  const invite = await page.getByRole('link',{name:'Open child screen'}).getAttribute('href')
  expect(signal[0]).toContain('127.0.0.1:4219/peerjs')
  const first = await browser.newPage({hasTouch:true})
  const second = await browser.newPage({hasTouch:true})
  try {
    for (const [i,child] of [first,second].entries()) {
      child.on('websocket', ws=>signal.push(ws.url()))
      await child.goto(invite!)
      await press(child,'Join room')
      await expect(child.locator('.player-tag')).toHaveText(i ? 'Moon':'Star',{timeout:12000})
    }
    expect(signal).toHaveLength(3)
    expect(signal.every(v=>v.startsWith('ws://127.0.0.1:4219/peerjs'))).toBe(true)
    await press(page,'Star')
    await choose(page,'add','10 + 3')
    await press(first,'1')
    await press(first,'3')
    await press(first,'Send my guess')
    await expect(page.locator('.room-status')).toContainText('Predicted 13')
    await expect(tv.locator('.question')).toHaveText('+ 3 = ?')
    await press(page,'Build it')
    for (const i of [10,11]) await cell(first,i).tap()
    await visibleCounters(tv,10,2)
    await page.getByRole('button',{name:/Choose whose turn it is/}).click()
    await press(page,'Moon')
    await expect(cell(first,12)).toBeDisabled()
    await cell(second,12).tap()
    await visibleCounters(tv,10,3)
    expect((await last(page)).view).toEqual({kind:'sum',start:10,plus:3,added:7168,building:true})
    await press(page,'Show answer')
    await expect(tv.locator('.question')).toHaveText('10 + 3 = 13')
    await page.getByRole('button',{name:/Family room/}).click()
    await press(page,'End room')
    await press(page,'End for everyone')
    for (const child of [first,second]) await expect(child.locator('h1')).toHaveText('All done!')
    await expect(button(page,'Connected')).toBeVisible()
    expect(JSON.stringify(await messages(page))).not.toMatch(/guest-|host-|Moon|Star|badge/)
  } finally {
    await first.close()
    await second.close()
  }
})

test('Both production Cast endpoints pair and never send an early image or answer', async ({ context, page }) => {
  const tv = await bridge(context,page)
  await pair(page)
  await expect(tv.locator('.welcome')).toBeVisible()
  const opts = await page.evaluate(() => [window.fake.options, window.fake.gestures])
  expect(opts).toEqual([{receiverApplicationId:'DEADBEEF',autoJoinPolicy:'tab'},[true]])
  await choose(page,'name','dog')
  await expect(tv.locator('.picture img')).toHaveAttribute('alt','Mystery picture')
  const before = await last(page)
  expect(before.view).toEqual({kind:'picture',image:'p02'})
  await press(page,'Give a choice')
  await press(page,'Model it')
  expect(await last(page)).toEqual(before)
  expect(await tv.locator('main').ariaSnapshot()).not.toMatch(/dog|woof|puppy/i)
  await press(page,'Show word')
  await expect(tv.locator('.pair')).toContainText('dog')
  await tv.evaluate(old => window.receiver.inject('phone',old),before)
  await expect(tv.locator('.pair')).toContainText('dog')
  await press(page,'Games')
  await choose(page,'read','fish')
  await expect(tv.locator('.word')).toHaveText('fish')
  expect((await last(page)).view).toEqual({kind:'word',word:'fish'})
  await press(page,'Sound it out')
  await press(page,'Next sound')
  await press(page,'Next sound')
  await expect(tv.locator('mark')).toHaveText('sh')
  expect((await last(page)).view).toEqual({kind:'word',word:'fish',highlight:[2,4]})
  await expect(tv.locator('img,audio')).toHaveCount(0)
  await tv.evaluate(old => {
    window.receiver.inject('phone',old)
    window.receiver.inject('phone',{...old,roundId:998,view:{kind:'picture',image:'unknown'}})
    window.receiver.inject('guest',{type:'hello'})
    window.receiver.inject('guest',{type:'getDisplayStatus',requestId:1})
    window.receiver.inject('guest',{...old,roundId:999})
    window.receiver.disconnect({senderId:'guest'})
  },before)
  expect(await tv.evaluate(() => window.receiver.replies.every(r => r.to === 'phone'))).toBe(true)
  await expect(tv.locator('.word')).toHaveText('fish')
  await press(page,'Got it')
  await expect(tv.locator('.pair img')).toHaveAccessibleName('fish')
  await press(page,'Repeat')
  await expect(tv.locator('.word')).toHaveText('fish')
  await expect(tv.locator('img')).toHaveCount(0)
  await press(page,'Connected')
  await press(page,'Stop casting')
  await expect(tv.locator('.waiting')).toBeVisible()
  expect(await page.evaluate(() => window.fake.endings)).toEqual([true])
  await tv.evaluate(old => {
    window.receiver.inject('guest',{type:'hello'})
    window.receiver.inject('guest',old)
  },before)
  await expect(tv.locator('.picture')).toBeVisible()
})

test('A slow picture cannot overwrite a later reading attempt', async ({context,page}) => {
  const tv = await bridge(context,page)
  await pair(page)
  let release!: () => void
  const held = new Promise<void>(resolve => {release = resolve})
  await tv.route('**/art/p02.webp', async route => {
    await held
    await route.continue().catch(() => {})
  })
  const requested = tv.waitForRequest('**/art/p02.webp')
  await choose(page,'name','dog')
  await requested
  await press(page,'Games')
  await choose(page,'read','cup')
  await expect(tv.locator('.word')).toHaveText('cup')
  release()
  await tv.waitForLoadState('networkidle')
  await expect(tv.locator('.word')).toHaveText('cup')
  await expect(tv.locator('img')).toHaveCount(0)
})

test('A restored phone resends the correct round on wake and reload, and can safely reset', async ({context,page}) => {
  const tv = await bridge(context,page)
  await pair(page)
  await choose(page,'make','6')
  for (const [index,position] of [0,7,9].entries()) {
    await cell(page,position).click()
    await visibleCounters(tv,index+1)
    await expect(cell(tv,position).locator('.dot')).toHaveCount(1)
  }
  const frame = await last(page)
  const sent = (await messages(page)).length
  await tv.evaluate(() => window.receiver.disconnect({senderId:'phone'}))
  await expect(tv.locator('.waiting')).toBeVisible()
  await page.evaluate(() => window.fake.wake())
  await expect.poll(async () => (await messages(page)).length).toBeGreaterThan(sent)
  await visibleCounters(tv,3)
  expect(await last(page)).toEqual(frame)
  await tv.evaluate(() => window.receiver.disconnect({senderId:'phone'}))
  await page.reload()
  await expect(button(page,'Connected')).toBeVisible()
  await visibleCounters(page,3)
  await visibleCounters(tv,3)
  expect(await last(page)).toEqual(frame)
  await press(page,'Connected')
  await page.evaluate(() => {
    Object.defineProperty(Storage.prototype,'setItem',{configurable:true,value:() => {throw Error('full')}})
  })
  await press(page,'Reset Cast')
  await expect(page.getByRole('dialog')).toContainText('can’t save')
  expect(await page.evaluate(() => window.fake.endings)).toEqual([])
  await page.reload()
  await press(page,'Connected')
  await Promise.all([page.waitForEvent('load'),press(page,'Reset Cast')])
  await expect(button(page,'Cast')).toBeVisible()
  await visibleCounters(page,3)
  await expect.poll(() => page.evaluate(() => window.fake.options?.autoJoinPolicy)).toBe('page')
  expect(await page.evaluate(() => window.fake.options.resumeSavedSession)).toBe(false)
  await pair(page)
  await visibleCounters(tv,3)
  await press(page,'Undo')
  await visibleCounters(tv,2)
  await page.evaluate(() => {window.fake.failNext=true})
  await cell(page,1).click()
  await expect(tv.locator('.waiting')).toBeVisible()
  await expect(button(page,'Cast')).toBeVisible()
  await visibleCounters(page,3)
})

test('Stale IDs do not steal a session and a late rediscovery restores the board', async ({page,context}) => {
  const tv = await bridge(context,page)
  await pair(page)
  await choose(page,'make','6')
  await cell(page,4).click()
  await visibleCounters(tv,1)
  await page.evaluate(() => sessionStorage.removeItem('test.session'))
  await page.reload()
  await expect.poll(() => page.evaluate(() => window.fake.lookups)).toEqual(['session-one'])
  await page.evaluate(() => window.fake.rediscover('session-one'))
  await expect(button(page,'Connected')).toBeVisible()
  await page.evaluate(() => sessionStorage.setItem('test.session','someone-else'))
  await page.reload()
  await expect(button(page,'Cast')).toBeVisible()
  await visibleCounters(page,1)
  expect(await messages(page)).toEqual([])
  expect(await page.evaluate(() => window.fake.endings)).toEqual([])
})

test('A missing TV, picker cancellation and a stalled selection all allow retry', async ({page,context}) => {
  const tv = await bridge(context,page)
  await page.evaluate(() => {window.fake.picker = 'receiver_unavailable'})
  await press(page,'Cast')
  await expect(page.getByRole('dialog')).toContainText('No compatible TV')
  await expect(button(page,'Use TV browser')).toBeVisible()
  await page.evaluate(() => {window.fake.picker = 'cancel'})
  await press(page,'Try again')
  await expect(page.getByRole('dialog')).toContainText('No TV selected')
  await expect(button(page,'Use TV browser')).toBeVisible()
  await page.evaluate(() => {window.fake.picker = 'wait'})
  await press(page,'Try again')
  await press(page,'Cancel')
  await page.evaluate(() => { window.fake.pending(); window.fake.picker = 'success' })
  await expect(button(page,'Cast')).toBeVisible()
  expect(await messages(page)).toEqual([])
  await pair(page)
  await expect(tv.locator('.welcome')).toBeVisible()
})

test('A failed Cast picker can use a read-only browser with no child, then return to direct Cast', async ({context,page,browser}) => {
  const receiver = await bridge(context,page)
  await choose(page,'make','6')
  await cell(page,3).click()
  await page.evaluate(() => {window.fake.picker='receiver_unavailable'})
  await press(page,'Cast')
  await press(page,'Use TV browser')
  const code=await page.locator('.invite-code').innerText({timeout:15000})
  const tv=await browser.newPage({viewport:{width:1280,height:720}})
  try {
    await tv.goto(origin+'/tv.html')
    await tv.getByLabel('Room code').fill(code.toLowerCase())
    await press(tv,'Watch on TV')
    await visibleCounters(tv,1)
    await expect(page.getByText('1 screen linked')).toBeVisible()
    await press(page,'Back to game')
    await cell(page,8).click()
    await visibleCounters(tv,2)
    await tv.reload()
    await visibleCounters(tv,2)
    await expect(tv.locator('button,input')).toHaveCount(0)
    await press(page,'TV linked')
    await press(page,'End TV room')
    await expect(tv.getByLabel('Room code')).toBeVisible()
    await visibleCounters(page,2)
    await page.evaluate(() => {window.fake.picker='success'})
    await pair(page)
    await visibleCounters(receiver,2)
    expect(await page.evaluate(()=>window.fake.gestures)).toEqual([true,true])
  } finally { await tv.close() }
})

test('A phone without native Cast can add a browser TV to a private room and keep directing the game', async ({context,page,browser}) => {
  await context.addInitScript(() => {Reflect.deleteProperty(window,'PresentationRequest')})
  await page.goto(origin)
  await press(page,'Family room')
  await press(page,'Create private room')
  const code=await page.locator('.invite-code').innerText({timeout:15000})
  const child=await browser.newPage({hasTouch:true})
  const tv=await browser.newPage({viewport:{width:1280,height:720}})
  try {
    await child.goto(origin+'/play.html#room='+code)
    await press(child,'Join room')
    await press(page,'Star')
    await choose(page,'name','dog')
    await press(page,'Cast')
    await press(page,'Use TV browser')
    await expect(page.locator('.invite-code')).toHaveText(code)
    await noOverflow(page)
    await tv.goto(origin+'/tv.html#room='+code)
    await expect(tv.locator('.picture img')).toBeVisible()
    await expect(page.getByText('1 screen linked')).toBeVisible()
    await press(page,'Back to game')
    await press(page,'Give a choice')
    await expect(tv.locator('body')).not.toContainText(/dog|woof|choice|Star|Moon/i)
    await press(page,'Show word')
    await expect(tv.locator('.pair')).toContainText('dog')
    await press(page,'Games')
    await choose(page,'add','8 + 3')
    await press(child,'1')
    await press(child,'1')
    await press(child,'Send my guess')
    await expect(page.locator('.room-status')).toContainText('Predicted 11')
    await expect(tv.locator('.question')).toHaveText('+ 3 = ?')
    await press(page,'Build it')
    for(const i of [8,9,10]) await cell(child,i).tap()
    await visibleCounters(tv,8,3)
    await press(page,'Show answer')
    await expect(tv.locator('.question')).toHaveText('8 + 3 = 10 + 1 = 11')
    await page.getByRole('button',{name:/Family room/}).click()
    await press(page,'End room')
    await press(page,'End for everyone')
    await expect(tv.getByLabel('Room code')).toBeVisible()
    await expect(child.getByText('All done!')).toBeVisible()
  } finally { await child.close(); await tv.close() }
})

test('A browser without Presentation API and missing CAF both give a usable fallback', async ({context,page}) => {
  await context.addInitScript(() => {Reflect.deleteProperty(window,'PresentationRequest')})
  await context.route('https://www.gstatic.com/**', route => route.abort())
  await page.goto(origin)
  await press(page,'Cast')
  await expect(page.getByRole('dialog')).toContainText('isn’t available')
  await expect(button(page,'Use TV browser')).toBeVisible()
  await press(page,'Play on this screen')
  await choose(page,'make','6')
  await cell(page,0).click()
  await visibleCounters(page,1)
  const tv = await context.newPage()
  await tv.goto(origin+'/receiver.html')
  await expect(tv.locator('.waiting')).toContainText('Open Little Sparks')
})

test('Two-frame addition, prediction privacy, 720p and 1080p on the built receiver', async ({page,context}) => {
  const tv = await bridge(context,page)
  await pair(page)
  for (const [a,b] of [[6,3],[8,2],[10,3],[8,3]]) {
    await choose(page,'add',a+' + '+b)
    await visibleCounters(tv,a)
    const blank = (await last(page)).view
    expect(blank).toEqual({kind:'sum',start:a,plus:b,added:0,building:false})
    for (const digit of String(a+b)) await press(page,digit)
    await press(page,'Check')
    expect((await last(page)).view).toEqual(blank)
    await press(page,'Build it')
    for (let j=1;j<=b;j++) {
      await press(page,'Count on')
      await visibleCounters(tv,a,j)
      expect((await last(page)).view).not.toHaveProperty('total')
    }
    await expect(tv.locator('.question')).toHaveText(a+' + '+b+' = ?')
    await press(page,'Show answer')
    await expect(tv.locator('.question')).toContainText('= '+(a+b))
    for (const height of [720,1080]) {
      await tv.setViewportSize({width:height * 16/9,height})
      await noOverflow(tv)
      expect(await tv.locator('.question').evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThan(height*.11)
      expect(await tv.evaluate(() => document.body.scrollHeight)).toBe(height)
    }
    await press(page,'Games')
  }
  expect((await messages(page)).every(validSnapshot)).toBe(true)
})
