import { expect, test } from 'vitest'
import { explainDiagnostics, safeDiagnostics } from '../../src/ui/diagnostics.js'

test('allows only known diagnostic categories, flags and counts', () => {
  const report = safeDiagnostics('1.0.2', {
    host: 'mail.google.com',
    ready: true,
    enabled: false,
    mode: 'original',
    candidates: 2,
    readable: 'private body',
    rejections: -1,
    subject: 'private subject',
    sender: 'sender@example.test',
    messageId: 'private ID',
    url: 'https://mail.google.com/mail/u/7/#inbox/private-id',
    error: 'private details',
    futureField: { private: true },
  })
  expect(report).toEqual({
    version: '1.0.2',
    status: 'checked',
    host: 'mail.google.com',
    platform: 'Gmail',
    ready: true,
    enabled: false,
    mode: 'original',
    candidates: 2,
  })
})

test('reports a generic category when there is no supported tab response', () => {
  const failure = { version: '1.0.2', status: 'no-mail-script' }
  expect(safeDiagnostics('1.0.2')).toEqual(failure)
  expect(safeDiagnostics('1.0.2', {
    host: 'mail.google.com/mail/u/7',
    ready: true,
    error: 'private details',
  })).toEqual(failure)
})

test('uses the available evidence to choose the next action', () => {
  const checked = {
    status: 'checked', ready: true, enabled: true, supportedView: true,
    readable: 1, mode: 'sanity', rejections: 1, matchingPhrases: 1,
  }
  expect(explainDiagnostics({ ...checked, enabled: false }).action).toBe('enable')
  expect(explainDiagnostics({ ...checked, mode: 'original' }).action).toBe('sanity')
  expect(explainDiagnostics({ ...checked, matchingPhrases: 0 }).action).toBe('suggest')
  expect(explainDiagnostics({ ...checked, highlightedMessages: 1 }).action).toBe('original')
  expect(explainDiagnostics(checked).message).toMatch(/Reopen the message/)
  expect(explainDiagnostics({ ...checked, editorOpen: true }).message).toMatch(/Close the compose/)
  expect(explainDiagnostics({ ...checked, readable: 0 }).message).toMatch(/open received email/)
  expect(explainDiagnostics(safeDiagnostics('1.1.0')).message).toMatch(/check Copeium’s site access/)
})
