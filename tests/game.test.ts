import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { alphabet, byWord, cards, levels } from '../src/deck.ts'
import {
  count, displayGate, equation, filled, has, pairedRows, readingParts, validMarkers, validSnapshot, type View,
} from '../src/display.ts'
import {
  advance, answer, buildAt, changeDots, checkGuess, checkOrCompare, countOn, current, home, initial,
  markLater, operands, cardNumber, play, predict, publicView, review, selectSound, snapshot, start, toggle, typeNumber, undo, validSave, withAbcWords, withBlockNumbers, withNameWords,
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
    const solved = checkOrCompare(turn,n)
    const compare = checkOrCompare(solved,n)
    const paired = [0,1,2,3,4].every(i => has(mask,i) === has(mask,i+5))
    assert.equal(solved.example,null)
    assert.equal(compare.dots,mask)
    assert.equal(compare.example,pairedRows(mask))
    if (n % 2 === 0 && !paired) {
      assert.notEqual(compare.example,null)
      assert.equal(count(compare.example!),n)
      assert.equal(compare.example! & 31,compare.example! >> 5)
      assert.equal(compare.example! & 31,filled(n / 2))
    } else assert.equal(compare,solved)
    assert.equal(checkOrCompare(compare,n),compare)
    assert.ok(validSave(play(game,compare)))
    const retry = play(start(initial, 'make', 2, String((n+1)%11)), { ...turn, checked: true })
    assert.equal((retry.run!.turn as MakeTurn).dots, mask)
    assert.equal(undo(changeDots(turn, 0)).dots, mask)
    assert.equal(toggle(turn, 10), turn)
    assert.equal(toggle(turn, -1), turn)
  }
})

test('Every addition level locks its starting dots, builds ten first and solves on a correct number', () => {
  for (const [index, level] of levels.add.entries()) {
    if (level.operation !== 'addition') continue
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
      assert.equal(guess.phase, 'answer')
      assert.deepEqual(publicView(play(game, guess)), {...expected,added:filled(a+b)^filled(a),building:true,total:a+b})
      let build: AddTurn = turn
      for (let step = 0; step <= b; ++step) {
        assert.equal(count(build.dots), step)
        assert.equal(build.dots & filled(a), 0)
        assert.ok(validMarkers(a,b,build.dots))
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
            assert.ok(validMarkers(a,b,tapped.dots))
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

test('All sums and differences solve immediately from empty, partial and complete frames, including zero and two digits', () => {
  const keys = new Set<string>()
  for (const [index, level] of levels.add.entries()) {
    if (level.operation === 'mixed') continue
    for (const key of level.items) {
      keys.add(key)
      const [a,b] = operands(key)
      assert.ok(a+b >= 0 && a+b <= 15)
      const game = start(initial,'add',index,key)
      const turn = game.run!.turn as AddTurn
      for (let placed = 0; placed <= Math.abs(b); placed++) {
        let next = turn
        for (let i=0;i<placed;i++) {
          next = countOn(next,a,b)
          assert.equal(count(next.dots),i+1)
          assert.ok(validMarkers(a,b,next.dots))
          if (b < 0) assert.equal(next.dots,filled(a) ^ filled(a-i-1))
        }
        const before = next.dots
        next = typeNumber(next,a+b ? '0' : '9',a,b)
        assert.equal(next.phase,'predict')
        assert.equal(next.checked,true)
        assert.equal(next.dots,before)
        for (const digit of String(a+b)) {
          next = typeNumber(next,digit,a,b)
          if (next.guess.length === 1 && a+b >= 10) {
            assert.equal(next.checked,false)
            assert.equal(next.phase,'predict')
            assert.equal(next.dots,before)
          }
        }
        assert.equal(next.phase,'answer')
        assert.equal(next.dots & before,before)
        assert.equal(count(next.dots),Math.abs(b))
        const solved = play(game,next)
        assert.ok(validSave(solved))
        assert.ok(validSnapshot(snapshot(solved)))
        assert.deepEqual(publicView(solved), {kind:'sum',start:a,plus:b,added:next.dots,building:true,total:a+b})
        assert.equal(typeNumber(next,'erase',a,b),next)
        assert.equal(countOn(next,a,b),next)
      }
    }
  }
  assert.equal(keys.size,56)
})

test('Take Away only crosses existing dots and can undo any choice, including in a second frame', () => {
  for (const [index,level] of levels.add.entries()) {
    if (level.operation !== 'subtraction') continue
    for (const key of level.items) {
      const game = start(initial,'add',index,key)
      const [a,b] = operands(key)
      const turn = game.run!.turn as AddTurn
      for (let bit=0;bit<20;bit++) {
        const first = buildAt(turn,a,b,bit)
        if (bit >= a) { assert.equal(first,turn); continue }
        assert.equal(first.dots,1 << bit)
        assert.deepEqual(undo(first),turn)
        assert.equal(buildAt(first,a,b,bit).dots,0)
        const solved = answer({...first,phase:'spoken'},a,b)
        assert.ok(has(solved.dots,bit))
        assert.equal(count(solved.dots),-b)
        assert.ok(validSnapshot(snapshot(play(game,solved))))
      }
      const invalid = {...snapshot(game),view:{kind:'sum',start:a,plus:b,added:1<<a,building:true}}
      assert.equal(validSnapshot(invalid),false)
      assert.equal(validSnapshot({...invalid,view:{...invalid.view,added:filled(-b),total:a+b+1}}),false)
      assert.equal(validSave(play(game,{...turn,dots:1<<a})),false)
      assert.equal(validSave(play(game,{...turn,phase:'tried',checked:true,guess:''})),false)
    }
  }
  assert.equal(equation(11,-3,8),'11 − 3 = 10 − 2 = 8')
  assert.equal(equation(3,-3,0),'3 − 3 = 0')
  assert.equal(validMarkers(1,-2,0),false)
  assert.equal(validMarkers(10,0,0),false)
  assert.equal(validMarkers(11,-3,15),false)
})

test('Mixed play honors the chosen first card and alternates across full shuffles', () => {
  for (const [index,level] of levels.add.entries()) {
    if (level.operation !== 'mixed') continue
    for (const first of level.items) {
      let game = start(initial,'add',index,first)
      assert.equal(current(game.run!),first)
      let last = 0
      for (let pass=0;pass<3;pass++) {
        const seen = new Set<string>()
        for (let i=0;i<level.items.length;i++) {
          const key = current(game.run!)
          const sign = Math.sign(operands(key)[1])
          assert.notEqual(sign,last)
          last = sign
          seen.add(key)
          game = advance(game)
        }
        assert.deepEqual(seen,new Set(level.items))
      }
    }
  }
})

test('Each sound step uses only the intended letters, and TV views project only permitted fields', () => {
  assert.equal(new Set(cards.map(c => c.image)).size, cards.length)
  assert.equal(byWord.size, cards.length)
  assert.equal(byWord.get('elephant')?.reading, undefined)
  assert.deepEqual(byWord.get('fish')?.reading?.sounds, ['f','i','sh'])
  assert.equal(cards.length, 180)
  assert.equal(new Set(cards.map(c => c.image)).size, cards.length)
  const topics = levels.name.filter((_, i) => i !== 2).flatMap(level => level.items)
  assert.deepEqual(topics.sort(), [...byWord.keys()].sort())
  const readers = cards.filter(c => c.reading)
  assert.equal(readers.length, 40)
  assert.deepEqual(new Set(levels.read.flatMap(level => level.items)), new Set(readers.map(c => c.word)))
  assert.deepEqual(levels.read[2].items.filter(word => word.length !== 3), [])
  assert.deepEqual(byWord.get('truck')?.reading?.sounds, ['t','r','u','ck'])
  assert.deepEqual(byWord.get('shell')?.reading?.sounds, ['sh','e','ll'])
  assert.deepEqual(byWord.get('egg')?.reading?.sounds, ['e','gg'])
  assert.deepEqual(new Set(levels.name[2].items), new Set(byWord.keys()))
  for (const card of cards) {
    assert.ok(card.choice.toLowerCase().includes(card.word))
    assert.ok(card.model.toLowerCase().includes(card.word))
    assert.ok(card.action && card.also.length)
    assert.ok(existsSync('public/art/' + card.image + '.webp'))
    assert.match(card.image, /^p\d{2,3}$/)
    const game = start(initial, 'name', 2, card.word)
    for (const prompt of ['ask','choice','model'] as const) {
      const showing = play(game, { mode: 'name', prompt, revealed: false })
      assert.deepEqual(publicView(showing), { kind: 'pair', image: card.image, word: card.word })
      assert.ok(validSnapshot(snapshot(showing)))
      const hidden = play(withNameWords(game,false), { mode: 'name', prompt, revealed: false })
      assert.deepEqual(publicView(hidden), { kind: 'picture', image: card.image })
      assert.ok(validSnapshot(snapshot(hidden)))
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
    assert.deepEqual(readingParts(card.word), card.reading.sounds)
    let turn = reading.run!.turn
    assert.ok(turn.mode === 'read')
    for (const invalid of [-1, 0.5, NaN, card.word.length]) {
      assert.equal(selectSound(turn,card.word,invalid), turn)
    }
    let from = 0
    for (const [sound, group] of card.reading.sounds.entries()) {
      turn = selectSound(turn, card.word)
      assert.equal(turn.sound, sound)
      for (let index = from; index < from + group.length; index++) {
        const tapped = selectSound({ ...turn, sound: -1 }, card.word, index)
        assert.equal(tapped.sound, sound)
        assert.equal(selectSound(tapped, card.word, index), tapped)
      }
      const stage = play(reading, turn)
      assert.deepEqual(publicView(stage), { kind: 'word', word: card.word, highlight: [from, from+group.length] })
      assert.ok(validSnapshot(snapshot(stage)))
      from += group.length
    }
    turn = selectSound(turn, card.word)
    assert.equal(turn.sound, -1)
    const blended = play(reading,turn)
    assert.deepEqual(publicView(blended), {kind:'word',word:card.word,highlight:[0,card.word.length]})
    assert.ok(validSnapshot(snapshot(blended)))
    assert.equal(selectSound(turn,card.word).sound,0)
    const shown = { ...turn, revealed: true }
    assert.equal(selectSound(shown, card.word), shown)
    assert.equal(selectSound(shown, card.word, 0), shown)
    assert.deepEqual(publicView(play(reading, shown)), pair)
    for (let n=0; n<10; ++n) assert.notEqual(current(start(home(revealed), 'read', level).run!), card.word)
  }
})

test('The Name It preference follows the host across sets, reviews and retries, without affecting Read It', () => {
  const original = start(initial,'name',0,'dog')
  const first = withNameWords(original,false)
  assert.equal(first.roundId,original.roundId)
  assert.equal(first.revision,original.revision+1)
  assert.equal(withNameWords(first,false), first)
  const shown = play(first,{mode:'name',prompt:'ask',revealed:true})
  assert.deepEqual(publicView(shown), publicView(original))
  assert.ok(validSave(shown))
  assert.equal(validSave({...shown,showWordWithPicture:'off'}),false)
  const reset = withNameWords(withNameWords(shown,true),false)
  assert.deepEqual(publicView(reset),publicView(first))
  for (const next of [advance(shown),advance(shown,'repeat'),review(advance(markLater(shown),'finish'))])
    assert.equal(publicView(next).kind,'picture')
  const reading = start(home(first),'read',0)
  assert.equal(publicView(reading).kind,'word')
  assert.deepEqual(snapshot(withNameWords(reading,true)),snapshot(reading))
  assert.deepEqual(publicView(start(home(reading),'name',0,'dog')),publicView(first))
})

test('ABC follows A to Z from any chosen letter, including after a save and a full cycle', () => {
  const letters = [...'abcdefghijklmnopqrstuvwxyz']
  assert.deepEqual(levels.abc[0].items, letters)
  assert.deepEqual(new Set(levels.abc[1].items), new Set(letters))
  assert.deepEqual(new Set(alphabet.keys()), new Set(letters))
  assert.deepEqual(publicView(start(initial,'abc',0)), {kind:'abc',letter:'a',image:'p29'})
  for (const [offset, first] of letters.entries()) {
    let game = start(initial,'abc',0,first)
    for (let i = 0; i < 53; i++) {
      const letter = letters[(offset+i) % letters.length]
      assert.equal(current(game.run!), letter)
      assert.equal(cardNumber(game.run!), i+1)
      if (i === 25) {
        game = JSON.parse(JSON.stringify(game))
        assert.ok(validSave(game))
      }
      game = advance(game)
    }
    const done = advance(start(initial,'abc',0,first),'finish')
    const extra = start(done,'abc',0,undefined,1)
    assert.equal(current(extra.run!), letters[(offset+1) % letters.length])
    assert.equal(current(start(done,'abc',0).run!), 'a')
  }
})

test('Mix it up shuffles the alphabet while keeping the chosen first letter', t => {
  t.mock.method(Math, 'random', () => 0.5)
  const ordered = start(initial,'abc',0,'m')
  const mixed = start(initial,'abc',1,'m')
  assert.equal(current(mixed.run!), 'm')
  assert.notDeepEqual(mixed.run!.deck, ordered.run!.deck)
  assert.deepEqual(new Set(mixed.run!.deck), new Set(ordered.run!.deck))
})

test('ABC shares a letter and picture before reveal and adds only its matching word on reveal', () => {
  for (const [letter, {image, word}] of alphabet) {
    assert.equal(word[0], letter)
    assert.ok(existsSync('public/art/' + image + '.webp'))
    const game = start(initial,'abc',1,letter)
    const hidden = {kind:'abc', letter, image}
    assert.deepEqual(publicView(game), hidden)
    assert.deepEqual(snapshot(withNameWords(game,false)), snapshot(game))
    assert.ok(validSnapshot(snapshot(game)))
    const shown = play(game,{mode:'abc', revealed:true})
    assert.deepEqual(publicView(shown), {...hidden,word})
    assert.ok(validSnapshot(snapshot(shown)))
    const saved = JSON.parse(JSON.stringify(shown))
    assert.ok(validSave(saved))
    assert.deepEqual(publicView(saved), {...hidden,word})
    assert.deepEqual(publicView(advance(saved,'repeat')),hidden)
  }
  const game = start(initial,'abc',0)
  const card = {kind:'abc',letter:'a',image:'p29'}
  for (const patch of [
    {letter:'A'}, {letter:'ab'}, {letter:'3'}, {letter:null}, {letter:''},
    {image:'p185'}, {image:'../a'}, {word:undefined}, {word:null}, {word:42},
    {word:'ball'}, {word:'Apple'}, {word:'a-b'}, {word:'a'.repeat(11)}, {prompt:'apple'},
  ]) assert.equal(validSnapshot({...snapshot(game),view:{...card,...patch}}),false)
})

test('The ABC preference updates the current letter and stays independent of Name It', () => {
  const game = start(initial,'abc',0)
  const apple = {kind:'abc',letter:'a',image:'p29',word:'apple'}
  assert.equal(withAbcWords(game,false),game)
  const both = withAbcWords(game,true)
  assert.equal(withAbcWords(both,true),both)
  assert.equal(both.roundId,game.roundId)
  assert.equal(both.revision,game.revision+1)
  assert.deepEqual(both.run!.turn,{mode:'abc',revealed:false})
  assert.deepEqual(publicView(both),apple)
  assert.deepEqual(publicView(advance(both)),{kind:'abc',letter:'b',image:'p06',word:'ball'})
  assert.deepEqual(publicView(review(advance(markLater(both),'finish'))),apple)
  assert.ok(validSave(both))
  assert.equal(validSave({...both,showAbcWordWithPicture:'no'}),false)
  const reset = withAbcWords(play(both,{mode:'abc',revealed:true}),false)
  assert.deepEqual(publicView(reset),publicView(game))
  const naming = start(home(withNameWords(both,false)),'name',0,'dog')
  assert.equal(publicView(naming).kind,'picture')
  assert.deepEqual(snapshot(withAbcWords(naming,false)),snapshot(naming))
  assert.deepEqual(publicView(start(home(naming),'abc',0)),apple)
})

test('ABC restores a finite review in marked order and rejects invalid saves', () => {
  let game = start(initial,'abc',0,'y')
  game = markLater(advance(markLater(game)))
  game = markLater(advance(advance(game)))
  const retry = review(advance(game,'finish'))
  assert.deepEqual(retry.run!.deck, ['y','z','b'])
  assert.ok(validSave(retry))
  assert.deepEqual(publicView(advance(advance(advance(retry)))), {kind:'finish'})
  const run = game.run!
  for (const patch of [
    {turn:{mode:'abc',revealed:'yes'}}, {turn:{mode:'abc',revealed:false,word:'ball'}},
    {level:2}, {cardNumber:undefined}, {deck:['a','b']}, {deck:[...run.deck].reverse()},
    {deck:['Y',...run.deck.slice(1)]}, {revisit:['apple']},
  ]) assert.equal(validSave({...game,run:{...run,...patch}}),false)
})

test('Number Blocks reveals the same card, then resets on repeat, review and advance', () => {
  for (const level of [0,1,2,3]) {
    const game = start(initial,'blocks',level,'8')
    const shown = {kind:'blocks', number:8, ...(level >= 2 ? {dice:true} : {})}
    const hidden = {...shown,hideNumber:true}
    assert.deepEqual(publicView(game),hidden)
    assert.equal(withBlockNumbers(game,false),game)
    const revealed = play(game,{mode:'blocks',revealed:true})
    assert.equal(revealed.roundId,game.roundId)
    assert.equal(revealed.revision,game.revision+1)
    assert.deepEqual(publicView(revealed),shown)
    assert.ok(validSnapshot(snapshot(game)))
    assert.ok(validSnapshot(snapshot(revealed)))
    assert.ok(validSave(JSON.parse(JSON.stringify(revealed))))
    assert.deepEqual(publicView(advance(revealed,'repeat')),hidden)
    assert.deepEqual(publicView(advance(revealed)),publicView(advance(game)))
    assert.deepEqual(publicView(review(advance(markLater(revealed),'finish'))),hidden)
    const always = withBlockNumbers(revealed,true)
    assert.deepEqual(publicView(always),shown)
    assert.equal(withBlockNumbers(always,true),always)
    assert.ok(!('hideNumber' in publicView(advance(always))))
    const reset = withBlockNumbers(always,false)
    assert.equal(reset.roundId,game.roundId)
    assert.deepEqual(publicView(reset),hidden)
    assert.equal(validSave({...game,showBlockNumber:'off'}),false)
    for (const hideNumber of [false,null,'yes',1,undefined]) {
      assert.equal(validSnapshot({...snapshot(game),view:{...shown,hideNumber}}),false)
    }
  }
  const reading = start(initial,'abc',0)
  assert.deepEqual(snapshot(withBlockNumbers(reading,true)),snapshot(reading))
})

test('Number Blocks counts from any starting number through 10 and wraps to 1', () => {
  const keys = Array.from({length:10}, (_, i) => String(i + 1))
  assert.deepEqual(levels.blocks[0].items, keys)
  assert.deepEqual(new Set(levels.blocks[1].items), new Set(keys))
  assert.deepEqual(publicView(start(initial,'blocks',0)), {kind:'blocks',number:1,hideNumber:true})
  for (const [offset,first] of keys.entries()) {
    let game = start(initial,'blocks',0,first)
    for (let i = 0; i <= 20; i++) {
      const number = (offset + i) % 10 + 1
      assert.deepEqual(game.run!.turn, {mode:'blocks'})
      assert.deepEqual(publicView(game), {kind:'blocks',number,hideNumber:true})
      assert.equal(current(game.run!), String(number))
      assert.equal(cardNumber(game.run!), i+1)
      if (number === 10) {
        game = JSON.parse(JSON.stringify(game))
        assert.ok(validSave(game))
      }
      game = advance(game)
    }
    const done = advance(start(initial,'blocks',0,first),'finish')
    const extra = start(done,'blocks',0,undefined,1)
    assert.equal(current(extra.run!), keys[(offset+1)%10])
    assert.equal(current(start(done,'blocks',0).run!), '1')
  }
})

test('Number Blocks shuffles, reviews in marked order, and rejects extra turn and display fields', t => {
  t.mock.method(Math,'random',() => 0.5)
  const mixed = start(initial,'blocks',1,'9')
  const game = start(initial,'blocks',0,'9')
  assert.equal(current(mixed.run!), '9')
  assert.notDeepEqual(mixed.run!.deck, game.run!.deck)
  const marked = markLater(advance(advance(markLater(game))))
  const retry = review(advance(marked,'finish'))
  assert.deepEqual(retry.run!.deck, ['9','1'])
  assert.ok(validSave(retry))
  assert.deepEqual(publicView(advance(advance(retry))), {kind:'finish'})
  const run = game.run!
  for (const patch of [
    {turn:{mode:'blocks',revealed:'yes'}}, {turn:{mode:'blocks',number:4}}, {level:4},
    {cardNumber:undefined}, {deck:['1','2']}, {deck:[...run.deck].reverse()},
    {deck:['0',...run.deck.slice(1)]}, {revisit:['11']},
  ]) assert.equal(validSave({...game,run:{...run,...patch}}),false)
  const base = snapshot(game)
  for (const number of [0,11,-1,NaN,Infinity,1.5,'1',null,undefined]) {
    assert.equal(validSnapshot({...base,view:{kind:'blocks',number}}),false)
  }
  assert.equal(validSnapshot({...base,view:{...base.view,word:'nine'}}),false)
})

test('Dice wrap after 12 while the original blocks wrap after 10', t => {
  t.mock.method(Math,'random',() => 0.5)
  const keys = Array.from({length:12}, (_, i) => String(i + 1))
  assert.deepEqual(levels.blocks[2].items, keys)
  assert.deepEqual(new Set(levels.blocks[3].items), new Set(keys))
  for (const level of [0,1]) {
    const blocks = start(initial,'blocks',level,'10')
    assert.deepEqual(publicView(blocks), {kind:'blocks',number:10,hideNumber:true})
    assert.equal(validSave({...blocks,run:{...blocks.run!,cardNumber:0,deck:['11']}}),false)
    let dice = start(initial,'blocks',level+2,'11')
    assert.equal(current(dice.run!), '11')
    if (level === 1) assert.notDeepEqual(dice.run!.deck,start(initial,'blocks',2,'11').run!.deck)
    for (let i=0; i<25; ++i) {
      const number = Number(current(dice.run!))
      if (level === 0) assert.equal(number, (10+i)%12+1)
      assert.deepEqual(publicView(dice), {kind:'blocks',number,dice:true,hideNumber:true})
      assert.ok(validSnapshot(snapshot(dice)))
      assert.ok(validSave(dice))
      dice = advance(dice)
    }
    const retry = review(advance(markLater(dice),'finish'))
    assert.deepEqual(publicView(retry), publicView(dice))
  }
  const ordered = start(initial,'blocks',2)
  const run = ordered.run!
  assert.equal(validSave({...ordered,run:{...run,deck:[...run.deck].reverse()}}),false)
  assert.equal(validSave({...ordered,run:{...run,turn:{mode:'blocks',dice:true}}}),false)
  const base = snapshot(ordered)
  for (const number of [0,13,10.5,'11',undefined]) {
    assert.equal(validSnapshot({...base,view:{...base.view,number}}),false)
  }
  for (const dice of [false,undefined,null,0,1,'true',{}]) {
    assert.equal(validSnapshot({...base,view:{...base.view,dice}}),false)
  }
})

for (const mode of ['name','abc','blocks','read','make','add'] as const) {
  test(mode + ' deals every card once per pass, resets each turn and finishes only on request', () => {
    for (const [level, {items}] of levels[mode].entries()) {
      const first = items.at(-1)!
      let game = start(initial, mode, level, first)
      const clean = game.run!.turn
      assert.equal(current(game.run!), first)
      game = markLater(game)
      assert.deepEqual(markLater(game).run!.revisit, [])
      let previous = ''
      for (let pass = 0; pass < 3; pass++) {
        const seen = new Set<string>()
        for (let i = 0; i < items.length; ++i) {
          const run = game.run!
          assert.equal(run.done, false)
          assert.equal(cardNumber(run), pass * items.length + i + 1)
          assert.equal(run.deck.length, items.length)
          assert.deepEqual(run.revisit, [first])
          assert.deepEqual(run.turn, clean)
          assert.notEqual(current(run), previous)
          assert.ok(validSave(JSON.parse(JSON.stringify(game))))
          assert.ok(validSnapshot(snapshot(game)))
          previous = current(run)
          seen.add(previous)
          const t = run.turn
          const played = play(game, t.mode === 'make' ? toggle(t, 2) : t.mode === 'add' ? predict(t, '1')
            : { ...t, revealed: true })
          const repeated = advance(played, 'repeat')
          assert.equal(current(repeated.run!), previous)
          assert.equal(cardNumber(repeated.run!), cardNumber(run))
          assert.deepEqual(repeated.run!.turn, clean)
          game = advance(i % 2 ? played : repeated)
        }
        assert.deepEqual(seen, new Set(items))
      }
      const finished = advance(game, 'finish')
      assert.deepEqual(publicView(finished), { kind: 'finish' })
      const revisit = review(finished)
      assert.deepEqual(revisit.run!.deck, [first])
      assert.deepEqual(publicView(advance(revisit)), { kind: 'finish' })
      const extra = start(finished, mode, level, undefined, 1)
      assert.deepEqual(publicView(advance(extra)), { kind: 'finish' })
      assert.deepEqual(publicView(home(finished)), { kind: 'welcome' })
    }
  })
}

test('Old three-card saves finish the unseen cards, but an explicit three-card review stops', () => {
  for (const [mode, level] of [['name',0],['read',0],['make',2],['add',0]] as const) {
    const game = start(initial, mode, level)
    const deck = game.run!.deck.slice(0,3)
    const legacy = { ...game, previous: deck[2],
      run: { ...game.run!, deck, index: 2, revisit: deck, cardNumber: undefined } }
    assert.ok(validSave(legacy))
    assert.equal(cardNumber(legacy.run), 3)
    const fourth = advance(legacy)
    assert.ok(validSave(fourth))
    assert.equal(cardNumber(fourth.run!), 4)
    assert.deepEqual(fourth.run!.deck.slice(0,3), deck)
    assert.ok(!deck.includes(current(fourth.run!)))
    const saved = review(advance(fourth, 'finish'))
    assert.deepEqual(saved.run!.deck, deck)
    assert.equal(cardNumber(saved.run!), 0)
    assert.deepEqual(publicView(advance(advance(advance(saved)))), { kind: 'finish' })
    for (const value of [-1, 1.5, '3', null]) {
      assert.equal(validSave({ ...game, run: { ...game.run!, cardNumber: value } }), false)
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
      { kind: 'picture', image: '../bad' }, { kind: 'picture', image: 'p185' },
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
  for (const r of [{ level: -1 }, { deck: ['tree'] }, { index: 12 }, { index: 1, cardNumber: 1 }, { turn: { mode: 'other' } },
    { turn: { ...game.run!.turn, sound: 3 } }, { deck: ['fish','fish'] }, { revisit: ['dog'] }]) {
    assert.equal(validSave({ ...game, run: { ...game.run!, ...r } }), false)
  }
  assert.equal(validSave(null), false)
  assert.equal(validSave({ ...initial, run: [] }), false)
})
