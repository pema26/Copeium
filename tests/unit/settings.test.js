import { test, expect } from 'vitest'
import { exportDictionary, validateDictionary } from '../../src/rules/validation.js'
import { preferences } from '../../src/storage/preferences.js'
import {
  fingerprint,
  recordSeen,
  blankActivity,
  enabledTrackers,
} from '../../src/storage/activity.js'
const rule = {
  id: 'custom-example',
  patterns: ['sadly'],
  replacement: 'perhaps',
  scope: 'recruitment',
  category: 'Custom',
  enabled: true,
  alternativeReplacements: [],
}
const pack = { version: 1, customRules: [rule], disabledRules: [1] }
test('validates dictionaries before replacing any settings', () => {
  expect(validateDictionary(pack)).toEqual({
    customRules: [rule],
    disabledRules: [1],
  })
  for (const invalid of [
    null,
    { ...pack, version: 2 },
    { ...pack, customRules: [rule, rule] },
    { ...pack, customRules: [{ ...rule, id: ['custom-example'] }] },
    { ...pack, customRules: [{ ...rule, patterns: [''] }] },
    { ...pack, disabledRules: ['unknown'] },
    { ...pack, customRules: [{ ...rule, replacement: 'x'.repeat(241) }] },
  ])
    expect(() => validateDictionary(invalid)).toThrow()
})
test('repairs malformed fields and preserves an achievement opt-out during setup', () => {
  expect(
    preferences({
      color: 'url(something)',
      scope: 'unknown',
      customRules: ['x'],
    }),
  ).toEqual(preferences())
  expect(preferences()).toMatchObject({ mailAccess: false, achievements: true, statistics: false })
  expect(enabledTrackers(preferences({ mailAccess: true }))).toEqual(['achievements'])
  expect(enabledTrackers(preferences({ mailAccess: true, achievements: false }))).toEqual([])
})
test('ignores legacy appearance and scope settings while preserving the saved mode', () => {
  const migrated = preferences({ mode: 'original', mailAccess: true, scope: 'all',
    style: 'background', textColor: '#124578', matchTextColor: false })
  expect(migrated).toEqual(preferences({ mode: 'original', mailAccess: true }))
  expect(preferences({ previewAccess: true })).not.toHaveProperty('previewAccess')
})
test('accepts older bundled patterns but rejects changes to bundled wording', () => {
  const earlier = structuredClone(exportDictionary(pack))
  earlier.builtInRules.pop()
  earlier.builtInRules.find(rule => rule.id === 27).patterns.length = 2
  earlier.builtInRules.find(rule => rule.id === 45).replacement = 'We have chosen the alternative timeline'
  expect(validateDictionary(earlier)).toEqual({ customRules: [rule], disabledRules: [1] })
  earlier.builtInRules.find(rule => rule.id === 27).replacement = 'Edited joke'
  expect(() => validateDictionary(earlier)).toThrow(/Bundled wording/)
})
test('deduplicates per feature, host and installation secret', async () => {
  const key = Array(32).fill(7)
  const id = await fingerprint(key, 'mail.google.com', 'synthetic-id')
  expect(id).toMatch(/^[0-9a-f]{64}$/)
  expect(await fingerprint(key, 'outlook.live.com', 'synthetic-id')).not.toBe(
    id,
  )
  expect(
    await fingerprint(Array(32).fill(1), 'mail.google.com', 'synthetic-id'),
  ).not.toBe(id)
  const state = blankActivity()
  expect(recordSeen(state, id, 3)).toBe(true)
  expect(recordSeen(state, id, 3)).toBe(false)
  expect([state.rejections, state.phrases]).toEqual([1, 3])
  expect(JSON.stringify(state)).not.toContain('synthetic-id')
})
