import { createServer } from 'node:http'
import { once } from 'node:events'
import { expect, test } from '@playwright/test'
import { button, cell, choose, expectNumberKeys, noOverflow, press, settingsOnRight, visibleCounters } from './helpers.ts'

test('Install starts the menu header and Settings stays on the right in a game and after installation', async ({page}) => {
  await page.goto('http://127.0.0.1:4220/')
  const bar = page.locator('header.bar')
  await expect(bar.getByRole('button',{name:'How to play'})).toBeVisible()
  await expect(page.locator('.landing .how')).toHaveCount(0)
  await expect(bar.getByRole('button', {name:'Install'})).toBeVisible()
  await expect(page.locator('main').getByRole('button', {name:'Install'})).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
  const checkLayout = async (first: string) => {
    for (const [width, height] of [[320,568],[375,667],[390,844],[568,320],[1024,768]]) {
      await page.setViewportSize({width,height})
      const offset = await button(page,first).evaluate(el =>
        el.getBoundingClientRect().left - el.closest('header')!.getBoundingClientRect().left)
      expect(Math.abs(offset)).toBeLessThan(1)
      await settingsOnRight(page)
      await noOverflow(page)
    }
  }
  await checkLayout('Install')
  await page.setViewportSize({width:320,height:568})
  await expect(bar.locator('button span:visible')).toHaveText(['Install','Family',/TV|Cast/,'Help','Grown-up','Settings'])
  await press(page,'Switch to grown-up mode')
  await choose(page,'make','6')
  await expect(bar.locator('.wordmark')).toHaveText('Little Sparks')
  await expect(button(page,'Install')).toHaveCount(0)
  await checkLayout('Games')
  await press(page,'Games')
  await page.setViewportSize({width:320,height:568})
  await expect(button(page,'Install')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await expect(button(page,'Install')).toHaveCount(0)
  await settingsOnRight(page)
  await press(page,'Settings')
  await expect(page.getByRole('slider',{name:'Volume'})).toBeVisible()
})

test('Install uses the browser prompt in the tap and permits a retry after dismissal', async ({page}) => {
  await page.goto('/')
  const install = button(page,'Install')
  await expect(install).toBeVisible()
  for (const outcome of ['dismissed','accepted'] as const) {
    const captured = await page.evaluate(choice => {
      const event = new Event('beforeinstallprompt', { cancelable: true })
      Object.assign(event, {
        prompt() {
          document.body.dataset.activation = String(navigator.userActivation.isActive)
          document.body.dataset.prompt = choice
        },
        userChoice: Promise.resolve({ outcome: choice }),
      })
      return !window.dispatchEvent(event)
    }, outcome)
    expect(captured).toBe(true)
    await install.click()
    await expect(page.locator('body')).toHaveAttribute('data-activation','true')
    await expect(page.locator('body')).toHaveAttribute('data-prompt',outcome)
    await expect(page.locator('dialog')).toHaveCount(0)
    if (outcome === 'dismissed') await expect(install).toBeEnabled()
  }
  await expect(install).toHaveCount(0)
})

test('Safari gets Home Screen steps and an installed app hides Install', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone) Mobile Safari' })
    window.addEventListener('beforeinstallprompt', e => e.stopImmediatePropagation())
  })
  await page.goto('/')
  await press(page,'Install')
  await expect(page.getByRole('dialog')).toContainText('Add to Home Screen')
  await expect(page.getByRole('dialog')).toContainText('Open as Web App')
  await noOverflow(page)
  await press(page,'Back to games')
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await expect(button(page,'Install')).toHaveCount(0)
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.reload()
  await expect(page.locator('.landing')).toBeVisible()
  await expect(button(page,'Install')).toHaveCount(0)
})

test('Only this installed web app suppresses the install button in a regular tab', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'getInstalledRelatedApps', { value: async () => [{platform:'webapp'}] })
    window.addEventListener('beforeinstallprompt', e => e.stopImmediatePropagation())
  })
  await page.goto('/')
  await expect(page.locator('.landing')).toBeVisible()
  await expect(button(page,'Install')).toHaveCount(0)
})

test('Old addition cards recover in one step and the previous silent default becomes sound on', async ({page}) => {
  await page.goto('/')
  await choose(page,'add','8 + 3')
  await cell(page,9).click()
  await page.evaluate(() => {
    const key = 'little-sparks.tab.v1'
    const save = JSON.parse(sessionStorage.getItem(key)!)
    save.game.run.turn.phase = 'build'
    save.sound = false
    sessionStorage.setItem(key,JSON.stringify(save))
  })
  await page.reload()
  await press(page,'Settings')
  await expect(page.getByRole('slider',{name:'Volume'})).toHaveValue('100')
  await press(page,'Close')
  await visibleCounters(page,8,1)
  await expectNumberKeys(page)
  await press(page,'1')
  await cell(page,8).click()
  await expect(page.locator('.guess')).toHaveText('1')
  await visibleCounters(page,8,2)
  const draft = await page.evaluate(() => sessionStorage.getItem('little-sparks.tab.v1')!)
  for (const phase of ['build','predict','tried']) {
    await page.evaluate(({draft,phase}) => {
      const save = JSON.parse(draft)
      Object.assign(save.game.run.turn,{guess:'11',phase,checked:phase === 'tried'})
      sessionStorage.setItem('little-sparks.tab.v1',JSON.stringify(save))
    },{draft,phase})
    await page.reload()
    await expect(page.locator('.expression')).toHaveText('8 + 3 = 10 + 1 = 11')
    await visibleCounters(page,8,3)
    await expect(button(page,'Show answer')).toHaveCount(0)
    await expect(button(page,'Next card')).toBeVisible()
  }
})

// Isolate each test on a fresh origin. Change the generated worker's version
// and mark its cached HTML so the browser must actually activate a new cache.
async function releaseServer() {
  let version = 1
  const server = createServer(async (request, response) => {
    try {
      const path = new URL(request.url!, 'http://localhost').pathname
      const result = await fetch('http://127.0.0.1:4220' + path)
      response.writeHead(result.status, {
        'Content-Type': result.headers.get('content-type') ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      })
      if (path === '/sw.js') {
        response.end((await result.text()).replace(/const version = "[^"]+"/, 'const version = "test-' + version + '"'))
      } else if (path === '/player-version.txt') {
        response.end(String(version).padStart(16,'0'))
      } else if (path === '/play.html' || path === '/join.html') {
        response.end((await result.text()).replace(/data-player-build="[^"]+"/, 'data-player-build="' + String(version).padStart(16,'0') + '"'))
      } else if (path === '/' || path === '/index.html' || path === '/update.html') {
        response.end((await result.text()).replace('<html ', '<html data-release="' + version + '" '))
      } else response.end(Buffer.from(await result.arrayBuffer()))
    } catch {
      response.destroy()
    }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Missing test server address')
  return {
    url: 'http://127.0.0.1:' + address.port + '/',
    publish() { ++version },
    close() { server.close(); server.closeAllConnections() },
  }
}

test.describe('PWA release lifecycle', () => {
  test.use({ serviceWorkers:'allow' })
  test('Fresh invites bypass an old cached player, and a guest-only tab can find and apply its own update', async ({page,browser}) => {
    const releases = await releaseServer()
    const guest = await browser.newPage({serviceWorkers:'allow'})
    try {
      await page.goto(releases.url)
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
      releases.publish()
      await page.goto(releases.url+'play.html#room=ABC234')
      await expect(page.locator('html')).toHaveAttribute('data-player-build','0000000000000001')
      await expect(button(page,'Update now')).toBeVisible()
      await press(page,'Update now')
      await expect(page.locator('html')).toHaveAttribute('data-player-build','0000000000000002')
      await expect(page.locator('#family-code')).toHaveValue('ABC234')
      await expect(button(page,'Update now')).toHaveCount(0)
      await page.goto(releases.url+'join.html#room=ABC234')
      await expect(page.locator('html')).toHaveAttribute('data-player-build','0000000000000002')
      await guest.clock.install()
      await guest.goto(releases.url+'join.html#room=ABC234')
      await expect(guest.locator('#family-code')).toHaveValue('ABC234')
      expect(await guest.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(false)
      releases.publish()
      await guest.clock.fastForward(121000)
      await expect(button(guest,'Update now')).toBeVisible()
      await press(guest,'Update now')
      await expect(guest.locator('html')).toHaveAttribute('data-player-build','0000000000000003')
      await expect(guest.locator('#family-code')).toHaveValue('ABC234')
      expect(guest.url()).not.toContain('ABC234')
    } finally { await guest.close(); releases.close() }
  })
  test('The real manifest keeps its identity, scope and installable icons', async ({page,context}) => {
    await page.goto('/')
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    const cdp = await context.newCDPSession(page)
    const {errors, data} = await cdp.send('Page.getAppManifest')
    expect(errors).toEqual([])
    const manifest = JSON.parse(data!)
    expect(manifest).toMatchObject({id:'./',start_url:'./',scope:'./',display:'standalone'})
    expect(manifest.icons.map((icon:{sizes:string}) => icon.sizes)).toContain('512x512')
    expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([])
    await expect(button(page,'Update now')).toHaveCount(0)
  })

  test('Opening a cached game after a release offers Update now without any interaction', async ({page,context}) => {
    const releases = await releaseServer()
    try {
      await page.goto(releases.url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await expect(button(page,'Update now')).toHaveCount(0)
      await page.close()
      releases.publish()
      const reopened = await context.newPage()
      await reopened.goto(releases.url)
      await expect(button(reopened,'Update now')).toBeVisible({timeout:15000})
      await expect(reopened.locator('html')).toHaveAttribute('data-release','1')
      await press(reopened,'Update now')
      await expect(reopened.locator('html')).toHaveAttribute('data-release','2',{timeout:15000})
      await expect(button(reopened,'Update now')).toHaveCount(0)
    } finally { releases.close() }
  })

  test('A game left open finds the next release on its own and restores picture four after Update now', async ({page}) => {
    const releases = await releaseServer()
    try {
      await page.clock.install()
      await page.goto(releases.url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await expect(page.locator('.update-notice')).toHaveCount(0)
      await press(page,'Switch to grown-up mode')
      await choose(page,'name','lion')
      await press(page,'Again later')
      for (let i = 0; i < 3; i++) await press(page,'Skip')
      await press(page,'Give a choice')
      const prompt = await page.locator('.prompt h2').innerText()
      const image = await page.locator('.live-card img').getAttribute('src')
      const word = await page.locator('.pair .print').innerText()
      releases.publish()
      // Advance only time. The test never calls ServiceWorkerRegistration.update().
      await page.clock.fastForward(121_000)
      await expect(button(page,'Update now')).toBeVisible({timeout:15000})
      await expect(page.locator('.update-notice [role=status]')).toHaveText('A game update is ready.')
      await expect(page.locator('html')).toHaveAttribute('data-release','1')
      await page.evaluate(() => window.scrollTo(0,document.documentElement.scrollHeight))
      await expect(button(page,'Update now')).toBeInViewport()
      await press(page,'Update now')
      await expect(page.locator('html')).toHaveAttribute('data-release','2',{timeout:15000})
      await expect(page.locator('.progress')).toHaveText('Picture 4')
      await expect(page.locator('.live-card img')).toHaveAttribute('src',image!)
      await expect(page.locator('.pair .print')).toHaveText(word)
      await expect(page.locator('.name-card')).toHaveAccessibleName(word + '. Tap for the next picture')
      await expect(page.locator('.prompt h2')).toHaveText(prompt)
      await expect(page.locator('.update-notice')).toHaveCount(0)
      await press(page,'Finish')
      await expect(button(page,'Revisit 1 card')).toBeVisible()
    } finally { releases.close() }
  })

  test('Returning to the game finds new releases, waits for the picker and honors Later for that release', async ({page}) => {
    const releases = await releaseServer()
    try {
      await page.goto(releases.url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await page.locator('[data-game=name] .game-tile').click()
      releases.publish()
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting, null, {timeout:15000})
      await expect(page.locator('.update-notice')).toHaveCount(0)
      await press(page,'Close')
      await expect(button(page,'Update now')).toBeVisible()
      await press(page,'Later')
      await expect(page.locator('.update-notice')).toHaveCount(0)
      await expect(button(page,'Update now')).toBeVisible()
      await choose(page,'name','truck')
      await expect(button(page,'Update now')).toHaveCount(0)
      await press(page,'Settings')
      await page.getByRole('switch',{name:'Show word with picture'}).click()
      await press(page,'Close')
      await expect(page.locator('.live-card img')).toHaveAccessibleName('Mystery picture')
      releases.publish()
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await expect(button(page,'Update now')).toBeVisible({timeout:15000})
      await press(page,'Update now')
      await expect(page.locator('html')).toHaveAttribute('data-release','3',{timeout:15000})
      await expect(page.locator('.live-card img')).toHaveAttribute('src','./art/p40.webp')
      await expect(page.locator('.live-card img')).toHaveAccessibleName('Mystery picture')
      await expect(page.locator('.name-card .print')).toHaveCount(0)
      await press(page,'Tap to show the word')
      await expect(page.locator('.pair .print')).toHaveText('truck')
    } finally { releases.close() }
  })

  test('Update now recovers a lost activation request and a missed controller change offline', async ({page,context}) => {
    const releases = await releaseServer()
    try {
      await page.goto(releases.url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await choose(page,'make','6')
      await cell(page,3).click()
      releases.publish()
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await expect(button(page,'Update now')).toBeVisible({timeout:15000})
      await context.setOffline(true)
      await page.evaluate(() => {
        navigator.serviceWorker.addEventListener('controllerchange', event => event.stopImmediatePropagation(), true)
        const send = ServiceWorker.prototype.postMessage
        ServiceWorker.prototype.postMessage = function(this: ServiceWorker, ...args: unknown[]) {
          if ((args[0] as {type?:string})?.type === 'LITTLE_SPARKS_ACTIVATE') {
            ServiceWorker.prototype.postMessage = send
            return
          }
          Reflect.apply(send, this, args)
        }
      })
      await press(page,'Update now')
      await expect(page.locator('html')).toHaveAttribute('data-release','2')
      await visibleCounters(page,1)
      await expect(button(page,'Update now')).toHaveCount(0)
    } finally { await context.setOffline(false); releases.close() }
  })

  test('A newer download can replace an update in progress without requiring another tap', async ({page}) => {
    const releases = await releaseServer()
    try {
      await page.goto(releases.url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      releases.publish()
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await expect(button(page,'Update now')).toBeVisible({timeout:15000})
      await page.evaluate(async () => {
        const old = (await navigator.serviceWorker.ready).waiting!
        old.postMessage = () => {}
      })
      await press(page,'Update now')
      await expect(page.locator('.update-notice')).toContainText('Updating')
      releases.publish()
      await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
      await expect(page.locator('html')).toHaveAttribute('data-release','3',{timeout:15000})
      await expect(button(page,'Update now')).toHaveCount(0)
    } finally { releases.close() }
  })

  test('A stuck update stops retrying and can resume in the same tab after a timeout', async ({page}) => {
    const releases = await releaseServer()
    try {
      await page.clock.install()
      await page.goto(releases.url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await choose(page,'make','6')
      await cell(page,2).click()
      releases.publish()
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await expect(button(page,'Update now')).toBeVisible({timeout:15000})
      await page.evaluate(async () => {
        const waiting = (await navigator.serviceWorker.ready).waiting!
        waiting.postMessage = () => { throw new Error('Temporarily unavailable') }
      })
      await press(page,'Update now')
      await page.clock.fastForward(13000)
      await expect(button(page,'Try again')).toBeVisible()
      await page.evaluate(async () => {
        Reflect.deleteProperty((await navigator.serviceWorker.ready).waiting!, 'postMessage')
      })
      await page.clock.fastForward(15000)
      await expect(page.locator('html')).toHaveAttribute('data-release','1')
      await press(page,'Try again')
      await expect(page.locator('html')).toHaveAttribute('data-release','2')
      await visibleCounters(page,1)
    } finally { releases.close() }
  })

  test('The online recovery link bypasses the cached game without reloading a second tab', async ({page,context}) => {
    const releases = await releaseServer()
    try {
      await page.goto(releases.url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await choose(page,'make','6')
      await cell(page,2).click()
      releases.publish()
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await expect(button(page,'Update now')).toBeVisible({timeout:15000})
      await page.evaluate(() => {
        navigator.serviceWorker.addEventListener('controllerchange', event => event.stopImmediatePropagation(), true)
        ServiceWorker.prototype.postMessage = () => {}
      })
      const rescue = await context.newPage()
      await rescue.goto(releases.url+'update.html')
      await expect(rescue.locator('html')).toHaveAttribute('data-release','2')
      await expect(rescue).toHaveURL(releases.url)
      await expect(button(rescue,'Update now')).toBeVisible()
      await context.setOffline(true)
      await press(rescue,'Update now')
      await expect(rescue.locator('.update-notice')).toHaveCount(0)
      await expect(rescue.locator('.landing')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('data-release','1')
      await visibleCounters(page,1)
      await press(page,'Update now')
      await expect(page.locator('html')).toHaveAttribute('data-release','2')
      await visibleCounters(page,1)
    } finally { await context.setOffline(false); releases.close() }
  })

  test('An update waits for consent, protects unsaved work and restores a partially answered card offline', async ({page,context}) => {
    const releases = await releaseServer()
    try {
      await page.goto(releases.url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await expect(button(page,'Update now')).toHaveCount(0)
      await choose(page,'add','8 + 3')
      await cell(page,8).click()
      await expectNumberKeys(page)
      await press(page,'1')
      releases.publish()
      await page.evaluate(() => window.dispatchEvent(new Event('online')))
      await expect(button(page,'Update now')).toBeVisible({timeout:15000})
      await expect(page.locator('html')).toHaveAttribute('data-release','1')
      await noOverflow(page)
      await press(page,'Later')
      await expect(button(page,'Update now')).toHaveCount(0)
      await cell(page,9).click()
      await page.reload()
      await expect(button(page,'Update now')).toBeVisible()
      await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('blocked') } })
      await press(page,'Update now')
      await expect(page.locator('.warning')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('data-release','1')
      await visibleCounters(page,8,2)
      await page.reload()
      await expect(button(page,'Update now')).toBeVisible()
      const other = await context.newPage()
      await other.goto(releases.url)
      await expect(button(other,'Update now')).toBeVisible()
      await press(other,'Later')
      await expect(other.locator('.update-notice')).toHaveCount(0)
      await choose(other,'make','6')
      await cell(other,4).click()
      await context.setOffline(true)
      await press(page,'Update now')
      await expect(page.locator('html')).toHaveAttribute('data-release','2',{timeout:15000})
      await expect(page.locator('.guess')).toHaveText('1')
      await expectNumberKeys(page)
      await visibleCounters(page,8,2)
      await expect(button(page,'Update now')).toHaveCount(0)
      await press(page,'1')
      await expect(page.locator('.expression')).toHaveText('8 + 3 = 10 + 1 = 11')
      await visibleCounters(page,8,3)
      await expect(other.locator('html')).toHaveAttribute('data-release','1')
      await visibleCounters(other,1)
      await press(other,'Games')
      await press(other,'Update now')
      await expect(other.locator('html')).toHaveAttribute('data-release','2')
      await expect(other.locator('.landing')).toBeVisible()
    } finally {
      await context.setOffline(false)
      releases.close()
    }
  })
})
