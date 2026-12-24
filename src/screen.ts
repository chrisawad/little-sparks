import { count, displayGate, equation, filled, has, readingParts, type ImageId, type View } from './display.ts'

function element(tag: string, className: string, text?: string) {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function picture(id: ImageId, word?: string) {
  const img = new Image()
  img.className = 'object'
  img.alt = word ?? 'Mystery picture'
  img.width = img.height = 627
  img.src = './art/' + id + '.webp'
  img.onerror = () => {
    // Only touch this instance, never the screen that may have moved on.
    img.replaceWith(element('span', 'missing', 'Picture unavailable'))
  }
  return img
}
function word(text: string, highlight?: [number, number]) {
  const node = element('span', 'print' + (text.length > 5 ? ' long' : ''))
  if (!highlight) node.textContent = text
  else {
    const [from, to] = highlight
    node.append(text.slice(0, from), element('mark', 'sound', text.slice(from, to)), text.slice(to))
  }
  return node
}
function soundLine(text: string, highlight?: [number, number]) {
  const line = element('span', 'sound-parts')
  let start = 0
  for (const part of readingParts(text)) {
    if (start) line.append(' · ')
    const selected = highlight && start >= highlight[0] && start < highlight[1]
    line.append(element('span', selected ? 'current' : '', part))
    start += part.length
  }
  return line
}
function frame(blue: number, added: number, offset = 0, removed = 0) {
  const node = element('div', 'ten-frame')
  node.setAttribute('role', 'img')
  const cells = []
  for (let i = offset; i < offset + 10; i++) {
    const kind = has(removed, i) ? 'crossed' : has(blue, i) ? 'dot' : has(added, i) ? 'diamond' : 'empty'
    cells.push(kind === 'crossed' ? 'crossed-out dot' : kind)
    const tile = element('span', 'cell')
    if (kind !== 'empty') tile.append(element('span', kind))
    node.append(tile)
  }
  node.setAttribute('aria-label', 'Ten-frame. Top row, ' + cells.slice(0,5).join(', ') +
    '. Bottom row, ' + cells.slice(5).join(', ') + '.')
  return node
}

function diceFaces(total: number, hideNumber = false) {
  const faces = element('span','dice-faces')
  const positions = [[], [5], [1,9], [1,5,9], [1,3,7,9], [1,3,5,7,9], [1,3,4,6,7,9]]
  for (let start = 0; start < total; start += 6) {
    const value = Math.min(total - start, 6)
    const die = element('span', 'die')
    die.setAttribute('role','img')
    die.setAttribute('aria-label',hideNumber ? 'Dots to count' : 'Die showing ' + value)
    for (const spot of positions[value]) {
      const pip = element('span','pip')
      pip.style.gridArea = Math.ceil(spot / 3) + ' / ' + ((spot - 1) % 3 + 1)
      die.append(pip)
    }
    faces.append(die)
  }
  return faces
}

function blockStacks(total: number, hideNumber = false) {
  const group = element('span', 'block-stacks')
  group.setAttribute('role', 'img')
  group.setAttribute('aria-label', hideNumber ? 'Blocks to count' : total === 1 ? 'One block' : total + ' blocks')
  for (let start = 0; start < total; start += 5) {
    const stack = element('span', 'block-stack')
    for (let i = start; i < Math.min(total, start + 5); i++) {
      stack.append(element('span', 'unit-block'))
    }
    group.append(stack)
  }
  return group
}

// The phone's word and picture panel, the local preview, and the receiver
// all consume this same public projection. No asynchronous paint can replace it.
export function renderScreen(root: HTMLElement, view: View | null) {
  // Picture and word displays can also be the contents of a native button.
  const inline = view?.kind === 'picture' || view?.kind === 'word' || view?.kind === 'pair' ||
    view?.kind === 'abc' || view?.kind === 'blocks'
  const stage = element(inline ? 'span' : 'div', 'screen ' + (view?.kind ?? 'waiting'))
  switch (view?.kind) {
    case 'picture': stage.append(picture(view.image)); break
    case 'word':
      stage.append(word(view.word, view.highlight), soundLine(view.word, view.highlight))
      break
    case 'pair': stage.append(word(view.word), picture(view.image, view.word)); break
    case 'abc': {
      const upper = view.letter.toUpperCase()
      const letters = element('span', 'abc-letters', upper)
      if (upper === 'M' || upper === 'W') letters.classList.add('wide')
      letters.setAttribute('role', 'img')
      letters.setAttribute('aria-label', 'Uppercase ' + upper + ', lowercase ' + view.letter)
      letters.append(element('span', 'abc-lower', view.letter))
      stage.append(letters, picture(view.image, view.word))
      if (view.word) {
        const label = word(view.word, [0, 1])
        label.classList.add('abc-word')
        stage.append(label)
      }
      break
    }
    case 'blocks':
      if (!view.dice) stage.dataset.blockCount = String(view.number)
      if (view.hideNumber) stage.classList.add('count-first')
      else stage.append(element('span', 'blocks-number', String(view.number)))
      stage.append(view.dice ? diceFaces(view.number,view.hideNumber) : blockStacks(view.number,view.hideNumber))
      break
    case 'make': {
      stage.append(element('div', 'target', String(view.target)), frame(view.dots, 0))
      if (view.checked) {
        const total = count(view.dots)
        stage.append(element('p', 'result', total === view.target ? 'You made ' + total + '!' :
          total < view.target ? 'Try adding a dot.' : 'Try taking a dot away.'))
      }
      break
    }
    case 'sum': {
      const { start, plus, added, building, total } = view
      const frames = element('div', 'frames')
      const row = (offset: number) => frame(filled(start), plus > 0 ? added : 0, offset, plus < 0 ? added : 0)
      frames.append(row(0))
      if (start > 10 || (building && start + plus > 10)) {
        frames.classList.add('two')
        frames.append(row(10))
      }
      if (!building && plus > 0) {
        stage.classList.add('predict')
        stage.append(frames, element('div', 'question', '+ ' + plus + ' = ?'))
      } else {
        const line = equation(start, plus, total)
        stage.append(element('div', 'question' + (line.length > 13 ? ' bridge' : ''), line), frames)
      }
      break
    }
    default: {
      const brand = new Image()
      brand.src = './spark.svg'
      brand.alt = ''
      stage.append(brand, element('h1', '', view?.kind === 'finish' ? 'We did it together!' : 'Little Sparks'))
      if (view?.kind !== 'finish') stage.append(element('p', '',
        view?.kind === 'welcome' ? 'Choose a game on your phone.' : 'Waiting for your phone…'))
    }
  }
  root.replaceChildren(stage)
}

export function television() {
  const root = document.getElementById('screen')!
  const gate = displayGate(view => renderScreen(root, view))
  gate.clear()
  return gate
}
