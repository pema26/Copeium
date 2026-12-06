import { validateDictionary } from '../rules/validation.js'
import { readingDefaults, readingPreferences } from './appearance.js'

export const defaults = Object.freeze({
  ...readingDefaults,
  disabledRules: [],
  customRules: [],
})
export function preferences(raw) {
  const values = readingPreferences(raw)
  try {
    Object.assign(
      values,
      validateDictionary({
        version: 1,
        disabledRules: raw?.disabledRules ?? [],
        customRules: raw?.customRules ?? [],
      }),
    )
  } catch {
    values.disabledRules = []
    values.customRules = []
  }
  return values
}
