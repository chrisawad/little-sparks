// This module is shared with the receiver. Nothing here imports the private deck.
export const namespace = 'urn:x-cast:com.chrisawad.littlesparks.display'
export const previewPrefix = 'little-sparks.preview.v1.'
const imageIds = [
  'p01','p02','p03','p04','p05','p06','p07','p08','p09','p10',
  'p11','p12','p13','p14','p15','p16','p17','p18','p19','p20',
  'p21','p22','p23','p24','p25','p26','p27','p28','p29','p30',
  'p31','p32','p33','p34','p35','p36','p37','p38','p39','p40',
  'p41','p42','p43','p44','p45','p46','p47','p48','p49','p50',
  'p51','p52','p53','p54','p55','p56','p57','p58','p59','p60',
] as const
export type ImageId = typeof imageIds[number]
export type View =
  | { kind: 'welcome' | 'finish' }
  | { kind: 'picture', image: ImageId }
  | { kind: 'word', word: string, highlight?: [number, number] }
  | { kind: 'pair', image: ImageId, word: string }
  | { kind: 'make', target: number, dots: number, checked: boolean }
  | { kind: 'sum', start: number, plus: number, added: number, building: boolean, total?: number }
export type Snapshot = { type: 'view', version: 1, roundId: number, revision: number, view: View }

export function count(mask: number) {
  let n = 0
  for (let bits = mask >>> 0; bits; bits &= bits - 1) n++
  return n
}
export const filled = (size: number) => (1 << size) - 1
export const has = (mask: number, index: number) => (mask & (1 << index)) !== 0
export function validAdded(start: number, plus: number, added: number) {
  if (!integer(added, 0, filled(start + plus > 10 ? 20 : 10))) return false
  if (added & filled(start) || count(added) > plus) return false
  // A counter on the second frame must represent a quantity beyond ten.
  return added < 1024 || ((filled(start) | added) & 1023) === 1023
}

export function integer(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
}
export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && !!value && !Array.isArray(value)
}
const only = (value: Record<string, unknown>, ...keys: string[]) => Object.keys(value).every(k => keys.includes(k))
const word = (value: unknown): value is string => typeof value === 'string' && /^[a-z]{1,10}$/.test(value)
const image = (value: unknown) => imageIds.includes(value as ImageId)

function validView(v: unknown): v is View {
  if (!object(v)) return false
  switch (v.kind) {
    case 'welcome':
    case 'finish': return only(v, 'kind')
    case 'picture': return only(v, 'kind', 'image') && image(v.image)
    case 'pair': return only(v, 'kind', 'image', 'word') && image(v.image) && word(v.word)
    case 'word': {
      if (!only(v, 'kind', 'word', 'highlight') || !word(v.word)) return false
      const h = v.highlight
      return !('highlight' in v) || (Array.isArray(h) && h.length === 2 &&
        integer(h[0], 0, v.word.length - 1) && integer(h[1], h[0] + 1, v.word.length))
    }
    case 'make':
      return only(v, 'kind', 'target', 'dots', 'checked') &&
        integer(v.target, 0, 10) && integer(v.dots, 0, 1023) && typeof v.checked === 'boolean'
    case 'sum':
      return only(v, 'kind', 'start', 'plus', 'added', 'building', 'total') &&
        integer(v.start, 1, 10) && integer(v.plus, 1, 5) && integer(v.added, 0) &&
        validAdded(v.start, v.plus, v.added) && typeof v.building === 'boolean' &&
        (v.building || !v.added) && (!('total' in v) || (v.total === v.start + v.plus && count(v.added) === v.plus))
    default: return false
  }
}

export function validSnapshot(data: unknown): data is Snapshot {
  return object(data) && only(data, 'type', 'version', 'roundId', 'revision', 'view') &&
    data.type === 'view' && data.version === 1 && integer(data.roundId, 0) &&
    integer(data.revision, 0) && validView(data.view)
}

export function isNewer(next: Snapshot, previous?: Snapshot) {
  return !previous || next.roundId > previous.roundId ||
    (next.roundId === previous.roundId && next.revision > previous.revision)
}

// All transports use the same gate. Duplicate delivery on wake is harmless.
// A disconnected session starts with a blank slate, including its sequence.
export function displayGate(paint: (view: View | null) => void) {
  let previous: Snapshot | undefined
  return {
    receive(data: unknown) {
      if (!validSnapshot(data) || !isNewer(data, previous)) return
      previous = data
      paint(data.view)
    },
    clear() {
      previous = undefined
      paint(null)
    },
  }
}

export function equation(start: number, plus: number, total?: number) {
  if (total === undefined) return start + ' + ' + plus + ' = ?'
  const bridge = start < 10 && total > 10 ? '10 + ' + (total - 10) + ' = ' : ''
  return start + ' + ' + plus + ' = ' + bridge + total
}
