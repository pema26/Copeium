import { textRuns } from './text.js'
import { classify } from '../core/classifier.js'
import { selectMessageReplacements } from '../core/message-selection.js'

const markerText = new WeakMap()

export function hasExpectedMarkerText(marker) {
  return markerText.has(marker) && marker.textContent === markerText.get(marker)
}

function marker(document, part) {
  const span = document.createElement('span')
  span.dataset.copeiumMark = ''
  span.textContent = part.replacement
  markerText.set(span, part.replacement)
  // Match the original text, even under broad mail CSS rules for spans.
  span.style.setProperty('color', 'inherit', 'important')
  return span
}

function editNode(node, parts) {
  const doc = node.ownerDocument
  const fragment = doc.createDocumentFragment()
  const pieces = []
  function appendText(text) {
    const piece = doc.createTextNode(text)
    pieces.push({ piece, text })
    fragment.append(piece)
  }
  let offset = 0
  for (const part of parts) {
    if (part.start > offset)
      appendText(node.data.slice(offset, part.start))
    const mark = marker(doc, part)
    fragment.append(mark)
    pieces.push({ piece: mark, text: part.replacement, source: part.source })
    offset = part.end
  }
  if (offset < node.length) appendText(node.data.slice(offset))
  node.replaceWith(fragment)
  return () => {
    // Providers may recycle or edit the body. Never reinsert a stale detached message.
    const intact =
      pieces[0].piece.parentNode &&
      pieces.every(
        ({ piece, text }, i) =>
          (!i || pieces[i - 1].piece.nextSibling === piece) &&
          piece.textContent === text,
      )
    if (intact) {
      pieces[0].piece.replaceWith(node)
      for (let i = 1; i < pieces.length; i++) pieces[i].piece.remove()
    } else {
      for (const { piece, text, source } of pieces) {
        if (source === undefined) continue
        const current = piece.textContent
        piece.replaceWith(doc.createTextNode(current === text ? source : current))
      }
    }
  }
}

export function planBody(root, match) {
  const runs = textRuns(root).map(nodes => ({ nodes, text: nodes.map(n => n.text).join('') }))
  const rejected = classify(runs.map((run) => run.text).join('\n'))
  const matches = rejected
    ? selectMessageReplacements(runs, match, true)
    : []
  return { runs, rejected, matches, count: matches.reduce((total, run) => total + run.length, 0) }
}

export function transform(root, match) {
  const { runs, rejected, matches, count } = planBody(root, match)
  const undo = []
  if (count) {
    for (const [runIndex, { nodes }] of runs.entries()) {
      const runMatches = matches[runIndex]
      if (!runMatches.length) continue
      let offset = 0
      let index = 0
      for (const { node, text: segment } of nodes) {
        const limit = offset + segment.length
        if (!node) {
          offset = limit
          continue
        }
        const parts = []
        while (index < runMatches.length && runMatches[index].start < limit) {
          const m = runMatches[index]
          const start = Math.max(m.start, offset)
          const end = Math.min(m.end, limit)
          // Keep inline formatting elements and distribute replacement text across them.
          const map = (i) =>
            Math.round(
              ((i - m.start) * m.replacement.length) / (m.end - m.start),
            )
          parts.push({
            start: start - offset,
            end: end - offset,
            source: node.data.slice(start - offset, end - offset),
            replacement: m.replacement.slice(map(start), map(end)),
          })
          if (m.end > limit) break
          index++
        }
          if (parts.length) undo.push(editNode(node, parts))
        offset = limit
      }
    }
  }
  return {
    count,
    rejected,
    restore() {
      for (const restore of undo) restore()
      undo.length = 0
    },
  }
}
