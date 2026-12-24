import { test, expect } from '@playwright/test'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { WebSocket } from 'ws'
import { grownUpState, button, cell, choose, clickPicture, press, visibleCounters } from './helpers.ts'

test.use({ storageState: grownUpState })

const host = 'http://127.0.0.1:4218'

test('A Wi-Fi family can play without sending the TV controller link to children',async({page:tv,browser,request})=>{
  await tv.goto(host)
  const controller = (await request.get(host+'/controller',{maxRedirects:0})).headers().location
  const parent = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const child = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const visited:string[]=[]
  const scripts:string[]=[]
  child.on('request',req=>{
    visited.push(req.url())
    if (req.resourceType()==='script') scripts.push(req.url())
  })
  try {
    await parent.goto(controller)
    await expect(button(parent,'TV linked')).toBeVisible()
    await press(parent,'Family room')
    await press(parent,'Create private room')
    const link = await parent.getByRole('link',{name:'Open child screen'}).getAttribute('href')
    expect(link).toMatch(/^http:\/\/127\.0\.0\.1:4218\/play\/#room=[A-Z2-9]{6}$/)
    expect(link).not.toContain(controller)
    await expect(parent.locator('.invite-qr svg')).toBeVisible()
    await child.goto(link!)
    await press(child,'Join room')
    await expect(parent.locator('.room-people')).toContainText('Star')
    await press(parent,'Back to game')
    await choose(parent,'read','fish')
    await expect(child.locator('.word .print')).toHaveText('fish')
    await expect(child.locator('.sounds')).toHaveText('f · i · sh')
    expect(visited.every(url=>url.startsWith(host+'/play/'))).toBe(true)
    expect(visited.join('')).not.toContain('p03')
    for (const url of scripts) {
      const js = await (await request.get(url)).text()
      expect(js.includes('The cat says meow')).toBe(false)
      expect(js.includes('Show answer')).toBe(false)
      expect(js.includes('VITE_CAST_APP_ID')).toBe(false)
    }
    await press(parent,'Games')
    await choose(parent,'make','6')
    for(const i of [0,3,8]) await cell(child,i).tap()
    await visibleCounters(tv,3)
    await visibleCounters(parent,3)
    expect((await request.get(host+'/play/gallery/')).status()).toBe(404)
    expect((await request.get(host+'/gallery/')).status()).toBe(existsSync('screenshots/index.html') ? 200 : 404)
    await parent.getByRole('button',{name:/Family room/}).click()
    await press(parent,'End room')
    await press(parent,'End for everyone')
    await expect(child.locator('h1')).toHaveText('All done!')
    await expect(button(parent,'TV linked')).toBeVisible()
    await visibleCounters(tv,3)
  } finally {
    await child.close()
    await parent.close()
  }
  await expect(tv.locator('.join')).toBeVisible()
})

test('Blocked WebSockets leave the game playable on the phone', async ({page,request}) => {
  const location = (await request.get(host + '/controller',{maxRedirects:0})).headers().location
  await page.addInitScript(() => { Reflect.deleteProperty(window,'WebSocket') })
  await page.goto(location)
  await press(page,'Wi-Fi preview')
  await expect(page.getByRole('dialog')).toContainText('keep playing')
  await press(page,'Back to game')
  await choose(page,'name','cup')
  await expect(page.locator('.pair .print')).toHaveText('cup')
  await expect(page.locator('.pair img')).toHaveAccessibleName('cup')
  await clickPicture(page)
  await expect(page.locator('.progress')).toHaveText('Picture 2')
  await expect(page.locator('.pair .print')).not.toHaveText('cup')
})

test('Wi-Fi preview drops stale messages and frees the TV if the phone loses its network', async ({page:tv,request}) => {
  await tv.goto(host)
  const location = (await request.get(host + '/controller',{maxRedirects:0})).headers().location
  const endpoint = new URL('link',location)
  endpoint.protocol = 'ws:'
  // Leave TCP open but stop replying to the server, like a phone out of range.
  const phone = new WebSocket(endpoint,{ origin:host, autoPong:false })
  try {
    const [ready] = await once(phone,'message')
    expect(ready.toString()).toBe('paired')
    const snapshot = {type:'view',version:1,roundId:4,revision:2,view:{kind:'word',word:'cat'}}
    phone.send(JSON.stringify(snapshot))
    await expect(tv.locator('.word .print')).toHaveText('cat')
    phone.send(JSON.stringify({...snapshot,revision:1,view:{kind:'picture',image:'p01'}}))
    phone.send(JSON.stringify({...snapshot,revision:3,view:{...snapshot.view,answer:'private'}}))
    const pong = once(phone,'pong')
    phone.ping()
    await pong
    // The server's last good snapshot must also survive a display reload.
    await tv.reload()
    await expect(tv.locator('.word .print')).toHaveText('cat')
    await expect(tv.locator('.join')).toBeVisible({timeout:30_000})
    await expect(tv.locator('.word')).toHaveCount(0)
    const next = new WebSocket(endpoint,{origin:host})
    try {
      const [connected] = await once(next,'message')
      expect(connected.toString()).toBe('paired')
      next.send(JSON.stringify({...snapshot,roundId:1,revision:0,view:{kind:'word',word:'sun'}}))
      await expect(tv.locator('.word .print')).toHaveText('sun')
    } finally { next.close() }
    await expect(tv.locator('.join')).toBeVisible()
  } finally { phone.terminate() }
})

test('Optional Wi-Fi preview connects isolated browsers without sharing private phone data', async ({page:tv, browser,request}) => {
  await tv.setViewportSize({width:1280,height:720})
  await tv.goto(host)
  await expect(tv.locator('.join img[alt="Open the phone controller"]')).toBeVisible()
  const qr = await request.get(host+'/join.svg')
  expect(qr.headers()['content-type']).toBe('image/svg+xml')
  expect(await qr.text()).toContain('<svg')
  const redirect = await request.get(host+'/controller',{maxRedirects:0})
  const location = redirect.headers().location
  expect(location).toMatch(/^http:\/\/127\.0\.0\.1:4218\/[a-f0-9]{32}\/$/)
  expect((await request.get(host+'/package.json')).status()).toBe(404)
  expect((await request.get(location+'src/game.ts')).status()).toBe(404)
  expect((await request.get(host+'/not-a-valid-session/')).status()).toBe(404)
  const phone = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const other = await browser.newPage()
  const sent: string[] = []
  phone.on('websocket', ws => ws.on('framesent', f => sent.push(f.payload.toString())))
  try {
    await phone.goto(location)
    await expect(button(phone,'TV linked')).toBeVisible()
    await expect(tv.locator('.welcome')).toBeVisible()
    await press(phone,'Settings')
    await phone.getByRole('switch',{name:'Show word with picture'}).tap()
    await press(phone,'Close')
    await choose(phone,'name','dog')
    await expect(tv.locator('.object')).toHaveAccessibleName('Mystery picture')
    await expect(tv.locator('.print')).toHaveCount(0)
    await press(phone,'Model it')
    await press(phone,'Give a choice')
    expect(sent.join('')).not.toMatch(/dog|fish|choice|puppy|woof|tail/i)
    await clickPicture(phone)
    await expect(tv.locator('.pair img')).toHaveAccessibleName('dog')
    await expect(tv.locator('.pair .print')).toHaveText('dog')
    expect(sent.join('')).toContain('dog')
    expect(sent.join('')).not.toMatch(/fish|choice|puppy|woof|tail/i)
    await other.goto(location)
    await expect(button(other,'TV in use')).toBeVisible()
    await choose(other,'read','sun')
    await expect(tv.locator('.print')).toHaveText('dog')
    await press(phone,'Games')
    await choose(phone,'add','8 + 3')
    for (const i of [8,9]) await cell(phone,i).tap()
    await visibleCounters(tv,8,2)
    await tv.reload()
    await visibleCounters(tv,8,2)
    await phone.reload()
    await expect(button(phone,'TV linked')).toBeVisible()
    await visibleCounters(tv,8,2)
    await cell(phone,10).tap()
    await visibleCounters(tv,8,3)
    await expect(tv.locator('.question')).toHaveText('8 + 3 = ?')
    await press(phone,'Show answer')
    await expect(tv.locator('.question')).toHaveText('8 + 3 = 10 + 1 = 11')
    await press(phone,'TV linked')
    await press(phone,'Disconnect TV')
    await expect(tv.locator('.join')).toBeVisible()
    await press(other,'TV in use')
    await press(other,'Connect to preview')
    await expect(tv.locator('.word .print')).toHaveText('sun')
    await other.close()
    await expect(tv.locator('.join')).toBeVisible()
  } finally {
    await phone.close()
    await other.close()
  }
})
