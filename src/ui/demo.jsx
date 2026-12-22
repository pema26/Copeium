import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Brand } from './shared.jsx'
import rules from '../rules/dictionary.json'
import { compileRules } from '../core/matcher.js'
import { classify } from '../core/classifier.js'
import { selectMessageReplacements } from '../core/message-selection.js'

const samples = [
  {
    name: 'Application update',
    body: [
      'Thank you for applying for the design internship.',
      'Unfortunately, we will not be progressing your application.',
      'We wish you success in your job search.',
    ],
  },
  {
    name: 'After an interview',
    body: [
      'Thank you for meeting us about the studio assistant role.',
      'Unfortunately, we will not be offering you a position.',
      'You can request interview feedback within 14 days.',
    ],
  },
]
const match = compileRules(rules)
const modes = [
  ['compare', 'Compare both'],
  ['original', 'Original Mode'],
  ['sanity', 'Sanity Mode'],
]

function SampleMessage({ label, subject, paragraphs, matches }) {
  return (
    <article className="sample-message" aria-label={label}>
      <h2>{label}</h2>
      <h3>{subject}</h3>
      {paragraphs.map((text, index) => {
        const replacements = matches?.[index] ?? []
        const parts = []
        let offset = 0
        for (const { start, end, replacement } of replacements) {
          parts.push(text.slice(offset, start), <mark key={start}>{replacement}</mark>)
          offset = end
        }
        return <p key={index}>{parts}{text.slice(offset)}</p>
      })}
    </article>
  )
}

function Demo() {
  const [sampleIndex, setSampleIndex] = useState(0)
  const [mode, setMode] = useState('compare')
  const { name, body } = samples[sampleIndex]
  const rejected = classify(body.join('\n'))
  const matches = rejected && mode !== 'original'
    ? selectMessageReplacements(body.map(text => ({ text })), match, rejected)
    : undefined
  return (
    <main className="demo">
      <Brand />
      <h2 className="demo-title">Try a sample rejection</h2>
      <p className="demo-intro">See what changes in fictional mail. The demo uses its own examples and highlights the rewritten phrases for comparison.</p>
      <div className="demo-controls">
        <label>
          Sample email
          <select value={sampleIndex} onChange={event => setSampleIndex(Number(event.target.value))}>
            {samples.map((sample, index) => <option key={sample.name} value={index}>{sample.name}</option>)}
          </select>
        </label>
        <fieldset className="reading-mode">
          <legend>Sample reading mode</legend>
          <div className="modes">
            {modes.map(([id, text]) => (
              <label key={id}>
                <input type="radio" name="demo-mode" checked={mode === id} onChange={() => setMode(id)} />
                <span>{text}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="sample-messages" aria-live="polite">
        {mode !== 'sanity' && <SampleMessage label="Original Mode" subject={name} paragraphs={body} />}
        {mode !== 'original' && <SampleMessage label="Sanity Mode" subject={name} paragraphs={body} matches={matches} />}
      </div>
      <p className="demo-next">Use Copeium in Gmail or Outlook Web after enabling it. <a href="settings.html">Open Settings</a></p>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Demo />)
