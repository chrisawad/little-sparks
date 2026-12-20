import { useState } from 'react'
import { Cloud, Flower2, Heart, Leaf, Moon, Rocket, Star } from 'lucide-react'
import { cleanCode, codePattern, type Badge } from './protocol.ts'

const icons = {Cloud, Flower:Flower2, Heart, Leaf, Moon, Rocket, Star}

export function SymbolBadge({name}:{name:Badge}) {
  const Icon = icons[name]
  return <span className="child-symbol" data-badge={name} aria-hidden="true"><Icon /></span>
}

export function JoinForm({initial='',join}:{initial?:string, join:(code:string)=>void}) {
  const [code,setCode] = useState(initial)
  const valid = codePattern.test(code)
  return <form className="room-entry" onSubmit={e=>{e.preventDefault(); if (valid) join(code)}}>
    <label htmlFor="family-code">Room code</label>
    <input id="family-code" placeholder="6 characters" autoCapitalize="characters" spellCheck={false}
      autoComplete="off" value={code} onChange={event=>setCode(cleanCode(event.currentTarget.value))} />
    <button className="primary" type="submit" disabled={!valid}>Join room</button>
  </form>
}
