import { linkMarker } from '../core/sentence-context.js'

// Separate inline text runs at layout, interaction, quote and signature boundaries.
const blocks = new Set(
  'ADDRESS ARTICLE ASIDE BR CAPTION DD DIV DL DT FIGURE FOOTER H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN OL P PRE SECTION TABLE TD TH TR UL'.split(
    ' ',
  ),
)
export const editor =
  '[contenteditable]:not([contenteditable="false"]),[role="textbox"],textarea'
const skip = [
  editor,
  'a,button,input,select,script,style,template,iframe,img,svg,blockquote',
  '[hidden],[aria-hidden="true"],[inert],.gmail_quote,.gmail_extra,.gmail_signature,[data-smartmail="gmail_signature"]',
  '#Signature,[id^="x_Signature"],[data-copeium-mark]',
].join(',')
const endOfBody =
  '#divRplyFwdMsg,#x_divRplyFwdMsg,#appendonsend,.OutlookMessageHeader'
const quoteLine =
  /(?:^|\n)[ \t]*(?:-- ?(?:\n|$)|-{2,}\s*(?:Original Message|Forwarded message)|On [^\n]{1,200} wrote:\s*(?:\n|$))/i

export function textRuns(root) {
  const runs = []
  let run = []
  let stopped = false
  let length = 0
  const flush = () => {
    if (run.length) runs.push(run)
    run = []
  }
  function visit(node) {
    if (stopped) return
    if (node.nodeType === 3) {
      const cutoff = node.data.search(quoteLine)
      const text = cutoff < 0 ? node.data : node.data.slice(0, cutoff)
      length += text.length
      if (text) run.push({ node, text })
      if (cutoff >= 0 || length > 100000) stopped = true
      return
    }
    if (node.nodeType !== 1) return
    if (node.matches(endOfBody)) {
      stopped = true
      return
    }
    if (node.matches('a[href]:not([hidden],[aria-hidden="true"],[inert])') &&
        node.style.display !== 'none' && node.style.visibility !== 'hidden') {
      // Protect the surrounding sentence without reading or editing the link.
      const text = ' ' + linkMarker + ' '
      run.push({ node: null, text })
      length += text.length
      if (length > 100000) stopped = true
      return
    }
    if (
      node.matches(skip) ||
      node.style.display === 'none' ||
      node.style.visibility === 'hidden'
    ) {
      flush()
      return
    }
    const boundary = blocks.has(node.tagName)
    if (boundary) flush()
    for (const child of node.childNodes) {
      visit(child)
      if (stopped) break
    }
    if (boundary) flush()
  }
  visit(root)
  flush()
  return length > 100000 ? [] : runs
}
