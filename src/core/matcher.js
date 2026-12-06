import {
  hasRequiredApplicationContext,
  matchesWithDecision,
  rulesRequiringDecision,
} from './replacement-context.js'
import { contextualCandidates } from './sentence-context.js'
import { decisionSources } from './decision-phrases.js'

const escape = (text) => text.replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&')

function patternSource(pattern) {
  return escape(pattern.trim())
    .replace(/['’]/g, "['’]")
    .replace(/\s+/g, '\\s+')
    .replace(/-/g, '[-‐‑]')
}

function applyCase(original, replacement) {
  if (original === original.toUpperCase()) return replacement.toUpperCase()
  const first = replacement.charAt(0)
  return (
    (original[0] === original[0].toLowerCase()
      ? first.toLowerCase()
      : first.toUpperCase()) + replacement.slice(1)
  )
}

export function compileRules(rules) {
  const entries = rules
    .filter((rule) => rule.enabled)
    .map((rule) => ({
      rule,
      choices: rule.alternativeReplacements?.length
        ? [rule.replacement, ...rule.alternativeReplacements]
        : null,
      expressions: [
        new RegExp(
          '(?<![\\p{L}\\p{N}_])(?:' +
            [...rule.patterns]
              .sort((a, b) => b.length - a.length)
              .map(patternSource)
              .join('|') +
            ')(?![\\p{L}\\p{N}_])',
          'giu',
        ),
        ...(decisionSources.has(rule.id) ? [new RegExp(decisionSources.get(rule.id), 'giu')] : []),
      ],
    }))
  return (text, recruitment = true) => {
    const candidates = []
    for (const { rule, expressions, choices } of entries) {
      if (!recruitment && rule.scope === 'recruitmentOnly') continue
      for (let index = 0; index < expressions.length; index++) {
        const expression = expressions[index]
        // Exhausting a global regex resets lastIndex before the next text run.
        for (let match = expression.exec(text); match; match = expression.exec(text)) {
          let replacement = rule.replacement
          if (choices) {
            let seed = 0
            for (const letter of match[0].toLowerCase()) seed += letter.codePointAt(0)
            replacement = choices[seed % choices.length]
          }
          const candidate = {
            start: match.index,
            end: match.index + match[0].length,
            original: match[0],
            replacement: applyCase(match[0], replacement),
            id: rule.id,
            literal: index === 0,
          }
          if (hasRequiredApplicationContext(text, candidate)) candidates.push(candidate)
        }
      }
    }
    const eligible = contextualCandidates(text, candidates)
    if (!eligible.length) return eligible
    if (eligible.length === 1) return rulesRequiringDecision.has(eligible[0].id) ? [] : eligible
    // Resolve overlaps among independent matches before relying on a decision.
    eligible.sort(
      (a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start ||
        Number(b.literal) - Number(a.literal),
    )
    const occupied = new Uint8Array(text.length)
    const accepted = []
    const dependent = []
    function accept(match) {
      for (let index = match.start; index < match.end; index++) {
        if (occupied[index]) return
      }
      occupied.fill(1, match.start, match.end)
      accepted.push(match)
    }
    for (const match of eligible) {
      if (rulesRequiringDecision.has(match.id)) dependent.push(match)
      else accept(match)
    }
    if (dependent.length) {
      const decisions = matchesWithDecision(text, dependent, accepted)
      for (const match of dependent) {
        if (decisions.has(match)) {
          match.decision = decisions.get(match)
          accept(match)
        }
      }
    }
    return accepted.sort((a, b) => a.start - b.start)
  }
}
