import { hasExpectedMarkerText, planBody, transform } from './transform.js'
import { editor } from './text.js'
import { compileRules } from '../core/matcher.js'
import { isTrackableMessageId } from '../storage/activity.js'
import dictionary from '../rules/dictionary.json'

const guarded =
  '[role="dialog"],[hidden],[aria-hidden="true"],[inert],blockquote,.gmail_quote,.gmail_signature,' +
  editor
const compose =
  '[contenteditable="true"],[contenteditable="plaintext-only"],[role="textbox"][aria-multiline="true"]'
const elementOf = (node) => (node?.nodeType === 1 ? node : node?.parentElement)
const visible = (el) =>
  el.checkVisibility
    ? el.checkVisibility({ visibilityProperty: true })
    : !el.closest('[hidden],[aria-hidden="true"]')

export function startController(doc, adapter, initial, report = () => {}) {
  const win = doc.defaultView
  let options = initial
  let matchRules
  let route = doc.location.href
  let guardTimer = 0
  let frame = 0
  let full = true
  const dirty = new Set()
  const check = new Set()
  const active = new Map()
  const listeners = new AbortController()
  function match(text, recruitment) {
    if (!matchRules) {
      const disabled = new Set(options.disabledRules)
      matchRules = compileRules(
        [...dictionary, ...options.customRules].filter((rule) => !disabled.has(rule.id)),
      )
    }
    return matchRules(text, recruitment)
  }
  function restore(body) {
    active.get(body)?.restore()
    active.delete(body)
  }
  function rootsIn(node, selector, set) {
    if (!node?.querySelectorAll) return
    if (node.matches?.(selector)) set.add(node)
    for (const item of node.querySelectorAll(selector)) set.add(item)
  }
  function readingRoot(el) {
    let body = el?.closest(adapter.body)
    if (body) {
      // Outlook can nest a rendered document inside its labelled body wrapper.
      // The adapter accepts the wrapper, so inner changes must queue that wrapper.
      let parent = body.parentElement?.closest(adapter.body)
      while (parent) {
        body = parent
        parent = body.parentElement?.closest(adapter.body)
      }
    }
    return body
  }
  function editorOpen() {
    for (const el of doc.querySelectorAll(compose)) {
      if (!el.closest('[hidden],[aria-hidden="true"]') && visible(el) &&
          el.getClientRects().length > 0) return true
    }
    return false
  }
  function isReadingBody(body, url) {
    return body.isConnected && body.matches(adapter.body) &&
      !body.closest(guarded) && visible(body) && adapter.accepts(body, url)
  }
  function collectChanges(records) {
    if (doc.location.href !== route || adapter.contextChanged?.(records)) full = true
    const scopes = new Set()
    for (const r of records) {
      const el = elementOf(r.target)
      const marker = el?.closest('[data-copeium-mark]')
      if (marker && r.type !== 'attributes' && hasExpectedMarkerText(marker)) continue
      const body = readingRoot(el)
      if (body) dirty.add(body)
      else {
        const item = el?.closest(adapter.card)
        if (item) scopes.add(item)
      }
      if (r.type === 'attributes') {
        // Ancestor changes can affect inherited ink or remove the old body selector.
        const affectsInk = r.attributeName === 'class' || r.attributeName === 'style'
        for (const rendered of active.keys()) {
          if (r.target.contains(rendered)) (affectsInk ? dirty : check).add(rendered)
        }
        if (!body) scopes.add(r.target)
        if (
          r.target.matches(compose) ||
          r.target.querySelector?.(compose) ||
          r.attributeName === 'contenteditable'
        )
          full = true
      }
      for (const added of r.addedNodes) {
        if (!body && added.nodeType === 1) {
          scopes.add(added)
          for (const rendered of active.keys())
            if (added.contains(rendered)) dirty.add(rendered)
        }
        if (added.matches?.(compose) || added.querySelector?.(compose))
          full = true
      }
      for (const removed of r.removedNodes) {
        if (removed.matches?.(compose) || removed.querySelector?.(compose))
          full = true
      }
    }
    if (!full) for (const scope of scopes) rootsIn(scope, adapter.body, check)
    for (const body of active.keys()) if (!body.isConnected) check.add(body)
  }
  function mutations(records) {
    collectChanges(records)
    if (full || dirty.size || check.size) schedule()
  }
  const observer = new MutationObserver(mutations)
  const observe = () =>
    observer.observe(doc.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        'class',
        'style',
        'hidden',
        'aria-hidden',
        'aria-label',
        'aria-current',
        'aria-selected',
        'role',
        'inert',
        'id',
        'contenteditable',
        'data-message-id',
        'data-legacy-message-id',
        'data-item-id',
        'data-itemid',
        'data-app-section',
        'data-testid',
        'email',
      ],
    })
  function run() {
    frame = 0
    // Incorporate provider changes queued since the previous observer callback.
    const pending = observer.takeRecords()
    if (pending.length) collectChanges(pending)
    observer.disconnect()
    try {
      if (route !== doc.location.href) {
        full = true
        for (const body of active.keys()) dirty.add(body)
      }
      route = doc.location.href
      const url = new URL(route)
      const enabled =
        options.enabled &&
        options.mode === 'sanity' &&
        !guardTimer &&
        adapter.usable(url)
      if (!enabled || editorOpen()) {
        for (const body of active.keys()) restore(body)
        return
      }
      if (full) {
        rootsIn(doc, adapter.body, check)
        for (const body of active.keys()) check.add(body)
      }
      for (const body of dirty) check.add(body)
      for (const body of check) {
        if (!isReadingBody(body, url)) {
          restore(body)
          continue
        }
        if (dirty.has(body)) restore(body)
        let result = active.get(body)
        if (!result) {
          result = transform(body, match)
          if (result.count) active.set(body, result)
        }
        if (result.rejected && (options.statistics || options.achievements))
          report(adapter.messageId(body), result.count)
      }
    } finally {
      full = false
      dirty.clear()
      check.clear()
      if (options.enabled && options.mode === 'sanity') observe()
    }
  }
  function schedule() {
    if (!frame) frame = win.requestAnimationFrame(run)
  }
  function refresh() {
    full = true
    schedule()
  }
  function act(event) {
    if (!active.size) return
    const target = elementOf(event.target)
    const button = target?.closest(
      'button,[role="button"],[role="menuitem"],[data-tooltip]',
    )
    const label =
      button &&
      [
        button.ariaLabel,
        button.title,
        button.getAttribute('data-tooltip'),
        button.textContent,
      ].filter(Boolean)
    const shortcut =
      event.type === 'keydown' &&
      !target?.closest('input,textarea,' + editor) &&
      (/^[raf]$/i.test(event.key) ||
        (['Enter', ' '].includes(event.key) &&
          label?.some((s) => /^(?:reply|forward)/i.test(s.trim()))))
    if (!shortcut && !label?.some((s) => /^(?:reply|forward)/i.test(s.trim())))
      return
    observer.disconnect()
    for (const body of active.keys()) restore(body)
    observe()
    win.clearTimeout(guardTimer)
    guardTimer = win.setTimeout(() => {
      guardTimer = 0
      refresh()
    }, 1200)
  }
  // Wait for the click to be targeted. Restoring on mouse-down can reflow a
  // message and move Reply before the browser delivers the click.
  for (const type of ['click', 'keydown'])
    doc.addEventListener(type, act, { capture: true, signal: listeners.signal })
  for (const type of ['hashchange', 'popstate', 'pageshow'])
    win.addEventListener(type, refresh, { signal: listeners.signal })
  win.navigation?.addEventListener('currententrychange', refresh, {
    signal: listeners.signal,
  })
  run()
  return {
    diagnose() {
      const url = new URL(doc.location.href)
      const supportedView = adapter.usable(url)
      const candidates = [...doc.querySelectorAll(adapter.body)]
      const readable = supportedView ? candidates.filter(body => isReadingBody(body, url)) : []
      let rejections = 0
      let trackableRejections = 0
      let matchingPhrases = 0
      let highlightedMessages = 0
      for (const body of readable) {
        const rendered = active.get(body)
        const { count, rejected } = rendered ?? planBody(body, match)
        if (rejected) {
          rejections++
          if (isTrackableMessageId(adapter.messageId(body))) trackableRejections++
        }
        matchingPhrases += count
        if (rendered && body.querySelector('[data-copeium-mark]')) highlightedMessages++
      }
      return {
        enabled: options.enabled,
        mode: options.mode,
        supportedView,
        editorOpen: editorOpen(),
        candidates: candidates.length,
        readable: readable.length,
        rejections,
        trackableRejections,
        matchingPhrases,
        highlightedMessages,
        ...adapter.diagnose?.(doc, url),
      }
    },
    update(next) {
      const rulesChanged = JSON.stringify([options.disabledRules, options.customRules]) !==
        JSON.stringify([next.disabledRules, next.customRules])
      if (rulesChanged || !next.enabled) matchRules = undefined
      if (rulesChanged) {
        for (const body of active.keys()) dirty.add(body)
      }
      options = next
      full = true
      if (frame) win.cancelAnimationFrame(frame)
      run()
    },
    stop() {
      listeners.abort()
      observer.disconnect()
      win.cancelAnimationFrame(frame)
      win.clearTimeout(guardTimer)
      for (const body of active.keys()) restore(body)
    },
  }
}
