import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, initial, snapshot, start } from '../src/game.ts'
import { childMove, padFor } from '../src/family/moves.ts'
import { badges, player, validChild, type Command, type Input, type Turn } from '../src/family/protocol.ts'
import { roomRules } from '../src/family/rules.ts'

function createRoom() {
  let game = start(initial,'make',2,'6')
  const rules = roomRules({
    view:()=>snapshot(game),pad:()=>padFor(game),read:()=>null,save:()=>{},present:()=>true,connected:()=>true,
    input(action) {
      const next = childMove(game,action)
      if (!next) return false
      game = next
      return true
    },
  })
  const state = rules.start({type:'create',...player},player)
  const choose = (who: typeof badges[number]|null) => rules.act(state,0,{kind:'choose',who})
  const event = (input: Input): Turn => ({kind:'input',input,round:game.roundId,seq:state.seq+1,epoch:state.epoch})
  return {rules,state,choose,event,
    run:(cmd:Command,seat=1)=>rules.act(state,seat,cmd),
    current:()=>snapshot(game).view,
    next() { game = advance(game);rules.act(state,0,{kind:'refresh'}) },
  }
}

test('Private room rejects out-of-turn, replayed, stale and parent-only moves',()=>{
  const {state,rules,choose,run,event,current,next} = createRoom()
  rules.enqueue(state,player)
  const tap = () => event({kind:'cell',index:4})
  assert.equal(run(tap()),false)
  assert.equal(choose('Star'),true)
  assert.equal(run(tap(),2),false)
  for(const invalid of [
    {kind:'choose',who:'Moon'}, {kind:'end'}, {kind:'refresh'}, {kind:'reveal'},
    {...tap(),input:{kind:'ready',answer:'x'}}, {...tap(),input:{kind:'cell',index:10}},
    {...tap(),input:{kind:'guess',number:8}}, {...tap(),seq:NaN}, null,
  ]) assert.equal(run(invalid as Command),false)
  const one = tap()
  assert.equal(run(one),true)
  assert.equal(run(one),false)
  assert.deepEqual(current(),{kind:'make',target:6,dots:16,checked:false})
  const late = tap()
  choose('Moon')
  choose('Star')
  assert.equal(run(late),false)
  const outdated = tap()
  next()
  assert.equal(run(outdated),false)
  assert.equal(run(tap()),true)
  assert.equal(choose('Leaf'),false)
  assert.equal(run({kind:'end'},0),true)
  assert.equal(run(tap()),false)
  assert.equal(rules.project(state,1).puzzle.view.kind,'welcome')
})

test('Each child keeps its badge, only the selected child has controls, and credentials stay private',()=>{
  const {state,rules,choose,run,event} = createRoom()
  for (let i=1;i<badges.length;i++) rules.enqueue(state,player)
  assert.deepEqual(state.members,badges)
  assert.equal(rules.players(state).active,8)
  choose('Rocket')
  assert.equal(run(event({kind:'help'}),7),true)
  const tv = rules.project(state,'tv')
  assert.equal(validChild(tv,'tv'),true)
  assert.equal(tv.pad,'watch')
  assert.deepEqual(tv.members,[])
  assert.equal(tv.reply,'')
  assert.equal(tv.turn,null)
  for(let seat=1;seat<=7;seat++) {
    const view = {...rules.project(state,seat),seat}
    assert.equal(validChild(view,seat),true)
    assert.equal(view.pad,seat===7?'make':'watch')
    assert.equal(view.reply,seat===7?'help':'')
    assert.doesNotMatch(JSON.stringify(view),/deck|token|host-|guest-|model|undo|revisit/)
    assert.equal(validChild({...view,puzzle:{...view.puzzle,answer:'secret'}},seat),false)
    assert.equal(validChild({...view,pad:'make'},seat),seat===7)
  }
  rules.remove(state,1)
  assert.equal(state.turn,'Rocket')
  assert.equal(run(event({kind:'cell',index:1}),6),true)
  rules.enqueue(state,player)
  assert.equal(state.members[6],'Star')
  rules.remove(state,6)
  assert.equal(state.turn,null)
  assert.equal(run(event({kind:'cell',index:1}),6),false)
})

test('Child moves cannot reveal a word, a picture, or the answer to an addition',()=>{
  for(const mode of ['name','read'] as const) {
    const game=start(initial,mode,2,mode==='name'?'dog':'cat')
    assert.equal(childMove(game,{kind:'help'}),game)
    assert.equal(childMove(game,{kind:'ready'}),game)
    assert.equal(childMove(game,{kind:'guess',number:6}),null)
    assert.equal(childMove(game,{kind:'cell',index:3}),null)
  }
  const game=start(initial,'add',4,'8+3')
  assert.equal(childMove(game,{kind:'help'}),null)
  const spoken=childMove(game,{kind:'ready'})!
  assert.equal(padFor(spoken),'build')
  assert.deepEqual(snapshot(spoken).view,snapshot(game).view)
  const wrong=childMove(game,{kind:'guess',number:9})!
  const right=childMove(wrong,{kind:'guess',number:11})!
  assert.equal(padFor(wrong),'retry')
  assert.equal(padFor(right),'build')
  assert.deepEqual(snapshot(wrong).view,snapshot(game).view)
  assert.deepEqual(snapshot(right).view,snapshot(game).view)
  for (const g of [game, spoken, wrong, right]) {
    const moved=childMove(g,{kind:'cell',index:8})!
    assert.deepEqual(snapshot(moved).view,{kind:'sum',start:8,plus:3,added:256,building:true})
    const entered=childMove(moved,{kind:'guess',number:11})!
    assert.deepEqual(snapshot(entered).view,snapshot(moved).view)
    assert.deepEqual(snapshot(childMove(entered,{kind:'undo'})!).view,snapshot(game).view)
  }
})
