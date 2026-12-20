import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { byWord, cards, levels, type Activity } from '../src/deck.ts'
import {
  count, displayGate, equation, filled, has, validAdded, validSnapshot, type View,
} from '../src/display.ts'
import {
  advance, alternative, answer, buildAt, changeDots, checkGuess, countOn, current, home, initial,
  markLater, operands, play, predict, publicView, review, snapshot, start, toggle, undo, validSave,
  type AddTurn, type Game, type MakeTurn,
} from '../src/game.ts'

test('All 1,024 arrangements can be made, checked by count, changed and undone', () => {
  for (let mask = 0; mask < 1024; ++mask) {
    const n = mask.toString(2).split('1').length - 1
    assert.equal(count(mask), n)
    const game = start(initial, 'make', 2, String(n))
    let turn = game.run!.turn as MakeTurn
    for (let i = 0; i < 10; ++i) {
      if (has(mask, i)) turn = toggle(turn, i)
    }
    assert.equal(turn.dots, mask)
    for (let i = 0; i < 10; ++i) {
      const moved = toggle(turn, i)
      assert.equal(moved.dots ^ mask, 1 << i)
      assert.deepEqual(undo(moved), turn)
    }
    const checked = play(game, { ...turn, checked: true })
    assert.deepEqual(publicView(checked), { kind: 'make', target: n, dots: mask, checked: true })
    assert.ok(validSnapshot(snapshot(checked)))
    assert.ok(validSave(checked))
    const example = alternative(mask)
    if (n > 0 && n < 10) {
      assert.notEqual(example, null)
      assert.notEqual(example, mask)
      assert.equal(count(example!), n)
      assert.ok(validSave(play(checked, { ...turn, example, checked: true })))
    } else assert.equal(example, null)
    const retry = play(start(initial, 'make', 2, String((n+1)%11)), { ...turn, checked: true })
    assert.equal((retry.run!.turn as MakeTurn).dots, mask)
    assert.equal(undo(changeDots(turn, 0)).dots, mask)
    assert.equal(toggle(turn, 10), turn)
    assert.equal(toggle(turn, -1), turn)
  }
})

test('Every addition level locks its starting dots, builds ten first and withholds answers', () => {
  for (const [index, level] of levels.add.entries()) {
    for (const key of level.items) {
      const [a,b] = operands(key)
      const game = start(initial, 'add', index, key)
      const turn = game.run!.turn as AddTurn
      const expected = { kind: 'sum', start: a, plus: b, added: 0, building: false }
      assert.deepEqual(publicView(game), expected)
      assert.equal(answer(turn,a,b), turn)
      const first = buildAt(turn,a,b,a)
      assert.equal(first.dots, 1 << a)
      const typed = predict(first, '1')
      assert.equal(typed.dots, first.dots)
      assert.equal(undo(typed).guess, '1')
      assert.equal(predict(typed,'erase').dots, first.dots)
      assert.equal(checkGuess(predict(first,'0'),a,b).dots, first.dots)
      assert.ok(validSave(play(game, typed)))
      const wrong = checkGuess(predict(turn, '0'), a, b)
      assert.equal(wrong.phase, 'predict')
      assert.equal(wrong.checked, true)
      let guess = wrong
      for (const d of String(a+b)) guess = predict(guess, d)
      assert.equal(guess.guess, String(a+b))
      guess = checkGuess(guess, a, b)
      assert.equal(guess.phase, 'tried')
      assert.deepEqual(publicView(play(game, guess)), expected)
      let build: AddTurn = turn
      for (let step = 0; step <= b; ++step) {
        assert.equal(count(build.dots), step)
        assert.equal(build.dots & filled(a), 0)
        assert.ok(validAdded(a,b,build.dots))
        const playing = play(game, build)
        assert.ok(validSnapshot(snapshot(playing)))
        assert.ok(validSave(playing))
        assert.deepEqual(publicView(playing), { ...expected, added: build.dots, building: step > 0 })
        for (let i = 0; i < 20; ++i) {
          const tapped = buildAt(build,a,b,i)
          if (i < a || (i >= 10 && a + step < 10)) assert.equal(tapped, build)
          if (tapped !== build) {
            assert.equal(tapped.dots ^ build.dots, 1 << i)
            assert.equal(tapped.dots & filled(a), 0)
            assert.ok(count(tapped.dots) <= b)
            assert.ok(validAdded(a,b,tapped.dots))
            assert.deepEqual(undo(tapped), build)
            const solved = answer({ ...tapped, phase: 'spoken' },a,b)
            assert.ok(validSave(play(game, solved)))
            assert.equal(solved.dots & tapped.dots, tapped.dots)
          }
        }
        if (step === b) assert.equal(answer(build,a,b).phase, 'answer')
        else assert.equal(answer(build,a,b), build)
        const complete = answer({ ...build, phase: 'spoken' },a,b)
        assert.equal(complete.dots, (filled(a+b) ^ filled(a)))
        const revealed = play(game, complete)
        assert.ok(validSnapshot(snapshot(revealed)))
        assert.deepEqual(publicView(revealed), { ...expected, added: complete.dots, building: true, total: a+b })
        if (step < b) build = countOn(build,a,b)
        else assert.equal(countOn(build,a,b), build)
      }
    }
  }
  assert.equal(equation(8,3,11), '8 + 3 = 10 + 1 = 11')
  assert.equal(equation(10,3,13), '10 + 3 = 13')
  assert.equal(equation(7,3,10), '7 + 3 = 10')
  assert.equal(equation(6,3), '6 + 3 = ?')
})

test('Each sound step uses only the intended letters, and TV views project only permitted fields', () => {
  assert.equal(new Set(cards.map(c => c.image)).size, cards.length)
  assert.equal(byWord.size, cards.length)
  assert.equal(byWord.get('elephant')?.reading, undefined)
  assert.deepEqual(byWord.get('fish')?.reading?.sounds, ['f','i','sh'])
  for (const card of cards) {
    assert.ok(existsSync('public/art/' + card.image + '.webp'))
    assert.match(card.image, /^p\d{2}$/)
    const game = start(initial, 'name', 2, card.word)
    for (const prompt of ['ask','choice','model'] as const) {
      const showing = play(game, { mode: 'name', prompt, revealed: false })
      assert.deepEqual(publicView(showing), { kind: 'picture', image: card.image })
      assert.ok(validSnapshot(snapshot(showing)))
    }
    const pair = { kind: 'pair', word: card.word, image: card.image }
    const revealed = play(game, { mode: 'name', prompt: 'ask', revealed: true })
    assert.deepEqual(publicView(revealed), pair)
    assert.ok(validSnapshot(snapshot(revealed)))
    if (!card.reading) continue
    const level = levels.read.findIndex(l => l.items.includes(card.word))
    assert.notEqual(level, -1)
    const reading = start(home(revealed), 'read', level, card.word)
    assert.deepEqual(publicView(reading), { kind: 'word', word: card.word })
    assert.equal(card.reading.sounds.join(''), card.word)
    let from = 0
    for (const [sound, group] of card.reading.sounds.entries()) {
      const stage = play(reading, { mode: 'read', sound, together: true, revealed: false })
      assert.deepEqual(publicView(stage), { kind: 'word', word: card.word, highlight: [from, from+group.length] })
      assert.ok(validSnapshot(snapshot(stage)))
      from += group.length
    }
    assert.deepEqual(publicView(play(reading, { mode: 'read', sound: -1, together: false, revealed: true })), pair)
    for (let n=0; n<10; ++n) assert.notEqual(current(start(home(revealed), 'read', level).run!), card.word)
  }
})

test('Three-card sets, repeat, optional review and one extra turn stay parent-paced', () => {
  for (const mode of Object.keys(levels) as Activity[]) {
    for (const index of levels[mode].keys()) {
      let game = start(initial, mode, index)
      assert.equal(new Set(game.run!.deck).size, 3)
      assert.ok(validSave(game))
      const first = current(game.run!)
      game = advance(markLater(game), 'repeat')
      assert.equal(current(game.run!), first)
      assert.deepEqual(game.run!.revisit, [first])
      assert.deepEqual(markLater(game).run!.revisit, [])
      for (let i=0; i<3; i++) {
        assert.equal(game.run!.index, i)
        assert.equal(game.run!.done, false)
        game = advance(game)
        assert.ok(validSave(game))
      }
      assert.deepEqual(publicView(game), { kind: 'finish' })
      assert.deepEqual(review(game).run!.deck, [first])
      assert.equal(start(game,mode,index,undefined,1).run!.deck.length, 1)
      assert.deepEqual(publicView(home(game)), { kind: 'welcome' })
    }
  }
})

test('Invalid or stale messages cannot replace the current display or disclose a hidden answer', () => {
  const frames: (View | null)[] = []
  const gate = displayGate(v => frames.push(v))
  const base = snapshot(start(initial,'read',3,'fish'))
  const name = snapshot(start(initial,'name',0,'dog'))
  const invalid = [
    null, 'no', { ...base, version: 2 }, { ...base, revision: -1 }, { ...base, roundId: NaN },
    { ...base, deck: ['fish'] }, ...[
      { kind: 'picture', image: '../bad' }, { kind: 'picture', image: 'p21' },
      { kind: 'picture', image: 'p02', word: 'dog' }, { kind: 'word', word: 'fish', image: 'p03' },
      { kind: 'word', word: 'x'.repeat(30) }, { kind: 'word', word: 'sun', highlight: [0,4] },
      { kind: 'make', target: 11, dots: 1, checked: true },
      { kind: 'make', target: 5, dots: 1024, checked: true },
      { kind: 'sum', start: 8, plus: 3, added: 256, building: true, total: 11 },
      { kind: 'sum', start: 8, plus: 3, added: 1024, building: true },
      { kind: 'sum', start: 8, plus: 3, added: 1, building: true },
      { kind: 'sum', start: 8, plus: 3, added: 256, building: false },
      { kind: 'sum', start: 8, plus: 3, added: 1792, building: true, total: 10 },
    ].map(view => ({ ...base, view })),
  ]
  for (const data of invalid) {
    assert.equal(validSnapshot(data), false)
    gate.receive(data)
  }
  assert.deepEqual(frames, [])
  gate.receive(base)
  gate.receive(base)
  gate.receive({ ...name, revision: 2 })
  gate.receive({ ...base, revision: 1 })
  gate.receive({ ...base, roundId: 0, revision: 10 })
  assert.deepEqual(frames, [base.view, name.view])
  gate.clear()
  gate.receive(name)
  assert.deepEqual(frames, [base.view, name.view, null, name.view])
})

test('A broken save cannot restore an impossible game', () => {
  const game: Game = start(initial,'read',3,'fish')
  assert.ok(validSave(JSON.parse(JSON.stringify(game))))
  for (const r of [{ level: -1 }, { deck: ['tree'] }, { index: 12 }, { turn: { mode: 'other' } },
    { turn: { ...game.run!.turn, sound: 3 } }, { deck: ['fish','fish'] }, { revisit: ['dog'] }]) {
    assert.equal(validSave({ ...game, run: { ...game.run!, ...r } }), false)
  }
  assert.equal(validSave(null), false)
  assert.equal(validSave({ ...initial, run: [] }), false)
})
