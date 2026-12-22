import dictionary from './dictionary.json'

export const builtInIds = new Set(dictionary.map((rule) => rule.id))
const firstReleaseRuleCount = 80
export function exportDictionary({ disabledRules, customRules }) {
  return { version: 1, builtInRules: dictionary, disabledRules, customRules }
}
export function validRule(rule) {
  const text = (s, limit) =>
    typeof s === 'string' &&
    !!s.trim() &&
    s.length <= limit &&
    !/[\u0000-\u0008\u000b-\u001f]/.test(s)
  return (
    rule &&
    typeof rule.id === 'string' &&
    /^custom-[a-zA-Z0-9_-]{1,64}$/.test(rule.id) &&
    text(rule.category, 60) &&
    Array.isArray(rule.patterns) &&
    rule.patterns.length > 0 &&
    rule.patterns.length <= 12 &&
    rule.patterns.every((p) => text(p, 160)) &&
    text(rule.replacement, 240) &&
    Array.isArray(rule.alternativeReplacements) &&
    rule.alternativeReplacements.length <= 6 &&
    rule.alternativeReplacements.every((p) => text(p, 240)) &&
    typeof rule.enabled === 'boolean' &&
    ['recruitment', 'recruitmentOnly'].includes(rule.scope)
  )
}

function matchesBundledRule(rule, imported) {
  const { patterns, ...metadata } = rule
  return Array.isArray(imported?.patterns) &&
    imported.patterns[0] === patterns[0] &&
    imported.patterns.every(pattern => patterns.includes(pattern)) &&
    Object.keys(metadata).every(key =>
      JSON.stringify(metadata[key]) === JSON.stringify(imported[key]) ||
      (rule.id === 45 && key === 'replacement' &&
        imported.replacement === 'We have chosen the alternative timeline'))
}

export function validateDictionary(data) {
  if (
    data?.version !== 1 ||
    !Array.isArray(data.customRules) ||
    data.customRules.length > 128 ||
    !data.customRules.every(validRule) ||
    !Array.isArray(data.disabledRules) ||
    data.disabledRules.length > dictionary.length + 128
  ) {
    throw new Error(
      'Expected a version 1 dictionary with valid phrase rules (up to 128 custom rules).',
    )
  }
  const ids = new Set(data.customRules.map((rule) => rule.id))
  if (
    data.builtInRules !== undefined &&
    (!Array.isArray(data.builtInRules) ||
      data.builtInRules.length < firstReleaseRuleCount ||
      data.builtInRules.length > dictionary.length ||
      data.builtInRules.some((rule, index) => !matchesBundledRule(dictionary[index], rule)))
  ) {
    throw new Error(
      'Bundled wording differs from this version. Add edited wording as a custom rule.',
    )
  }
  if (
    ids.size !== data.customRules.length ||
    data.disabledRules.some((id) => !ids.has(id) && !builtInIds.has(id))
  ) {
    throw new Error('The dictionary contains duplicate or unknown rule IDs.')
  }
  const customRules = data.customRules.map(
    ({
      id,
      category,
      patterns,
      replacement,
      alternativeReplacements,
      enabled,
      scope,
    }) => ({
      id,
      category,
      patterns,
      replacement,
      alternativeReplacements,
      enabled,
      scope,
    }),
  )
  return { customRules, disabledRules: [...new Set(data.disabledRules)] }
}
