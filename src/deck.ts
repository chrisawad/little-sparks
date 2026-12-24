import type { ImageId } from './display.ts'
import { moreAnimals, moreFood } from './name-animals-food.ts'
import { moreHome, moreVehicles, moreOutside } from './name-home-outside.ts'
import { clothes, playtime, seaAnimals, nature } from './name-play-nature.ts'

export type Activity = 'name' | 'read' | 'abc' | 'blocks' | 'make' | 'add'
const vowels = ['a', 'e', 'i', 'o', 'u'] as const
type ShortVowel = typeof vowels[number]
export type Card = {
  image: ImageId
  word: string
  also: string[]
  choice: string
  model: string
  action: string
  reading?: { sounds: string[], level: ShortVowel | 'sh' | 'ck' | 'double' | 'blend', question: string }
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
    reading: { sounds: ['d', 'o', 'g'], level: 'o', question: 'What could you throw for a dog?' },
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
    reading: { sounds: ['b', 'a', 'll'], level: 'double', question: 'Where could you roll a ball?' },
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
    reading: { sounds: ['p', 'i', 'g'], level: 'i', question: 'Where might a pig like to roll?' },
  },
  {
    image: 'p12', word: 'hen', also: ['chicken', 'cluck'], choice: 'A hen or a horse?',
    model: 'A hen! This chicken says cluck.', action: 'Can you flap your wings?',
    reading: { sounds: ['h', 'e', 'n'], level: 'e', question: 'What might a hen lay in a nest?' },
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
    image: 'p15', word: 'dish', also: ['plate', 'dinner plate'], choice: 'A dish or a cup?',
    model: 'A plate! A plate is a kind of dish.', action: 'Pretend to put a snack on the dish.',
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
    reading: { sounds: ['p', 'o', 't'], level: 'o', question: 'What would you cook in a pot?' },
  },
  {
    image: 'p19', word: 'pen', also: ['write', 'draw'], choice: 'A key or a pen?',
    model: 'A blue pen. It makes a line.', action: 'Draw a big circle in the air with your finger.',
    reading: { sounds: ['p', 'e', 'n'], level: 'e', question: 'What would you draw with this pen?' },
  },
  {
    image: 'p20', word: 'fan', also: ['wind', 'spin'], choice: 'A fan or a clock?',
    model: 'A green fan. It blows cool air.', action: 'Fan your face with your hand.',
    reading: { sounds: ['f', 'a', 'n'], level: 'a', question: 'How does a fan feel on your face?' },
  },
  {
    image: 'p21', word: 'duck', also: ['ducky', 'quack'], choice: 'A duck or a cat?',
    model: 'A little duck. Quack, quack!', action: 'Open and close your hand like a duck’s beak.',
    reading: { sounds: ['d', 'u', 'ck'], level: 'ck', question: 'Where could a duck swim?' },
  },
  {
    image: 'p22', word: 'cow', also: ['moo', 'moo cow'], choice: 'A horse or a cow?',
    model: 'A cow with spots. Moo!', action: 'Can we make a long, low moo together?',
  },
  {
    image: 'p23', word: 'horse', also: ['pony', 'neigh'], choice: 'A horse or a pig?',
    model: 'A horse! Clip-clop, clip-clop.', action: 'Tap your knees like a horse taking steps.',
  },
  {
    image: 'p24', word: 'rabbit', also: ['bunny', 'hop'], choice: 'A dog or a rabbit?',
    model: 'A rabbit with long ears!', action: 'Hold your hands up like bunny ears.',
  },
  {
    image: 'p25', word: 'frog', also: ['ribbit', 'hop'], choice: 'A frog or a fish?',
    model: 'A green frog. Ribbit!', action: 'Make your hand hop from knee to knee.',
    reading: { sounds: ['f', 'r', 'o', 'g'], level: 'blend', question: 'How does a frog get around?' },
  },
  {
    image: 'p26', word: 'turtle', also: ['tortoise', 'shell'], choice: 'A duck or a turtle?',
    model: 'A turtle in a shell.', action: 'Hide your thumb in your fist, then peek it out.',
  },
  {
    image: 'p27', word: 'monkey', also: ['ooh ooh', 'tail'], choice: 'A monkey or a lion?',
    model: 'A monkey with a curly tail!', action: 'Trace a curl in the air with your finger.',
  },
  {
    image: 'p28', word: 'lion', also: ['roar', 'big cat'], choice: 'A rabbit or a lion?',
    model: 'A lion with a fluffy mane. Roar!', action: 'Put your hands around your face like a mane.',
  },
  {
    image: 'p29', word: 'apple', also: ['red', 'crunch'], choice: 'An apple or a banana?',
    model: 'A red apple. Crunch!', action: 'Pretend to pick an apple from a tree.',
  },
  {
    image: 'p30', word: 'banana', also: ['nana', 'yellow'], choice: 'A carrot or a banana?',
    model: 'A yellow banana. Let’s peel it!', action: 'Pretend to pull the peel down one strip at a time.',
  },
  {
    image: 'p31', word: 'strawberry', also: ['berry', 'red'], choice: 'A strawberry or an egg?',
    model: 'A strawberry with tiny seeds.', action: 'Point to a seed, then find the green leaves.',
  },
  {
    image: 'p32', word: 'carrot', also: ['orange', 'crunch'], choice: 'An apple or a carrot?',
    model: 'A carrot! It grows in the ground.', action: 'Let’s tug a pretend carrot out of the dirt.',
  },
  {
    image: 'p33', word: 'bread', also: ['toast', 'loaf'], choice: 'Bread or cheese?',
    model: 'A loaf of bread. Let’s make toast!', action: 'Pretend to spread butter on your toast.',
  },
  {
    image: 'p34', word: 'egg', also: ['yolk', 'egg white'], choice: 'A banana or an egg?',
    model: 'An egg with a yellow middle.', action: 'Can you point to the yellow part?',
    reading: { sounds: ['e', 'gg'], level: 'double', question: 'What animal might lay an egg?' },
  },
  {
    image: 'p35', word: 'cheese', also: ['cheesy', 'holes'], choice: 'Cheese or bread?',
    model: 'A piece of cheese with holes!', action: 'Make a little hole with your finger and thumb.',
  },
  {
    image: 'p36', word: 'pizza', also: ['slice', 'cheese'], choice: 'A carrot or pizza?',
    model: 'A slice of pizza. It’s still hot!', action: 'Blow gently to cool the pizza.',
  },
  {
    image: 'p37', word: 'car', also: ['vroom', 'beep'], choice: 'A car or a train?',
    model: 'A red car. Vroom!', action: 'Pretend to drive, then stop at a red light.',
  },
  {
    image: 'p38', word: 'train', also: ['choo-choo', 'engine'], choice: 'A bus or a train?',
    model: 'A train. Chug, chug, choo-choo!', action: 'Move your elbows in circles like train wheels.',
  },
  {
    image: 'p39', word: 'airplane', also: ['plane', 'whoosh'], choice: 'An airplane or a boat?',
    model: 'An airplane. Up it goes!', action: 'Stretch your arms out and tilt your wings.',
  },
  {
    image: 'p40', word: 'truck', also: ['dump truck', 'beep'], choice: 'A car or a truck?',
    model: 'A dump truck. Up goes the back!', action: 'Tip your hands to dump out pretend sand.',
    reading: { sounds: ['t', 'r', 'u', 'ck'], level: 'ck', question: 'What could a dump truck carry?' },
  },
  {
    image: 'p41', word: 'shoe', also: ['sneaker', 'foot'], choice: 'A shoe or a hat?',
    model: 'A blue shoe. It goes on your foot.', action: 'Can you find one of your shoes?',
  },
  {
    image: 'p42', word: 'sock', also: ['socks', 'foot'], choice: 'A cup or a sock?',
    model: 'A striped sock for your toes.', action: 'Wiggle your toes, then pretend to pull on a sock.',
    reading: { sounds: ['s', 'o', 'ck'], level: 'ck', question: 'Where is the other sock?' },
  },
  {
    image: 'p43', word: 'teddy', also: ['bear', 'teddy bear'], choice: 'A teddy or a ball?',
    model: 'A soft teddy bear. Time for a hug!', action: 'Hug a favorite toy or give yourself a squeeze.',
  },
  {
    image: 'p44', word: 'book', also: ['story', 'pages'], choice: 'A shoe or a book?',
    model: 'An open book. Let’s read!', action: 'Bring a favorite book and turn a page together.',
  },
  {
    image: 'p45', word: 'bag', also: ['backpack', 'school bag'], choice: 'A bag or a book?',
    model: 'A red bag with a blue pocket.', action: 'Pretend to zip the pocket shut.',
    reading: { sounds: ['b', 'a', 'g'], level: 'a', question: 'What would you put in this bag?' },
  },
  {
    image: 'p46', word: 'jam', also: ['jelly', 'strawberry'], choice: 'Honey or jam?',
    model: 'Strawberry jam. It’s sticky!', action: 'Pretend your fingers are stuck together.',
    reading: { sounds: ['j', 'a', 'm'], level: 'a', question: 'What could you spread jam on?' },
  },
  {
    image: 'p47', word: 'bed', also: ['sleep', 'night-night'], choice: 'A bed or a chair?',
    model: 'A cozy bed with a blue blanket.', action: 'Rest your head on your hands.',
    reading: { sounds: ['b', 'e', 'd'], level: 'e', question: 'What do you like to cuddle in bed?' },
  },
  {
    image: 'p48', word: 'net', also: ['catch', 'butterfly net'], choice: 'A spoon or a net?',
    model: 'A net for catching things.', action: 'Sweep a pretend net through the air.',
    reading: { sounds: ['n', 'e', 't'], level: 'e', question: 'What could slip through a net?' },
  },
  {
    image: 'p49', word: 'bib', also: ['baby', 'eat'], choice: 'A bib or a sock?',
    model: 'A bib catches little spills.', action: 'Pat your chest where a bib goes.',
    reading: { sounds: ['b', 'i', 'b'], level: 'i', question: 'Why might a baby wear a bib?' },
  },
  {
    image: 'p50', word: 'pin', also: ['needle', 'point'], choice: 'A pen or a pin?',
    model: 'A pin with a tiny point.', action: 'Point to the red circle in the picture.',
    reading: { sounds: ['p', 'i', 'n'], level: 'i', question: 'Which end of this pin is round?' },
  },
  {
    image: 'p51', word: 'log', also: ['wood', 'tree'], choice: 'A log or a rock?',
    model: 'A log. It’s part of a tree!', action: 'Roll your arms like a rolling log.',
    reading: { sounds: ['l', 'o', 'g'], level: 'o', question: 'What might live under a log?' },
  },
  {
    image: 'p52', word: 'mop', also: ['clean', 'swish'], choice: 'A brush or a mop?',
    model: 'A mop for cleaning the floor.', action: 'Pretend to mop from side to side.',
    reading: { sounds: ['m', 'o', 'p'], level: 'o', question: 'When might you need a mop?' },
  },
  {
    image: 'p53', word: 'bug', also: ['ladybug', 'beetle'], choice: 'A bug or a bird?',
    model: 'A ladybug! A little bug with spots.', action: 'Walk two fingers along your arm.',
    reading: { sounds: ['b', 'u', 'g'], level: 'u', question: 'Where could this bug hide?' },
  },
  {
    image: 'p54', word: 'rug', also: ['carpet', 'mat'], choice: 'A towel or a rug?',
    model: 'A red rug on the floor.', action: 'Find a rug or point to the floor.',
    reading: { sounds: ['r', 'u', 'g'], level: 'u', question: 'What colors can you spot on the rug?' },
  },
  {
    image: 'p55', word: 'tub', also: ['bath', 'bathtub'], choice: 'A tub or a cup?',
    model: 'A tub full of bubbles!', action: 'Pretend to pop a bubble with your finger.',
    reading: { sounds: ['t', 'u', 'b'], level: 'u', question: 'What would float in a tub?' },
  },
  {
    image: 'p56', word: 'van', also: ['car', 'truck'], choice: 'A bus or a van?',
    model: 'A blue van. Let’s load it up!', action: 'Lift a pretend box into the van.',
    reading: { sounds: ['v', 'a', 'n'], level: 'a', question: 'What could this van deliver?' },
  },
  {
    image: 'p57', word: 'bell', also: ['ding', 'ring'], choice: 'A bell or a drum?',
    model: 'A bell. Ding, ding!', action: 'Shake a pretend bell and listen for my ding.',
    reading: { sounds: ['b', 'e', 'll'], level: 'double', question: 'Where might you hear a bell?' },
  },
  {
    image: 'p58', word: 'hill', also: ['mountain', 'up'], choice: 'A tree or a hill?',
    model: 'A hill with a path to the top.', action: 'Walk two fingers up your arm like a hill.',
    reading: { sounds: ['h', 'i', 'll'], level: 'double', question: 'What would a ball do on this hill?' },
  },
  {
    image: 'p59', word: 'lock', also: ['key', 'padlock'], choice: 'A lock or a bell?',
    model: 'A blue lock. Click!', action: 'Make a loop with your fingers and snap it shut.',
    reading: { sounds: ['l', 'o', 'ck'], level: 'ck', question: 'What might open this lock?' },
  },
  {
    image: 'p60', word: 'rock', also: ['stone', 'pebble'], choice: 'A log or a rock?',
    model: 'A gray rock. It looks heavy!', action: 'Pretend to lift a heavy rock with both hands.',
    reading: { sounds: ['r', 'o', 'ck'], level: 'ck', question: 'What would happen if a rock fell in water?' },
  },
  ...moreAnimals, ...moreFood, ...moreHome, ...moreVehicles, ...moreOutside,
  ...clothes, ...playtime, ...seaAnimals, ...nature,
]

export const byWord = new Map(cards.map(card => [card.word, card]))
// Four pictures belong only to ABC. Keep the naming and reading decks intact.
const examples: (string | Pick<Card, 'word' | 'image'>)[] = [
  'apple', 'ball', 'cat', 'dog', 'elephant', 'fish', 'goat', 'hat',
  {word:'igloo', image:'p181'}, 'jam', 'kite', 'lion', 'moon', 'nest', 'octopus', 'pig',
  {word:'queen', image:'p182'}, 'rabbit', 'sun', 'turtle', {word:'umbrella', image:'p183'},
  'van', 'whale', {word:'xylophone', image:'p184'}, 'yogurt', 'zebra',
]
export const alphabet = new Map<string, Pick<Card, 'word' | 'image'>>(examples.map(example => {
  const card = typeof example === 'string' ? byWord.get(example)! : example
  return [card.word[0], { word: card.word, image: card.image }]
}))
export const activities = {
  name: { title: 'Name It', label: 'Say what you see', prompt: 'A point, a sound or a word all count. Play until you tap Finish.' },
  read: { title: 'Read It', label: 'Sound out words', prompt: 'Pick sounds your reader knows.' },
  abc: { title: 'ABC', label: 'Meet the letters', prompt: 'Find the big and little letters. Tap the picture to see the word.' },
  blocks: { title: 'Number Blocks', label: 'Count the blocks', prompt: 'Point to the number and count the blocks together. Tap once to move on.' },
  make: { title: 'Make the Number', label: 'Count and place dots', prompt: 'Tap or drag to add dots. Tap a dot to remove it. Any arrangement works.' },
  add: { title: 'Add It Up', label: 'Add and subtract', prompt: 'Tap or drag to add diamonds. Type your answer or say it aloud.' },
} as const
export type Level = { label: string, hint: string, items: string[], letters?: string, vowel?: ShortVowel, operation?: Operation, dice?: true }
const names = (group: Card[]) => group.map(c => c.word)
const words = (choose: (card: Card) => boolean) => names(cards.filter(choose))
const readingWords = words(c => !!c.reading)
const shortVowel = (vowel: ShortVowel): Level => ({
  label: 'Short ' + vowel, hint: '', vowel, letters: vowel, items: words(c => c.reading?.level === vowel),
})
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String(i + from))
export const operations = ['addition', 'subtraction', 'mixed'] as const
export type Operation = typeof operations[number]
const addition: Level[] = [
  { label: 'One more', hint: 'Start small and add 1', items: ['2+1','3+1','4+1','1+1','5+1','6+1'] },
  { label: 'Within 10', hint: 'Count on by 2 or 3', items: ['6+3','4+2','5+3','3+2','7+2','2+3'] },
  { label: 'Make 10', hint: 'Fill the last spaces', items: ['7+3','8+2','9+1','6+4','5+5'] },
  { label: '10 plus more', hint: 'Start with a full frame', items: ['10+3','10+1','10+2','10+4','10+5'] },
  { label: 'Cross 10', hint: 'Fill ten, then count the rest', items: ['8+3','9+2','9+3','7+4','8+4','9+4'] },
]
const subtraction: Level[] = [
  { label: 'One less', hint: 'Take away 1', items: ['3-1','2-1','4-1','1-1','5-1','6-1'] },
  { label: 'Within 10', hint: 'Take away 2 or 3', items: ['6-2','8-3','5-2','7-3','9-2','3-3'] },
  { label: 'From 10', hint: 'Start with a full frame', items: ['10-3','10-2','10-1','10-4','10-5'] },
  { label: 'Back to 10', hint: 'Leave one full frame', items: ['13-3','11-1','12-2','14-4','15-5'] },
  { label: 'Cross 10', hint: 'Count back past ten', items: ['11-3','11-2','12-3','11-4','12-4','13-4'] },
]
const mixed = addition.map(({items}, i): Level => ({
  label: ['One more or less', 'Within 10', 'Make or break 10', '10 to 15', 'Cross 10'][i],
  hint: ['Add or take away 1', 'Try both signs', 'Start or finish at ten', 'Use two frames', 'Go both ways past ten'][i],
  items: [...items, ...subtraction[i].items],
}))

export const levels: Record<Activity, Level[]> = {
  name: [
    { label: 'Animals', hint: 'Pets, farm and wild animals', items: [
      'dog', 'cat', 'fish', 'pig', 'hen', 'elephant', 'bat', 'duck', 'cow', 'horse', 'rabbit', 'frog', 'turtle', 'monkey', 'lion', 'bug',
      ...names(moreAnimals),
    ] },
    { label: 'At home', hint: 'Everyday things', items: [
      'ball', 'cup', 'hat', 'brush', 'dish', 'pot', 'pen', 'fan', 'shoe', 'sock', 'teddy', 'book',
      'bag', 'bed', 'bib', 'pin', 'mop', 'rug', 'tub', 'bell', 'lock',
      ...names(moreHome),
    ] },
    { label: 'All pictures', hint: `Mix all ${cards.length} pictures`, items: names(cards) },
    { label: 'Food', hint: 'Fruit, snacks and more', items: [
      'apple', 'banana', 'strawberry', 'carrot', 'bread', 'egg', 'cheese', 'pizza', 'jam',
      ...names(moreFood),
    ] },
    { label: 'Things that go', hint: 'Land, sea and sky', items: [
      'bus', 'ship', 'car', 'train', 'airplane', 'truck', 'van',
      ...names(moreVehicles),
    ] },
    { label: 'Outside', hint: 'Nature and exploring', items: [
      'map', 'sun', 'shell', 'net', 'log', 'hill', 'rock',
      ...names(moreOutside), ...names(nature),
    ] },
    { label: 'Clothes', hint: 'Getting dressed', items: names(clothes) },
    { label: 'Playtime', hint: 'Toys, art and music', items: names(playtime) },
    { label: 'Sea animals', hint: 'Life in the ocean', items: names(seaAnimals) },
  ],
  // Saved cards refer to level numbers, so append new groups after the original five.
  read: [
    shortVowel('a'),
    shortVowel('u'),
    { label: 'Mixed short vowels', hint: 'Three letters and three sounds', letters: 'ae',
      items: words(c => vowels.some(vowel => c.reading?.level === vowel)) },
    { label: 'Words with sh', hint: 'One sound for sh', letters: 'sh', items: ['fish', 'ship', 'dish'] },
    { label: 'More with sh', hint: 'Add ll and br', letters: 'sh', items: words(c => c.reading?.level === 'sh') },
    shortVowel('e'),
    shortVowel('i'),
    shortVowel('o'),
    { label: 'Words with ck', hint: 'One sound at the end', letters: 'ck', items: words(c => c.reading?.level === 'ck') },
    { label: 'Double letters', hint: 'Try ll and gg', letters: 'll', items: words(c => c.reading?.level === 'double') },
    { label: 'Starting blends', hint: 'Try fr, br and tr', letters: 'fr', items: ['frog','brush','truck'] },
    { label: 'All words', hint: `Mix all ${readingWords.length} words`, letters: 'az', items: readingWords },
  ],
  abc: [
    { label: 'A to Z', hint: 'In order', items: [...alphabet.keys()] },
    { label: 'Mix it up', hint: 'In a different order', items: [...alphabet.keys()] },
  ],
  blocks: [
    { label: '1 to 10', hint: 'In order', items: range(1, 10) },
    { label: 'Mix it up', hint: 'In a different order', items: range(1, 10) },
    { label: '1 to 12', hint: 'In order', items: range(1, 12), dice: true },
    { label: 'Mix it up', hint: 'In a different order', items: range(1, 12), dice: true },
  ],
  make: [
    { label: '1 to 3', hint: 'Count a small group', items: range(1, 3) },
    { label: '1 to 5', hint: 'Explore a row of five', items: range(1, 5) },
    { label: '0 to 10', hint: 'From empty to full', items: range(0, 10) },
  ],
  // Keep the original addition indexes so existing saved cards still resume.
  add: operations.flatMap(operation =>
    ({addition, subtraction, mixed})[operation].map(level => ({...level, operation}))),
}
