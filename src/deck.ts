import type { ImageId } from './display.ts'

export type Activity = 'name' | 'read' | 'make' | 'add'
export type Card = {
  image: ImageId
  word: string
  also: string[]
  choice: string
  model: string
  action: string
  reading?: { sounds: string[], level: 'a' | 'u' | 'mixed' | 'sh', question: string }
}

// Kept out of both TV bundles. Each spelling is deliberately grouped by hand.
export const cards: Card[] = [
  {
    image: 'p01', word: 'cat', also: ['kitty', 'meow'], choice: 'A cat or a dog?',
    model: 'A cat! The cat says meow.', action: 'Can you stretch like a cat?',
    reading: { sounds: ['c', 'a', 't'], level: 'a', question: 'How does a cat ask for a snack?' },
  },
  {
    image: 'p02', word: 'dog', also: ['puppy', 'woof'], choice: 'A fish or a dog?',
    model: 'A dog! The dog says woof.', action: 'Can you wag an imaginary tail?',
    reading: { sounds: ['d', 'o', 'g'], level: 'mixed', question: 'What could you throw for a dog?' },
  },
  {
    image: 'p03', word: 'fish', also: ['fishy', 'goldfish'], choice: 'A fish or a bird?',
    model: 'An orange fish. Swish, swish!', action: 'Show me how a fish swims with your hands.',
    reading: { sounds: ['f', 'i', 'sh'], level: 'sh', question: 'Where could a fish live?' },
  },
  {
    image: 'p04', word: 'elephant', also: ['trunk', 'big ears'], choice: 'A mouse or an elephant?',
    model: 'An elephant with a long trunk!', action: 'Let’s make trunks with our arms.',
  },
  {
    image: 'p05', word: 'cup', also: ['mug', 'drink'], choice: 'A cup or a shoe?',
    model: 'A blue cup. I drink from a cup.', action: 'Find your cup or pretend to take a sip.',
    reading: { sounds: ['c', 'u', 'p'], level: 'u', question: 'What could you put in a cup?' },
  },
  {
    image: 'p06', word: 'ball', also: ['bounce', 'roll'], choice: 'A book or a ball?',
    model: 'A red ball! It can roll.', action: 'Roll a ball to each other.',
  },
  {
    image: 'p07', word: 'hat', also: ['cap', 'sun hat'], choice: 'A hat or a sock?',
    model: 'A yellow hat. It goes on my head.', action: 'Where would you put your hat?',
    reading: { sounds: ['h', 'a', 't'], level: 'a', question: 'When would you wear this hat?' },
  },
  {
    image: 'p08', word: 'map', also: ['paper', 'treasure map'], choice: 'A map or a ball?',
    model: 'A map! It shows the way.', action: 'Point the way to your room.',
    reading: { sounds: ['m', 'a', 'p'], level: 'a', question: 'Where would you go with this map?' },
  },
  {
    image: 'p09', word: 'sun', also: ['sunshine', 'sunny'], choice: 'The moon or the sun?',
    model: 'The yellow sun. It feels warm.', action: 'Reach up high and spread your fingers like rays.',
    reading: { sounds: ['s', 'u', 'n'], level: 'u', question: 'What can give you shade from the sun?' },
  },
  {
    image: 'p10', word: 'bus', also: ['school bus', 'beep'], choice: 'A bus or a boat?',
    model: 'A yellow bus. Beep, beep!', action: 'Turn a pretend steering wheel.',
    reading: { sounds: ['b', 'u', 's'], level: 'u', question: 'Who could ride on this bus?' },
  },
  {
    image: 'p11', word: 'pig', also: ['piggy', 'oink'], choice: 'A cow or a pig?',
    model: 'A pink pig. Oink, oink!', action: 'Let’s scrunch our noses and make a pig sound.',
    reading: { sounds: ['p', 'i', 'g'], level: 'mixed', question: 'Where might a pig like to roll?' },
  },
  {
    image: 'p12', word: 'hen', also: ['chicken', 'cluck'], choice: 'A hen or a horse?',
    model: 'A hen! This chicken says cluck.', action: 'Can you flap your wings?',
    reading: { sounds: ['h', 'e', 'n'], level: 'mixed', question: 'What might a hen lay in a nest?' },
  },
  {
    image: 'p13', word: 'ship', also: ['boat', 'cruise ship'], choice: 'A car or a ship?',
    model: 'A big ship. It floats on water.', action: 'Rock from side to side like a ship on the waves.',
    reading: { sounds: ['sh', 'i', 'p'], level: 'sh', question: 'How is a ship different from a bus?' },
  },
  {
    image: 'p14', word: 'shell', also: ['seashell'], choice: 'A shell or a spoon?',
    model: 'A pink shell from the sea.', action: 'Cup your hand by your ear and make a wave sound.',
    reading: { sounds: ['sh', 'e', 'll'], level: 'sh', question: 'Where might you find this shell?' },
  },
  {
    image: 'p15', word: 'dish', also: ['plate', 'bowl'], choice: 'A dish or a cup?',
    model: 'An empty dish. Let’s fill it!', action: 'Pretend to put a snack on the dish.',
    reading: { sounds: ['d', 'i', 'sh'], level: 'sh', question: 'What snack would fit on this dish?' },
  },
  {
    image: 'p16', word: 'brush', also: ['hairbrush', 'comb'], choice: 'A spoon or a brush?',
    model: 'A brush. It smooths my hair.', action: 'Show me how you brush your hair.',
    reading: { sounds: ['b', 'r', 'u', 'sh'], level: 'sh', question: 'Who could use this brush?' },
  },
  {
    image: 'p17', word: 'bat', also: ['wings'], choice: 'A bat or a cat?',
    model: 'A bat! It flies at night.', action: 'Spread your arms wide and flap slowly.',
    reading: { sounds: ['b', 'a', 't'], level: 'a', question: 'What helps a bat fly?' },
  },
  {
    image: 'p18', word: 'pot', also: ['pan', 'cooking pot'], choice: 'A pot or a shoe?',
    model: 'A red pot. The lid goes on top.', action: 'Stir some pretend soup.',
    reading: { sounds: ['p', 'o', 't'], level: 'mixed', question: 'What would you cook in a pot?' },
  },
  {
    image: 'p19', word: 'pen', also: ['write', 'draw'], choice: 'A key or a pen?',
    model: 'A blue pen. It makes a line.', action: 'Draw a big circle in the air with your finger.',
    reading: { sounds: ['p', 'e', 'n'], level: 'mixed', question: 'What would you draw with this pen?' },
  },
  {
    image: 'p20', word: 'fan', also: ['wind', 'spin'], choice: 'A fan or a clock?',
    model: 'A green fan. It blows cool air.', action: 'Fan your face with your hand.',
    reading: { sounds: ['f', 'a', 'n'], level: 'a', question: 'How does a fan feel on your face?' },
  },
]

export const byWord = new Map(cards.map(card => [card.word, card]))
export const activities = {
  name: { title: 'Name It', label: 'Say what you see', prompt: 'A point, a sound or a word all count. Give them time to respond.' },
  read: { title: 'Read It', label: 'Sound out words', prompt: 'Pick sounds your reader knows. Try the word before showing the picture.' },
  make: { title: 'Make the Number', label: 'Count and place dots', prompt: 'Tap any space to add a dot. Tap again to take it away. Any arrangement works.' },
  add: { title: 'Add It Up', label: 'Put numbers together', prompt: 'Make a prediction first. Then count on from the blue dots together.' },
} as const
export type Level = { label: string, hint: string, items: string[] }
const words = (choose: (card: Card) => boolean) => cards.filter(choose).map(c => c.word)
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String(i + from))
export const levels: Record<Activity, Level[]> = {
  name: [
    { label: 'Animals', hint: 'Pets, farm animals and more', items: ['dog', 'cat', 'fish', 'pig', 'hen', 'elephant', 'bat'] },
    { label: 'At home', hint: 'Things you can find or use', items: ['ball', 'cup', 'hat', 'brush', 'dish', 'pot', 'pen', 'fan'] },
    { label: 'All pictures', hint: 'Mix all 20 familiar pictures', items: words(() => true) },
  ],
  read: [
    { label: 'Short a', hint: 'Three sounds, as in “mat”', items: words(c => c.reading?.level === 'a') },
    { label: 'Short u', hint: 'Three sounds, as in “fun”', items: words(c => c.reading?.level === 'u') },
    { label: 'Mixed short vowels', hint: 'Three letters and three sounds', items: words(c => !!c.reading && c.reading.level !== 'sh') },
    { label: 'Words with sh', hint: 'Two letters, one sound', items: ['fish', 'ship', 'dish'] },
    { label: 'More with sh', hint: 'Includes ll and the br blend', items: words(c => c.reading?.level === 'sh') },
  ],
  make: [
    { label: '1 to 3', hint: 'Count a small group', items: range(1, 3) },
    { label: '1 to 5', hint: 'Explore a row of five', items: range(1, 5) },
    { label: '0 to 10', hint: 'From empty to full', items: range(0, 10) },
  ],
  add: [
    { label: 'One more', hint: 'Start small and add 1', items: ['2+1','3+1','4+1','1+1','5+1','6+1'] },
    { label: 'Within 10', hint: 'Count on by 2 or 3', items: ['6+3','4+2','5+3','3+2','7+2','2+3'] },
    { label: 'Make 10', hint: 'Fill the last spaces', items: ['7+3','8+2','9+1','6+4','5+5'] },
    { label: '10 plus more', hint: 'Start with a full frame', items: ['10+3','10+1','10+2','10+4','10+5'] },
    { label: 'Cross 10', hint: 'Fill ten, then count the rest', items: ['8+3','9+2','9+3','7+4','8+4','9+4'] },
  ],
}
