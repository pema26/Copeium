import React, { useState } from 'react'
import builtIns from '../rules/dictionary.json'
import { validateDictionary, exportDictionary } from '../rules/validation.js'

export function Dictionary({ prefs, send }) {
  const [search, setSearch] = useState('')
  const [editing, edit] = useState(null)
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')
  const all = [...builtIns, ...prefs.customRules]
  const results = all.filter((rule) =>
    [...rule.patterns, rule.replacement]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase()),
  )
  const empty = () => ({
    id: 'custom-' + crypto.randomUUID(),
    category: 'Custom',
    patterns: [],
    replacement: '',
    scope: 'recruitment',
    enabled: true,
    alternativeReplacements: [],
  })
  async function save(e) {
    e.preventDefault()
    if (
      await send({
        type: 'saveRule',
        rule: {
          ...editing,
          patterns: editing.patterns.map((s) => s.trim()).filter(Boolean),
        },
      })
    )
      edit(null)
  }
  function download() {
    const data = exportDictionary(prefs)
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'copeium-dictionary.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function read(file) {
    setError('')
    setPending(null)
    if (!file) return
    try {
      if (file.size > 2 * 1024 * 1024)
        throw new Error('Choose a dictionary smaller than 2 MiB.')
      const value = JSON.parse(await file.text())
      setPending({ version: 1, ...validateDictionary(value) })
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <section>
      <h2>Replacement dictionary</h2>
      <p>Use built-in rewrites or add your own matching phrases. Your custom rules and rule switches are saved in this Chrome profile.</p>
      <div className="tools">
        <button onClick={() => edit(empty())}>Add custom rule</button>
        <button onClick={download}>Export dictionary</button>
        <label className="file">
          Import JSON
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              read(e.target.files[0])
              e.target.value = ''
            }}
          />
        </label>
      </div>
      <details>
        <summary>Dictionary examples</summary>
        <ul>
          <li><strong>Add custom rule.</strong> Enter “the hiring panel met” as the matching phrase and “the council has convened” as the replacement, then save the rule. Try it in a received email that also contains a clear recruitment rejection.</li>
          <li><strong>Export dictionary.</strong> After saving the rule, click Export dictionary to download <code>copeium-dictionary.json</code>. Use it to back up the rule and your rule switches.</li>
          <li><strong>Import JSON.</strong> In another Chrome profile, choose the exported file and click Apply import. That profile's custom rules and rule switches are replaced by the ones in the file.</li>
        </ul>
      </details>
      {pending && (
        <div className="panel">
          <p>
            Replace your custom rules and rule switches with this file? It
            contains {pending.customRules.length} custom rules and{' '}
            {pending.disabledRules.length} disabled rules.
          </p>
          <button
            onClick={async () => {
              if (await send({ type: 'import', dictionary: pending }))
                setPending(null)
            }}
          >
            Apply import
          </button>{' '}
          <button onClick={() => setPending(null)}>Cancel</button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {editing && (
        <form className="panel" onSubmit={save}>
          <h3>Custom rule</h3>
          <label>
            Matching phrases, one per line
            <textarea
              required
              value={editing.patterns.join('\n')}
              onChange={(e) =>
                edit({ ...editing, patterns: e.target.value.split('\n') })
              }
            />
          </label>
          <label>
            Replacement
            <input
              type="text"
              required
              maxLength={240}
              value={editing.replacement}
              onChange={(e) =>
                edit({ ...editing, replacement: e.target.value })
              }
            />
          </label>
          <button type="submit">Save rule</button>{' '}
          <button type="button" onClick={() => edit(null)}>
            Cancel
          </button>
        </form>
      )}
      <details>
        <summary>Browse rules ({all.length})</summary>
        <label className="search">
          Find a phrase
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <ul className="rules">
          {results.map((r) => (
            <li key={r.id}>
              <label>
                <input
                  type="checkbox"
                  checked={r.enabled && !prefs.disabledRules.includes(r.id)}
                  onChange={(e) =>
                    send({
                      type: 'toggleRule',
                      id: r.id,
                      enabled: e.target.checked,
                    })
                  }
                />
                <span>
                  <b>{r.patterns[0]}</b>
                  <small>{r.replacement}</small>
                </span>
              </label>
              {typeof r.id === 'string' && (
                <span>
                  <button onClick={() => edit({ ...r })}>Edit</button>{' '}
                  <button
                    onClick={() => send({ type: 'deleteRule', id: r.id })}
                  >
                    Remove
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
        {!results.length && <p>No matching rules.</p>}
      </details>
    </section>
  )
}
