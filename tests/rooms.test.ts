import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, initial, operands, play, snapshot, start, validSave } from '../src/game.ts'
import { levels } from '../src/deck.ts'
import { count, validSnapshot } from '../src/display.ts'
import { childMove, padFor } from '../src/family/moves.ts'
import { badges, player, validChild, validInput, type Command, type Input, type PlayerInput } from '../src/family/protocol.ts'
import { roomRules } from '../src/family/rules.ts'


function createRoom(first = start(initial,'make',2,'6')) {
  let game = first
  const rules = roomRules({
    view:()=>snapshot(game),pad:()=>padFor(game),read:()=>null,save:()=>{},connected:()=>true,
    input(action) {
      const next = childMove(game,action)
      if (!next) return false
      game = next
      return true
    },
  })
  const state = rules.start({type:'create',...player},player)
  const event = (input:Input,seat=1):PlayerInput => ({
    kind:'input',input,round:game.roundId,seq:(state.reports[state.members[seat-1]]?.seq ?? 0)+1,epoch:state.epoch,
  })
  return {rules,state,event,
    run:(cmd:Command,seat=1)=>rules.act(state,seat,cmd),
    current:()=>snapshot(game).view,
    next() { game = advance(game);rules.act(state,0,{kind:'refresh'}) },
  }
}

test('Children can play together immediately, with independent replay protection and a host-only reveal',()=>{
  const {state,rules,run,event,current,next} = createRoom()
  rules.enqueue(state,player)
  const tap = (index=4, seat=1) => event({kind:'cell',index,marked:true},seat)
  assert.equal(run(tap(),3),false)
  for(const invalid of [
    {kind:'choose',who:'Moon'}, {kind:'end'}, {kind:'refresh'}, {kind:'reveal'},
    {...tap(),input:{kind:'ready'}}, {...tap(),input:{kind:'cell',index:10,marked:true}},
    {...tap(),input:{kind:'guess',number:8}}, {...tap(),seq:NaN}, null,
  ]) assert.equal(run(invalid as Command),false)
  const one = tap()
  assert.equal(run(one),true)
  assert.equal(run(one),false)
  assert.equal(run(one,2),false) // Simultaneous identical intent cannot erase it.
  const two=tap(3,2)
  assert.equal(run(two,2),true)
  assert.equal(run(two,2),false)
  assert.deepEqual(current(),{kind:'make',target:6,dots:24,checked:false})
  const outdated = tap(2)
  next()
  assert.equal(run(outdated),false)
  assert.equal(run(tap()),true)
  assert.equal(run({kind:'end'},0),true)
  assert.equal(run(tap()),false)
  assert.equal(rules.project(state,1).puzzle.view.kind,'welcome')
})

test('Every child keeps a badge and controls, and only a child and the parent see that child’s requests',()=>{
  const {state,rules,run,event} = createRoom()
  for (let i=1;i<badges.length;i++) rules.enqueue(state,player)
  assert.deepEqual(state.members,badges)
  assert.equal(rules.players(state).active,8)
  assert.equal(run(event({kind:'help'},7),7),true)
  const tv = rules.project(state,'tv')
  assert.equal(validChild(tv,'tv'),true)
  assert.equal(tv.pad,'watch')
  assert.deepEqual(tv.members,[])
  assert.equal(tv.reply,'')
  for(let seat=1;seat<=7;seat++) {
    const view = {...rules.project(state,seat),seat}
    assert.equal(validChild(view,seat),true)
    assert.equal(view.pad,'make')
    assert.equal(view.reply,seat===7?'help':'')
    assert.doesNotMatch(JSON.stringify(view),/deck|token|host-|guest-|model|undo|revisit|reports/)
    assert.equal(validChild({...view,puzzle:{...view.puzzle,answer:'secret'}},seat),false)
    assert.equal(validChild({...view,reports:{}},seat),false)
  }
  rules.remove(state,1)
  assert.equal(state.members[5],'Rocket')
  assert.equal(run(event({kind:'cell',index:1,marked:true},6),6),true)
  rules.enqueue(state,player)
  assert.equal(state.members[6],'Star')
  rules.remove(state,6)
  assert.equal(state.reports.Rocket,undefined)
  assert.equal(state.reports.Star,undefined)
})

test('Each guess stays private, persists during edits and clears on erase or a new problem',()=>{
  const {rules,state,run,event,current,next}=createRoom(start(initial,'add',6,'3-3'))
  rules.enqueue(state,player)
  const guess = (number:number,seat:number) => run(event({kind:'guess',number},seat),seat)
  assert.equal(guess(8,1),true)
  assert.equal(guess(2,2),true)
  const project=(seat:1|2|0|'tv')=>rules.project(state,seat)
  assert.equal(project(1).guess,8)
  assert.equal(project(1).pad,'retry')
  assert.equal(project(2).guess,2)
  assert.equal(project(2).pad,'retry')
  assert.equal(project(0).reports?.Star?.guess,8)
  assert.equal(project(0).reports?.Moon?.guess,2)
  for(const seat of [1,2,'tv'] as const) assert.equal('reports' in project(seat),false)
  assert.equal('guess' in project('tv'),false)
  assert.equal(run(event({kind:'cell',index:2,marked:true})),true)
  assert.equal(run(event({kind:'cell',index:2,marked:true},2),2),false)
  assert.equal(run(event({kind:'cell',index:1,marked:true},2),2),true)
  assert.equal(project(0).reports?.Star?.guess,8)
  assert.equal(project(0).reports?.Moon?.guess,2)
  assert.deepEqual(current(),{kind:'sum',start:3,plus:-3,added:6,building:true})
  assert.equal(run(event({kind:'cell',index:1,marked:false})),true)
  assert.equal(run(event({kind:'clearGuess'})),true)
  assert.equal(project(0).reports?.Star?.guess,undefined)
  assert.equal(project(0).reports?.Moon?.guess,2)
  assert.equal(guess(0,1),true)
  assert.equal(project(0).reports?.Star?.guess,0)
  assert.equal(project(0).reports?.Moon?.guess,2)
  for (const seat of [0,1,2,'tv'] as const) {
    const view = project(seat)
    assert.equal(view.pad,'watch')
    assert.deepEqual(view.puzzle.view,{kind:'sum',start:3,plus:-3,added:7,building:true,total:0})
    assert.equal(view.guess,seat === 1 ? 0 : seat === 2 ? 2 : undefined)
    if (seat !== 0) assert.equal('reports' in view,false)
  }
  assert.equal(guess(0,2),false)
  assert.equal(run(event({kind:'undo'})),false)
  const late = event({kind:'guess',number:0})
  next()
  assert.equal(run(late),false)
  assert.deepEqual(project(0).reports,{})
})

test('Child sound taps use the host’s groups only while a word is hidden', () => {
  const game = start(initial,'read',4,'shell')
  for (const index of [0,1,2,3,4]) {
    const input = {kind:'letter',index} as const
    assert.ok(validInput(input))
    const changed = childMove(game,input)!
    assert.deepEqual(snapshot(changed).view, {kind:'word',word:'shell',highlight:index<2 ? [0,2] : index===2 ? [2,3] : [3,5]})
  }
  let step = game
  for (const highlight of [[0,2],[2,3],[3,5],[0,5],[0,2]]) {
    step = childMove(step,{kind:'nextSound'})!
    assert.deepEqual(snapshot(step).view, {kind:'word',word:'shell',highlight})
  }
  for (const index of [-1,2.5,5]) assert.equal(childMove(game,{kind:'letter',index}), null)
  for (const input of [{kind:'letter',index:0,reveal:true},{kind:'nextSound',index:1},
    {kind:'letter',index:-1},{kind:'letter',index:10},{kind:'letter',index:'2'}]) {
    assert.equal(validInput(input), false)
  }
  const shown=play(game,{mode:'read',sound:-1,revealed:true,together:false})
  for (const other of [shown, start(initial,'name',0),start(initial,'make',0),start(initial,'add',0)]) {
    assert.equal(childMove(other,{kind:'letter',index:0}),null)
    assert.equal(childMove(other,{kind:'nextSound'}),null)
  }
})

test('A child can check a frame and compare correct layouts without editing the solved work',()=>{
  let game=start(initial,'make',2,'2')
  assert.equal(childMove(game,{kind:'compare'}),null)
  const input = (action:Input) => {
    assert.ok(validInput(action))
    game = childMove(game,action)!
    assert.ok(game)
  }
  input({kind:'cell',marked:true,index:9})
  input({kind:'check'})
  assert.equal(childMove(game,{kind:'check'}),game)
  input({kind:'cell',marked:true,index:3})
  input({kind:'check'})
  assert.equal(childMove(game,{kind:'check'}),null)
  assert.equal(childMove(game,{kind:'cell',marked:true,index:3}),null)
  assert.equal(childMove(game,{kind:'undo'}),null)
  input({kind:'compare'})
  assert.deepEqual(snapshot(game).view,{kind:'make',target:2,dots:33,checked:true})
  assert.equal(padFor(game),'watch')
  assert.equal(childMove(game,{kind:'compare'}),null)
  assert.equal(validInput({kind:'compare',dots:7}),false)
  assert.equal(padFor(childMove(start(initial,'make',2,'0'),{kind:'check'})!),'watch')
})

test('Crossing out and entering zero on a child device completes the shared card',()=>{
  let game=start(initial,'add',6,'3-3')
  for (const op of ['check','compare'] as const) assert.equal(childMove(game,{kind:op}),null)
  assert.equal(childMove(game,{kind:'cell',marked:true,index:3}),null)
  for (const index of [2,0,1]) game=childMove(game,{kind:'cell',marked:true,index})!
  const correct=childMove(game,{kind:'guess',number:0})!
  assert.equal(padFor(correct),'watch')
  assert.deepEqual(snapshot(correct).view,{kind:'sum',start:3,plus:-3,added:7,building:true,total:0})
})

test('Child guesses leave words, pictures and incorrect predictions hidden',()=>{
  for(const mode of ['name','read'] as const) {
    const game=start(initial,mode,2,mode==='name'?'dog':'cat')
    assert.equal(childMove(game,{kind:'help'}),game)
    assert.equal(childMove(game,{kind:'guess',number:6}),null)
    assert.equal(childMove(game,{kind:'cell',index:3,marked:true}),null)
  }
  const game=start(initial,'add',4,'8+3')
  const wrong=childMove(game,{kind:'guess',number:9})!
  for (const g of [game, wrong]) {
    assert.deepEqual(snapshot(g).view,snapshot(game).view)
    const moved=childMove(g,{kind:'cell',index:8,marked:true})!
    assert.deepEqual(snapshot(moved).view,{kind:'sum',start:8,plus:3,added:256,building:true})
    assert.deepEqual(snapshot(childMove(moved,{kind:'undo'})!).view,snapshot(game).view)
    const entered=childMove(moved,{kind:'guess',number:11})!
    assert.deepEqual(snapshot(entered).view,{kind:'sum',start:8,plus:3,added:1792,building:true,total:11})
    assert.equal(childMove(entered,{kind:'undo'}),null)
  }
})

test('A correct guest number finishes any math card, keeping shared marks and waiting for the host to advance',()=>{
  for (const [level,set] of levels.add.entries()) for (const item of set.items) {
    const [a,b] = operands(item)
    const game = start(initial,'add',level,item)
    const index = b < 0 ? 0 : a === 10 ? 19 : 9
    const marked = childMove(game,{kind:'cell',index,marked:true})!
    for (const before of [game,marked]) {
      const result = childMove(before,{kind:'guess',number:a+b})!
      assert.ok(validSave(result))
      const solved = snapshot(result)
      assert.ok(validSnapshot(solved))
      assert.equal(solved.roundId,before.roundId)
      assert.equal(solved.revision,before.revision+1)
      assert.ok(solved.view.kind === 'sum')
      assert.equal(solved.view.total,a+b)
      assert.equal(count(solved.view.added),Math.abs(b))
      if (before === marked) assert.ok(solved.view.added & (1 << index))
      assert.equal(padFor(result),'watch')
      assert.equal(childMove(result,{kind:'guess',number:a+b}),null)
    }
  }
})
