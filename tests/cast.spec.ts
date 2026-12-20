import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { namespace, validSnapshot, type Snapshot } from '../src/display.ts'
import { button, cell, choose, clickPicture, letter, nextSound, noOverflow, openPad, press, settingsOnRight, visibleCounters } from './helpers.ts'

const origin = 'http://127.0.0.1:4217'
const senderPath = '**/cv/js/sender/v1/cast_sender.js*'
const receiverPath = '**/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js'
declare global {
  interface Window {
    inspectAudio(): {playing:boolean, loops:number, notes:number, peak:number, level:number}
    fake: {
      devices(found: boolean, notify?: boolean): void, picker: string, lookups: string[], options: Record<string,unknown>, wake(): void,
      rediscover(id: string): void, lose(): void, sent: {namespace: string, data: Snapshot}[],
      gestures: boolean[], failNext: boolean, skipBoards: number, endings: boolean[], pending: () => void
    }
    receiver: {
      inject(sender: string,data: unknown):void, namespace: string, data: Snapshot[],
      disconnect(event: {senderId:string}):void, replies: {to: string}[]
    }
  }
}

// Sample the actual Web Audio mix without touching the machine's volume.
function measureGameAudio() {
  let master: GainNode | undefined
  let meter: AnalyserNode | undefined
  let loops = 0, notes = 0
  const createGain = AudioContext.prototype.createGain
  AudioContext.prototype.createGain = function() {
    const gain = createGain.call(this)
    if (master?.context !== this) {
      master = gain
      meter = this.createAnalyser()
      master.connect(meter)
    }
    return gain
  }
  const createNote = AudioContext.prototype.createOscillator
  AudioContext.prototype.createOscillator = function() {
    notes++
    return createNote.call(this)
  }
  const createTrack = AudioContext.prototype.createBufferSource
  AudioContext.prototype.createBufferSource = function() {
    const source = createTrack.call(this)
    const start = source.start.bind(source)
    source.start = (...args) => {
      if (source.loop && source.buffer?.duration === 48) loops++
      start(...args)
    }
    return source
  }
  window.inspectAudio = () => {
    const playing = master?.context.state === 'running'
    const samples = new Float32Array(2048)
    if (playing) meter?.getFloatTimeDomainData(samples)
    return {playing,loops,notes,peak:Math.max(...samples),level:Math.round(100 * (master?.gain.value ?? 0))}
  }
}

test('Music and chimes move to the confirmed TV and back with no double audio or replayed answers', async ({page,context}) => {
  await context.addInitScript(measureGameAudio)
  const tv = await bridge(context,page)
  // A regular tab emulating a receiver may need an initial media gesture.
  await tv.locator('.waiting').click()
  const audio = (p:Page) => p.evaluate(()=>window.inspectAudio())
  const audible = (p:Page) => expect.poll(async()=>(await audio(p)).peak).toBeGreaterThan(.0005)
  expect((await audio(page)).loops).toBe(0)
  await choose(page,'make','1')
  await audible(page)
  await pair(page)
  await audible(tv)
  expect(await audio(page)).toMatchObject({playing:false,loops:1,notes:0})
  await cell(page,0).click()
  await press(page,'Check 1')
  await expect.poll(async()=>(await audio(tv)).notes).toBe(3)
  await press(page,'Connected')
  await press(page,'Send board again')
  await expect(page.getByRole('dialog')).toContainText('TV has the current board')
  await press(page,'Back to game')
  await press(page,'Settings')
  await expect(page.locator('.volume-title')).toContainText('TV · 100%')
  const music = page.getByRole('switch',{name:'Music'})
  await expect(music).toBeChecked()
  await music.click()
  await expect.poll(async()=>(await audio(tv)).peak).toBeLessThan(.0001)
  expect(await audio(tv)).toMatchObject({loops:1,notes:3})
  await page.getByRole('slider',{name:'Volume'}).fill('32')
  await expect.poll(async()=>(await audio(tv)).level).toBe(32)
  await press(page,'Mute sound')
  await expect.poll(async()=>(await audio(tv)).playing).toBe(false)
  await press(page,'Unmute sound')
  await expect.poll(async()=>(await audio(tv)).notes).toBe(6)
  expect((await audio(tv)).loops).toBe(1)
  await music.click()
  await expect.poll(async()=>(await audio(tv)).loops).toBe(2)
  await press(page,'Close')
  await press(page,'Connected')
  await press(page,'Stop casting')
  await audible(page)
  await expect.poll(async()=>(await audio(tv)).playing).toBe(false)
  expect(await audio(page)).toMatchObject({level:32,loops:2,notes:0})
  await press(page,'Games')
  await expect.poll(async()=>(await audio(page)).peak).toBeLessThan(.0001)
})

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
  expect(await page.evaluate(() => !!window.fake)).toBe(false)
  await expect(page.locator('script[src*="cast_sender"]')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  return tv
}
async function openCast(page: Page) {
  await press(page,'Cast')
  await expect(button(page,'Choose TV')).toBeVisible()
  expect(await page.evaluate(() => window.fake.gestures)).toEqual([])
}

async function pair(page: Page) {
  const cold = await page.evaluate(() => !window.fake)
  if (cold) {
    await openCast(page)
    await press(page,'Choose TV')
  } else await press(page,'Cast')
  await expect(button(page,'Connected')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
async function messages(page: Page) {
  return page.evaluate(() => window.fake.sent.flatMap(({ data }) => {
    const msg = data as Snapshot | {type:'board', snapshot:Snapshot}
    return msg.type === 'view' ? [msg] : msg.type === 'board' ? [msg.snapshot] : []
  }))
}
async function last(page: Page) {
  const data = (await messages(page)).at(-1)!
  expect(validSnapshot(data)).toBe(true)
  return data
}

test('Cast confirms an actual board, retries missed views and keeps a waiting TV recoverable', async ({page,context}) => {
  const tv = await bridge(context,page)
  await choose(page,'add','8 + 3')
  await openCast(page)
  await page.evaluate(()=>{window.fake.skipBoards=1})
  await press(page,'Choose TV')
  await expect(button(page,'Linking TV')).toBeVisible()
  await expect(tv.locator('.waiting')).toBeVisible()
  await expect(button(page,'Connected')).toBeVisible()
  await visibleCounters(tv,8)
  await page.evaluate(()=>{window.fake.skipBoards=3})
  await cell(page,8).click()
  await expect(button(page,'Retry TV')).toBeVisible({timeout:9000})
  await expect(page.locator('.cast-delay')).toContainText('The TV hasn’t confirmed the board.')
  await visibleCounters(page,8,1)
  await visibleCounters(tv,8)
  await press(page,'Switch to Kids mode')
  await expect(button(page,'Send board again')).toBeVisible()
  await press(page,'Switch to grown-up mode')
  await press(page,'Retry TV')
  await press(page,'Send board again')
  await expect(page.getByRole('dialog')).toContainText('TV has the current board')
  await visibleCounters(tv,8,1)
  await press(page,'Back to game')
  await expect(page.locator('.cast-delay')).toHaveCount(0)
  await page.evaluate(()=>{window.fake.skipBoards=1})
  await cell(page,9).click()
  await cell(page,10).click()
  await visibleCounters(tv,8,3)
  await press(page,'Connected')
  await press(page,'Stop casting')
  await expect(tv.locator('.waiting')).toBeVisible()
})

test('Hosted phone can finish a card with no setup and no registered Chromecast', async ({page}) => {
  const app = 'http://127.0.0.1:4220/'
  const remote: string[] = []
  page.on('request', request => { if (!request.url().startsWith(app)) remote.push(request.url()) })
  await page.goto(app)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await choose(page,'make','6')
  for (const i of [0,2,4,5,7,9]) await cell(page,i).click()
  await page.locator('.goal').click()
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
  expect(await page.evaluate(() => !!window.fake)).toBe(false)
  await expect(tv.locator('.waiting')).toBeVisible()
  await pair(page)
  await visibleCounters(tv,3)
  await settingsOnRight(page)
  await page.setViewportSize({width:320,height:568})
  await settingsOnRight(page)
  await noOverflow(page)
  expect(await page.evaluate(() => window.fake.gestures)).toEqual([true])
  await press(page,'Connected')
  await expect(page.getByRole('dialog')).not.toContainText('preview')
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(0)
  await press(page,'Stop casting')
  await expect(tv.locator('.waiting')).toBeVisible()
  await visibleCounters(page,3)
  for (const i of [3,4,7]) await cell(page,i).click()
  await page.locator('.goal').click()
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
    await openPad(first)
    await press(first,'1')
    await press(first,'3')
    await expect(page.locator('.room-status')).toContainText('Predicted 13')
    await expect(tv.locator('.question')).toHaveText('+ 3 = ?')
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
  await clickPicture(page)
  await expect(tv.locator('.pair')).toContainText('dog')
  await tv.evaluate(old => window.receiver.inject('phone',old),before)
  await expect(tv.locator('.pair')).toContainText('dog')
  await press(page,'Games')
  await choose(page,'read','fish')
  await expect(tv.locator('.word')).toHaveText('fish')
  expect((await last(page)).view).toEqual({kind:'word',word:'fish'})
  await letter(page,1).click()
  await expect(tv.locator('mark')).toHaveText('i')
  await nextSound(page)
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
  await press(page,'Show picture')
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
  await openCast(page)
  await expect.poll(() => page.evaluate(() => window.fake.options?.autoJoinPolicy)).toBe('page')
  expect(await page.evaluate(() => window.fake.options.resumeSavedSession)).toBe(false)
  await press(page,'Choose TV')
  await expect(button(page,'Connected')).toBeVisible()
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

test('First use waits for a deliberate picker gesture and Back never launches a session', async ({page,context})=>{
  const tv=await bridge(context,page)
  await choose(page,'add','8 + 3')
  await cell(page,9).click()
  await openCast(page)
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await visibleCounters(page,8,1)
  expect(await page.evaluate(()=>window.fake.gestures)).toEqual([])
  await pair(page)
  await visibleCounters(tv,8,1)
  await expect(page.locator('script[src*="cast_sender"]')).toHaveCount(1)
  expect(await page.evaluate(()=>window.fake.gestures)).toEqual([true])
})

test('A missing TV, picker cancellation and a stalled selection all allow retry', async ({page,context}) => {
  const tv = await bridge(context,page)
  await openCast(page)
  await page.evaluate(() => {window.fake.picker = 'receiver_unavailable'})
  await press(page,'Choose TV')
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

test('The Cast sheet observes real availability separately from SDK load and keeps the card through rediscovery', async ({page,context}) => {
  const tv = await bridge(context,page)
  await choose(page,'make','6')
  await cell(page,2).click()
  await openCast(page)
  await page.evaluate(() => window.fake.devices(false))
  await press(page,'Play on this screen')
  await press(page,'Cast')
  await expect(page.getByRole('dialog')).toContainText('No TV found for Little Sparks')
  await expect(button(page,'Use TV browser')).toBeVisible()
  expect(await page.evaluate(() => window.fake.gestures)).toEqual([])
  await page.locator('dialog summary').click()
  const help = page.locator('dialog details')
  await expect(help).toContainText('same Wi-Fi')
  await expect(help).toContainText('Speakers can’t show the game')
  await expect(help).toContainText('Reset Cast')
  await expect(help).toContainText('Use TV browser')
  await expect(help).not.toContainText(/test|serial|register|developer|DEADBEEF/i)
  await noOverflow(page)
  await page.evaluate(() => {window.fake.picker='receiver_unavailable'})
  await press(page,'Choose TV')
  await expect(button(page,'Try again')).toBeVisible()
  await page.evaluate(() => window.fake.devices(true))
  await expect(page.getByRole('dialog')).toContainText('A Cast device is available')
  await expect(button(page,'Use TV browser')).toHaveCount(0)
  await page.evaluate(() => window.fake.devices(false))
  await expect(page.getByRole('dialog')).toContainText('No TV found')
  await page.evaluate(() => {window.fake.devices(true,false); window.fake.wake(); window.fake.picker='success'})
  await expect(page.getByRole('dialog')).toContainText('A Cast device is available')
  await press(page,'Choose TV')
  await visibleCounters(tv,1)
  expect(await page.evaluate(() => window.fake.gestures)).toEqual([true,true])
})

test('A failed Cast picker can use a read-only browser with no child, then return to direct Cast', async ({context,page,browser}) => {
  const receiver = await bridge(context,page)
  await choose(page,'make','6')
  await cell(page,3).click()
  await openCast(page)
  await page.evaluate(() => {window.fake.picker='receiver_unavailable'})
  await press(page,'Choose TV')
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
    expect(tv.url()).toBe(origin+'/tv.html')
    expect(await tv.evaluate(()=>history.state)).toEqual({sparks:'tv',path:['watch']})
    await tv.goBack()
    await expect(tv.getByLabel('Room code')).toBeVisible()
    await expect(button(page,'Cast')).toBeVisible()
    await tv.goForward()
    await visibleCounters(tv,2)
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
    await clickPicture(page)
    await expect(tv.locator('.pair')).toContainText('dog')
    await press(page,'Games')
    await choose(page,'add','8 + 3')
    await openPad(child)
    await press(child,'1')
    await press(child,'1')
    await expect(page.locator('.room-status')).toContainText('Predicted 11')
    await expect(tv.locator('.question')).toHaveText('+ 3 = ?')
    for(const i of [8,9,10]) await cell(child,i).tap()
    await visibleCounters(tv,8,3)
    await press(page,'Show answer')
    await expect(tv.locator('.question')).toHaveText('8 + 3 = 10 + 1 = 11')
    await page.getByRole('button',{name:/Family room/}).click()
    await press(page,'End room')
    await press(page,'End for everyone')
    await expect(tv.getByLabel('Room code')).toBeVisible()
    await expect(tv.locator('body')).toContainText('The grown-up ended this room.')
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

test('Take Away mirrors removals to the built Cast receiver without sending a private guess', async ({page,context})=>{
  const tv = await bridge(context,page)
  await pair(page)
  await page.locator('[data-game=add] .game-tile').click()
  await page.getByRole('radio',{name:'Subtraction'}).click()
  await page.locator('summary').click()
  await press(page,'11 − 3')
  await visibleCounters(tv,11)
  await openPad(page)
  await press(page,'8')
  for (const i of [10,4]) await cell(page,i).click()
  await expect(tv.locator('.crossed')).toHaveCount(2)
  expect((await last(page)).view).toEqual({kind:'sum',start:11,plus:-3,added:1040,building:true})
  await expect(tv.locator('.question')).toHaveText('11 − 3 = ?')
  await cell(page,6).click()
  await expect(tv.locator('.question')).toHaveText('11 − 3 = 10 − 2 = 8')
  await visibleCounters(tv,8)
  for (const height of [720,1080]) {
    await tv.setViewportSize({width:height*16/9,height})
    await noOverflow(tv)
    await expect(tv.locator('.crossed')).toHaveCount(3)
  }
})

test('Two-frame addition, prediction privacy, 720p and 1080p on the built receiver', async ({page,context}) => {
  const tv = await bridge(context,page)
  await pair(page)
  for (const [a,b] of [[6,3],[8,2],[10,3],[8,3]]) {
    await choose(page,'add',a+' + '+b)
    await visibleCounters(tv,a)
    const blank = (await last(page)).view
    expect(blank).toEqual({kind:'sum',start:a,plus:b,added:0,building:false})
    await openPad(page)
    for (const digit of String(a+b)) await press(page,digit)
    await expect(button(page,'Check')).toHaveCount(0)
    expect((await last(page)).view).toEqual(blank)
    for (let j=1;j<=b;j++) {
      await press(page,'Count on')
      await visibleCounters(tv,a,j)
      if (j < b) {
        expect((await last(page)).view).not.toHaveProperty('total')
        await expect(tv.locator('.question')).toHaveText(a+' + '+b+' = ?')
      }
    }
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
