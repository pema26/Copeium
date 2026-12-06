import { preferences, defaults } from './preferences.js'
import { validateDictionary, builtInIds } from '../rules/validation.js'
import {
  blankActivity,
  enabledTrackers,
  fingerprint,
  isTrackableMessageId,
  recordSeen,
} from './activity.js'
import { notifyNewAchievements } from './notifications.js'

const mailHosts = new Set([
  'mail.google.com',
  'outlook.live.com',
  'outlook.office.com',
  'outlook.office365.com',
  'outlook.cloud.microsoft',
])

async function save(updates, previousAchievements) {
  await chrome.storage.local.set(updates)
  if (updates.achievements)
    await notifyNewAchievements(previousAchievements, updates.achievements).catch(() => {})
}

async function handle(message, sender) {
  const { prefs: raw } = await chrome.storage.local.get('prefs')
  const prefs = preferences(raw)
  const trackers = enabledTrackers(prefs)
  if (message.type === 'seen') {
    const url = new URL(sender.url)
    if (
      !sender.tab ||
      sender.frameId !== 0 ||
      url.protocol !== 'https:' ||
      !mailHosts.has(url.hostname) ||
      !url.pathname.startsWith('/mail/') ||
      !prefs.mailAccess ||
      !trackers.length ||
      !prefs.enabled ||
      prefs.mode !== 'sanity' ||
      !isTrackableMessageId(message.id) ||
      !Number.isInteger(message.count) ||
      message.count < 0 ||
      message.count > 100000
    )
      return
    const state = await chrome.storage.local.get([...trackers, 'secret'])
    const secret =
      state.secret || Array.from(crypto.getRandomValues(new Uint8Array(32)))
    const digest = await fingerprint(secret, url.hostname, message.id)
    const updates = {}
    let previousAchievements
    for (const key of trackers) {
      const activity = state[key] || blankActivity()
      if (key === 'achievements') previousAchievements = { ...activity }
      if (recordSeen(activity, digest, message.count)) updates[key] = activity
    }
    if (Object.keys(updates).length)
      await save({ ...updates, secret }, previousAchievements)
    return
  }
  if (!sender.url?.startsWith(chrome.runtime.getURL('')))
    throw new Error('Extension page required.')
  if (message.type === 'resetActivity') {
    await chrome.storage.local.remove(['statistics', 'achievements', 'secret'])
    return
  }
  let next
  if (message.type === 'preferences') {
    const patch = Object.fromEntries(
      Object.entries(message.patch).filter(
        ([key]) =>
          Object.hasOwn(defaults, key) &&
          !['customRules', 'disabledRules'].includes(key),
      ),
    )
    next = preferences({ ...prefs, ...patch })
  } else if (message.type === 'defaults') {
    next = preferences({ mailAccess: prefs.mailAccess, achievements: prefs.achievements })
  } else {
    let { disabledRules, customRules } = prefs
    if (message.type === 'toggleRule') {
      if (
        !builtInIds.has(message.id) &&
        !customRules.some((r) => r.id === message.id)
      )
        throw new Error('Unknown rule.')
      disabledRules = disabledRules.filter((id) => id !== message.id)
      if (!message.enabled) disabledRules.push(message.id)
      customRules = customRules.map((r) =>
        r.id === message.id ? { ...r, enabled: true } : r,
      )
    } else if (message.type === 'saveRule') {
      customRules = [
        ...customRules.filter((r) => r.id !== message.rule.id),
        message.rule,
      ]
    } else if (message.type === 'deleteRule') {
      customRules = customRules.filter((r) => r.id !== message.id)
      disabledRules = disabledRules.filter((id) => id !== message.id)
    } else if (message.type === 'import') {
      return chrome.storage.local.set({
        prefs: { ...prefs, ...validateDictionary(message.dictionary) },
      })
    } else throw new Error('Unknown setting.')
    next = {
      ...prefs,
      ...validateDictionary({ version: 1, disabledRules, customRules }),
    }
  }
  const updates = { prefs: next }
  let previousAchievements
  if (prefs.mode !== next.mode && next.mailAccess && next.enabled) {
    for (const key of enabledTrackers(next)) {
      const state =
        (await chrome.storage.local.get(key))[key] || blankActivity()
      if (key === 'achievements') previousAchievements = state
      updates[key] = { ...state, [next.mode]: state[next.mode] + 1 }
    }
  }
  await save(updates, previousAchievements)
}

// One writer serialises simultaneous updates from tabs and settings pages.
let queue = Promise.resolve()
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return
  const operation = queue.then(() => handle(message, sender))
  queue = operation.catch(() => {})
  operation.then(
    () => respond({ ok: true }),
    (e) => respond({ ok: false, error: e.message }),
  )
  return true
})
