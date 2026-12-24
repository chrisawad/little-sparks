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
  'p61','p62','p63','p64','p65','p66','p67','p68','p69','p70',
  'p71','p72','p73','p74','p75','p76','p77','p78','p79','p80',
  'p81','p82','p83','p84','p85','p86','p87','p88','p89','p90',
  'p91','p92','p93','p94','p95','p96','p97','p98','p99','p100',
  'p101','p102','p103','p104','p105','p106','p107','p108','p109','p110',
  'p111','p112','p113','p114','p115','p116','p117','p118','p119','p120',
  'p121','p122','p123','p124','p125','p126','p127','p128','p129','p130',
  'p131','p132','p133','p134','p135','p136','p137','p138','p139','p140',
  'p141','p142','p143','p144','p145','p146','p147','p148','p149','p150',
  'p151','p152','p153','p154','p155','p156','p157','p158','p159','p160',
  'p161','p162','p163','p164','p165','p166','p167','p168','p169','p170',
  'p171','p172','p173','p174','p175','p176','p177','p178','p179','p180',
  'p181','p182','p183','p184',
] as const
export type ImageId = typeof imageIds[number]
export type View =
  | { kind: 'welcome' | 'finish' }
  | { kind: 'abc', letter: string, image: ImageId, word?: string }
  | { kind: 'blocks', number: number, dice?: true, hideNumber?: true }
  | { kind: 'picture', image: ImageId }
  | { kind: 'word', word: string, highlight?: [number, number] }
  | { kind: 'pair', image: ImageId, word: string }
  | { kind: 'make', target: number, dots: number, checked: boolean }
  // A negative plus means take away. The mask then marks crossed-out dots.
  | { kind: 'sum', start: number, plus: number, added: number, building: boolean, total?: number }
export type Snapshot = { type: 'view', version: 1, roundId: number, revision: number, view: View }

// A joined screen only knows the current word. These are the digraphs and
// doubled consonants in our starting sets. Every card is checked against its
// teaching notes so adding a new sound can't silently split a group here.
export function readingParts(word: string) {
  return word.match(/sh|ck|ll|gg|./g) ?? []
}

export function count(mask: number) {
  let n = 0
  for (let bits = mask >>> 0; bits; bits &= bits - 1) n++
  return n
}
export const filled = (size: number) => (1 << size) - 1
export const has = (mask: number, index: number) => (mask & (1 << index)) !== 0

// A different way is a pair of equal rows. Keep a child's own matching
// columns, even if the pairs are spread apart or start on the right.
export function pairedRows(dots: number) {
  const n = count(dots)
  if (n % 2 || (dots & 31) === (dots >> 5)) return null
  const row = filled(n / 2)
  return row | (row << 5)
}
// Answers are at most 15. Leave the tens digit alone until the units arrive.
export const needsDigit = (guess: string, a: number, b: number) => guess === '1' && a + b >= 10

export function validMarkers(start: number, plus: number, added: number) {
  if (plus < 0) {
    return integer(start, 1, 15) && integer(plus, -Math.min(5,start), -1) &&
      integer(added, 0, filled(start)) && count(added) <= -plus
  }
  if (!integer(start, 1, 10) || !integer(plus, 1, 5) || !integer(added, 0, filled(start + plus > 10 ? 20 : 10))) return false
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
    case 'blocks':
      return only(v, 'kind', 'number', 'dice', 'hideNumber') && (!('dice' in v) || v.dice === true) &&
        (!('hideNumber' in v) || v.hideNumber === true) &&
        integer(v.number, 1, v.dice ? 12 : 10)
    case 'abc':
      return only(v, 'kind', 'letter', 'image', 'word') && image(v.image) &&
        typeof v.letter === 'string' && /^[a-z]$/.test(v.letter) &&
        (!('word' in v) || (word(v.word) && v.word.startsWith(v.letter)))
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
        integer(v.start, 1, 15) && integer(v.plus, -5, 5) && integer(v.added, 0) &&
        validMarkers(v.start, v.plus, v.added) && typeof v.building === 'boolean' &&
        (v.building || !v.added) && (!('total' in v) || (v.total === v.start + v.plus && count(v.added) === Math.abs(v.plus)))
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
      paint(data.view)
      previous = data
    },
    current: () => previous,
    clear() {
      previous = undefined
      paint(null)
    },
  }
}

export function problem(start: number, plus: number) {
  return start + (plus < 0 ? ' − ' : ' + ') + Math.abs(plus)
}

export function equation(start: number, plus: number, total?: number) {
  const expression = problem(start, plus) + ' = '
  if (total === undefined) return expression + '?'
  const crossTen = (start < 10 && total > 10) || (start > 10 && total < 10)
  return expression + (crossTen ? problem(10, total - 10) + ' = ' : '') + total
}
