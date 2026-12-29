import { matchAt, valid } from './match.js'
import index from '../generated/index.json' with { type: 'json' }

const inline = 'a,span,b,strong,i,em,u,s,small,mark,sub,sup,abbr,font,bdi,bdo,time,cite,q'
const ignored = 'input,textarea,select,script,style,[role="textbox"],[contenteditable]:not([contenteditable="false"])'

// Walk only the adjacent inline nodes. A reference can span <b>1 Cor</b> 1:1.
// Never scan or rewrite the page, including in an editor or a very long article.
function context(node, offset, backwards) {
  const edge = backwards ? 'lastChild' : 'firstChild'
  const sibling = backwards ? 'previousSibling' : 'nextSibling'
  let text = ''
  for (let steps = 0; steps < 48 && text.length < 152; steps++) {
    if (node.nodeType === Node.TEXT_NODE) {
      const room = 152 - text.length
      text = backwards ? node.data.slice(Math.max(0, offset - room), offset) + text
        : text + node.data.slice(offset, offset + room)
    }
    while (!node[sibling]) {
      node = node.parentElement
      if (!node?.matches(inline) || node.matches('a')) return text
    }
    node = node[sibling]
    while (node.nodeType === Node.ELEMENT_NODE) {
      if (!node.matches(inline) || node.matches('a,' + ignored) || !node[edge] || ++steps >= 48) return text
      node = node[edge]
    }
    offset = backwards ? node.length : 0
  }
  return text
}

function underPointer(x, y) {
  const caret = document.caretPositionFromPoint?.(x, y)
  const range = caret ? null : document.caretRangeFromPoint?.(x, y)
  const node = caret?.offsetNode ?? range?.startContainer
  const offset = caret?.offset ?? range?.startOffset
  if (node?.nodeType !== Node.TEXT_NODE || node.parentElement?.closest(ignored)) return
  const left = context(node, offset, true)
  const match = matchAt(left + context(node, offset, false), left.length)
  if (!match) return
  // Caret APIs snap to the nearest text even over empty margins.
  const part = document.createRange()
  part.setStart(node, Math.max(0, offset + match.start - left.length))
  part.setEnd(node, Math.min(node.length, offset + match.end - left.length))
  if (Array.from(part.getClientRects()).some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) {
    return match.ref
  }
}

function readerTarget(target) {
  const number = target.closest('.verse-number[data-book-name][data-chapter-number]')
  if (number) {
    const { bookName, chapterNumber } = number.dataset
    const text = bookName + ' ' + chapterNumber + ':' + number.textContent.trim()
    return matchAt(text, text.length)?.ref
  }
  // Existing reader links sometimes show an inflected name or just “17”.
  const link = target.closest('a[href]')
  if (!link || link.origin !== location.origin) return
  const match = /^\/(\d?[a-z]+)(\d+)#v(\d+)$/i.exec(link.pathname + link.hash)
  if (!match) return
  const book = Object.keys(index.counts).find(id => id.toLowerCase() === match[1].toLowerCase())
  const first = Number(match[3])
  const range = link.textContent.match(/[-–—‑]\s*(\d+)\s*$/u)
  const ref = { book, chapter: +match[2], first, last: range ? +range[1] : first }
  if (valid(ref)) return ref
}

export function targetAt(target, point, reader) {
  if (!(target instanceof HTMLElement) || target.closest(ignored) || target.isContentEditable) return
  if (reader) {
    const ref = readerTarget(target)
    if (ref) return ref
  }
  if (point) return underPointer(point.x, point.y)
  const text = target.textContent.trim()
  if (text.length <= 150) return matchAt(text, text.length)?.ref
}
