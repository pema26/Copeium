export const readingDefaults = Object.freeze({
  mailAccess: false,
  enabled: true,
  mode: 'sanity',
  statistics: false,
  achievements: true,
})

export function readingPreferences(raw) {
  if (!raw || typeof raw !== 'object') raw = {}
  const values = { ...readingDefaults }
  for (const key of ['mailAccess', 'enabled', 'statistics', 'achievements']) {
    if (typeof raw[key] === 'boolean') values[key] = raw[key]
  }
  if (['original', 'sanity'].includes(raw.mode)) values.mode = raw.mode
  return values
}
