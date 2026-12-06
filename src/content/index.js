import { gmail } from '../providers/gmail.js'
import { outlook } from '../providers/outlook.js'
import { startController } from './controller.js'
import { preferences } from '../storage/preferences.js'
import { isTrackableMessageId } from '../storage/activity.js'

const adapter = location.hostname === 'mail.google.com' ? gmail : outlook
let controller
let revision = 0
// This lives in the extension's isolated DevTools context and returns no mail text.
const diagnostics = () => ({
  version: chrome.runtime.getManifest().version,
  host: location.hostname,
  ready: Boolean(controller),
  ...controller?.diagnose(),
})
globalThis.copeiumDiagnostics = diagnostics
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL('popup.html')) return
  if (message?.type === 'diagnose') respond(diagnostics())
})

function apply(raw) {
  const next = preferences(raw)
  if (!next.mailAccess) {
    controller?.stop()
    controller = undefined
    return
  }
  if (controller) controller.update(next)
  else
    controller = startController(document, adapter, next, (id, count) => {
      if (isTrackableMessageId(id))
        chrome.runtime.sendMessage({ type: 'seen', id, count }).catch(() => {})
    })
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.prefs) {
    revision++
    apply(changes.prefs.newValue)
  }
})
chrome.storage.local.get('prefs').then(({ prefs }) => {
  if (!revision) apply(prefs)
})
